import {checkedCookies} from '../public/js/cookie-bake-model.js';
import {teas} from '../public/js/warm-tea-model.js';
import {AD_COUNT,RESIDUE_COUNT} from '../public/js/ad-cleanup-model.js';
import {coupletResult} from '../public/js/couplet-model.js';
import {BALLOON_COUNT} from '../public/js/balloon-model.js';
import {DESCENT_TARGET} from '../public/js/descent-model.js';
import {JUMP_TARGET} from '../public/js/jump-physics.js';
import {validChristmasArt} from '../public/js/christmas-design.js';
import {roomItemCount} from '../public/js/scenes.js';
import {brushWidths} from '../public/js/paint.js';
import {calendar, dayNumber, shanghaiDate, APPLE_TARGET} from '../public/js/calendar.js';

const idPattern = /^[0-9a-f]{32}$/;
const maxBody = 380_000;
const cookie = {live:'spring_player',test:'spring_test'};

function json(data, status=200, headers={}) {
  return new Response(JSON.stringify(data), {status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
}
function fail(message,status=400) {return json({message},status);}
function playerId(request,mode) {
  const cookies = request.headers.get('Cookie')?.split(';') ?? [];
  const name = cookie[mode] + '=';
  const value = cookies.map(text=>text.trim()).find(text=>text.startsWith(name))?.slice(name.length);
  return idPattern.test(value ?? '') ? value : '';
}
function setPlayer(request,mode,id) {
  const secure = new URL(request.url).protocol==='https:' ? '; Secure' : '';
  const maxAge = mode==='test'?604800:31536000;
  return {'Set-Cookie':`${cookie[mode]}=${id}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${secure}`};
}
function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),value=>value.toString(16).padStart(2,'0')).join('');
}
async function input(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')??'')) throw new Error('请求格式有误。');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('请求内容有误。');
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size>maxBody) {await reader.cancel();throw new Error('作品太大，请减少部分笔划。');}
    body += decoder.decode(value,{stream:true});
  }
  try {
    const value = JSON.parse(body+decoder.decode());
    if (value && typeof value==='object' && !Array.isArray(value)) return value;
  } catch {}
  throw new Error('请求内容有误。');
}
function title(value) {
  if (typeof value!=='string') return '春日旅人';
  return Array.from(value.replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,16).join('') || '春日旅人';
}
const numberIn = (value,min,max)=>typeof value==='number' && Number.isFinite(value) && value>=min && value<=max;
const integerIn = (value,min,max)=>Number.isInteger(value) && numberIn(value,min,max);
const distinctKeys = (values,count,max)=>Array.isArray(values) && values.length===count && new Set(values).size===count && values.every(value=>integerIn(value,0,max));

function checkedArt(day,art) {
  if (!art || typeof art!=='object') return null;
  const count = art.count;
  if(day.type==='dumpling')return count===9?{count}:null;
  if(day.type==='eight-treasure')return art['eight-treasure']===1&&count===day.target?{'eight-treasure':1,count}:null;
  if(day.type==='new-year-sweep')return art['new-year-sweep']===1&&count===day.target?{'new-year-sweep':1,count}:null;
  if(day.type==='new-year')return art['new-year']===1&&count===day.target?{'new-year':1,count}:null;
  if(day.type==='cat-nook')return art.catNook===1?{catNook:1}:null;
  if(day.type==='noodles')return art.noodles===1&&integerIn(art.flavor,0,4)?{noodles:1,flavor:art.flavor}:null;
  if(day.type==='balloon')return art.balloon===1&&count===BALLOON_COUNT?{balloon:1,count}:null;
  if(day.type==='descent')return art.descent===1&&Number.isSafeInteger(count)&&count>=DESCENT_TARGET?{descent:1,count}:null;
  if(day.type==='jump')return art.jump===1&&Number.isSafeInteger(count)&&count>=JUMP_TARGET?{jump:1,count}:null;
  if(day.type==='christmas'){
    if(!validChristmasArt(art)||!art.lit||!art.pieces.length)return null;
    return {version:1,lit:true,pieces:art.pieces.map(({id,item,x,y,scale,angle})=>({id,item,x,y,scale,angle}))};
  }
  if(day.type==='apple')return count===APPLE_TARGET?{count}:null;
  if(day.type==='wood')return integerIn(count,1,2147483647)?{count}:null;
  if (day.type==='paint') {
    const strokes = art.strokes;
    if (!Array.isArray(strokes)||!strokes.length||strokes.length>350) return null;
    let points=0;
    const coordinate=point=>Array.isArray(point)&&point.length===2&&point.every(value=>numberIn(value,0,480));
    const valid=strokes.every(item=>{
      if(!item||!/^#[0-9a-f]{6}$/i.test(item.color))return false;
      if(item.kind==='fill')return coordinate(item.point);
      return brushWidths.includes(item.width)&&typeof item.erase==='boolean'
        &&Array.isArray(item.points)&&item.points.length>0&&((points+=item.points.length)<=14000)&&item.points.every(coordinate);
    });
    if(!valid||!strokes.some(item=>!item.erase))return null;
    return {strokes:strokes.map(item=>item.kind==='fill'?{kind:'fill',point:item.point,color:item.color}
      :{color:item.color,width:item.width,erase:item.erase,points:item.points})};
  }
  if (day.type==='decorate') {
    const pieces=art.pieces, layout=art.layout===2;
    const max=layout?roomItemCount:18;
    if(!Array.isArray(pieces)||pieces.length<day.target||pieces.length>max)return null;
    if(!pieces.every(piece=>piece&&integerIn(piece.item,0,layout?roomItemCount-1:7)
      &&numberIn(piece.x,0,480)&&numberIn(piece.y,0,480)
      &&numberIn(piece.scale,.45,2)&&numberIn(piece.angle,-180,180)))return null;
    if(layout&&new Set(pieces.map(piece=>piece.item)).size!==pieces.length)return null;
    return {...(layout?{layout:2}:{}),pieces:pieces.map(({item,x,y,scale,angle})=>({item,x,y,scale,angle}))};
  }
  if (day.type==='puzzle') return Array.isArray(art.board)&&art.board.length===9&&art.board.every((value,index)=>value===index)?{}:null;
  if (day.type==='memory'||day.type==='connect'||day.type==='spot') {
    if(!distinctKeys(art.keys,day.target,day.target-1))return null;
    return {keys:art.keys,...(day.type==='memory'&&art.cards===2?{cards:2}:{}),...(day.type==='spot'&&art.scene===2?{scene:2}:{})};
  }
  if(day.type==='catch')return integerIn(count,day.target,10000)&&integerIn(art.lives,1,3)?{count,lives:art.lives}:null;
  if (day.type==='plant') {
    if (!integerIn(count,day.target,30)||!integerIn(art.seed,0,2)) return null;
    return {seed:art.seed,count};
  }
  return integerIn(count,day.target,10000)?{count}:null;
}

export function createApi(clock=()=>Date.now()) {
  return async function api(request,env) {
    const url = new URL(request.url);
    if (url.pathname==='/healthz') {
      await env.DB.prepare('SELECT 1 AS ready FROM profiles LIMIT 1').first();
      return json({ok:true});
    }
    const isTest = url.pathname.startsWith('/api/test/');
    const mode = isTest?'test':'live';
    const route = url.pathname.slice(isTest?10:5);
    const people = isTest?'test_profiles':'profiles';
    const entries = isTest?'test_checkins':'checkins';
    const id = playerId(request,mode);
    const profile = id?await env.DB.prepare(`SELECT nickname FROM ${people} WHERE id = ?`).bind(id).first():null;
    const now = clock();
    const date = shanghaiDate(now);
    const serverDay = dayNumber(date);
    const realTimestamp = new Date(now).toISOString();

    if (request.method==='POST') {
      const origin = request.headers.get('Origin');
      if (request.headers.get('Sec-Fetch-Site')==='cross-site'||(origin&&origin!==url.origin)) return fail('请从游戏页面重新操作。',403);
    }
    if (route==='unlock' && isTest && request.method==='POST') {
      await input(request);
      if (profile) return json({ok:true});
      const testId=newId();
      await env.DB.prepare('INSERT INTO test_profiles VALUES (?, ?, ?)').bind(testId,'春日体验员',realTimestamp).run();
      return json({ok:true},200,setPlayer(request,mode,testId));
    }
    if (isTest && !profile) return fail('请先进入试玩。',401);

    if (route==='profile'&&request.method==='POST') {
      const data=await input(request);
      const nickname=title(data.nickname);
      const userId=profile?id:newId();
      await env.DB.prepare(`INSERT INTO ${people} (id,nickname,created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname`)
        .bind(userId,nickname,realTimestamp).run();
      return json({nickname},200,setPlayer(request,mode,userId));
    }
    const woodDate=calendar[1].date;
    const woodCount=async()=>id?(await env.DB.prepare('SELECT hits FROM wood_sessions WHERE player_id = ? AND mode = ?').bind(id,mode).first())?.hits??0:0;
    const storeWood=async(count,stamp)=>{
      const result=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, 2, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
        .bind(id,woodDate,JSON.stringify({count,wood:1}),stamp).run();
      return (result.meta?.changes??0)>0;
    };
    if (route==='wood' && request.method==='POST' && profile) {
      if(!isTest&&date!==woodDate)return fail('今天的敲击时间已结束。',409);
      const data=await input(request);
      if(!integerIn(data.count,1,2147483647))return fail('敲击次数有误。');
      await env.DB.prepare('INSERT INTO wood_sessions (player_id,mode,hits) VALUES (?, ?, ?) ON CONFLICT(player_id,mode) DO UPDATE SET hits=CASE WHEN excluded.hits > wood_sessions.hits THEN excluded.hits ELSE wood_sessions.hits END').bind(id,mode,data.count).run();
      return json({count:await woodCount()});
    }
    if (route==='state' && request.method==='GET') {
      const testDay=Number(url.searchParams.get('day')??1);
      if (isTest && !integerIn(testDay,1,81)) return fail('请选择第 1 至 81 天。');
      const activeDay=isTest?testDay:serverDay;
      const wood=profile?await woodCount():0;
      if(!isTest&&wood&&serverDay>2)await storeWood(wood,'2026-12-23T15:59:59.999Z');
      const results=profile?await env.DB.prepare(`SELECT day,date,created_at FROM ${entries} WHERE player_id = ? ORDER BY day`).bind(id).all():{results:[]};
      const last=profile?await env.DB.prepare(`SELECT day,art FROM ${entries} WHERE player_id = ? AND day >= 73 AND day <= ? ORDER BY day DESC LIMIT 1`).bind(id,activeDay).first():null;
      return json({today:isTest?calendar[activeDay-1].date:date,activeDay,serverNow:now,profile,wood,records:results.results,
        plant:last?{stage:last.day-72,seed:JSON.parse(last.art).seed}:null,test:isTest});
    }
    if (!profile) return fail('请先开启你的消寒之旅。',401);

    if (route==='record' && request.method==='GET') {
      const day=Number(url.searchParams.get('day'));
      if (!integerIn(day,1,81)) return fail('日期有误。');
      const row=await env.DB.prepare(`SELECT day,date,art,created_at FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day).first();
      if(row&&day===2){
        const art=JSON.parse(row.art);
        if(art.wood===1)art.count=Math.max(art.count,await woodCount());
        return json({...row,art});
      }
      return row?json({...row,art:JSON.parse(row.art)}):fail('还没有这一天的作品。',404);
    }
    if (route==='checkin' && request.method==='POST') {
      const data=await input(request);
      if (!integerIn(data.day,1,81)) return fail('日期有误。');
      const day=calendar[data.day-1];
      const current=shanghaiDate(clock());
      if (!isTest && current!==day.date) return fail('北京时间已变更，只能完成当天的首次打卡。',409);
      const existing=await env.DB.prepare(`SELECT day,date,created_at FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
      if(day.type==='wood'){
        const count=await woodCount();
        if(!count)return fail('请先敲击木鱼。',422);
        const created=await storeWood(count,realTimestamp);
        const record=existing??await env.DB.prepare(`SELECT day,date,created_at FROM ${entries} WHERE player_id = ? AND day = 2`).bind(id).first();
        return json({record,created});
      }
      if(day.type==='cookie-bake'){
        const art=data.art,cookies=art?.cookieBake===1?checkedCookies(art.cookies):null;
        if(!cookies||typeof art.run!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(art.run))
          return fail('请先烤好并尝完自制饼干。',422);
        const accepted={cookieBake:1,count:cookies.length,baked:cookies.length,cookies,runs:[art.run]};
        const timestamp=new Date(clock()).toISOString();
        const inserted=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
          .bind(id,day.day,day.date,JSON.stringify(accepted),timestamp).run();
        const created=(inserted.meta?.changes??0)>0;
        const read=()=>env.DB.prepare(`SELECT day,date,art,created_at FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
        let row=await read(),saved=JSON.parse(row.art);
        while(!created&&!saved.runs?.includes(art.run)){
          const update=saved.cookieBake===1
            ?{...accepted,baked:saved.baked+cookies.length,runs:[...saved.runs,art.run],legacy:saved.legacy}
            :{...accepted,legacy:saved};
          const change=await env.DB.prepare(`UPDATE ${entries} SET art = ? WHERE player_id = ? AND day = ? AND art = ?`)
            .bind(JSON.stringify(update),id,day.day,row.art).run();
          if(change.meta?.changes>0){saved=update;break;}
          row=await read();saved=JSON.parse(row.art);
        }
        return json({record:{day:row.day,date:row.date,created_at:row.created_at},created,baked:saved.baked});
      }
      if(day.type==='warm-tea'){
        const art=data.art;
        if(art?.warmTea!==1||!integerIn(art.tea,0,teas.length-1)||typeof art.run!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(art.run))
          return fail('请先泡好并喝完一杯茶。',422);
        const accepted={warmTea:1,tea:art.tea,cups:1,runs:[art.run]};
        const timestamp=new Date(clock()).toISOString();
        const inserted=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
          .bind(id,day.day,day.date,JSON.stringify(accepted),timestamp).run();
        const created=(inserted.meta?.changes??0)>0;
        const read=()=>env.DB.prepare(`SELECT day,date,art,created_at FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
        let row=await read(),saved=JSON.parse(row.art);
        while(!created&&!saved.runs?.includes(art.run)){
          const update=saved.warmTea===1
            ?{...saved,tea:art.tea,cups:saved.cups+1,runs:[...saved.runs,art.run]}
            :{...accepted,legacy:saved};
          const change=await env.DB.prepare(`UPDATE ${entries} SET art = ? WHERE player_id = ? AND day = ? AND art = ?`)
            .bind(JSON.stringify(update),id,day.day,row.art).run();
          if(change.meta?.changes>0){saved=update;break;}
          row=await read();saved=JSON.parse(row.art);
        }
        return json({record:{day:row.day,date:row.date,created_at:row.created_at},created,cups:saved.cups});
      }
      if (day.type==='ad-cleanup') {
        const art=data.art;
        if(art?.cleanup!==1||art.count!==AD_COUNT||art.residues!==RESIDUE_COUNT||!integerIn(art.milliseconds,1,Number.MAX_SAFE_INTEGER))
          return fail('请先清理全部广告、胶带和纸屑。',422);
        const accepted={cleanup:1,count:AD_COUNT,residues:RESIDUE_COUNT,milliseconds:art.milliseconds};
        const timestamp=new Date(clock()).toISOString();
        const inserted=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
          .bind(id,day.day,day.date,JSON.stringify(accepted),timestamp).run();
        const created=(inserted.meta?.changes??0)>0;
        const read=()=>env.DB.prepare(`SELECT day,date,created_at,art FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
        let row=await read();
        let saved=JSON.parse(row.art);
        while(!created){
          const update={...accepted,
            milliseconds:Math.min(accepted.milliseconds,saved.cleanup===1?saved.milliseconds:Infinity),
            lastMilliseconds:accepted.milliseconds,legacy:saved.cleanup===1?saved.legacy:saved};
          const changed=await env.DB.prepare(`UPDATE ${entries} SET art = ? WHERE player_id = ? AND day = ? AND art = ?`)
            .bind(JSON.stringify(update),id,day.day,row.art).run();
          if(changed.meta?.changes>0){saved=update;break;}
          row=await read();saved=JSON.parse(row.art);
        }
        return json({record:{day:row.day,date:row.date,created_at:row.created_at},created,best:saved.milliseconds});
      }
      if (day.type==='couplet') {
        const accepted=coupletResult(data.art?.door,data.art?.window);
        if(!accepted)return fail('请先贴好春联和四张窗花。',422);
        const timestamp=new Date(clock()).toISOString();
        const inserted=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
          .bind(id,day.day,day.date,JSON.stringify(accepted),timestamp).run();
        const created=(inserted.meta?.changes??0)>0;
        const read=()=>env.DB.prepare(`SELECT day,date,created_at,art FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
        let row=await read();
        let saved=JSON.parse(row.art);
        if(!created){
          const last={couplets:accepted.couplets,papercuts:accepted.papercuts,total:accepted.total};
          for(;;){
            const replacement=saved.couplet!==1?{...accepted,legacy:saved,last}
              :accepted.total>saved.total?{...accepted,legacy:saved.legacy,last}:{...saved,last};
            const update=await env.DB.prepare(`UPDATE ${entries} SET art = ? WHERE player_id = ? AND day = ? AND art = ?`)
              .bind(JSON.stringify(replacement),id,day.day,row.art).run();
            if(update.meta?.changes>0){saved=replacement;break;}
            row=await read();saved=JSON.parse(row.art);
          }
        }
        return json({record:{day:row.day,date:row.date,created_at:row.created_at},created,best:saved.total});
      }
      if (existing) return json({record:existing,created:false});
      const accepted=checkedArt(day,data.art);
      if (!accepted) return fail('请先完成今天的小游戏。',422);
      if (day.type==='plant') {
        const earlier=await env.DB.prepare(`SELECT art FROM ${entries} WHERE player_id = ? AND day >= 73 AND day < ? ORDER BY day DESC LIMIT 1`).bind(id,day.day).first();
        if (earlier) accepted.seed=JSON.parse(earlier.art).seed;
      }
      const completed=clock();
      if (!isTest && shanghaiDate(completed)!==day.date) return fail('北京时间已变更，请返回日历。',409);
      const timestamp=new Date(completed).toISOString();
      const result=await env.DB.prepare(`INSERT INTO ${entries} (player_id,day,date,art,created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(player_id,day) DO NOTHING`)
        .bind(id,day.day,day.date,JSON.stringify(accepted),timestamp).run();
      const row=await env.DB.prepare(`SELECT day,date,created_at FROM ${entries} WHERE player_id = ? AND day = ?`).bind(id,day.day).first();
      return json({record:row,created:(result.meta?.changes??0)>0});
    }
    return fail('页面不存在。',404);
  };
}

export function apiError(error) {
  if (['请求格式有误。','请求内容有误。','作品太大，请减少部分笔划。'].includes(error.message)) return fail(error.message,400);
  console.error('Spring request fault',error.message);
  return fail('服务暂时不可用，请稍后重试。',503);
}
