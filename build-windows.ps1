param([Parameter(Mandatory=$true)][string]$Runtime,[Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
$Runtime=(Resolve-Path -LiteralPath $Runtime).Path
$sig=Get-AuthenticodeSignature (Join-Path $Runtime 'node.exe')
if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notlike '*OpenJS Foundation*'){throw 'Check the official Node.js runtime'}
if(!(Test-Path -LiteralPath (Join-Path $Runtime 'LICENSE'))){throw 'Node.js license missing'}
if(Test-Path -LiteralPath $Output){throw 'Choose a new output directory'}
$stage=Join-Path $Output 'Doton-Link'
New-Item $stage -ItemType Directory | Out-Null
$allow=@('app.mjs','client.mjs','link.mjs','storage.mjs','web/index.html','web/style.css','web/ui.js','Install.cmd','Start.cmd','install.mjs','package.json','package-lock.json','LEEME.md','README.md','LICENSE','docs/preview.svg','node_modules/uqr/package.json','node_modules/uqr/LICENSE','node_modules/uqr/dist/index.mjs','node_modules/jsqr/LICENSE','node_modules/jsqr/dist/jsQR.js')
$allow+='PROMPTS.md'
foreach($file in $allow){
  $to=Join-Path $stage $file
  New-Item (Split-Path $to) -ItemType Directory -Force | Out-Null
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $to
}
New-Item (Join-Path $stage 'runtime') -ItemType Directory | Out-Null
foreach($file in 'node.exe','LICENSE'){
 Copy-Item -LiteralPath (Join-Path $Runtime $file) -Destination (Join-Path $stage 'runtime')
}
$zip=Join-Path $Output 'Doton-Link-Windows-x64.zip'
tar.exe -a -cf $zip -C $Output Doton-Link
if($LASTEXITCODE){throw 'Packaging failed'}
Get-FileHash -LiteralPath $zip
