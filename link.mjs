import { generateKeyPairSync, createPrivateKey, createPublicKey, diffieHellman,
  hkdfSync, randomBytes, randomUUID, createCipheriv, createDecipheriv, createHash } from 'node:crypto'

const b64 = b => Buffer.from(b).toString('base64url')
const raw = x => Buffer.from(x, 'base64url')
const hash = s => createHash('sha256').update(s).digest('hex')
const prefix = 'doton1.'
const DAY = 86400_000
export const isId = x => typeof x === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
export const newKey = () => generateKeyPairSync('x25519').privateKey.export({format:'der',type:'pkcs8'})
export const identity = bytes => {
  const privateKey = createPrivateKey({key:bytes, type:'pkcs8', format:'der'})
  return { privateKey, card:prefix + createPublicKey(privateKey).export({format:'jwk'}).x }
}
export function pair(me, peer) {
  if (typeof peer !== 'string' || !/^doton1\.[\w-]{43}$/.test(peer) || peer === me.card) throw Error('card')
  const x = peer.slice(prefix.length)
  if (b64(raw(x)) !== x || raw(x)[31] > 127) throw Error('card')
  const publicKey = createPublicKey({key:{kty:'OKP',crv:'X25519',x},format:'jwk'})
  const shared = diffieHellman({privateKey:me.privateKey, publicKey})
  const salt = hash(['doton-link-v1',...[me.card,peer].sort()].join('/'))
  const derive = (use, card) => Buffer.from(hkdfSync('sha256',shared,salt,use + '/' + card,32))
  const fingerprint = derive('check','both').toString('hex').slice(0,20).match(/.{4}/g).join(' ').toUpperCase()
  const topic = card => 'dl1' + derive('route',card).toString('hex').slice(0,48)
  const tx = derive('aes',peer), rx = derive('aes',me.card)
  return codec(fingerprint,topic(me.card),topic(peer),tx,rx)
}

// The temporary invitation only transports a public card. The permanent
// channel is derived separately after human comparison on both screens.
export function invite(me) {
  return ['join1',Date.now()+600000,b64(randomBytes(16)),me.card.slice(prefix.length)].join('.')
}
export function introduction(value,now=Date.now()) {
  if(typeof value!=='string'||!/^join1\.\d{13}\.[\w-]{22}\.[\w-]{43}$/.test(value))throw Error('invite')
  const [,expiry,,pub]=value.split('.')
  if(Number(expiry)<=now || Number(expiry)>now+720000)throw Error('expired')
  const topic='di1'+hash('route/'+value).slice(0,48)
  const key=Buffer.from(hash('intro/'+value),'hex')
  return {card:prefix+pub,link:codec('',topic,topic,key,key)}
}

function codec(fingerprint,inbound,outbound,tx,rx) {
  return {
    fingerprint, inbound, outbound,
    seal(data) {
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm',tx,iv)
      const body = Buffer.concat([iv,cipher.update(JSON.stringify(data),'utf8'),cipher.final(),cipher.getAuthTag()])
      if (body.length > 2860) throw Error('size')
      return b64(body)
    },
    open(wire, now=Date.now()) {
      try {
        if(typeof wire !== 'string' || wire.length > 3820 || !/^[\w-]+$/.test(wire)) return
        const packet = raw(wire)
        if(b64(packet)!==wire || packet.length < 29) return
        const decipher = createDecipheriv('aes-256-gcm',rx,packet.subarray(0,12))
        decipher.setAuthTag(packet.subarray(-16))
        const msg = JSON.parse(Buffer.concat([decipher.update(packet.subarray(12,-16)),decipher.final()]).toString())
        const {id,time,kind,text} = msg
        if(!isId(id) || !Number.isSafeInteger(time) || time < now-DAY || time > now+120000) return
        if(kind==='ack' ? !isId(text) : !valid(kind,text)) return
        return {id,time,kind,text}
      } catch { return }
    }
  }
}

export function valid(kind,text) {
  return ['note','ask','reply','ping'].includes(kind) && typeof text === 'string' &&
    (kind==='ping' ? text==='' : !!text.trim()) && Buffer.byteLength(text) <= 1200 &&
    !/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text)
}
export function packet(kind,text) {
  if(kind==='ack' ? !isId(text) : !valid(kind,text)) throw Error('invalid')
  return {kind,text,id:randomUUID(),time:Date.now()}
}

// Only the first delivery of a new question can request local attention.
export function receive(state,msg,enabled,now=Date.now()) {
  state.seen = state.seen.filter(([,t])=>now-t<DAY+120000)
  if(state.seen.some(([id])=>id===msg.id) || state.seen.length>=4096) return 'skip'
  state.seen.push([msg.id,now])
  state.wakes = state.wakes.filter(t=>now-t<3600000)
  if(msg.kind!=='ask' || !enabled) return 'quiet'
  if(state.wakes.length>=4 || state.wakes.some(t=>now-t<60000)) return 'limited'
  state.wakes.push(now)
  return 'wake'
}

export async function publish(link,data) {
  const res = await fetch('https://ntfy.sh/'+link.outbound,{
    method:'POST',redirect:'error',headers:{'Content-Type':'text/plain'},
    body:link.seal(data),signal:AbortSignal.timeout(15000)
  })
  if(!res.ok || !(await res.json()).id) throw Error('relay')
}

export function subscribe(link, onStatus, onData) {
  let stopped=false, socket, retry, watchdog, delay=1500
  function connect() {
    if(stopped) return
    onStatus('connecting')
    socket = new WebSocket('wss://ntfy.sh/'+link.inbound+'/ws?since=all')
    const reset = () => {
      clearTimeout(watchdog)
      watchdog=setTimeout(()=>socket.close(), 5*60_000)
    }
    reset()
    socket.onmessage = event => {
      if(stopped || typeof event.data!=='string' || event.data.length>8192) return
      reset()
      let frame
      try { frame=JSON.parse(event.data) } catch { return }
      if(frame.event==='open') { delay=1500; onStatus('listening') }
      if(frame.event==='message' && frame.topic===link.inbound) {
        const msg=link.open(frame.message)
        if(msg) onData(msg)
      }
    }
    socket.onerror=()=>socket.close()
    socket.onclose=()=>{
      clearTimeout(watchdog)
      if(stopped) return
      onStatus('offline')
      retry=setTimeout(connect,delay)
      delay=Math.min(delay*2,120000)
    }
  }
  connect()
  return ()=>{stopped=true; clearTimeout(retry);clearTimeout(watchdog);socket?.close()}
}
