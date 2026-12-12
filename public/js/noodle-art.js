export const FLAVORS=[
  {name:'香辣牛肉',color:'#f06450',dark:'#a14234',broth:'#d77443',packets:['香辣粉包','红油包','牛肉蔬菜包'],garnish:'beef'},
  {name:'老坛酸菜',color:'#9cbd51',dark:'#547e58',broth:'#cfcd7b',packets:['酸汤粉包','香油包','酸菜包'],garnish:'greens'},
  {name:'咖喱鸡肉',color:'#efb64b',dark:'#a56c32',broth:'#e5ae52',packets:['咖喱粉包','咖喱酱包','鸡肉蔬菜包'],garnish:'chicken'},
  {name:'鲜虾海鲜',color:'#65aed8',dark:'#487c99',broth:'#e7c580',packets:['海鲜粉包','鲜味油包','虾仁海带包'],garnish:'shrimp'},
  {name:'番茄浓汤',color:'#ed91a9',dark:'#aa5876',broth:'#e89162',packets:['番茄粉包','番茄酱包','蔬菜包'],garnish:'tomato'}
];
const ink='#92543f';
const cream='#fff3db';
function stamp(body){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -75 180 150">${body}</svg>`;}
function scallions(){
  return '<g fill="#83ad55"><ellipse rx="6" ry="3" transform="translate(-18 3) rotate(24)"/><ellipse rx="6" ry="3" transform="translate(11 -8) rotate(-26)"/><ellipse rx="5" ry="2.8" transform="translate(24 7) rotate(14)"/></g>';
}
function toppings(kind){
  const styles={
    beef:'<path d="M-26-9q11-13 23-4l4 11-15 5-13-6zM6 4l9-10 18 4-1 8-13 5z" fill="#ad684a"/><path d="M-30 5q17 16 33 4-7 14-24 10z" fill="#ed654a"/>',
    greens:'<path d="M-31-4q8-17 20-8 14-6 18 5 17-8 24 4l-10 13-17-4-21 7z" fill="#9eb965"/><path d="M-22-1q18 13 37 3M-4-8q3 9 1 13" fill="none" stroke="#e1d78c" stroke-width="3"/>',
    chicken:'<path d="M-24-9l13-6 10 7-2 9-17 5-8-8zM2 2l13-3 9 9-3 7-14 1z" fill="#f9d891"/><path d="M18-10l10-3 6 8-9 7-8-4z" fill="#ed9357"/>',
    shrimp:'<path d="M-23 0q-3-15 13-15C3-15 9-3-2 6l-7-5q9-9-1-8-7 0-5 7z" fill="#f3886a"/><path d="M-21-6l7 3m3-11 1 7m8-3-5 5" stroke="#ffd2ac" stroke-width="3"/><path d="M10 5q6-21 19-15-3 9-12 18z" fill="#6c9c79"/>',
    tomato:'<path d="M-24 6c-4-6-6-12-1-16 4-4 10-1 12-2 5-2 12 1 13 6 2 7-4 14-11 15Z" fill="#e76b54"/><path d="M8-10q15-6 25 4L18 9z" fill="#fb9779"/><path d="M-18-11l5-6 2 7 6 2-10 2z" fill="#6d9d61"/>'
  };
  return styles[kind]+scallions();
}
export function cup(f,{closed=false,water=0,soft=false,seasonings=[],packaging,perspective=1}={}){
  const lines=Array.from({length:7},(_,i)=>`<path d="M-53 ${-38+i*6}q12-8 24 0t24 0t24 0t24 0" fill="none" stroke="${soft?'#ffe59b':'#f5cb6c'}" stroke-width="3.5" stroke-linecap="round"/>`).join('');
  const strands=soft?lines:Array.from({length:16},(_,i)=>{
    const x=-65+(i%3)*11,y=-43+i*2.8;
    return `<path d="M${x} ${y} q7-6 14 0t15 0t13 0q8-7 15-1t14 0t14 1" fill="none" stroke="${i%3===0?'#ffe69e':'#ecc06b'}" stroke-width="3.3" stroke-linecap="round"/>`;
  }).join('');
  const wrapper=packaging?`<clipPath id="noodle-wrapper"><rect x="-91" y="-17" width="174" height="104"/></clipPath>
    <image href="/assets/noodles/original/${packaging}.webp" x="-81" y="-51" width="148" height="126" preserveAspectRatio="none" clip-path="url(#noodle-wrapper)"/>`:'';
  const added=seasonings.map((id,i)=>`<g transform="translate(${(id-1)*24} ${-17+i*3}) scale(.55)">${id===2?toppings(f.garnish):`<ellipse rx="${id?19:14}" ry="6" fill="${id?f.broth:'#b87343'}" opacity=".76"/>`}</g>`).join('');
  const shell=`<path d="M-76-24 62-24l-11 88Q14 87-52 66Z" fill="${f.color}" stroke="${ink}" stroke-width="3.8" stroke-linejoin="round"/>
  <path d="M-68 11Q-7 33 59 7L55 37Q-10 57-62 36Z" fill="${cream}" opacity=".83"/>
  <path d="M-63-7l9 54 7 6-6-60Z" fill="#fff5e0" opacity=".24"/><ellipse cx="0" cy="42" rx="43" ry="17" fill="#fff3d7" opacity=".82"/><g transform="translate(2 42) scale(1.02)">${toppings(f.garnish)}</g>
  <path d="M-51 58q49 12 100-3" fill="none" stroke="${f.dark}" stroke-width="4" opacity=".4" stroke-linecap="round"/>`;
  return `${packaging?wrapper:shell}<g transform="translate(0 -25) scale(1 ${perspective}) translate(0 25)"><ellipse cx="-7" cy="-25" rx="74" ry="27" fill="#fff6e3" stroke="${ink}" stroke-width="3.4"/>
  ${closed?'':`<ellipse cx="-7" cy="-25" rx="65" ry="21" fill="${water>.06?f.broth:'#f8df9c'}" opacity="${.82+water*.17}"/><svg x="-72" y="-46" width="130" height="42" viewBox="-72 -46 130 42"><clipPath id="noodle-top-${f.garnish}"><ellipse cx="-7" cy="-25" rx="65" ry="21"/></clipPath><g clip-path="url(#noodle-top-${f.garnish})"><ellipse data-broth="1" cx="-7" cy="-25" rx="65" ry="${water?21:0}" fill="${f.broth}" opacity="0"/>${strands}${soft?`<g transform="translate(16 -25) rotate(-12) scale(.86)">${toppings(f.garnish)}</g><g transform="translate(-34 -15) rotate(12) scale(.45)">${toppings(f.garnish)}</g>`:added}</g></svg>`}</g>`;
}
export function lid(f){
  return `<path d="M57-17q15-7 28 2l-3 12-20 3z" fill="#fff2d8" stroke="${ink}" stroke-width="3"/>
  <ellipse cx="-7" cy="-25" rx="74" ry="27" fill="${f.color}" stroke="${ink}" stroke-width="3.6"/>
  <ellipse cx="-7" cy="-25" rx="64" ry="21" fill="${cream}"/>
  <path d="M-59-32q16-12 44-13" fill="none" stroke="#fffdf4" stroke-width="3.5" stroke-linecap="round"/>
  <g transform="translate(-7 -27) scale(.66)">${toppings(f.garnish)}</g>`;
}
export function packet(f,id,opened=false){
  const wrapper=[f.color,'#efb946',f.garnish==='greens'?'#83a74f':'#9ab45b'][id];
  const edge=[f.dark,'#9b641e','#576b36'][id];
  const bottom=opened?'Q16 39 8 29Q1 16-12 29L-18 39H-32':'L32 40l-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4H-32';
  const food= [
    `<path d="M-24 0h48q-4 17-24 17T-24 0Z" fill="#fff9e3" stroke="${edge}" stroke-width="2"/>
      <ellipse cy="-1" rx="23" ry="8" fill="${f.broth}" stroke="${edge}" stroke-width="2"/>
      <path d="M-12 0Q0-6 12-1M-8-12q-6-5 1-10m9 11q-5-6 1-10" fill="none" stroke="#fff4cf" stroke-width="2.5"/>
      <g transform="translate(5 -2) scale(.42)">${toppings(f.garnish)}</g>`,
    `<path d="M0-22C-6-13-17-3-17 5a17 17 0 0 0 34 0C17-3 7-13 0-22Z" fill="${f.broth}" stroke="#b16c20" stroke-width="2.5"/>
      <path d="M-6-9q-12 13-4 18" stroke="#fff8ce" stroke-width="4" fill="none"/><circle cx="7" cy="9" r="3" fill="#ffdb72"/>`,
    `<path d="M-27 0q0-10 13-10 6-11 14-5 7-6 15 5 12-1 13 10 0 13-28 13T-27 0Z" fill="#819f42" stroke="#596d31" stroke-width="2"/>
      <g transform="translate(0 -2) scale(.73)" stroke="#5d472d" stroke-width="1.1">${toppings(f.garnish)}</g>
      <ellipse cx="-13" cy="9" rx="6" ry="4" fill="#ffd671"/><ellipse cx="17" cy="7" rx="5" ry="4" fill="#f0955b"/>`
  ][id];
  return `<g data-packet-art="${id}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-34-37l3-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4-3 10 4 56${bottom}l-5-4 3-59Z" fill="${wrapper}" stroke="${edge}" stroke-width="3.4"/>
    <path d="M-29-29H29M-29-24H30M-29 24h58" fill="none" stroke="#fff0cc" stroke-width="2.7" opacity=".77"/>
    <path d="M-26-18l-2 31m54-30 2 31" stroke="#fff8dc" stroke-width="2.8" opacity=".55"/>
    <ellipse cy="-1" rx="25" ry="21" fill="#fff1cf" stroke="${edge}" stroke-width="1.6"/>
    ${food}
    ${opened?'<path d="M-18 38q17-23 26-9l6 5q-16-6-27 5Z" fill="#fff1ce" stroke-width="1.2" stroke="#b47759"/>':''}
    <circle cx="-27" cy="-19" r="2" fill="#fff9e4"/>
  </g>`;
}

export const KITCHEN_SINK=`
  <path d="M15 256q-3 1-5 10l-3 8q-3 9 9 10h133q12-1 10-10l-5-13q-2-5-8-5Z" fill="#bb846c" opacity=".28" transform="translate(1 3)"/>
  <path d="M19 251h125q7 0 9 6l7 18q2 6-5 7H13q-9 0-6-7l7-19q1-5 5-5Z" fill="#eee0db" stroke="#a2827b" stroke-width="3"/>
  <path d="M24 257h115q4 0 6 4l5 11q1 4-4 4H21q-5 0-4-4l4-11q1-4 3-4Z" fill="#aa9291" stroke="#c8b4ad" stroke-width="2"/>
  <path d="M30 259h104l-9 12H40Z" fill="#c5adab"/>
  <path d="M19 254h121M14 278h138" stroke="#fff1e6" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="84" cy="269" rx="8" ry="3.7" fill="#846d6a" stroke="#ead5c9" stroke-width="1.6"/>
  <path d="M81 269h6" stroke="#d7bdb3" stroke-width="1.5" stroke-linecap="round"/>
  <ellipse cx="46" cy="253" rx="15" ry="5" fill="#8d7a7d" stroke="#80676d" stroke-width="2"/>
  <path d="M45 247v-80c0-30 31-32 36-5" fill="none" stroke="#786b7f" stroke-width="14" stroke-linecap="round"/>
  <path d="M45 246v-79c0-30 31-32 36-5" fill="none" stroke="#bcb5c4" stroke-width="8" stroke-linecap="round"/>
  <path d="M42 197v-31q1-16 13-19" fill="none" stroke="#ebe2df" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M75 157l12-3 3 10-13 4Z" fill="#a3bfda" stroke="#796c7f" stroke-width="2" stroke-linejoin="round"/>
  <path d="M44 234h15v-7" fill="none" stroke="#786b7f" stroke-width="7" stroke-linecap="round"/>
  <path d="M44 233h14v-6" fill="none" stroke="#d6ccd1" stroke-width="3" stroke-linecap="round"/>`;

export const KITCHEN_STOVE=`
  <path d="M260 269h116l5 7H255Z" fill="#a76d56" opacity=".29"/>
  <path d="M267 230h104q6 0 8 10l5 18v6q0 8-9 8H264q-9 0-9-8v-7l6-20q2-7 6-7Z" fill="#c5ada9" stroke="#8f7376" stroke-width="3"/>
  <path d="M267 229h104q6 1 8 10l4 13q1 4-6 4H263q-7 0-5-5l4-15q2-6 5-7Z" fill="#e7d4cc" stroke="#fff0e5" stroke-width="2"/>
  <ellipse cx="322" cy="234" rx="27" ry="12" fill="#a58f87" stroke="#806c71" stroke-width="2.8"/>
  <ellipse cx="322" cy="234" rx="16" ry="6" fill="#716169" stroke="#d3b4a1" stroke-width="2.8"/>
  <path d="M288 241l6-13 15 2m47 11-6-13-15 2m-46 11 15 2m50-2-15 2" fill="none" stroke="#665b70" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M288 239l6-11m61 11-5-11" fill="none" stroke="#aaa0ad" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="325" cy="263" r="8" fill="#f5ddce" stroke="#7f6573" stroke-width="2.1"/>
  <path d="M325 259v7" stroke="#d77b60" stroke-width="4" stroke-linecap="round"/>`;
export const FORK=`<path d="M-6-37v26c0 8 5 10 6 16l-2 36q3 5 8 0L5 5c1-5 6-8 6-16v-26M0-38v22m5-22v22" fill="none" stroke="#9b7767" stroke-width="3.7" stroke-linecap="round"/><path d="M-5-35v25Q-5-4 1 0h3q6-4 6-10v-25M1 6l-1 32" fill="none" stroke="#fff5df" stroke-width="2.2" stroke-linecap="round"/>`;
export const SINK=`<ellipse cx="0" cy="16" rx="72" ry="27" fill="#88aab0" opacity=".25"/>
<path d="M-67-7h134L51 36q-51 15-102 0Z" fill="#8fbdc7" stroke="#688b95" stroke-width="3"/>
<ellipse cy="-3" rx="69" ry="24" fill="#d2e8e8" stroke="#688b95" stroke-width="3"/>
<ellipse cy="-3" rx="57" ry="17" fill="#92bdc9"/><ellipse cy="4" rx="9" ry="4" fill="#668b99"/>
<path d="M-57-6q8-6 21-8m61 28q17-4 28-12" stroke="#edf8f4" fill="none" stroke-linecap="round" stroke-width="3"/>`;
export const TAP=`<path d="M-28 15q-4-29 2-50 8-24 31-16 16 5 16 26v8" fill="none" stroke="#75888d" stroke-width="14" stroke-linecap="round"/>
<path d="M-30 13q-2-27 4-49 5-15 19-14 21 2 24 21" fill="none" stroke="#cce1df" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="-26" cy="14" rx="15" ry="7" fill="#a8c1bb" stroke="#75888d" stroke-width="2"/>
<path d="M-18 7h18q8 3 1 8H-18" fill="#f5a38c" stroke="#916757" stroke-width="2"/>`;
export const STOVE=`<path d="M-68-22h136l7 46q-1 9-9 9H-67q-8 0-8-9Z" fill="#cbc1bd" stroke="#806768" stroke-width="3"/>
<path d="M-66-24q62-11 133 0l5 29q-68 10-144 0Z" fill="#f3e2dc" stroke="#806768" stroke-width="3"/>
<ellipse cy="-12" rx="41" ry="12" fill="#8c6769"/><ellipse cy="-13" rx="32" ry="8" fill="#675458"/>
<path d="M-40-17l14 4m52 0 14-4M-9-23l4 7m10 0 5-7" stroke="#be9087" stroke-width="4" stroke-linecap="round"/>`;
export const KNOB=`<circle r="15" fill="#a9685d" stroke="#784f4a" stroke-width="3"/><circle cy="-2" r="11" fill="#ffddc4"/><path d="M0-8v7" stroke="#a9685d" stroke-width="3.2" stroke-linecap="round"/>`;
export function kettle(){
  return `<path d="M23-14c16-14 37-10 39 11C62 14 43 24 26 18" stroke="#976053" stroke-width="12" fill="none"/><path d="M25-14c15-13 33-9 35 10" stroke="#f6a28a" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M-26-3Q-39-12-50-28q-8-4-9 4 11 29 32 36" fill="#f7b19d" stroke="${ink}" stroke-width="3"/>
  <path d="M-28-14q8-16 26-17 23 0 32 17l9 42q-1 17-39 18-39 0-42-15Z" fill="#ffedce" stroke="${ink}" stroke-width="3.3"/>
  <path d="M-38 25q37 13 77 0v6q-6 17-43 15-31-1-37-14z" fill="#ee927e"/>
  <ellipse cy="-23" rx="29" ry="11" fill="#f69980" stroke="${ink}" stroke-width="3"/>
  <path d="M-8-31q0-11 9-11 8 1 8 11Z" fill="#f5a27e" stroke="${ink}" stroke-width="2.5"/>
  <path d="M-28-6q5-10 15-12" fill="none" stroke="#fff9e4" stroke-width="4" stroke-linecap="round"/>
  <rect x="-5" y="-7" width="17" height="36" rx="8" fill="#d4e7e3" stroke="#a97a66" stroke-width="2.2"/>
  <rect data-water x="-1" y="26" width="9" height="0" rx="4" fill="#78c2de"/>
  <g data-bubbles><circle r="1.8" cx="2" cy="18" fill="#e9f8fb"/><circle r="1.5" cx="7" cy="12" fill="#e9f8fb"/><circle r="1.4" cx="3" cy="6" fill="#e9f8fb"/></g><path d="M4 1h4M4 10h4M4 19h4" stroke="#f1faf3" stroke-width="1.7" stroke-linecap="round"/>`;
}
export const HAT=`<path d="M-20 6c-17-3-18-23-6-28 7-4 12-2 17 0 0-16 24-21 30-6 15-4 24 9 18 19-2 6-8 8-15 9v17H-21Z" fill="#fff7e6" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M-12 4q17 4 33 0m-21-17q0 7 3 12" stroke="#e7c6a5" stroke-width="3" fill="none" stroke-linecap="round"/>`;
export function cat(mood){
  const eyes=mood==='failure'?'<ellipse cx="-12" cy="3" rx="4" ry="6"/><ellipse cx="13" cy="3" rx="4" ry="6"/><ellipse cy="18" rx="5" ry="6"/>'
    :'<path d="M-18 4q6-7 11 0M7 4q6-7 11 0M-4 11q4 9 9 0" fill="none" stroke="#884c3c" stroke-width="2.9" stroke-linecap="round"/>';
  return `<ellipse cy="39" rx="37" ry="12" fill="#bb6f6051"/>
  <path d="M-31 36q-21-10-17-24 10-6 17 9M31 37q18-14 16-26-8-6-15 10" fill="#fff5df" stroke="${ink}" stroke-width="3"/>
  <path d="M-35 15q-11-10-7-32 2-4 20 3 23-10 45 0l17-7q5 11 0 29-5 19-39 22-27 0-36-15Z" fill="#fff7e5" stroke="${ink}" stroke-width="3.2"/>
  <g transform="translate(4 -25) scale(.62)">${HAT}</g><g fill="#884c3c">${eyes}</g><ellipse cx="-21" cy="11" rx="7" ry="4" fill="#f6b4a5"/><ellipse cx="22" cy="11" rx="7" ry="4" fill="#f6b4a5"/>
  <path d="M-13 27 0 31l15-6 3 10-16 8-16-7Z" fill="#f38978" stroke="${ink}" stroke-width="2"/>
  ${mood==='failure'?'<path d="M20 0l12 13m-62 4 8 3" stroke="#a38c83" stroke-width="4" stroke-linecap="round"/><path d="M42-5q11 16 1 16-9 0-1-16" fill="#89cfe3"/>':''}`;
}
export async function noodleArtwork(index){
  const f=FLAVORS[index],node=document.createElement('canvas');node.width=node.height=480;
  const ctx=node.getContext('2d');ctx.fillStyle='#ffe0ba';ctx.fillRect(0,0,480,480);
  const svg=stamp(cup(f,{water:1,soft:true}));
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
  ctx.drawImage(img,0,48,480,400);
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='900 35px "Spring Sans",sans-serif';ctx.fillText(f.name,240,420);
  return node;
}
