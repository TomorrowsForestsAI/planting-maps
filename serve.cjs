const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.ttf':'font/ttf','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.pdf':'application/pdf','.webmanifest':'application/manifest+json'};
function serve(){
  return http.createServer((req,res)=>{
    const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name) || !types[path.extname(name)]){res.writeHead(404).end();return;}
    fs.readFile(path.join(__dirname,name),(err,data)=>{
      if(err){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':types[path.extname(name)]}).end(data);
    });
  });
}
module.exports=serve;
if(require.main===module)serve().listen(8080,'127.0.0.1',()=>console.log('Open http://localhost:8080'));
