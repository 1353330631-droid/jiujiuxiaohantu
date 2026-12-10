import {createServer} from 'node:http';
import {mkdirSync,readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import {createHandler} from '../worker/handler.js';
import {assetFiles} from './files.mjs';

const siteRoot=fileURLToPath(new URL('../',import.meta.url));
export function start({port=3000,host='0.0.0.0',database='data/spring.sqlite',testCode='',publicUrl='',clock}={}) {
  if(database!==':memory:')mkdirSync(dirname(resolve(database)),{recursive:true,mode:0o700});
  const storage=new DatabaseSync(database);
  storage.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  storage.exec(readFileSync(resolve(siteRoot,'drizzle/0000_spring.sql'),'utf8'));
  const DB={prepare(sql){
    const query=storage.prepare(sql);
    const withValues=(values)=>({
      first:async()=>query.get(...values)??null,
      all:async()=>({results:query.all(...values)}),
      run:async()=>({meta:{changes:query.run(...values).changes}}),
    });
    return {...withValues([]),bind:(...values)=>withValues(values)};
  }};
  const files=assetFiles(resolve(siteRoot,'public'));
  const serve=createHandler(path=>{
    const file=files[path];return file&&{mime:file[0],bytes:()=>file[1]};
  },clock);
  const env={DB,SPRING_TEST_HASH:testCode?createHash('sha256').update(testCode).digest('hex'):''};
  const origin=publicUrl?new URL(publicUrl).origin:null;
  const server=createServer(async (req,res)=>{
    try{
      const url=new URL(req.url,origin??`http://${req.headers.host??'localhost'}`);
      const request=new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
      const response=await serve(request,env);
      res.writeHead(response.status,Object.fromEntries(response.headers.entries()));
      if(response.body)Readable.fromWeb(response.body).pipe(res);
      else res.end();
    }catch(error){console.error(error.message);if(!res.headersSent)res.writeHead(500,{'Content-Type':'text/plain'});res.end('服务暂时不可用');}
  });
  server.listen(port,host);
  server.once('close',()=>storage.close());
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=start({port:Number(process.env.PORT??3000),database:process.env.SPRING_DB||'data/spring.sqlite',testCode:process.env.SPRING_TEST_CODE,publicUrl:process.env.PUBLIC_URL});
  server.on('listening',()=>console.log(`九九消寒启动于端口 ${server.address().port}`));
}
