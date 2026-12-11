import {createApi,apiError} from './api.js';

export const mime = {
  mp3:'audio/mpeg',wav:'audio/wav',
  html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8',
  webp:'image/webp', svg:'image/svg+xml', png:'image/png', woff:'font/woff', woff2:'font/woff2', txt:'text/plain; charset=utf-8',
};
const security={
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
};
export function createHandler(getFile,clock) {
  const api=createApi(clock);
  return async (request,env)=>{
    const {pathname}=new URL(request.url);
    if(pathname.startsWith('/api/')||pathname==='/healthz'){
      try {return await api(request,env);} catch(error){return apiError(error);}
    }
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:security});
    const path=pathname==='/'||pathname==='/try'||pathname==='/try/'?'/index.html':pathname;
    const file=getFile(path);
    if(!file)return new Response('页面不存在。',{status:404,headers:security});
    return new Response(request.method==='HEAD'?null:file.bytes(),{headers:{...security,'Content-Type':file.mime,
      'Cache-Control':path.endsWith('.html')?'no-cache':path.includes('/assets/')?'public, max-age=3600':'no-cache'}});
  };
}
