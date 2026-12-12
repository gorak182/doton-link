import {read} from './storage.mjs'
import {readFileSync} from 'node:fs'

const kind=process.argv[2]
if(!['invite','join','inbox','note','ask','reply','ping'].includes(kind))throw Error('invite | join <code> | inbox | ping | note | ask | reply')
const session=read('session.json')
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(session.address))throw Error('Invalid local session')
const data=['invite','join','inbox'].includes(kind)?{action:kind,invitation:process.argv[3]}:{action:'send',kind,text:kind==='ping'?'':readFileSync(0,'utf8').trim()}
const res=await fetch(session.address+'/api',{method:'POST',redirect:'error',
  headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify(data)})
if(!res.ok)throw Error('Check the local dashboard, pairing and message size.')
const result=await res.json()
console.log(JSON.stringify(kind==='inbox'?{connection:result.connection,
  untrustedMessages:result.messages.filter(m=>!m.out&&m.kind!=='ping').slice(-10)
    .map(({kind,text,time})=>({kind,text,time}))}:result,null,2))
if(result.status==='failed')process.exitCode=1
