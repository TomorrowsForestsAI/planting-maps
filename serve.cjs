const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.ttf':'font/ttf','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.pdf':'application/pdf','.webmanifest':'application/manifest+json'};
function serve(tls){
  const handler=(req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
    const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name) || !types[path.extname(name)]){res.writeHead(404).end();return;}
    fs.readFile(path.join(__dirname,name),(err,data)=>{
      if(err){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':types[path.extname(name)]}).end(data);
    });
  };
  return tls?require('node:https').createServer(tls,handler):http.createServer(handler);
}
module.exports=serve;
if(require.main===module){
  const [cert,key,host]=process.argv.slice(2);
  if(cert||key||host){
    if(!cert||!key||!host||require('node:net').isIP(host)!==4)throw Error('Use node serve.cjs cert.pem key.pem LAN_IP');
    serve({cert:fs.readFileSync(cert),key:fs.readFileSync(key)}).listen(8443,host,()=>console.log('Open https://'+host+':8443 on the same local network.'));
  }else serve().listen(8080,'127.0.0.1',()=>console.log('Open http://localhost:8080'));
}
