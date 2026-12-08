import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const models=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),pilot=process.argv.includes('--pilot');
const root=process.cwd(), docs=path.join(root,'docs');
const rows=JSON.parse(await fs.readFile(path.join(models,'models.json'),'utf8'));
await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://127.0.0.1');
 let file;
 if(url.pathname==='/')file=path.join(docs,'hero-render-preview.html');
 else if(/^\/models\/[a-z0-9-]+\.glb$/.test(url.pathname))file=path.join(models,path.basename(url.pathname));
 else if(url.pathname.startsWith('/node_modules/three/')&&!url.pathname.includes('..'))file=path.join(root,url.pathname.slice(1));
 else{res.writeHead(404);res.end();return}
 const ext=path.extname(file);res.writeHead(200,{'Content-Type':ext==='.js'?'text/javascript':ext==='.html'?'text/html':ext==='.glb'?'model/gltf-binary':'application/octet-stream'});res.end(await fs.readFile(file));
 }catch(e){res.end();} 
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:1024}});
 page.on('pageerror',e=>console.log('PAGE',String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>typeof window.drawHero==='function');
 for(const h of rows){
 if(h.status!=='ready')continue;
 try{
 const views=pilot?['front','back','left','right']:['front'];
 h.views={};
 for(const view of views){
 const r=await page.evaluate(([id,v])=>window.drawHero(id,v),[h.id,view]);
 const name=h.id+'-'+view+'.png';
 await fs.writeFile(path.join(out,name),Buffer.from(r.png,'base64'));h.views[view]={file:name,clip:r.clip,time:r.time,bounds:r.bounds};
 }
 h.status='rendered';
 }catch(e){h.status='render-failed';h.reason=String(e).slice(0,300)}
 console.log(h.name,h.status,h.reason||'');
 }
 await fs.writeFile(path.join(out,'render-report.json'),JSON.stringify(rows,null,2)+'\n');
 if(!rows.some(h=>h.status==='rendered'))throw Error('No successful renders');
}finally{await browser?.close();server.close()}
