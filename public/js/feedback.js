const preferenceKey='spring:game-sound';
let enabled=true;
try {enabled=localStorage.getItem(preferenceKey)!=='off';} catch {}
let audio,output,resuming;
const recent=new Map();

// Each note is start frequency, end frequency, delay, duration and oscillator shape.
const sounds={
  opening:[[392,392,0,.28,'sine'],[523,523,.14,.32,'triangle'],[659,659,.29,.38,'sine'],[784,784,.45,.45,'sine']],
  wood:[[315,186,0,.13,'sine'],[509,350,.005,.09,'sine'],[902,738,.009,.055,'triangle']],
  dough:[[237,98,0,.15,'sine'],[190,116,.027,.11,'triangle']],
  rolling:[[216,170,0,.10,'triangle'],[156,104,.012,.075,'sine']],
  ingredient:[[387,260,0,.09,'triangle'],[602,414,.031,.108,'sine']],
  stir:[[252,209,0,.09,'sine'],[312,170,.016,.10,'triangle']],
  pinch:[[542,311,0,.07,'sine'],[239,174,.014,.09,'triangle']],
  boil:[[135,202,0,.106,'sine'],[203,294,.047,.096,'sine'],[148,241,.132,.082,'sine']],
  ladle:[[319,565,0,.115,'sine'],[554,721,.047,.103,'sine']],
  peel:[[441,293,0,.102,'triangle'],[260,169,.024,.112,'sine']],
  core:[[292,125,0,.146,'triangle'],[198,151,.022,.164,'sine']],
  tap:[[420,500,0,.087,'sine']],
  bite:[[388,160,0,.105,'triangle'],[740,450,.022,.06,'sine']],
  brush:[[380,510,0,.09,'triangle']],
  fill:[[340,605,0,.14,'sine'],[645,760,.075,.13,'sine']],
  erase:[[400,226,0,.12,'triangle']],
  boss:[[185,91,0,.14,'triangle'],[350,222,.025,.1,'sine']],
  tile:[[294,235,0,.1,'triangle']],
  puzzle:[[392,503,0,.12,'triangle'],[587,698,.08,.14,'sine']],
  flip:[[626,344,0,.09,'triangle']],
  pair:[[523,640,0,.13,'sine'],[784,880,.075,.17,'sine']],
  mismatch:[[278,192,0,.13,'sine']],
  match:[[415,523,0,.12,'triangle'],[623,740,.043,.13,'sine'],[827,960,.086,.16,'sine']],
  decorate:[[240,376,0,.13,'triangle'],[456,502,.045,.12,'sine']],
  adjust:[[340,428,0,.08,'triangle']],
  catch:[[580,745,0,.10,'triangle'],[880,1120,.045,.16,'sine']],
  danger:[[220,108,0,.19,'triangle']],
  reset:[[280,348,0,.08,'triangle'],[419,515,.07,.13,'sine']],
  connect:[[368,523,0,.13,'sine'],[523,694,.08,.16,'sine']],
  spot:[[660,880,0,.11,'sine'],[988,1175,.07,.15,'sine']],
  hint:[[486,533,0,.12,'sine']],
  plant:[[308,523,0,.15,'sine'],[570,718,.068,.14,'sine']],
  water:[[614,432,0,.09,'sine'],[780,536,.07,.11,'sine']],
  complete:[[523,567,0,.2,'triangle'],[659,698,.09,.23,'sine'],[784,880,.18,.24,'sine']],
};
const palettes={
  dough:['#fff0d5','#f4cca9'],ingredient:['#f4ae91','#9db67d'],pinch:['#ffd197','#f6af96'],ladle:['#9fcce1','#f7e7b0'],core:['#b3cc9a','#e8af9c'],
  brush:['#9cb88b','#f5c993','#e7a4a3'],fill:['#91afc1','#b4c894','#e6a7a2'],
  erase:['#bbc7c0'],flip:['#b6c8b7','#e7c899'],boss:['#ecaa69','#e9c470'],tile:['#b3c6c4','#c6d6af'],puzzle:['#8db79c','#cdd7a0','#f3c780'],
  pair:['#e8be78','#a7c4a5','#f2ada7'],mismatch:['#d3aaa2'],match:['#f2bd84','#cbabc9','#9cbea1'],
  decorate:['#e6aa89','#df8c8a','#edbd7a'],adjust:['#dda587','#f0c488'],
  catch:['#f1b958','#d96957','#f5d181'],danger:['#ce655c','#dc9c8d'],reset:['#d58179','#e7ba88'],
  connect:['#a2b9d6','#e6a2a7','#a1c09e'],spot:['#f0c277','#94b9aa','#e5a6a4'],hint:['#ddad68'],
  plant:['#8eb98a','#b9cc8c','#edd191'],water:['#8ebaca','#b6d7d9'],complete:['#8fb18b','#eeb676','#e29993','#b2c7a1'],
};
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');

function savedVolume(key){
  try{
    const value=localStorage.getItem('spring:volume:'+key);
    if(value!==null&&Number.isFinite(Number(value)))return Math.min(1,Math.max(0,Number(value)));
  }catch{}
  return 1;
}
let sfxVolume=savedVolume('effects'),musicVolume=savedVolume('music');
export function volumeLevel(kind){return kind==='music'?musicVolume:sfxVolume;}
export function setVolumeLevel(kind,level){
  if(!Number.isFinite(level))return;
  level=Math.min(1,Math.max(0,level));
  if(kind==='music'){
    musicVolume=level;
    if(musicGain)musicGain.gain.setTargetAtTime(.17*level,audio.currentTime,.07);
  }else{
    sfxVolume=level;
    if(output)output.gain.setTargetAtTime(enabled?.52*level:0,audio.currentTime,.05);
  }
  try{localStorage.setItem('spring:volume:'+kind,String(level));}catch{}
}
export function soundEnabled(){return enabled;}
export function setSoundEnabled(next){
  enabled=Boolean(next);
  try{localStorage.setItem(preferenceKey,enabled?'on':'off');}catch{}
  if(output)output.gain.setValueAtTime(enabled ? .52*sfxVolume : 0,audio.currentTime);
  if(enabled){unlockSound();playSound('reset');}
}

function unlockSound(force=false){
  if(!enabled&&force!==true)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try {
    if(!audio){
      audio=new Audio();
      output=audio.createGain();output.gain.value=enabled?.52*sfxVolume:0;output.connect(audio.destination);
    }
    if(audio.state!=='running'&&!resuming){
      resuming=audio.resume().catch(()=>{}).finally(()=>{resuming=undefined;});
    }
  }catch{}
}
for(const event of ['pointerdown','touchend','keydown'])document.addEventListener(event,unlockSound,{capture:true,passive:true});

export function playSound(name){
  if(!enabled||!sounds[name])return;
  unlockSound();
  if(!audio)return;
  const now=performance.now();
  const limit=name==='brush'?110:65;
  if(now-(recent.get(name)??-500)<limit)return;
  recent.set(name,now);
  const play=()=>{
    if(!enabled||audio.state!=='running'||performance.now()-now>380)return;
    const start=audio.currentTime+.006;
    for(const [from,to,delay,duration,shape] of sounds[name]){
      const osc=audio.createOscillator(),volume=audio.createGain();
      const first=start+delay,end=first+duration;
      osc.type=shape;
      osc.frequency.setValueAtTime(from,first);
      osc.frequency.exponentialRampToValueAtTime(to,end);
      volume.gain.setValueAtTime(.0001,first);
      volume.gain.exponentialRampToValueAtTime(shape==='triangle'?.11:.16,first+.012);
      volume.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(volume);volume.connect(output);
      osc.onended=()=>{osc.disconnect();volume.disconnect();};
      osc.start(first);osc.stop(end+.01);
    }
  };
  if(resuming)resuming.then(play);else play();
}
function showEffect(name,anchor,point,label) {
  const colors=palettes[name];
  if(!colors||!anchor?.isConnected)return;
  const bounds=anchor.getBoundingClientRect();
  if(!bounds.width||!bounds.height)return;
  const center=point&&anchor instanceof HTMLCanvasElement
    ?[bounds.left+bounds.width*point[0]/anchor.width,bounds.top+bounds.height*point[1]/anchor.height]
    :[bounds.left+bounds.width/2,bounds.top+bounds.height/2];
  if(center[1]<0||center[1]>innerHeight)return;
  const effect=document.createElement('span');
  effect.className='game-feedback game-feedback-'+name;
  effect.setAttribute('aria-hidden','true');
  effect.style.left=center[0]+'px';effect.style.top=center[1]+'px';
  effect.style.setProperty('--fx-tint',colors[0]);
  const ring=document.createElement('i');ring.className='fx-ring';effect.append(ring);
  if(!reduced?.matches){
    const count=name==='complete'?12:name==='brush'?3:6;
    const range=name==='complete'?74:name==='brush'?17:34;
    for(let index=0;index<count;index++){
      const dot=document.createElement('i');dot.className='fx-dot';
      const angle=index/count*Math.PI*2+(name==='water'?-.5:0);
      const distance=range*(index%2 ? .75 : 1);
      dot.style.setProperty('--fx-x',Math.cos(angle)*distance+'px');
      dot.style.setProperty('--fx-y',Math.sin(angle)*distance+'px');
      dot.style.setProperty('--fx-tint',colors[index%colors.length]);
      effect.append(dot);
    }
  }
  if(label){const jump=document.createElement('b');jump.className='fx-label';jump.textContent=label;effect.append(jump);}
  document.body.append(effect);
  setTimeout(()=>effect.remove(),710);
}
export function clearFeedback(){
  for(const effect of document.querySelectorAll('.game-feedback'))effect.remove();
}
export function feedback(name,anchor,point,label){
  playSound(name);
  showEffect(name,anchor,point,label);
}

const melodies={
  winter:[60,64,67,64,62,65,69,65,60,64,67,72,69,67,64,62],
  spring:[67,69,72,76,74,72,69,67,65,69,72,74,76,74,72,69],
  dumpling:[65,69,72,69,67,71,74,71,65,69,72,77,74,72,69,67],
  wood:[55,62,67,69,62,60,57,62],
  apple:[72,76,79,76,74,77,81,77,76,79,84,79,77,74,72,67],
};
function preference(key){try{return localStorage.getItem('spring:'+key)!=='off';}catch{return true;}}
let musicOn=preference('music'), hapticsOn=preference('haptics'), melody='winter', loop, musicGain, note=0;
function writePreference(key,enabled){try{localStorage.setItem('spring:'+key,enabled?'on':'off');}catch{}}
export function musicEnabled(){return musicOn;}
export function vibrationEnabled(){return hapticsOn;}
export function setVibration(enabled){hapticsOn=enabled;writePreference('haptics',enabled);}
export function vibe(duration=14){if(hapticsOn&&typeof navigator.vibrate==='function')navigator.vibrate(duration);}
export function setMusicEnabled(enabled){musicOn=enabled;writePreference('music',enabled);enableMusic();}
export function musicScene(scene){
  if(scene===melody)return;
  melody=scene;
  stopMusic();
  enableMusic();
}
function stopMusic(){
  clearInterval(loop);loop=undefined;
  if(!musicGain)return;
  const gain=musicGain;musicGain=undefined;
  gain.gain.setTargetAtTime(.0001,audio.currentTime,.11);
  setTimeout(()=>gain.disconnect(),500);
}
function enableMusic(){
  if(!musicOn||document.hidden){stopMusic();return;}
  if(loop||audio?.state!=='running')return;
  note=0;musicGain=audio.createGain();musicGain.gain.value=.001;
  musicGain.connect(audio.destination);
  musicGain.gain.setTargetAtTime(.17*musicVolume,audio.currentTime,.25);
  const pattern=melodies[melody]||melodies.winter;
  const interval=melody==='wood'?950:420;
  const strike=()=>{
    if(audio.state!=='running')return;
    const osc=audio.createOscillator(),gain=audio.createGain();
    const t=audio.currentTime+.025;
    osc.type=note%4===0?'triangle':'sine';
    osc.frequency.value=440*2**((pattern[note++%pattern.length]-69)/12);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.16,t+.026);
    gain.gain.exponentialRampToValueAtTime(.0001,t+interval/1120);
    osc.connect(gain);gain.connect(musicGain);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start(t);osc.stop(t+interval/1000);
  };
  strike();loop=setInterval(strike,interval);
}
function wakeMusic(){
  unlockSound(true);
  if(resuming)resuming.then(enableMusic);
  else enableMusic();
}
document.addEventListener('pointerdown',wakeMusic,{passive:true});
document.addEventListener('keydown',wakeMusic,{passive:true});
document.addEventListener('visibilitychange',enableMusic);
window.addEventListener('pagehide',stopMusic);
