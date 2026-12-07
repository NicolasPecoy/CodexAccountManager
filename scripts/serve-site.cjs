const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const root=path.join(__dirname,'..','website');
const base='/CodexAccountManager/';
function createServer() {
  return http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,'http://localhost');
      if(!url.pathname.startsWith(base)){res.writeHead(302,{Location:base});res.end();return;}
      const file=path.resolve(root,decodeURIComponent(url.pathname.slice(base.length))||'index.html');
      if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
      const data=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(data);
    } catch {res.writeHead(404);res.end('Not found');}
  });
}
if(require.main===module) createServer().listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173/CodexAccountManager/'));
module.exports={createServer};
