// 1) Pegá acá la URL de tu implementación de Apps Script (termina en /exec)
const API='https://script.google.com/macros/s/AKfycbwe_uEXksH6LHH1XCT9LlC3JBimDEoX2Ip_J6wlz-A-Hs6AjK1UBFPRLiq7TXNVkud7Zg/exec';

const CANALES=['En persona','Grupo de WhatsApp','Feria'];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let S=ld('d',[]),Q=ld('q',[]),canal=CANALES[0],busy=false,syncError='';
const money=n=>'$'+Math.round(n).toLocaleString('es-AR');
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fdate=f=>f.split('-').reverse().join('/');
const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,10);
const today=()=>new Date().toLocaleDateString('sv-SE');
const nt=t=>{const d=String(t||'').replace(/\D/g,'').replace(/^0+/, '');return d?(d.startsWith('54')?d:'549'+d):''};
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',3000)}

async function call(b){
 const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...b,key:localStorage.getItem('k')||''})});
 return r.json();
}
function showLogin(message=''){
 $('#loginScreen').hidden=false;
 $('#loginKey').value='';
 $('#loginError').textContent=message;
 $('#loginSubmit').disabled=false;
 $('#loginSubmit').textContent='Ingresar';
 setTimeout(()=>$('#loginKey').focus(),0);
}
function askKey(){
 const hadKey=Boolean(localStorage.getItem('k'));
 localStorage.removeItem('k');
 showLogin(hadKey?'La clave no es correcta. Intentá nuevamente.':'');
}
function closeLogin(){
 $('#loginScreen').hidden=true;
 $('#loginError').textContent='';
 $('#loginKey').value='';
}
async function sync(){
 if(busy||API.startsWith('PEGAR'))return;busy=true;status();
 try{
  while(Q.length){
   const op=Q[0],r=await call({action:op.t,...op.d});
   if(r.auth){askKey();return}
    if(r.ok!==true){syncError=r.error||'El servidor no confirmó el guardado';break}
   Q.shift();sv('q',Q);
    syncError='';
      closeLogin();
    if(r.data){S=r.data;sv('d',S)}
  }
  const r=await call({action:'list'});
  if(r.auth){askKey();return}
   if(r.ok){S=r.data;sv('d',S);if(!Q.length)syncError='';closeLogin()}
   else if(!syncError)syncError=r.error||'No se pudo actualizar la lista';
 }catch(e){syncError='No se pudo conectar con el servidor';if(!$('#loginScreen').hidden)$('#loginError').textContent=syncError}
 finally{busy=false;status();render()}
}
function status(){const e=$('#st'),n=Q.length;
 e.style.display=(n||!navigator.onLine)?'block':'none';
 e.textContent=(!navigator.onLine?'Sin conexión · ':'')+(syncError?'Error de sincronización: '+syncError+' · ':'')+(n?n+' pendiente'+(n>1?'s':'')+' de sincronizar':'los datos se guardan en el celular')}

$('#loginForm').onsubmit=async e=>{
 e.preventDefault();
 const key=$('#loginKey').value.trim();
 if(!key)return;
 localStorage.setItem('k',key);
 $('#loginSubmit').disabled=true;
 $('#loginSubmit').textContent='Verificando…';
 $('#loginError').textContent='';
 await sync();
 if(!$('#loginScreen').hidden){$('#loginSubmit').disabled=false;$('#loginSubmit').textContent='Ingresar'}
};

function view(){
 const m=S.map(v=>({...v})),by=Object.fromEntries(m.map(v=>[v.id,v]));
 Q.forEach(o=>{
  if(o.t==='venta'){if(!by[o.d.id]){const v={id:o.d.id,fecha:o.d.fecha,canal:o.d.canal,cliente:o.d.cliente,prendas:+o.d.prendas,total:+o.d.total,pagado:+o.d.pago||0,tel:o.d.tel||'',pend:1};m.push(v);by[v.id]=v}}
   else if(o.t==='pago'&&by[o.d.vid])by[o.d.vid].pagado+=+o.d.monto;
   else if(o.t==='editar'&&by[o.d.id]){by[o.d.id].prendas=+o.d.prendas;by[o.d.id].total=+o.d.total}
 });
 return m;
}
const name=v=>v.cliente||'Cliente de feria';
function render(){
 const D=view();
 const deb=D.filter(v=>v.total-v.pagado>0).sort((a,b)=>a.fecha.localeCompare(b.fecha));
 const active=document.activeElement,typing=active&&active.closest&&active.closest('#deu')&&/^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName);
 if(!typing)$('#deu').innerHTML=deb.length?`<div class="mut" style="margin-bottom:10px">Pendiente total: <b>${money(deb.reduce((s,v)=>s+v.total-v.pagado,0))}</b></div>`+deb.map(v=>{const s=v.total-v.pagado;return `<details class="card debt-item"><summary class="row"><span><b>${esc(name(v))}${v.pend?' ⏳':''}</b><span class="mut"> · Pagó ${money(v.pagado)}</span></span><span class="debe">Debe ${money(s)}</span></summary><div class="debt-details">
 <div class="mut">${v.prendas} prendas · ${fdate(v.fecha)} · ${esc(v.canal)} · total ${money(v.total)}</div>
 <div class="acts"><button class="btn s" data-pay="${v.id}">Registrar pago</button><button class="btn s g" data-edit="${v.id}">Editar</button></div>
 <div class="pay" id="p-${v.id}"><input type="number" inputmode="numeric" value="${s}" max="${s}"><button class="btn s" data-ok="${v.id}">Guardar</button></div>
 <div class="edit-panel" id="e-${v.id}"><label>Cantidad de prendas<input type="number" min="1" step="1" inputmode="numeric" id="e-pre-${v.id}" value="${v.prendas}"></label><label>Total ($)<input type="number" min="1" step="1" inputmode="numeric" id="e-tot-${v.id}" value="${v.total}"></label><div class="acts"><button class="btn s" data-save-edit="${v.id}">Guardar cambios</button><button class="btn s g" data-cancel-edit="${v.id}">Cancelar</button></div></div></div></details>`}).join(''):'<div class="card mut">No hay deudas pendientes 🎉</div>';
 const fc=$('#fc'),cur=fc.value;fc.innerHTML='<option value="">Todos los canales</option>'+CANALES.map(c=>`<option>${c}</option>`).join('');fc.value=cur;
 const mes=today().slice(0,7);
 const L=D.filter(v=>(!fc.value||v.canal===fc.value)&&($('#fm').value!=='mes'||v.fecha.startsWith(mes))).sort((a,b)=>b.fecha.localeCompare(a.fecha));
 const T=L.reduce((a,v)=>({t:a.t+v.total,p:a.p+v.pagado,r:a.r+(Number(v.prendas)||0)}),{t:0,p:0,r:0});
 $('#sum').innerHTML=`<div><span class="mut">Prendas vendidas</span><b>${T.r}</b></div><div><span class="mut">Vendido</span><b>${money(T.t)}</b></div><div><span class="mut">Cobrado</span><b class="ok">${money(T.p)}</b></div><div><span class="mut">Falta</span><b class="debe">${money(T.t-T.p)}</b></div>`;
 $('#his').innerHTML=L.map(v=>{const s=v.total-v.pagado;return `<details class="card history-item"><summary><b>${esc(name(v))}${v.pend?' ⏳':''}</b><span class="history-values"><strong class="history-total">${money(v.total)}</strong><span class="history-status ${s>0?'debe':'ok'}">${s>0?'Debe '+money(s):'Pagado'}</span></span></summary><div class="history-details mut">${fdate(v.fecha)} · ${esc(v.canal)}<br>${v.prendas} prendas · Pagó ${money(v.pagado)}</div></details>`}).join('')||'<div class="card mut">Sin ventas</div>';
}
function prev(){const t=+$('#tot').value||0,p=+$('#pag').value||0;$('#prev').innerHTML=t?(t-p>0?`Queda debiendo <span class="debe">${money(t-p)}</span>`:'<span class="ok">Pagado completo</span>'):''}
function setCanal(c){canal=c;$$('#canal button').forEach(b=>b.classList.toggle('on',b.dataset.c===c));$('#wCli').style.display=$('#wPag').style.display=c==='Feria'?'none':'block'}
$('#canal').innerHTML=CANALES.map(c=>`<button data-c="${c}">${c==='Grupo de WhatsApp'?'Grupo WhatsApp':c}</button>`).join('');
$('#canal').onclick=e=>{if(e.target.dataset.c)setCanal(e.target.dataset.c)};setCanal(canal);
$('#tot').oninput=$('#pag').oninput=prev;$('#todo').onclick=()=>{$('#pag').value=$('#tot').value;prev()};
$('#save').onclick=()=>{
 const f=canal==='Feria',cli=$('#cli').value.trim(),pre=+$('#pre').value,tot=+$('#tot').value,pag=f?tot:(+$('#pag').value||0),tel=f?'':nt($('#tel').value);
 if(!f&&!cli)return toast('Falta el nombre del cliente');
 if(!(pre>0)||!(tot>0))return toast('Revisá cantidad y total');
 if(pag<0||pag>tot)return toast('El pago no puede superar el total');
 if(!f&&$('#tel').value&&tel.length<12)return toast('Revisá el WhatsApp');
 Q.push({t:'venta',d:{id:uid(),fecha:today(),canal,cliente:cli,prendas:pre,total:tot,pago:pag,tel}});sv('q',Q);
 ['#cli','#tel','#pre','#tot','#pag'].forEach(s=>$(s).value='');prev();toast('Venta guardada ✓');render();status();sync();
};
$('#deu').onclick=e=>{const d=e.target.dataset;
 if(d.pay)$('#p-'+d.pay).classList.toggle('open');
 if(d.edit)$('#e-'+d.edit).classList.toggle('open');
 if(d.cancelEdit)$('#e-'+d.cancelEdit).classList.remove('open');
 if(d.saveEdit){const v=view().find(x=>x.id===d.saveEdit),prendas=+$('#e-pre-'+d.saveEdit).value,total=+$('#e-tot-'+d.saveEdit).value;
    if(!(prendas>0)||!(total>0))return toast('Revisá cantidad y total');
    if(total<v.pagado)return toast('El total no puede ser menor a lo ya pagado');
    Q.push({t:'editar',d:{id:d.saveEdit,prendas,total}});sv('q',Q);toast('Venta actualizada ✓');status();sync()}
 if(d.ok){const m=+$('#p-'+d.ok+' input').value;if(!(m>0))return toast('Monto inválido');
  Q.push({t:'pago',d:{vid:d.ok,monto:m,pid:uid(),fecha:today()}});sv('q',Q);toast('Pago registrado ✓');render();status();sync()}
 if(d.wa){const v=view().find(x=>x.id===d.wa);open('https://wa.me/'+v.tel+'?text='+encodeURIComponent(`Hola ${v.cliente}! Te recuerdo que quedó pendiente ${money(v.total-v.pagado)} de tu compra del ${fdate(v.fecha)}. ¡Gracias!`))}};
$('#fc').onchange=$('#fm').onchange=render;
const menu=$('#mainMenu'),menuToggle=$('#menuToggle');
function closeMenu(){menu.classList.remove('open');menuToggle.setAttribute('aria-expanded','false')}
menuToggle.onclick=()=>{const open=menu.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open))};
$('#syncNow').onclick=()=>{closeMenu();sync()};
$('#logout').onclick=()=>{
 closeMenu();
 if(busy)return toast('Esperá a que termine la sincronización para cerrar sesión');
 localStorage.removeItem('k');
 localStorage.removeItem('d');
 S=[];
 syncError='';
 showLogin(Q.length?`Sesión cerrada. Hay ${Q.length} operación${Q.length===1?'':'es'} pendiente${Q.length===1?'':'s'} de sincronizar.`:'Sesión cerrada.');
};
document.addEventListener('click',e=>{if(!e.target.closest('.topbar'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.classList.toggle('on',x===b));['nueva','deu','his'].forEach(t=>$('#v-'+t).hidden=t!==b.dataset.t);$('#pageTitle').textContent={nueva:'Nueva venta',deu:'Quién me debe',his:'Historial'}[b.dataset.t]});
addEventListener('online',()=>{status();sync()});addEventListener('offline',status);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{if(Q.length)sync()},30000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
render();status();sync();
