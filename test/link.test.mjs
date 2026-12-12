import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {encode} from 'uqr'
import jsQR from 'jsqr'
import {newKey,identity,packet,pair,receive} from '../link.mjs'

const device=()=>identity(newKey())
const a=device(), b=device(), c=device()
const left=pair(a,b.card), right=pair(b,a.card)
const empty=()=>({seen:[],wakes:[]})

test('both sides display the same code and use opposite routes',()=>{
  assert.equal(left.fingerprint,right.fingerprint)
  assert.equal(left.inbound,right.outbound)
  assert.notEqual(left.inbound,left.outbound)
  assert.notEqual(left.fingerprint,pair(a,c.card).fingerprint)
})
test('reject self, corrupted cards, links and low-order keys',()=>{
  for(const bad of [a.card,b.card+'x','https://invalid.example','doton1.'+'A'.repeat(43),null]){
    assert.throws(()=>pair(a,bad))
  }
})
test('camera image recovers the public card without a network request',()=>{
  const qr=encode(a.card,{border:4}),n=qr.size*6, image=new Uint8ClampedArray(n*n*4)
  for(let i=0;i<n*n;i++){
    const dark=qr.data[Math.floor(i/n/6)][Math.floor(i%n/6)]
    image.fill(dark?0:255,i*4,i*4+3);image[i*4+3]=255
  }
  assert.equal(jsQR(image,n,n).data,a.card)
})
test('tampering, reflection and a third key are rejected',()=>{
  const item=packet('note','Buenas noches 🌙')
  const sealed=left.seal(item)
  assert.notEqual(sealed,left.seal(item))
  assert.deepEqual(right.open(sealed),item)
  assert.equal(left.open(sealed),undefined)
  assert.equal(pair(c,a.card).open(sealed),undefined)
  const bytes=Buffer.from(sealed,'base64url')
  bytes[21]^=1
  assert.equal(right.open(bytes.toString('base64url')),undefined)
})
test('reject expired or future packets and invalid data',()=>{
  const msg=packet('ask','Ready?')
  assert.equal(right.open(left.seal(msg),msg.time+86400001),undefined)
  assert.equal(right.open(left.seal(msg),msg.time-120001),undefined)
  assert.equal(right.open(left.seal({...msg,kind:'exec'})),undefined)
  assert.throws(()=>packet('note','ü'.repeat(601)))
  assert.throws(()=>packet('ack','not-a-uuid'))
  assert.throws(()=>packet('note','\u001b[0m'))
})
test('notes, replies, pings and receipts stay quiet, even with Codex enabled',()=>{
  for(const m of [packet('note','ok'),packet('reply','yes'),packet('ping',''),packet('ack',randomUUID())]){
    assert.equal(receive(empty(),m,true),'quiet')
  }
  assert.equal(receive(empty(),packet('ask','hello'),false),'quiet')
})
test('replays after a restart do not wake twice',()=>{
  const s=empty(),m=packet('ask','hello')
  assert.equal(receive(s,m,true),'wake')
  assert.equal(receive(JSON.parse(JSON.stringify(s)),m,true),'skip')
})
test('wake budget allows one per minute and four per rolling hour',()=>{
  const s=empty()
  const run=t=>receive(s,packet('ask','q'),true,t)
  assert.deepEqual([0,5,60000,120000,180000,240000,3600001].map(run),['wake','limited','wake','wake','wake','limited','wake'])
})
