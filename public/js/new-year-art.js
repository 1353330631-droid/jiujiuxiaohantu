export const newYearAssets='/assets/new-year-confetti/';
export const wandNames=['星星','爱心','弯月','云朵','蝴蝶','花朵','猫咪','雪花','礼物','灯笼'];
const silhouettes=[
  'M100 14Q110 14 116 28L134 61 171 68Q189 71 184 88L151 121 157 158Q159 177 142 174L100 153 62 173Q43 181 44 159L49 121 18 91Q6 75 25 69L65 60 84 27Q90 14 100 14Z',
  'M100 171C76 147 17 115 17 66C17 22 64 13 100 47C136 13 183 22 183 66C183 115 124 147 100 171Z',
  'M116 13C49 6 14 61 24 111C34 159 92 192 141 160C170 142 181 118 181 98C152 134 100 120 86 88C75 62 87 30 116 13Z',
  'M40 141C5 140 10 91 34 80Q39 57 66 58C68 17 139 15 146 66C188 57 198 105 175 132Q165 141 145 141Z',
  'M100 88C64 19 11 16 17 57C20 79 38 101 57 108C20 110 29 155 56 153C78 152 91 135 100 118C109 135 122 152 144 153C171 155 180 110 143 108C162 101 180 79 183 57C189 16 136 19 100 88Z',
  'M100 17C121 17 134 34 135 54C159 45 178 60 182 80C186 99 175 115 154 120C166 140 155 163 135 168C119 173 104 161 100 150C96 161 81 173 65 168C45 163 34 140 46 120C25 115 14 99 18 80C22 60 41 45 65 54C66 34 79 17 100 17Z',
  'M36 77Q22 24 40 24Q52 24 75 50Q100 43 125 50Q148 24 160 24Q178 24 164 77C206 127 163 161 100 161C37 161-6 127 36 77Z',
  'M100 26V157M43 59l114 66m0-66L43 125M80 33l20 20 20-20m-40 117 20-20 20 20m-76-68 27-8-7-27m72 0-7 27 27 8m-112 19 27 8-7 27m72 0-7-27 27-8',
  'M25 74Q25 65 36 65h128q11 0 11 9v22h-9v51q0 11-11 11H45q-11 0-11-11V96h-9Z',
  'M22 97C22 51 63 43 100 43S178 51 178 97C178 139 143 155 100 155S22 139 22 97Z',
];
export const bow='<path fill="#f65d74" d="M-7 4C-18 17-26 40-48 51l-5-14-17-4C-49 13-32 0-19-4m26 8C18 17 26 40 48 51l5-14 17-4C49 13 32 0 19-4"/><path fill="#f65f76" d="M0 4C-19-17-60-32-62-13c-3 12-3 45 13 47C-28 37-10 25 0 16c10 9 28 21 49 18 16-2 16-35 13-47C60-32 19-17 0 4Z"/><path d="M-51 28Q-26 26-10 15m61 13Q26 26 10 15m-37-9 15 4m39-4-15 4" stroke="#cc405e" stroke-width="4" stroke-linecap="round" fill="none"/><circle r="12" cy="10" fill="#f97984"/>';
export function wandArt(index,{sprite=false}={}){
  const shape=silhouettes[index];
  const accent=[
    '', '', '', '', '<path d="M100 78v46m0-43-13-14m13 14 13-14" stroke="#e9a842" stroke-width="5" stroke-linecap="round"/>',
    '<circle cx="100" cy="92" r="22" fill="#fff0c0"/>',
    '<path d="M66 102h1m66 0h1m-41 10q7 8 14 0" stroke="#d69a45" stroke-width="6" stroke-linecap="round" fill="none"/>',
    '',
    '<path d="M100 65v89M35 96h130M100 62C83 62 63 56 63 43 63 24 94 32 100 62Zm0 0c17 0 37-6 37-19 0-19-31-11-37 19Z" stroke="#f37770" stroke-width="8" fill="none"/>',
    '<path d="M78 48h44m-46 101h48" stroke="#f47770" stroke-width="20" stroke-linecap="round"/><path d="M100 39C66 0 134 0 100 39Zm-16 10c-21 20-21 80 0 99m32-99c21 20 21 80 0 99" stroke="#f1ad43" stroke-width="6" fill="none"/>'
  ][index];
  const rays=Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30+10} 100 94)" d="M97 -38Q102 -47 106 -38L102 -13Q100 -8 98 -13Z" fill="${i%3===0?'#ff819a':'#ffe2a1'}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="290" height="355" viewBox="-45 -51 290 355" aria-hidden="true"><defs>
    <linearGradient id="ny-wand-gold" x2="0" y2="1"><stop stop-color="#ffeaa4"/><stop offset="1" stop-color="#ffda77"/></linearGradient>
    <pattern id="ny-wand-stripe" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(58)"><path fill="#ffebc6" d="M0 0h28v28H0z"/><path fill="#f8677a" d="M0 0h14v28H0z"/></pattern>
    </defs>${sprite?'':`<g class="ny-rays">${rays}</g>`}<rect x="87" y="155" width="26" height="143" rx="13" fill="url(#ny-wand-stripe)"/>
    <path class="ny-gold" d="${shape}" fill="${index===7?'none':'url(#ny-wand-gold)'}" stroke="#ffcb58" stroke-width="${index===7?12:14}" stroke-linejoin="round" stroke-linecap="round"/>
    ${accent}<g transform="translate(100 173) scale(.9)">${bow}</g></svg>`;
}
