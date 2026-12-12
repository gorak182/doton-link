import {mkdirSync,cpSync,existsSync,readFileSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'

if(process.platform!=='win32')throw Error('Use npm start on this platform')
const source=dirname(fileURLToPath(import.meta.url))
const dest=join(process.env.LOCALAPPDATA,'Programs','DotonLink')
if(resolve(source).toLowerCase()===resolve(dest).toLowerCase())throw Error('Run the installer from a fresh release folder')
const files=['app.mjs','client.mjs','storage.mjs','link.mjs','Start.cmd','runtime','node_modules','web','LICENSE','README.md','LEEME.md','package.json','package-lock.json']
files.push('PROMPTS.md','docs')
if(!files.every(f=>existsSync(join(source,f))))throw Error('Incomplete release')
if(existsSync(dest) && (!existsSync(join(dest,'package.json')) ||
    JSON.parse(readFileSync(join(dest,'package.json'),'utf8')).name!=='doton-link'))throw Error('Unrecognized installation folder')
mkdirSync(dest,{recursive:true})
for(const f of files)cpSync(join(source,f),join(dest,f),{recursive:true})
const script=[
  "$ErrorActionPreference='Stop'",
  "$programs=[Environment]::GetFolderPath('Programs')",
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $programs 'Doton Link.lnk'))",
  "$s.TargetPath=Join-Path $env:DOTON_INSTALL 'runtime\\node.exe'",
  "$s.Arguments='app.mjs --open'",
  "$s.WorkingDirectory=$env:DOTON_INSTALL",
  "$s.Save()"
].join(';')
execFileSync(join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),
  ['-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,DOTON_INSTALL:dest},windowsHide:true})
