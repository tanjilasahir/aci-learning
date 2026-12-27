// node tools/drone/render.js <w> <h> <out.mp4> [stills]   Renders the opening shot frame by frame.
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{chromium}=require('playwright');
const [w,h,out,stills]=process.argv.slice(2),root=path.join(__dirname,'../..'),N=300;
const s=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{r.writeHead(e?404:200,{'content-type':p.endsWith('js')?'text/javascript':p.endsWith('html')?'text/html':'image/png'});r.end(b)})}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));p.setDefaultTimeout(0);
await p.goto(`http://localhost:${s.address().port}/tools/drone/index.html?w=${w}&h=${h}`);await p.waitForFunction('window.ready',null,{timeout:120000});
const g=async t=>Buffer.from((await p.evaluate(t=>window.frame(t),t)).split(',')[1],'base64');
if(stills){for(const t of stills.split(','))fs.writeFileSync(`${out}-${t}.jpg`,await g(+t))}else{
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','slow','-crf','25','-maxrate','4500k','-bufsize','9000k','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();for(let i=0;i<N;i++){if(!ff.stdin.write(await g(i/(N-1))))await new Promise(r=>ff.stdin.once('drain',r));if(i%50==0)console.log(i,(Date.now()-t0)/1000|0)}ff.stdin.end();await new Promise(r=>ff.on('close',r))}
await b.close();s.close()});
