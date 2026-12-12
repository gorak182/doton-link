import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve,basename} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

const tmp=mkdtempSync(join(tmpdir(),'doton-tests-'))
const procs=[]
async function until(check){
  for(let i=0;i<100;i++){const value=await check();if(value)return value;await delay(200)}
  throw Error('Timed out')
}
async function run(name) {
  const env={...process.env,DOTON_DATA:join(tmp,name)}
  const proc=spawn(process.execPath,['app.mjs'],{env,stdio:'inherit',windowsHide:true})
  procs.push(proc)
  const f=join(env.DOTON_DATA,'session.json')
  await until(()=>existsSync(f))
  const {address,token}=JSON.parse(readFileSync(f))
  const call=async(action,options={})=>{
    const r=await fetch(address+'/api',{method:'POST',headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,...options})})
    assert.equal(r.status,200)
    return r.json()
  }
  assert.equal((await fetch(address+'/events')).status,403)
  const cli=(...args)=>JSON.parse(execFileSync(process.execPath,['client.mjs',...args],{env,windowsHide:true}))
  return {call,cli}
}
try {
  const a=await run('a'),b=await run('b')
  const {invitation}=a.cli('invite')
  const offer=b.cli('join',invitation)
  const received=await until(async()=>(await a.call('inbox')).offer)
  assert.equal(offer.code,received.code)
  assert.equal((await a.call('inbox')).peer,null)
  await a.call('pair',received);await b.call('pair',offer)
  for(const p of [a,b])await until(async()=>(await p.call('inbox')).connection==='listening')
  const id=a.cli('ping').id
  await until(async()=>(await a.call('inbox')).messages.some(m=>m.id===id&&m.status==='delivered'))
  await b.call('send',{kind:'note',text:'Hola 🌏'})
  await until(async()=>(await a.call('inbox')).messages.some(m=>m.text==='Hola 🌏'&&!m.out))
  assert.equal(a.cli('inbox').untrustedMessages[0].text,'Hola 🌏')
  assert.equal((await a.call('inbox')).thread,'')
  console.log('PASS · two app processes, invitation CLI, confirmation, ping, receipt, UTF-8 reply')
}finally{
  for(const p of procs)p.kill()
  await delay(350)
  if(dirname(resolve(tmp))===resolve(tmpdir()) && /^doton-tests-[a-zA-Z0-9]{6}$/.test(basename(tmp)))
    rmSync(tmp,{recursive:true,force:true,maxRetries:3})
}
