import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join,normalize} from 'node:path';
const T={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css'},P=process.env.PORT||8080;
createServer(async(q,r)=>{let p=normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[\/\\])+/,'');if(p.endsWith('/'))p+='index.html';
 try{const d=await readFile(join('dist',p));r.writeHead(200,{'Content-Type':T[extname(p)]||'application/octet-stream'});r.end(d)}catch{r.writeHead(404);r.end('No encontrado')}
}).listen(P,()=>console.log('http://localhost:'+P));
