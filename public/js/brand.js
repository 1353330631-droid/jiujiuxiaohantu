export const brandName='九九消寒，光明加载中';
export const englishTitle='LIGHT IS LOADING...';
export const motto='一天一点暖，光明慢慢来。';
export const finale='九九消寒，光明已抵达。';
export const finaleLine='走过八十一天寒冬，迎接属于你的温暖与光明。';

const strokes={
  九:'M8 19 Q23 17 34 19 L32 38 Q31 44 41 41 L44 35 M24 7 Q24 29 9 43',
  消:'M8 9l5 4 M6 21l6 3 M6 40l8-10 M22 9l4 6 M32 5v14 M42 9l-4 6 M22 44V21h20v19q0 4-6 4 M23 28h18 M23 35h18',
  寒:'M24 5l3 4 M8 17v-6h34v6 M13 20h25 M11 25h29 M7 30h36 M18 17v12 M33 17v12 M17 30l-9 8 M34 30l8 8 M20 36l8 3 M18 42l13 4',
  加:'M6 15h20v22q0 6-8 5 M15 7q0 24-10 35 M32 15h12v24H32z',
  载:'M6 13h23 M17 7v12 M5 22h38 M6 30h20 M14 26L9 37h17 M18 29v15 M6 43l21-3 M30 7q0 24 10 36l4-5 M38 9l5 5 M39 27Q33 40 28 43',
  中:'M7 14h36v21H7z M25 6v39',
  已:'M9 10h30v16H12 M10 21v16q0 6 7 6h20q7 0 7-7',
  抵:'M5 17h17 M14 7v32q0 6-7 4 M5 32l16-7 M25 43V12l17-5 M25 22h18 M34 10q0 24 9 29l2-4 M25 40l9-5 M34 43l5 3',
  达:'M7 9l6 5 M5 24h10v13 Q23 46 45 42 M4 43l11-6 M21 19h23 M33 8q1 19-11 27 M34 19q2 10 10 16',
};
let sequence=0;
const glyph=(char,x,y,extra='')=>`<path ${extra} transform="translate(${x} ${y})" d="${strokes[char]}"/>`;
const snowflake='M0-7V7M-6-3.5l12 7M-6 3.5l12-7M-2-5l2 2 2-2M-2 5l2-2 2 2';
const rays='M37 5v8 M12 15l7 7 M62 15l-7 7';
const light='M37 18v18 M11 38h53 M30 40Q28 61 12 69 M44 41v20q0 8 8 8h10l5-10';
const sun='M12 21q0-6 6-6h15q6 0 6 6v32q0 6-6 6H19q-7 0-7-6z M13 36h25';
const moon='M47 67q8-14 8-39V16q11 4 25 0v45q0 11-13 10 M56 34h23 M54 49h24';
const star='M0-8Q2-2 8 0Q2 2 0 8Q-2 2-8 0Q-2-2 0-8Z';
const flower='<path d="M0 12Q-5 2 0-1Q6 2 0 12M0 12Q-10 12-11 6Q-4 3 0 12" fill="#7b9d78"/><path d="M0-1C-10-2-9-9-4-8C-7-17 2-18 3-10C11-15 15-6 7-4C12 2 5 7 0-1" fill="#ed8e80"/><circle cx="1" cy="-5" r="2.5" fill="#ffe9ad"/>';

export function brandWordmark(){
  return `<svg viewBox="0 0 249 98" role="img" aria-label="${brandName}">
  <g transform="translate(21 0)" fill="none" stroke="#33777b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${['九','九','消','寒'].map((c,i)=>glyph(c,i*49,i%2?3:1)).join('')}</g>
  <g fill="none" stroke-width="6.7" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#4598bf">
      <path transform="translate(0 50)" d="M25 4v17M11 9l6 7m21-7-6 7M6 24h39M19 25q-2 12-12 18M30 25v12q0 6 7 6h6l4-6"/>
      <path transform="translate(49 50)" d="M6 8h15v28H6zM6 22h15M25 44q6-8 6-22V7h14v32q0 5-6 5M32 19h12m-12 10h12"/>
    </g>
    <g stroke="#bc5548">${['加','载','中'].map((c,i)=>glyph(c,98+i*49,50)).join('')}</g>
  </g></svg>`;
}
export function snowMotion(){
  return `<div class="scene-snow" aria-hidden="true">${Array.from({length:15},(_,i)=>`<i>${i%4===0?`<svg viewBox="-9 -9 18 18"><path d="${snowflake}"/></svg>`:''}</i>`).join('')}</div>`;
}
export function brandMark(count=0){
  const ratio=Math.min(81,Math.max(0,count))/81;
  const id='light-brand-'+ ++sequence;
  const finaleReached=ratio===1;
  const incoming=['加','载','中'].map((c,i)=>glyph(c,169+i*49,0,`class="brand-tail-letter brand-tail-${i}"`)).join('');
  const complete=['已','抵','达'].map((c,i)=>glyph(c,169+i*49,0)).join('');
  const emphasis=`<g transform="translate(9 -18)"><path d="${light}"/><path d="${rays}" class="brand-rays"/><circle cx="37" cy="25" r="8" stroke="none" fill="currentColor"/><path d="M34 23q2-3 5-1" stroke="#fff9e4" stroke-width="2.6"/></g><g transform="translate(77 -18)"><path d="${sun}"/><path d="${moon}"/><path d="M60 13Q70 17 82 11Q79 20 71 23" fill="currentColor" stroke="none"/></g>`;
  return `<svg class="light-brand${finaleReached?' brand-complete':''}" viewBox="0 0 340 154" role="img" aria-label="${finaleReached?finale:brandName}">
  <defs><linearGradient id="${id}-warm" x1="0" x2=".93" y1="0" y2=".9"><stop stop-color="#e8a44d"/><stop offset=".52" stop-color="#df8555"/><stop offset="1" stop-color="#cc614f"/></linearGradient><clipPath id="${id}"><rect x="0" y="52" width="${165*ratio}" height="99"/></clipPath></defs>
  <g class="brand-dawn" opacity="${ratio.toFixed(3)}"><circle cx="81" cy="78" r="28" fill="#ffdf91"/><path d="M81 42v-9 M54 50l-6-7 M108 50l6-7" stroke="#e8a057" stroke-width="4" stroke-linecap="round"/></g>
  <g transform="translate(71 13)" fill="none" stroke="#33777b" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round">
  ${['九','九','消','寒'].map((c,i)=>glyph(c,i*49,i%2?2:0)).join('')}</g>
  <g transform="translate(0 81)" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
  <g class="brand-focus" color="#fffaf1" stroke="currentColor" stroke-width="15">${emphasis}</g>
  <g class="brand-focus" color="#489ac5" stroke="currentColor">${emphasis}</g>
  <path class="brand-sparks" d="M314-14l-2-9m11 12 4-10m3 16 9-3" stroke="#fff6d7" stroke-width="8"/><path class="brand-sparks" d="M314-14l-2-9m11 12 4-10m3 16 9-3" stroke="#f3b957" stroke-width="4.4"/>
  <g class="brand-ending" stroke="#da665a" stroke-width="8" paint-order="stroke">
  <g class="brand-incoming"><g stroke="#fff9ee" stroke-width="16">${incoming}</g>${incoming}</g><g class="brand-arrived">${complete}</g></g></g>
  <g clip-path="url(#${id})"><g class="brand-focus" transform="translate(0 81)" color="#e9a64e" stroke="url(#${id}-warm)" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${emphasis}</g></g>
  <g class="brand-snow" opacity="${(1-ratio).toFixed(3)}" fill="#fffefa"><path d="M14 114q4-7 12-4q7-6 16 0q9-4 17 3q4 7-5 6H18q-7 0-4-5M86 96q5-6 10-4q6-5 13 0q10-2 11 4q1 5-7 5H90q-5 0-4-5M130 96q5-6 10-4q6-5 13-1q8 1 7 6q0 4-8 4h-19q-5 0-3-5"/></g>
  <g opacity="${(1-ratio).toFixed(3)}" fill="none" stroke="#75a8be" stroke-width="1.6" stroke-linecap="round"><g transform="translate(44 48)"><path class="brand-flake" d="${snowflake}"/></g><g transform="translate(300 57)"><path class="brand-flake brand-flake-late" d="${snowflake}"/></g></g>
  <g opacity="${ratio.toFixed(3)}"><path d="${star}" fill="#f0aa50" transform="translate(300 54)"/><g transform="translate(314 137)">${flower}</g><g transform="translate(31 74) scale(.68)">${flower}</g></g>
  ${finaleReached?'<g class="brand-butterfly" transform="translate(284 32)"><path d="M0 0C-15-18-21 5-2 7C-8 17 2 18 3 8C13 13 19 5 8 2C21-12 6-16 0 0Z" fill="#ed9981"/><path d="M0 0l3 8" stroke="#a25448" stroke-width="2"/></g>':''}
  </svg>`;
}

export function playOpening({sound,ready}){
  try{
    if(sessionStorage.getItem('spring:opening-seen'))return;
    sessionStorage.setItem('spring:opening-seen','1');
  }catch{}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const scene=document.createElement('section');
  scene.className='light-opening';
  scene.setAttribute('aria-label','游戏开场');
  scene.innerHTML=`<div class="opening-land"></div>${snowMotion()}<div class="opening-content">${brandMark()}<p>${englishTitle}</p><div class="opening-rail" role="progressbar" aria-label="游戏加载进度" aria-valuenow="0"><i><svg viewBox="-15 -15 30 30"><path d="${snowflake}"/></svg></i></div><button type="button">跳过开场</button></div>`;
  document.body.append(scene);
  const site=document.querySelector('.site');
  site.inert=true;
  let leaving=false;
  function dismiss(){
    if(leaving)return;
    leaving=true;
    scene.classList.add('opening-leaving');
    setTimeout(()=>{scene.remove();site.inert=false;},420);
  }
  const rail=scene.querySelector('.opening-rail');
  const background=new Image();background.src='/assets/opening-snow.svg?v=2';
  const resources=[ready,background.decode(),document.fonts.ready];
  let completed=0;
  resources.forEach(resource=>Promise.resolve(resource).catch(()=>{}).then(()=>{
    const progress=Math.round(++completed/resources.length*100);
    rail.style.setProperty('--opening-progress',progress+'%');
    rail.setAttribute('aria-valuenow',String(progress));
  }));
  const loaded=Promise.allSettled(resources);
  Promise.all([loaded,new Promise(resolve=>setTimeout(resolve,2100))]).then(()=>dismiss());
  scene.querySelector('button').addEventListener('click',event=>{
    sound();
    event.currentTarget.disabled=true;
    event.currentTarget.textContent='正在进入…';
    loaded.then(()=>dismiss());
  });
}
