// Genera dist/ inyectando las variables públicas de Supabase. Sin dependencias.
import {readFileSync,existsSync,rmSync,cpSync,writeFileSync} from 'node:fs';
if(existsSync('.env'))for(const l of readFileSync('.env','utf8').split(/\r?\n/)){
 const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);if(m&&!(m[1] in process.env))process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}
const fail=m=>{console.error('✖ '+m);process.exit(1)};
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
if(!url||!key)fail('Faltan SUPABASE_URL y SUPABASE_ANON_KEY (ver .env.example).');
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url))fail('SUPABASE_URL debe ser https://TU-PROYECTO.supabase.co');
if(key.startsWith('sb_secret_'))fail('Esa es una clave SECRETA. Usá la clave anon/publishable.');
if(!key.startsWith('sb_publishable_')){
 try{if(JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role!=='anon')fail('La clave debe ser "anon public", nunca service_role.')}
 catch{fail('SUPABASE_ANON_KEY no parece una clave válida.')}}
rmSync('dist',{recursive:true,force:true});cpSync('src','dist',{recursive:true});
writeFileSync('dist/config.js','window.__CFG='+JSON.stringify({url:url.replace(/\/$/,''),key})+';\n');
console.log('✔ Build listo en dist/');
