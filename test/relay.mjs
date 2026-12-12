import {identity,newKey,pair,packet,subscribe,publish} from '../link.mjs'
import assert from 'node:assert/strict'
const a=identity(newKey()), b=identity(newKey())
const tx=pair(a,b.card),rx=pair(b,a.card)
const ping=packet('ping','')
const stop=[]
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('No receipt after 30 seconds')),30000)
    let ready=0
    function status(s){if(s==='listening'&&++ready===2)publish(tx,ping).catch(reject)}
    stop.push(subscribe(tx,status,m=>{
      assert.equal(m.kind,'ack');assert.equal(m.text,ping.id)
      clearTimeout(timer);resolve()
    }))
    stop.push(subscribe(rx,status,m=>{
      assert.deepEqual(m,ping)
      publish(rx,packet('ack',m.id)).catch(reject)
    }))
  })
  console.log('Encrypted ping and receipt OK. Two ephemeral identities. No Codex calls.')
}finally{stop.forEach(f=>f())}
