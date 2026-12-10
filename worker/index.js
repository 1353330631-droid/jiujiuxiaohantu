import files from 'spring-assets';
import {createHandler} from './handler.js';
export default {fetch:createHandler(path=>{
  const file=files[path];
  return file&&{mime:file[0],bytes:()=>Uint8Array.from(atob(file[1]),value=>value.charCodeAt(0))};
})};
