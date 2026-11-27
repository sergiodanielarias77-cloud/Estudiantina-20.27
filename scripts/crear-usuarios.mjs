// Crea las 6 cuentas de curso y las cuentas de coordinadores en Supabase Auth.
// SE EJECUTA SOLO EN TU PC con la clave service_role (en .env.local). Nunca en Netlify ni en el navegador.
import {readFileSync,existsSync} from 'node:fs';import {randomBytes} from 'node:crypto';
for(const f of['.env','.env.local'])if(existsSync(f))for(const l of readFileSync(f,'utf8').split(/\r?\n/)){
 const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m&&m[2]&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}
const U=(process.env.SUPABASE_URL||'').replace(/\/$/,''),K=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!U||!K){console.error('✖ Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (ponelas en .env.local).');process.exit(1)}
if(!existsSync('coordinadores.json')){console.error('✖ Copiá coordinadores.example.json a coordinadores.json y completá los 10 coordinadores.');process.exit(1)}
const coords=JSON.parse(readFileSync('coordinadores.json','utf8'));
if(coords.length!==10)console.warn('⚠ Se esperaban 10 coordinadores y hay '+coords.length);
const H={apikey:K,Authorization:'Bearer '+K,'Content-Type':'application/json'};
const api=async(p,o={})=>{const r=await fetch(U+p,{...o,headers:{...H,...o.headers}});const t=await r.text();if(!r.ok)throw new Error(r.status+' '+t);return t?JSON.parse(t):null};
const pass=()=>randomBytes(12).toString('base64url');
async function usuario(email){const password=pass();
 try{const u=await api('/auth/v1/admin/users',{method:'POST',body:JSON.stringify({email,password,email_confirm:true})});return{id:u.id,password}}
 catch(e){if(!/already|registered|exists/i.test(e.message))throw e;
  const l=await api('/auth/v1/admin/users?per_page=1000');return{id:l.users.find(x=>x.email===email).id,password:'(ya existía, no se modificó)'}}}
const out=[];
for(let n=1;n<=6;n++){const email=`curso${n}@estudiantina.app`,u=await usuario(email);
 await api('/rest/v1/cuentas_curso?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:u.id,curso_id:n})});
 out.push({cuenta:`${n}.º año`,email,password:u.password})}
for(const c of coords){const u=await usuario(c.email);
 await api('/rest/v1/coordinadores?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:u.id,nombre:c.nombre})});
 out.push({cuenta:'Coord. '+c.nombre,email:c.email,password:u.password})}
console.table(out);console.log('Guardá estas contraseñas ahora: no se vuelven a mostrar.');
