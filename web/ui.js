const $=id=>document.getElementById(id)
const words={
 invite:['Create invitation','Crear invitación'],hint:['Quick setup · Share one invitation instead of two cards. Valid for 10 minutes.','Vía rápida · Comparte una invitación en lugar de dos tarjetas. Válida durante 10 minutos.'],
 start:['Pairing','Vinculación'],title:['Connect your two PCs','Conecta tus dos ordenadores'],
 sub:['Open Dotón Link on both computers. Exchange the two public cards, then compare the codes.','Abre Dotón Link en ambos equipos. Intercambia las tarjetas públicas y compara los códigos.'],
 yours:['Your card','Tu tarjeta'],share:['Send this public card to your other PC over a trusted channel. Your private key stays here.','Envía esta tarjeta pública al otro PC por un canal de confianza. Tu clave privada se queda aquí.'],
 public:['Public ID','ID público'],copy:['Copy','Copiar'],copied:['Copied','Copiado'],download:['Save QR','Guardar QR'],
 theirs:['Other computer','Otro ordenador'],import:['Load its QR image or paste its public ID. Complete this step on both computers.','Carga la imagen de su QR o pega su ID público. Completa este paso en los dos equipos.'],
 peer:['Public ID or invitation','ID público o invitación'],upload:['Load QR','Cargar QR'],preview:['Compare codes','Comparar códigos'],
 match:['Read this code on both screens. Only pair if every group matches.','Lee este código en ambas pantallas. Vincula solo si coinciden todos los grupos.'],
 confirm:['Codes match · Pair','Coinciden · Vincular'],channel:['Encrypted channel','Canal cifrado'],inbox:['Shared inbox','Bandeja compartida'],
 note:['Note','Aviso'],ask:['Question','Pregunta'],reply:['Reply','Respuesta'],ping:['Connection test','Prueba de conexión'],
 send:['Send','Enviar'],devices:['Devices','Dispositivos'],here:['This PC','Este PC'],there:['Other PC','Otro PC'],
 pingInfo:['A receipt confirms the other PC received your test. It won’t wake Codex.','El acuse confirma que el otro PC recibió la prueba. No se activa Codex.'],
 test:['Send a test','Enviar prueba'],explain:['Optional. Only incoming questions request a turn. Codex may use tokens. Limit of four turns per hour, one per minute.','Opcional. Solo las preguntas recibidas solicitan un turno. Codex puede usar tokens. Máximo cuatro turnos por hora y uno por minuto.'],
 configure:['Set up Codex','Configurar Codex'],id:['Local Codex thread UUID','UUID del chat local de Codex'],enable:['Enable','Activar'],disable:['Disable','Desactivar'],
 forget:['Unpair this computer','Desvincular este equipo'],sure:['Remove the pairing and local history? The other computer keeps its own copy.','¿Quitar el vínculo y el historial local? El otro equipo conserva su copia.'],
 footer:['Encrypted messages via ntfy.sh · The relay sees connection metadata.','Mensajes cifrados por ntfy.sh · El servicio ve los metadatos de conexión.'],
 unpaired:['Unpaired','Sin vínculo'],connecting:['Connecting','Conectando'],offline:['Reconnecting','Reconectando'],listening:['Listening','En escucha'],
 local:['Dashboard disconnected. Reopen Dotón Link.','Panel desconectado. Vuelve a abrir Dotón Link.'],
 bad:['Check the public ID or QR image from your other PC.','Comprueba el ID público o la imagen QR del otro PC.'],
 invalid:['Check your input and try again.','Revisa los datos e inténtalo de nuevo.'],
 empty:['Once both PCs are paired, send a test.','Cuando ambos estén vinculados, envía una prueba.'],
 type:['Write a message…','Escribe un mensaje…'],on:['On','Activo'],off:['Off','Inactivo'],sending:['Sending','Enviando'],
 sent:['At relay','En el servicio'],failed:['Send failed','No enviado'],delivered:['Delivered','Entregado'],ackFailed:['Receipt failed','Acuse fallido'],
 limited:['Wake limit','Límite de turnos'],queued:['Queued','En cola'],check:['Check Codex','Revisa Codex'],error:['Could not queue','Error de cola'],wake:['Wake requested','Turno solicitado']
}
const token=location.hash.slice(1)||sessionStorage.token
history.replaceState(null,'','/')
if(token)sessionStorage.token=token
const auth={Authorization:'Bearer '+token}
let lang=Number(localStorage.language??(navigator.language.startsWith('es')?1:0))
let current,preview
const tr=k=>words[k]?.[lang]??k
function notice(key){
 $('error').hidden=!key
 $('error').textContent=key?tr(key):''
}
async function call(action,params={}){
 const res=await fetch('/api',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({action,...params})})
 if(!res.ok)throw Error('invalid')
 return res.json()
}
function handler(id,fn,err='invalid'){
 $(id).onclick=async()=>{
  $(id).disabled=true
  notice()
  try{await fn()}catch{notice(err)}finally{$(id).disabled=false}
 }
}
function language(){
 document.documentElement.lang=lang?'es':'en'
 $('lang').textContent=lang?'EN':'ES'
 document.querySelectorAll('[data-i]').forEach(e=>e.textContent=tr(e.dataset.i))
 $('message').placeholder=tr('type')
 if(current)render(current)
}
function render(data){
 const configure=!current||current.thread!==data.thread
 current=data
 $('setup').hidden=!!data.peer
 $('paired').hidden=!data.peer
 $('status').textContent=tr(data.connection)
 $('status').classList.toggle('on',data.connection==='listening')
 $('public').textContent=data.card
 $('ticket').textContent=data.invitation||''
 $('ticket').hidden=$('copyTicket').hidden=!data.invitation
 $('hint').hidden=!!data.invitation
 if(data.offer){
  preview=data.offer
  $('card').value=preview.card
  $('digest').textContent=preview.code
  $('confirm').hidden=false
 }else{
  preview=null
  $('confirm').hidden=true
 }
 if(!data.peer)return
 $('fingerprint').textContent=data.code||''
 if(configure)$('thread').value=data.thread
 $('mode').textContent=tr(data.thread?'on':'off')
 $('mode').classList.toggle('on',!!data.thread)
 const events=$('events'),bottom=events.scrollHeight-events.scrollTop-events.clientHeight<50
 events.replaceChildren()
 if(!data.messages.length){
  const empty=document.createElement('p');empty.textContent=tr('empty');events.append(empty)
 }
 for(const m of data.messages){
  const bubble=document.createElement('div')
  bubble.className=m.out?'msg out':'msg'
  const meta=document.createElement('div');meta.className='meta'
  const flag=m.status||(m.wake!=='quiet'?m.wake:null)
  const time=new Date(m.received||m.time).toLocaleTimeString(lang?'es':'en',{hour:'2-digit',minute:'2-digit'})
  meta.textContent=[tr(m.out?'here':'there'),tr(m.kind),time,flag&&tr(flag)].filter(Boolean).join(' · ')
  const content=document.createElement('div');content.textContent=m.kind==='ping'?'↔':m.text
  bubble.append(meta,content);events.append(bubble)
 }
 if(bottom)events.scrollTop=events.scrollHeight
}
handler('lang',()=>{lang=1-lang;localStorage.language=lang;language()})
handler('invite',()=>call('invite'))
handler('copyTicket',async()=>{await navigator.clipboard.writeText(current.invitation);$('copyTicket').textContent=tr('copied');setTimeout(()=>$('copyTicket').textContent=tr('copy'),1800)})
handler('copy',async()=>{await navigator.clipboard.writeText(current.card);$('copy').textContent=tr('copied');setTimeout(()=>$('copy').textContent=tr('copy'),1800)})
handler('upload',()=>$('file').click())
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return
 const url=URL.createObjectURL(file)
 try{
  if(file.size>5000000)throw Error()
  const img=new Image()
  img.src=url;await img.decode()
  const scale=Math.min(5,1500/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=img.naturalWidth*scale;canvas.height=img.naturalHeight*scale
  const ctx=canvas.getContext('2d')
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  const id=jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)?.data
  if(!/^doton1\.[\w-]{43}$/.test(id))throw Error()
  $('card').value=id;await compare()
 }catch{notice('bad')}finally{URL.revokeObjectURL(url);$('file').value=''}
}
$('card').oninput=()=>{$('confirm').hidden=true;preview=null}
async function compare(){
 $('card').oninput()
 const card=$('card').value.trim()
 if(card.startsWith('join1.'))await call('join',{invitation:card})
 else await call('preview',{card})
 notice()
}
handler('preview',compare,'bad')
handler('pair',async()=>{if(preview){await call('pair',preview);$('card').value='';$('card').oninput()}})
handler('ping',()=>call('send',{kind:'ping',text:''}))
handler('enable',()=>{const thread=$('thread').value.trim();if(!thread)throw Error();return call('codex',{thread})})
handler('disable',()=>call('codex',{thread:''}))
handler('forget',()=>{if(confirm(tr('sure')))return call('forget',{peer:current.peer})})
$('message').oninput=()=>{$('count').textContent=new TextEncoder().encode($('message').value).length+'/1200 B'}
$('send').onsubmit=async e=>{
 e.preventDefault();notice()
 const input=$('message'),btn=$('send').querySelector('button')
 if(btn.disabled||!input.value.trim())return
 input.disabled=btn.disabled=true
 try{
  const result=await call('send',{kind:$('kind').value,text:input.value.trim()})
  if(result.status!=='failed'){input.value='';$('kind').value='note';input.oninput()}
 }catch{notice('invalid')}finally{input.disabled=btn.disabled=false;input.focus()}
}
async function start(){
 language();$('message').oninput()
 const qr=await fetch('/card.svg',{headers:auth})
 if(!qr.ok)throw Error()
 $('image').src=$('download').href=URL.createObjectURL(await qr.blob())
 const res=await fetch('/events',{headers:auth})
 if(!res.ok)throw Error()
 let tail=''
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 while(true){
  const {done,value}=await reader.read()
  if(done)throw Error()
  const rows=(tail+value).split('\n')
  tail=rows.pop()
  for(const row of rows)render(JSON.parse(row))
 }
}
start().catch(()=>{notice('local');$('status').textContent=tr('offline');$('status').classList.remove('on')})
