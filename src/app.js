const CFG=window.__CFG;
const SB=supabase.createClient(CFG.url,CFG.key);
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fd=d=>d?new Date(d).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):'';
const ldt=d=>d?new Date(new Date(d)-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
const S={admin:false,curso:null,cursos:[],tab:'ranking',edit:null,ch:null};
const toast=m=>{const e=document.createElement('div');e.textContent=m;$('#toast').append(e);setTimeout(()=>e.remove(),6000)};
const theme=c=>{document.documentElement.style.setProperty('--c',c?.color||'#6366f1');document.documentElement.style.setProperty('--c2',c?.color2||'#ec4899')};

async function boot(){
 const{data:{session}}=await SB.auth.getSession();
 if(!session)return login();
 const uid=session.user.id;
 S.admin=!!(await SB.from('coordinadores').select('user_id').eq('user_id',uid)).data?.length;
 const cc=(await SB.from('cuentas_curso').select('curso_id').eq('user_id',uid)).data?.[0];
 S.cursos=(await SB.from('ranking').select('*').order('puntos',{ascending:false})).data||[];
 if(!S.admin){S.curso=S.cursos.find(c=>c.id===cc?.curso_id);if(!S.curso){await SB.auth.signOut();return login('Tu cuenta no tiene un curso asignado.')}theme(S.curso)}
 else theme(null);
 S.ch?.unsubscribe();
 S.ch=SB.channel('n').on('postgres_changes',{event:'INSERT',schema:'public',table:'notificaciones'},p=>{toast(p.new.mensaje);S.admin?adminView():studentView()}).subscribe();
 S.admin?adminView():studentView();
}
function login(err=''){
 theme(null);let sel=1,adm=false;
 const draw=()=>{app.innerHTML=`<div class="login"><div><h1 style="font-size:40px">ESTUDIANTINA<br>2026</h1><p class="mu">Competí, sumá puntos y hacé que tu curso llegue a lo más alto.</p>
 <form id="f">${adm?`<input name="e" type="email" placeholder="Email de coordinador" required>`:`<div class="cs">${[1,2,3,4,5,6].map(n=>`<button type="button" data-n="${n}" class="${n==sel?'on':''}">${n}.º año</button>`).join('')}</div>`}
 <input name="p" type="password" placeholder="Contraseña" required><button>INGRESAR</button><p id="er" style="color:#ff8a9b;margin:0">${esc(err)}</p></form>
 <button class="g" id="sw">${adm?'Soy estudiante':'Soy coordinador'}</button></div></div>`;
  app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{sel=+b.dataset.n;draw()});
  $('#sw').onclick=()=>{adm=!adm;err='';draw()};
  $('#f').onsubmit=async e=>{e.preventDefault();const f=e.target;
   const{error}=await SB.auth.signInWithPassword({email:adm?f.e.value:`curso${sel}@estudiantina.app`,password:f.p.value});
   if(error){err='Datos incorrectos.';draw()}else boot()}};
 draw();
}
const out=()=>`<button class="g so">Cerrar sesión</button>`;

async function studentView(){
 S.cursos=(await SB.from('ranking').select('*').order('puntos',{ascending:false})).data||[];
 const id=S.curso.id,c=S.curso=S.cursos.find(x=>x.id==id),pos=S.cursos.findIndex(x=>x.id==id)+1;
 const[n,j,a,no]=await Promise.all([
  SB.from('noticias').select('*').or(`curso_id.is.null,curso_id.eq.${id}`).order('destacada',{ascending:false}).order('created_at',{ascending:false}).limit(10),
  SB.from('juegos').select('*').eq('habilitado',true).contains('cursos',[id]).order('inicio'),
  SB.from('actividades').select('*').contains('cursos',[id]).order('inicio'),
  SB.from('notificaciones').select('*').order('created_at',{ascending:false}).limit(4)]);
 const now=new Date().toISOString(),up=(a.data||[]).filter(x=>x.inicio>now),past=(a.data||[]).filter(x=>x.resultado);
 app.innerHTML=`<div class="hero"><div class="wrap" style="padding:0"><div style="display:flex;justify-content:space-between;gap:8px"><div><p style="margin:0">${esc(c.ciudad||'')}</p><h1 style="font-size:40px">${esc(c.nombre)}</h1><p>${esc(c.lema||'')}</p></div>${out()}</div></div></div>
 <div class="wrap"><div class="grid"><div class="card"><div class="mu">Puntaje actual</div><div class="big">${c.puntos}</div></div><div class="card"><div class="mu">Posición</div><div class="big">${pos}.º</div></div>
 <div class="card"><div class="mu">Últimas novedades</div>${(no.data||[]).map(x=>`<div class="row"><span>${esc(x.mensaje)}</span></div>`).join('')||'<p class="mu">Todavía no hay novedades.</p>'}</div></div>
 <h2>Ranking general</h2>${rankHtml()}
 <h2>Noticias</h2><div class="grid">${(n.data||[]).map(x=>`<div class="card">${x.destacada?'<span class="star">★ Destacada</span>':''}${x.imagen?`<img class="n" src="${esc(x.imagen)}" alt="">`:''}<h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p><span class="mu">${fd(x.created_at)}</span></div>`).join('')||'<p class="mu">Sin noticias por ahora.</p>'}</div>
 <h2>Juegos habilitados</h2><div class="grid">${(j.data||[]).map(x=>`<div class="card"><h3>${esc(x.titulo)}</h3><p>${esc(x.descripcion)}</p><span class="mu">${fd(x.inicio)} → ${fd(x.fin)}</span>${x.resultado?`<p><b>Resultado:</b> ${esc(x.resultado)}</p>`:''}</div>`).join('')||'<p class="mu">No hay juegos habilitados.</p>'}</div>
 <h2>Actividades</h2><div class="grid">${(a.data||[]).map(x=>`<div class="card"><h3>${esc(x.titulo)}</h3><p>${esc(x.consigna)}</p><p class="mu">${esc(x.reglas||'')}</p><span class="mu">${fd(x.inicio)}</span></div>`).join('')||'<p class="mu">Sin actividades.</p>'}</div>
 <h2>Próximos eventos</h2>${up.map(x=>`<div class="row"><span>${esc(x.titulo)}</span><span class="mu">${fd(x.inicio)}</span></div>`).join('')||'<p class="mu">Nada programado.</p>'}
 <h2>Resultados anteriores</h2>${past.map(x=>`<div class="card"><h3>${esc(x.titulo)}</h3><p>${esc(x.resultado)}</p></div>`).join('')||'<p class="mu">Aún no hay resultados.</p>'}</div>`;
}
function rankHtml(){
 const r=S.cursos,h=[150,190,120],o=[1,0,2];
 return `<div class="pod">${o.map(i=>r[i]?`<div style="height:${h[i]}px;background:linear-gradient(${r[i].color},${r[i].color2})">${['🥇','🥈','🥉'][i]}<br>${esc(r[i].nombre)}<br>${r[i].puntos}</div>`:'').join('')}</div>`+
 r.map((x,i)=>`<div class="row"><span class="dot" style="background:${x.color}"></span><b>${i+1}.º</b><span style="flex:1">${esc(x.nombre)} <span class="mu">${esc(x.ciudad||'')}</span></span><b>${x.puntos} pts</b></div>`).join('');
}

/* ---------- ADMIN ---------- */
const CO=(n='curso_id',all=1)=>`<select name="${n}">${all?'<option value="">Todos los cursos</option>':''}${S.cursos.slice().sort((a,b)=>a.id-b.id).map(c=>`<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select>`;
const ENT={
 noticias:[['titulo','Título','text'],['texto','Texto','area'],['imagen','Imagen','img'],['curso_id','Para','curso'],['destacada','Destacar','chk']],
 juegos:[['titulo','Título','text'],['descripcion','Desafío','area'],['habilitado','Habilitado','chk'],['cursos','Cursos que participan','cursos'],['inicio','Inicio','dt'],['fin','Fin','dt'],['resultado','Ganadores / resultados','area']],
 actividades:[['titulo','Título','text'],['consigna','Consigna','area'],['reglas','Reglas','area'],['cursos','Cursos participantes','cursos'],['inicio','Fecha y hora','dt'],['resultado','Resultados','area']]};
const TABS={ranking:'Ranking',puntos:'Puntajes',noticias:'Noticias',juegos:'Juegos',actividades:'Actividades',cursos:'Cursos',auditoria:'Historial'};
async function adminView(){
 S.cursos=(await SB.from('ranking').select('*').order('puntos',{ascending:false})).data||[];
 const t=S.tab;let body='';
 if(t=='ranking')body=rankHtml();
 else if(t=='puntos')body=await puntosV();
 else if(t=='cursos')body=cursosV();
 else if(t=='auditoria')body=await audV();
 else body=await entV(t);
 app.innerHTML=`<div class="hero"><div class="wrap" style="padding:0;display:flex;justify-content:space-between;align-items:center"><h1>Panel de coordinadores</h1>${out()}</div></div>
 <div class="tabs">${Object.entries(TABS).map(([k,v])=>`<button class="${k==t?'on':''}" data-t="${k}">${v}</button>`).join('')}</div><div class="wrap">${body}</div>`;
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;S.edit=null;adminView()});
 bind();
}
async function puntosV(){
 const h=(await SB.from('puntos').select('*').order('created_at',{ascending:false}).limit(40)).data||[];
 return `<div class="card"><h3>Sumar o restar puntos</h3><form data-f="puntos"><label>Curso${CO('curso_id',0)}</label><label>Puntos (usá signo − para restar)<input name="delta" type="number" required></label><label>Motivo<input name="motivo" required></label><button>Guardar</button></form></div>
 <h3>Posiciones</h3>${rankHtml()}<h3>Historial</h3>${h.map(x=>`<div class="row"><span>${esc(S.cursos.find(c=>c.id==x.curso_id)?.nombre)} · ${esc(x.motivo)}</span><b style="color:${x.delta<0?'#ff8a9b':'#7dffb0'}">${x.delta>0?'+':''}${x.delta}</b></div>`).join('')}`;
}
function cursosV(){return `<p class="mu">Para cambiar contraseñas de cursos, usá Authentication → Users en Supabase (ver README).</p><div class="grid">${S.cursos.slice().sort((a,b)=>a.id-b.id).map(c=>`<form class="card" data-f="cursos" data-id="${c.id}" style="border-color:${c.color}"><h3>${esc(c.nombre)}</h3><label>Nombre<input name="nombre" value="${esc(c.nombre)}"></label><label>Ciudad<input name="ciudad" value="${esc(c.ciudad||'')}"></label><label>Lema<input name="lema" value="${esc(c.lema||'')}"></label><label>Color principal<input name="color" type="color" value="${c.color}"></label><label>Color secundario<input name="color2" type="color" value="${c.color2}"></label><button>Guardar</button></form>`).join('')}</div>`}
async function audV(){const h=(await SB.from('auditoria').select('*').order('created_at',{ascending:false}).limit(100)).data||[];
 return h.map(x=>`<div class="row"><span><b>${x.accion}</b> en ${x.tabla} <span class="mu">${esc(JSON.stringify(x.datos).slice(0,90))}</span></span><span class="mu">${fd(x.created_at)} · ${String(x.usuario).slice(0,6)}</span></div>`).join('')||'<p class="mu">Sin movimientos.</p>'}
async function entV(t){
 const rows=(await SB.from(t).select('*').order('created_at',{ascending:false})).data||[],e=S.edit&&rows.find(r=>r.id==S.edit)||{};
 const fld=([n,l,ty])=>{const v=e[n];
  if(ty=='area')return`<label>${l}<textarea name="${n}" rows="3">${esc(v)}</textarea></label>`;
  if(ty=='chk')return`<label class="ck"><input type="checkbox" name="${n}" ${v??(n=='habilitado')?'checked':''}>${l}</label>`;
  if(ty=='dt')return`<label>${l}<input type="datetime-local" name="${n}" value="${ldt(v)}"></label>`;
  if(ty=='img')return`<label>${l}<input type="file" name="${n}_file" accept="image/*"><input type="hidden" name="${n}" value="${esc(v||'')}"></label>`;
  if(ty=='curso')return`<label>${l}${CO(n).replace(`value="${v}"`,`value="${v}" selected`)}</label>`;
  if(ty=='cursos')return`<label>${l}<span style="display:flex;gap:10px;flex-wrap:wrap">${[1,2,3,4,5,6].map(i=>`<label class="ck"><input type="checkbox" name="${n}" value="${i}" ${(v||[1,2,3,4,5,6]).includes(i)?'checked':''}>${i}.º</label>`).join('')}</span></label>`;
  return`<label>${l}<input name="${n}" value="${esc(v)}" required></label>`};
 return `<div class="card"><h3>${e.id?'Editar':'Crear'} ${TABS[t].toLowerCase()}</h3><form data-f="${t}" data-id="${e.id||''}">${ENT[t].map(fld).join('')}<div style="display:flex;gap:8px"><button>Guardar</button>${e.id?'<button type="button" class="g" data-x>Cancelar</button>':''}</div></form></div>
 <h3 style="margin-top:20px">Publicado</h3>${rows.map(r=>`<div class="row"><span>${r.destacada?'★ ':''}${esc(r.titulo)}</span><span style="display:flex;gap:6px"><button class="g" data-e="${r.id}">Editar</button><button class="d" data-d="${r.id}">Eliminar</button></span></div>`).join('')||'<p class="mu">Todavía no hay nada.</p>'}`;
}
function bind(){
 app.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{S.edit=b.dataset.e;adminView()});
 app.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{S.edit=null;adminView()});
 app.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Eliminar definitivamente? No se puede deshacer.'))return;
  const{error}=await SB.from(S.tab).delete().eq('id',b.dataset.d);error?toast(error.message):toast('Eliminado');adminView()});
 app.querySelectorAll('form[data-f]').forEach(f=>f.onsubmit=async ev=>{ev.preventDefault();const t=f.dataset.f,id=f.dataset.id,o={};
  if(t=='puntos'){o.curso_id=+f.curso_id.value;o.delta=+f.delta.value;o.motivo=f.motivo.value}
  else if(t=='cursos'){for(const n of['nombre','ciudad','lema','color','color2'])o[n]=f[n].value}
  else for(const[n,,ty]of ENT[t]){
   if(ty=='chk')o[n]=f[n].checked;
   else if(ty=='cursos')o[n]=[...f.querySelectorAll(`[name=${n}]:checked`)].map(x=>+x.value);
   else if(ty=='curso')o[n]=f[n].value?+f[n].value:null;
   else if(ty=='dt')o[n]=f[n].value?new Date(f[n].value).toISOString():null;
   else if(ty=='img'){o[n]=f[n].value||null;const file=f[n+'_file'].files[0];
    if(file){const p=`${Date.now()}-${file.name.replace(/[^\w.]/g,'_')}`;const u=await SB.storage.from('imagenes').upload(p,file);
     if(u.error)return toast(u.error.message);o[n]=SB.storage.from('imagenes').getPublicUrl(p).data.publicUrl}}
   else o[n]=f[n].value||null}
  const q=id?SB.from(t).update(o).eq('id',id):SB.from(t).insert(o);const{error}=await q;
  if(error)return toast(error.message);toast('Guardado');S.edit=null;adminView()});
}
document.addEventListener('click',e=>{if(e.target.closest('.so'))SB.auth.signOut().then(boot)});
boot();
