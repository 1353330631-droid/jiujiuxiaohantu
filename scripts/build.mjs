import {build} from 'esbuild';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {assetFiles} from './files.mjs';

const data=Object.fromEntries(Object.entries(assetFiles(resolve('public'))).map(([path,[mime,bytes]])=>[path,[mime,bytes.toString('base64')]]));
const manifest=JSON.parse(await readFile('.openai/hosting.json','utf8'));
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await cp('drizzle','dist/server/drizzle',{recursive:true});
await writeFile('dist/.openai/hosting.json',JSON.stringify(manifest,null,2)+'\n');
await build({
  entryPoints:['worker/index.js'],outfile:'dist/server/index.js',format:'esm',bundle:true,
  platform:'browser',target:'es2022',logLevel:'info',
  plugins:[{name:'spring-assets',setup(build){
    build.onResolve({filter:/^spring-assets$/},()=>({path:'spring-assets',namespace:'spring-assets'}));
    build.onLoad({filter:/.*/,namespace:'spring-assets'},()=>({contents:'export default '+JSON.stringify(data),loader:'js'}));
  }}],
});
