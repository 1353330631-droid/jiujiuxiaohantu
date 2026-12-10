import {readdirSync,readFileSync} from 'node:fs';
import {extname,join,relative,sep} from 'node:path';
import {mime} from '../worker/handler.js';
export function assetFiles(directory) {
  const entries={};
  for(const file of readdirSync(directory,{recursive:true,withFileTypes:true})){
    if(!file.isFile())continue;
    const fullPath=join(file.parentPath,file.name);
    const path='/'+relative(directory,fullPath).split(sep).join('/');
    const type=mime[extname(path).slice(1)];
    if(type)entries[path]=[type,readFileSync(fullPath)];
  }
  return entries;
}
