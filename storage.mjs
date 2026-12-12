import {existsSync, readFileSync, writeFileSync, mkdirSync, renameSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {identity,newKey} from './link.mjs'

export const dir=process.env.DOTON_DATA || (process.platform==='win32'
  ? join(process.env.LOCALAPPDATA,'DotonLink') : join(homedir(),'.doton-link'))
export const pathFor = name=>join(dir,name)
export function write(name,data) {
  const tmp=pathFor(randomUUID()+'.tmp')
  writeFileSync(tmp,JSON.stringify(data),{flag:'wx',mode:0o600})
  renameSync(tmp,pathFor(name))
}
export function read(name) {return JSON.parse(readFileSync(pathFor(name),'utf8'))}

function protect(bytes,wrap) {
  if(process.platform!=='win32') return bytes
  const method=wrap?'Protect':'Unprotect'
  const code="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;"+
    "$data=[Convert]::FromBase64String([Console]::ReadLine());"+
    "[Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::"+
    method+"($data,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))"
  const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const r=spawnSync(exe,['-NoProfile','-NonInteractive','-Command',code],
    {input:bytes.toString('base64')+'\n',timeout:15000,windowsHide:true})
  if(r.status!==0 || !r.stdout.length) throw Error('Windows DPAPI unavailable')
  return Buffer.from(r.stdout.toString(),'base64')
}
export function load() {
  mkdirSync(dir,{recursive:true,mode:0o700})
  const key=pathFor('device.key')
  if(!existsSync(key)){
    if(existsSync(pathFor('state.json'))) throw Error('Missing device.key')
    writeFileSync(key,protect(newKey(),true),{mode:0o600,flag:'wx'})
  }
  const me=identity(protect(readFileSync(key),false))
  const state=existsSync(pathFor('state.json')) ? read('state.json') :
    {card:me.card,peer:null,thread:'',seen:[],wakes:[],history:[]}
  if(state.card!==me.card) throw Error('Invalid device identity')
  return {me,state}
}
