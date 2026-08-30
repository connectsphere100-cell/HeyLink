import http from 'node:http';
import {createReadStream,existsSync} from 'node:fs';
import {stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const rawPort=process.env.PORT||'4173';
const port=Number.parseInt(rawPort,10);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error(`Invalid server port: ${rawPort}`);
if(!existsSync(path.join(root,'index.html')))throw new Error('Web build is missing. Run npm run build before npm start.');

const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  const pathname=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`).pathname;
  if(pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end('OK');return;}
  try{
    const requested=decodeURIComponent(pathname);
    const candidate=path.resolve(root,`.${requested}`);
    let file=candidate.startsWith(`${root}${path.sep}`)&&await stat(candidate).then(x=>x.isFile()).catch(()=>false)?candidate:path.join(root,'index.html');
    const extension=path.extname(file).toLowerCase();
    res.writeHead(200,{'Content-Type':mime[extension]||'application/octet-stream','Cache-Control':extension==='.html'?'no-cache':'public, max-age=31536000, immutable'});
    createReadStream(file).on('error',()=>{if(!res.headersSent)res.writeHead(500);res.end();}).pipe(res);
  }catch{res.writeHead(400,{'Content-Type':'text/plain; charset=utf-8'});res.end('Bad request');}
});

server.on('error',error=>{console.error('Web server failed',error);process.exit(1);});
server.listen(port,'0.0.0.0',()=>console.log(`HeyLink web running on 0.0.0.0:${port}`));

function shutdown(){server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),10000).unref();}
process.on('SIGTERM',shutdown);
process.on('SIGINT',shutdown);
