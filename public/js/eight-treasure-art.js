export const foodNames=['大枣','枸杞','葡萄干','糯米','红糖'];
export const order=[0,1,2,3,4,3];
export const assetRoot='/assets/eight-treasure/';
const grainShapes=[
  ['#a92817','#e44e2c','#ffab7e','M-11 0C-11-6-4-8 3-7 11-6 13 0 9 4 4 9-11 8-11 0Z'],
  ['#c83b1e','#fb6b35','#ffbb81','M-9 1C-8-4-2-6 4-5 12-4 10 3 3 5-4 8-10 6-9 1Z'],
  ['#a5721e','#dfae46','#ffe198','M-10 0C-10-5-4-7 1-6 8-7 12-1 10 3 7 9-9 8-10 0Z'],
  ['#e7ad78','#fff0d8','#fffbee','M-7 1C-7-3-3-5 1-4 6-4 8-1 7 2 5 7-7 6-7 1Z'],
  ['#794325','#b8682b','#e2a15c','M-5-2-2-5 3-4 6-1 4 4-2 5-6 2Z']
];
const grainDefs=grainShapes.map(([dark,light,shine,path],id)=>`<radialGradient id="et-color-${id}" cx="38%" cy="25%" r="80%"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
<g id="et-grain-${id}"><path d="${path}" fill="url(#et-color-${id})" stroke="${dark}" stroke-width=".45"/>
<path d="M-6-1q3-3 7-2" stroke="${shine}" stroke-width="${id===3?2:1.35}" stroke-linecap="round" fill="none"/>
${id<3?`<path d="M-7 2q5 2 10-1m-4 4q4 0 7-2" stroke="${dark}" stroke-width=".8" opacity=".65" stroke-linecap="round" fill="none"/>`:''}</g>`).join('');
export const foodSymbols=`<svg class="et-defs" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>${grainDefs}
<linearGradient id="et-ceramic" x2=".25" y2="1"><stop stop-color="#fff9e7"/><stop offset="1" stop-color="#e9ae88"/></linearGradient>
<linearGradient id="et-bamboo" x2=".2" y2="1"><stop stop-color="#ffda91"/><stop offset=".63" stop-color="#f6ae57"/><stop offset="1" stop-color="#df8b45"/></linearGradient>
<linearGradient id="et-pink" x2=".15" y2="1"><stop stop-color="#ffb29b"/><stop offset="1" stop-color="#df705f"/></linearGradient>
<linearGradient id="et-glass" x2="1" y2=".1"><stop stop-color="#fff5e6" stop-opacity=".50"/><stop offset=".34" stop-color="#fff8ee" stop-opacity=".11"/><stop offset=".78" stop-color="#fff6e8" stop-opacity=".24"/><stop offset="1" stop-color="#fffdf3" stop-opacity=".66"/></linearGradient>
<clipPath id="et-bowl-clip"><path d="M19 53C25 93 38 151 59 178C76 199 177 202 203 178C222 154 238 94 241 53Q130 105 19 53Z"/></clipPath>
</defs></svg>`;
const grain=(id,x,y,a=0,s=1)=>`<use href="#et-grain-${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${s.toFixed(2)})"/>`;
const wave=(i,n)=>((Math.sin(i*37.719+n*11.19)*13758.54)%1+1)%1;
const svg=(size,content)=>`<svg class="et-art" viewBox="${size}" aria-hidden="true">${content}</svg>`;

export function ingredientArt(id){
  const pieces=id===0?13:id===3?38:25;
  const food=Array.from({length:pieces},(_,i)=>{
    const r=Math.sqrt(i/pieces),a=i*2.4;
    return grain(id,49+Math.cos(a)*r*38,30+Math.sin(a)*r*14-r*3,
      wave(i,id)*80-40,(id===0?1.1:.92)+wave(i,14)*.28);
  }).join('');
  return svg('0 0 98 70',`<ellipse cx="50" cy="60" rx="39" ry="7" fill="#ad6036" opacity=".18"/>
    <path d="M5 31q5 31 40 34c28 2 44-10 49-34Z" fill="url(#et-ceramic)" stroke="#e3ac7e" stroke-width="2.1"/>
    <ellipse cx="49" cy="31" rx="44" ry="17" fill="#dba67c" stroke="#fff6e2" stroke-width="4"/>
    ${food}<path d="M6 33c7 24 76 26 87 0" fill="none" stroke="#fff6e2" stroke-width="4"/>`);
}

const heights=[184,165,145,126,99,79,50];
function layerFood(index,id){
  const top=heights[index+1],bottom=heights[index]+4;
  const fills=['#b33c24','#ec6233','#d2a243','#f6d5ae','#a75e32'];
  const pieces=Array.from({length:id===0?42:95},(_,i)=>{
    const x=12+wave(i,index+1)*238;
    const y=top+4+wave(i,22+index)*(bottom-top-3);
    return grain(id,x,y,wave(i,9)*135-67,(id===0?1.15:.87)+wave(i,1)*.42);
  }).join('');
  return `<path d="M0 ${top+2}Q63 ${top-7} 132 ${top+3}T260 ${top-1}V${bottom+6}H0Z" fill="${fills[id]}"/>${pieces}`;
}
const preparedLayers=order.map((id,index)=>layerFood(index,id));
export function glassBowl(layers=0,falling=null){
  const shown=preparedLayers.slice(0,layers).join('');
  const fallingFood=falling===null?'':`<g class="et-settle" clip-path="url(#et-bowl-clip)">${preparedLayers[falling]}</g>`;
  return svg('0 0 260 210',`<ellipse cx="130" cy="193" rx="85" ry="13" fill="#a85c39" opacity=".20"/>
    <path d="M17 52C22 96 41 167 61 185C79 201 180 203 201 184C224 162 240 99 243 52Z" fill="#edc2a1" opacity=".62"/>
    <ellipse cx="130" cy="53" rx="114" ry="33" fill="#fff0dc" fill-opacity=".32" stroke="#fff8ed" stroke-width="5"/>
    <g clip-path="url(#et-bowl-clip)">${shown}</g>${fallingFood}
    <path d="M17 52C22 96 41 167 61 185C79 201 180 203 201 184C224 162 240 99 243 52Z" fill="url(#et-glass)" stroke="#fff8ee" stroke-width="5"/>
    <path d="M17 54Q130 113 243 54M37 83Q44 127 59 148" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" opacity=".78"/>`);
}

export function fallingFood(id){
  return svg('0 0 180 190',Array.from({length:25},(_,i)=>`<g class="et-fall">${grain(id,50+wave(i,12)*80,16+wave(i,17)*48,wave(i,18)*180,.6+wave(i,101)*.75)}</g>`).join(''));
}

const petals=(x,y)=>`<g transform="translate(${x} ${y})" fill="#ef8367">${[0,72,144,216,288].map(a=>`<ellipse cy="-8" rx="5" ry="8" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ffd190"/></g>`;
export function ceramicBowl(filled=false){
  const topping=filled?Array.from({length:48},(_,i)=>{
    const angle=i*2.4,r=Math.sqrt(i/48);
    return grain(i%5===0?0:i%6===0?2:i%7===0?1:3,110+Math.cos(angle)*r*82,37+Math.sin(angle)*r*24,angle*40,1.15);
  }).join(''):'';

  return svg('0 0 220 132',`<path d="M14 36c10 63 36 92 95 92s86-29 97-92" fill="url(#et-ceramic)" stroke="#ca825f" stroke-width="3.5"/>
    <ellipse cx="110" cy="37" rx="96" ry="30" fill="#f3c9a8" stroke="#fff5e4" stroke-width="6"/>
    ${topping}<path d="M18 48Q104 93 203 48" fill="none" stroke="#ec785e" stroke-width="5"/>
    ${petals(76,91)}${petals(145,95)}<path d="M27 62q5 17 18 28" fill="none" stroke="#fff7e4" stroke-width="7" stroke-linecap="round"/>`);
}

export function riceCooker(withRice){
  const rice=withRice?Array.from({length:77},(_,i)=>grain(3,43+wave(i,4)*212,65+wave(i,6)*33,wave(i,8)*180,1.3)).join(''):'';
  return svg('0 0 300 176',`<ellipse cx="150" cy="164" rx="132" ry="12" fill="#a75838" opacity=".28"/>
    <path d="M51 143h39v23H55m155-23h39l-4 23h-35" fill="#b65b47"/>
    <path d="M24 71q0-16 19-25h212q19 9 20 25l-7 55q-4 28-38 33H67q-34 0-38-33Z" fill="url(#et-pink)" stroke="#b8604f" stroke-width="3"/>
    <path d="M28 86q49 29 242 0l-4 37q-5 17-37 24H68q-30-5-36-24Z" fill="url(#et-ceramic)"/>
    <ellipse cx="150" cy="64" rx="120" ry="35" fill="#76635a" stroke="#f8a08b" stroke-width="8"/>
    <ellipse cx="150" cy="67" rx="104" ry="24" fill="#998981"/>
    <g>${rice}</g><path d="M32 68q14 35 116 37t121-37" fill="none" stroke="#f59a84" stroke-width="8"/>
    <rect x="119" y="111" width="62" height="30" rx="14" fill="#ef9b3d" stroke="#f6cf91" stroke-width="3"/>
    <path d="M143 119a10 10 0 1 0 14 0m-7-4v10" fill="none" stroke="#fff5cf" stroke-width="3.5" stroke-linecap="round"/>`);
}

export function cookerLid(){
  return svg('0 0 280 114',`<ellipse cx="140" cy="57" rx="132" ry="51" fill="url(#et-ceramic)" stroke="#f79781" stroke-width="6"/>
    <ellipse cx="140" cy="63" rx="111" ry="34" fill="#a79183" stroke="#edc5ab" stroke-width="7"/>
    <ellipse cx="140" cy="66" rx="95" ry="24" fill="#bbaba3"/>
    <rect x="119" y="11" width="42" height="12" rx="6" fill="#e68772"/>`);
}

export function steamer(bottom=false){
  return svg('0 0 300 180',`${bottom?`<ellipse cx="150" cy="150" rx="144" ry="25" fill="#a96343" opacity=".22"/>
    <path d="M12 105h276v42q-6 24-138 27Q18 173 12 147Z" fill="url(#et-ceramic)" stroke="#cb9270" stroke-width="4"/><circle cx="150" cy="161" r="13" fill="#ef9a42" stroke="#ffd589" stroke-width="3"/><path d="M150 153v7m-5-4a7 7 0 1 0 10 0" fill="none" stroke="#fff2cb" stroke-width="2.5" stroke-linecap="round"/>`:''}
    <path d="M21 61h258v65q-6 27-128 29Q28 154 21 125Z" fill="url(#et-bamboo)" stroke="#c87939" stroke-width="3"/>
    <ellipse cx="150" cy="61" rx="129" ry="47" fill="#cc8649" stroke="#ffe0a5" stroke-width="7"/>
    <path d="M40 60h220M48 74h204m-181 13h158" stroke="#a35e32" stroke-width="5" opacity=".65" stroke-linecap="round"/>
    <path d="M23 104q34 30 124 30 93-1 130-30m-255 14q29 29 125 30 97-2 129-29" fill="none" stroke="#ec9c55" stroke-width="3"/>
    <path d="M29 76Q77 120 150 116T273 76" fill="none" stroke="#ffe1a1" stroke-width="4"/>`);
}

export function bambooLid(underside=false){
  if(underside)return svg('0 0 300 135',`<path d="M18 41h264v36c0 30-53 52-132 52S18 107 18 77Z" fill="url(#et-bamboo)" stroke="#f5bb75" stroke-width="4"/>
    <ellipse cx="150" cy="78" rx="132" ry="51" fill="#d98642" stroke="#ffcc81" stroke-width="7"/>
    <ellipse cx="150" cy="77" rx="113" ry="39" fill="#e79850"/>
    <path d="M59 55c20 45 102 62 178 42m-157-58c22 33 78 58 147 57M36 76q99 18 215-13M50 94q97 12 201-11" fill="none" stroke="#d18241" opacity=".68" stroke-width="3"/>`);

  return svg('0 0 300 110',`<path d="M18 48h264v35q0 23-132 23T18 83Z" fill="url(#et-bamboo)" stroke="#cc7a35" stroke-width="3"/>
    <ellipse cx="150" cy="46" rx="132" ry="38" fill="#ffc774" stroke="#ffdfa0" stroke-width="5"/>
    <path d="M30 43h240M49 29h202M52 61h194M91 15l95 60m-53-65 94 58m-149-48 81 60m58-56L93 74" stroke="#eaa056" stroke-width="3" fill="none" opacity=".75"/>
    <path d="M137 37v-9a13 11 0 0 1 26 0v9" fill="none" stroke="#bc763c" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 75q44 32 240 0" fill="none" stroke="#ffdf94" stroke-width="3"/>`);
}

export function plate(){
  return svg('0 0 300 105',`<ellipse cx="150" cy="73" rx="140" ry="25" fill="#a45637" opacity=".23"/>
    <ellipse cx="150" cy="54" rx="143" ry="44" fill="#e9ae93"/><ellipse cx="150" cy="47" rx="142" ry="43" fill="#fff4e4"/>
    <ellipse cx="150" cy="47" rx="131" ry="37" fill="none" stroke="#ef8b72" stroke-width="3"/>
    <ellipse cx="150" cy="47" rx="109" ry="29" fill="#f9dfc6"/>`);
}

export function finishedRice(standalone=false){
  const rice=Array.from({length:365},(_,i)=>{
    const y=29+wave(i,17)*116;
    const wide=Math.sqrt(1-Math.pow((146-y)/124,2))*112;
    const x=150+(wave(i,20)*2-1)*wide;
    return grain(3,x,y,wave(i,7)*155,.62+wave(i,1)*.48);
  }).join('');
  const trim=Array.from({length:24},(_,i)=>grain(i%4===0?3:0,57+i*8.15,135+Math.sin(i*Math.PI/23)*15,i*15,.48)).join('');
  const topping=Array.from({length:30},(_,i)=>{
    const a=i*2.4,r=14+Math.sqrt(i/30)*65;
    const id=i%7===0?0:i%3===0?1:2;
    return grain(id,150+Math.cos(a)*r,66+Math.sin(a)*r*.55,a*65,id===0?2.08:1.12);
  }).join('');
  const image=svg('0 0 300 180',`<path d="M37 127C47 58 72 21 150 21s105 37 114 106c0 42-227 42-227 0Z" fill="#e4ac73" stroke="#f9d5a4" stroke-width="3"/>
    ${rice}${trim}${topping}<path d="M52 109Q69 56 96 41" fill="none" stroke="#fff6da" stroke-width="4" stroke-linecap="round" opacity=".48"/>`);
  return standalone?image.replace('<svg class="et-art"', '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360"').replace('>',`><defs>${grainDefs}</defs>`):image;
}
