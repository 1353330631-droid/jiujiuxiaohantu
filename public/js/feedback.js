import {effects} from './audio-effects.js';

const preferenceKey='spring:game-sound';
let enabled=true;
try {enabled=localStorage.getItem(preferenceKey)!=='off';} catch {}
let audio,output,resuming;
const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)
  ||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let useMediaMusic=appleMobile||/Android|MicroMessenger/.test(navigator.userAgent)
  ||!(window.AudioContext||window.webkitAudioContext);
let media,mediaScene,mediaPending,mediaStarted=false,lastGesture,nativeEffect,nativeEffectPreview=false;
let requestedSession=false;
function requestPlaybackSession(){
  if(requestedSession)return;
  try{
    if(navigator.audioSession)navigator.audioSession.type='playback';
    requestedSession=true;
  }catch{}
}
const recent=new Map();

const palettes={
  tap:['#fff5d8','#abcce8'],unlock:['#f6cb73','#fff9e7'],collect:['#ffdc88','#a6cdaa'],award:['#efe1ff','#ffdb80'],blessing:['#f5a49e','#f9d46d'],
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
let christmasDucked=false;
let jumpMuted=false,jumpDucked=false,jumpGain;
let descentMuted=false,descentDucked=false,descentGain;
let balloonMuted=false,balloonDucked=false,balloonGain;
let noodleMuted=false,noodleDucked=false,noodleGain,noodleEffectGeneration=0;
const activeNoodleEffects=new Set();
let sfxVolume=savedVolume('effects'),musicVolume=savedVolume('music');
export function volumeLevel(kind){return kind==='music'?musicVolume:sfxVolume;}
export function setVolumeLevel(kind,level){
  if(!Number.isFinite(level))return;
  level=Math.min(1,Math.max(0,level));
  if(kind==='music'){
    musicVolume=level;
    if(musicTrack)musicTrack.gain.gain.setTargetAtTime(.44*level*sceneMusicLevel(musicTrack.scene),audio.currentTime,.07);
    if(media)updateMediaVolume();
    notifyAudio();
  }else{
    sfxVolume=level;
    if(output)output.gain.setTargetAtTime(enabled?.66*level:0,audio.currentTime,.05);
    if(nativeEffect){nativeEffect.volume=level;if(level===0)nativeEffect.pause();}
    if(loopMedia)loopMedia.volume=level;
    if(level===0)stopLoopSound(true);
  }
  try{localStorage.setItem('spring:volume:'+kind,String(level));}catch{}
}
export function soundEnabled(){return enabled;}
export function setSoundEnabled(next){
  enabled=Boolean(next);
  try{localStorage.setItem(preferenceKey,enabled?'on':'off');}catch{}
  if(output)output.gain.setValueAtTime(enabled ? .66*sfxVolume : 0,audio.currentTime);
  if(!enabled&&nativeEffect&&!nativeEffectPreview)nativeEffect.pause();
  if(!enabled)stopLoopSound(true);
  if(enabled){requestPlaybackSession();unlockSound(true);playSound('reset');}
}

function unlockSound(gesture=false){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try {
    if(!audio){
      audio=new Audio();
      output=audio.createGain();
      output.gain.value=enabled?.66*sfxVolume:0;
      const limiter=audio.createDynamicsCompressor();
      limiter.threshold.value=-11;limiter.ratio.value=7;
      output.connect(limiter);limiter.connect(audio.destination);
      audio.addEventListener('statechange',enableMusic);
    }
    if(audio.state!=='running'&&(!resuming||gesture)){
      const pending=audio.resume().catch(()=>{});
      resuming=pending;
      pending.then(()=>{if(resuming===pending)resuming=undefined;});
    }
  }catch{}
}


const assets=new Map();
const appleMusic='/assets/audio/apple.mp3?v=soft-bells';
function loadAudio(key){
  if(!assets.has(key)){
    const extension=key==='effects'||key.includes('/') ? '.wav' : '.mp3';
    const url=key==='apple' ? appleMusic : '/assets/audio/'+key+extension;
    const asset={file:fetch(url).then(response=>{
      if(!response.ok)throw new Error('音频加载失败');
      return response.arrayBuffer();
    })};
    asset.file.catch(()=>{if(assets.get(key)===asset)assets.delete(key);});
    assets.set(key,asset);
  }
  return assets.get(key);
}
function decodedAudio(key){
  const asset=loadAudio(key);
  if(!asset.decoded){
    asset.decoded=asset.file.then(bytes=>audio.decodeAudioData(bytes.slice(0)));
    asset.decoded.catch(()=>{asset.decoded=undefined;});
  }
  return asset.decoded;
}
loadAudio('effects');
if(!useMediaMusic){loadAudio('opening');loadAudio('winter');}

const recordedEffects=new Set(['kitchen/drop','apple/bite']);
const christmasEffect=name=>name.startsWith('christmas/');
const jumpEffect=name=>name.startsWith('jump/');
const descentEffect=name=>name.startsWith('descent/');
const balloonEffect=name=>name.startsWith('balloon/');
const cleanupEffect=name=>name.startsWith('ad-cleanup/');
const noodleEffect=name=>name.startsWith('noodles/');
const sceneEffectMuted=name=>(jumpEffect(name)&&jumpMuted)||(descentEffect(name)&&descentMuted)||(balloonEffect(name)&&balloonMuted)||(noodleEffect(name)&&noodleMuted);
const standaloneEffect=name=>recordedEffects.has(name)||christmasEffect(name)||jumpEffect(name)||descentEffect(name)||balloonEffect(name)||noodleEffect(name)||cleanupEffect(name)||name.startsWith('warm-tea/')||name.startsWith('cookie-bake/');
function playNativeEffect(name,preview){
  if(document.hidden||!foreground||sfxVolume===0||(!enabled&&!preview)||sceneEffectMuted(name))return;
  nativeEffect??=new Audio();
  nativeEffectPreview=preview;
  nativeEffect.volume=sfxVolume;
  const url=new URL('/assets/audio/'+(standaloneEffect(name)?name:'fx/'+name)+'.wav',location.href).href;
  if(nativeEffect.src!==url)nativeEffect.src=url;
  else nativeEffect.currentTime=0;
  nativeEffect.play().catch(()=>{});
}

export function playSound(name,{preview=false}={}){
  if((!enabled&&!preview)||sfxVolume===0||document.hidden||sceneEffectMuted(name)||(!effects[name]&&!standaloneEffect(name)))return;
  if(navigator.userActivation && !navigator.userActivation.hasBeenActive && !audio)return;
  unlockSound();
  const now=performance.now();
  const limit=name==='wood'||recordedEffects.has(name)?0:name==='brush'||name==='rolling'||name==='stir'||name==='peel'?95:35;
  if(now-(recent.get(name)??-500)<limit)return;
  recent.set(name,now);
  if(!audio||(useMediaMusic&&(preview||audio.state!=='running'))){
    playNativeEffect(name,preview);
    return;
  }
  const generation=noodleEffectGeneration;
  Promise.all([decodedAudio(standaloneEffect(name)?name:'effects'),resuming]).then(([buffer])=>{
    if((!enabled&&!preview)||document.hidden||performance.now()-now>480||sceneEffectMuted(name)||(noodleEffect(name)&&generation!==noodleEffectGeneration))return;
    if(audio.state!=='running'){playNativeEffect(name,preview);return;}
    const source=audio.createBufferSource();
    source.buffer=buffer;
    const previewGain=preview?audio.createGain():null;
    if(previewGain){previewGain.gain.value=.56*sfxVolume;previewGain.connect(audio.destination);}
    if(jumpEffect(name)&&!jumpGain){jumpGain=audio.createGain();jumpGain.connect(output);}
    if(descentEffect(name)&&!descentGain){descentGain=audio.createGain();descentGain.connect(output);}
    if(balloonEffect(name)&&!balloonGain){balloonGain=audio.createGain();balloonGain.connect(output);}
    if(noodleEffect(name)&&!noodleGain){noodleGain=audio.createGain();noodleGain.connect(output);}
    source.connect(previewGain||(jumpEffect(name)?jumpGain:descentEffect(name)?descentGain:balloonEffect(name)?balloonGain:noodleEffect(name)?noodleGain:output));
    if(noodleEffect(name))activeNoodleEffects.add(source);
    source.onended=()=>{activeNoodleEffects.delete(source);source.disconnect();previewGain?.disconnect();};
    if(standaloneEffect(name))source.start();
    else{const [offset,length]=effects[name];source.start(0,offset/22050,length/22050);}
  }).catch(()=>{if(performance.now()-now<480&&(!noodleEffect(name)||generation===noodleEffectGeneration))playNativeEffect(name,preview);});
}
const loopEffects=new Set(['kitchen/rolling','kitchen/stir','kitchen/boil','apple/peel','christmas/ambience','descent/wind','balloon/inflate','noodles/tap-flow','noodles/boil-bubbles','noodles/pour','noodles/peel','couplet/paper','ad-cleanup/paper','ad-cleanup/tape','warm-tea/boil','warm-tea/water','warm-tea/pour','cookie-bake/fan']);
let loopTrack,loopMedia;
const fadingNoodleMedia=new Set();
let loopVersion=0;
let loopWanted;
let loopRetryAt=0;

function preloadEffects(names){
  for(const name of names){
    if(audio?.state==='running')decodedAudio(name).catch(()=>{});
    else loadAudio(name);
  }
}
export function preloadKitchenSounds(){preloadEffects(['kitchen/rolling','kitchen/stir','kitchen/boil','kitchen/drop']);}
export function preloadChristmasSounds(){
  preloadEffects(['select','switch','light-low','light-mid','light-high','shine','celebrate','move','ambience','chime','wire','glass','gold','candy','ice','bell','silk','leaf','biscuit','cloth','paper','ornament','felt','wreath','heart','wrap','drum','metal','angel'].map(name=>'christmas/'+name));
}
export function preloadNoodleAudio(){preloadEffects(['button','choose','move','place','paper','tear','peel','powder','oil','bits','switch','tap-flow','ignite','boil-bubbles','ding','boom','pour','seal','insert','tick','shine','slurp','chew','win'].map(name=>'noodles/'+name));}
export function preloadBalloonAudio(){preloadEffects(['button','touch','arrive','release','inflate','pop','win'].map(name=>'balloon/'+name));}
export function preloadDescentAudio(){preloadEffects(['button','swoosh','near','heal','shield','block','expire','star','hit','low','over','wind'].map(name=>'descent/'+name));}
export function preloadJumpAudio(){preloadEffects(['bounce','land','perfect','slide','warning','fall','weekend','button'].map(name=>'jump/'+name));}
export function preloadAppleSounds(){preloadEffects(['apple/peel','apple/bite']);}
export function stopLoopSound(immediate=false){
  loopVersion++;
  loopWanted=undefined;
  loopRetryAt=0;
  if(immediate){
    for(const media of fadingNoodleMedia)media.pause();
    fadingNoodleMedia.clear();
  }
  if(loopMedia&&!immediate&&!loopMedia.paused&&loopMedia.src.includes('/audio/noodles/')){
    const media=loopMedia, start=performance.now(), volume=media.volume;
    fadingNoodleMedia.add(media);
    loopMedia=undefined;
    const fade=now=>{
      if(!fadingNoodleMedia.has(media))return;
      media.volume=volume*Math.max(0,1-(now-start)/110);
      if(media.volume>0){requestAnimationFrame(fade);return;}
      media.pause();
      fadingNoodleMedia.delete(media);
    };
    requestAnimationFrame(fade);
  }else if(loopMedia)loopMedia.pause();
  if(!loopTrack)return;
  const {source,gain}=loopTrack;
  loopTrack=undefined;
  const now=audio.currentTime;
  if(immediate)gain.disconnect();
  else gain.gain.setTargetAtTime(0,now,.018);
  source.stop(now+(immediate?0:.075));
}
export function setDescentWind(speed){
  const amount=Math.max(0,Math.min(1,(speed-96)/96));
  if(loopWanted!=='descent/wind')return;
  if(loopTrack){
    loopTrack.gain.gain.setTargetAtTime(.42+amount*.4,audio.currentTime,.24);
    loopTrack.source.playbackRate.setTargetAtTime(.93+amount*.16,audio.currentTime,.25);
  }else if(loopMedia){
    loopMedia.volume=sfxVolume*(.42+amount*.4);
    loopMedia.playbackRate=.93+amount*.16;
  }
}
export function setNoodleBoilLevel(ratio){
  if(loopWanted!=='noodles/boil-bubbles')return;
  const level=.36+.60*Math.max(0,Math.min(1,ratio));
  if(loopTrack)loopTrack.gain.gain.setTargetAtTime(level,audio.currentTime,.16);
  else if(loopMedia)loopMedia.volume=sfxVolume*level;
}
export function preloadWarmTeaAudio(){
  preloadEffects(['knock','lid','scoop','leaves','switch','boil','ding','water','ambience','ripple','pour','cup','sip','win'].map(name=>'warm-tea/'+name));
}
export function preloadCleanupAudio(){
  preloadEffects(['lift','paper','snap','tape','tape-off','scrap'].map(name=>'ad-cleanup/'+name));
}
let cleanupMotion=0;
export function setCleanupMotion(speed){
  cleanupMotion=Math.max(0,Math.min(1,speed));
  if(!loopWanted?.startsWith('ad-cleanup/'))return;
  const rate=.72+cleanupMotion*.64, level=.46+cleanupMotion*.50;
  if(loopTrack){
    loopTrack.source.playbackRate.setTargetAtTime(rate,audio.currentTime,.016);
    loopTrack.gain.gain.setTargetAtTime(level,audio.currentTime,.016);
  }else if(loopMedia){
    loopMedia.playbackRate=rate;loopMedia.volume=sfxVolume*level;
  }
}
export function playLoopSound(name,{offset=0}={}){
  if(!loopEffects.has(name)||sceneEffectMuted(name)||!enabled||sfxVolume===0||document.hidden||!foreground)return;
  if(loopWanted===name)return;
  if(performance.now()<loopRetryAt)return;
  stopLoopSound();
  loopWanted=name;
  const version=loopVersion;
  const fallback=()=>{
    if(version!==loopVersion)return;
    loopMedia??=new Audio();
    loopMedia.loop=name!=='balloon/inflate';
    loopMedia.playbackRate=1;
    loopMedia.volume=sfxVolume*(name==='descent/wind'?.42:name==='noodles/boil-bubbles'?.36:1);
    const url=new URL('/assets/audio/'+name+'.wav',location.href).href;
    if(loopMedia.src!==url)loopMedia.src=url;
    if(cleanupEffect(name))setCleanupMotion(cleanupMotion);
    if(name==='balloon/inflate'){
      const seek=()=>{if(version===loopVersion&&loopMedia.src===url)loopMedia.currentTime=Math.min(offset,5);};
      if(loopMedia.readyState>0)seek();
      else loopMedia.addEventListener('loadedmetadata',seek,{once:true});
    }
    Promise.resolve(loopMedia.play()).catch(()=>{
      if(version!==loopVersion)return;
      loopWanted=undefined;
      loopRetryAt=performance.now()+300;
    });
  };
  if(audio?.state!=='running'){fallback();return;}
  decodedAudio(name).then(buffer=>{
    if(version!==loopVersion)return;
    if(audio.state!=='running'){fallback();return;}
    const source=audio.createBufferSource();
    const gain=audio.createGain();
    const now=audio.currentTime;
    source.buffer=buffer;
    source.loop=name!=='balloon/inflate';
    gain.gain.value=0;
    source.connect(gain);
    gain.connect(output);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    gain.gain.setTargetAtTime(name==='descent/wind'?.42:name==='noodles/boil-bubbles'?.36:1,now,.021);
    source.start(0,Math.min(offset,Math.max(0,buffer.duration-.04)));
    loopTrack={source,gain};
    if(cleanupEffect(name))setCleanupMotion(cleanupMotion);
  }).catch(fallback);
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

const tracks=new Set(['opening','winter','spring','dumpling','wood','apple','puzzle','festival','christmas','jump','descent','balloon','noodles','couplet','ad-cleanup','warm-tea','cookie-bake']);
function preference(key){try{return localStorage.getItem('spring:'+key)!=='off';}catch{return true;}}
let musicOn=preference('music'),hapticsOn=preference('haptics');
let melody='opening',musicTrack,wantedTrack,version=0,foreground=true,previewTimer,quietUntil=0;
let previewScene;
const pausedAt=new Map();
function writePreference(key,enabled){try{localStorage.setItem('spring:'+key,enabled?'on':'off');}catch{}}
function notifyAudio(){document.dispatchEvent(new Event('spring-audiochange'));}
export function musicEnabled(){return musicOn;}
export function musicPlaying(){
  if(!musicOn||musicVolume===0||!foreground||document.hidden)return false;
  return useMediaMusic
    ?Boolean(mediaStarted&&!media.paused)
    :Boolean(musicTrack&&audio?.state==='running');
}
export function vibrationEnabled(){return hapticsOn;}
export function setVibration(enabled){hapticsOn=enabled;writePreference('haptics',enabled);}
export function vibe(duration=14){if(hapticsOn&&typeof navigator.vibrate==='function')navigator.vibrate(duration);}
export function setMusicEnabled(enabled){
  musicOn=Boolean(enabled);
  previewScene=undefined;clearTimeout(previewTimer);
  writePreference('music',musicOn);
  if(musicOn)wakeAudio(true);
  else stopMusic();
  notifyAudio();
}
let externalMusic=false;
export function setExternalMusic(active){
  externalMusic=active;
  if(active)stopMusic();
  else enableMusic();
}
export function musicScene(scene){
  melody=tracks.has(scene)?scene:'winter';
  previewScene=undefined;clearTimeout(previewTimer);
  if(musicOn&&!useMediaMusic)loadAudio(melody);
  enableMusic();
}
export function previewMusic(scene){
  previewScene=tracks.has(scene)?scene:'winter';
  clearTimeout(previewTimer);
  wakeAudio(true);
  previewTimer=setTimeout(()=>{previewScene=undefined;enableMusic();},8500);
}
function fadeTrack({immediate=false,remember=false}={}){
  if(!musicTrack)return;
  const previous=musicTrack;musicTrack=undefined;
  const now=audio.currentTime;
  if(remember&&!previous.preview){
    const elapsed=Math.max(0,now-previous.start);
    pausedAt.set(previous.scene,(previous.offset+elapsed)%previous.source.buffer.duration);
  }
  if(immediate||audio.state!=='running'){
    previous.gain.disconnect();
    previous.source.stop();
    quietUntil=now;
    return;
  }
  previous.gain.gain.setTargetAtTime(0,now,.065);
  quietUntil=now+.24;
  previous.source.stop(quietUntil);
}
function stopMusic(options){
  version++;
  wantedTrack=undefined;
  fadeTrack(options);
  if(media){mediaStarted=false;mediaPending=undefined;media.pause();}
  notifyAudio();
}
function sceneMusicLevel(scene){
  if(scene==='noodles')return noodleMuted ? 0 : noodleDucked ? .24 : .62;
  if(scene==='balloon')return balloonMuted ? 0 : balloonDucked ? .30 : 1;
  if(scene==='descent')return descentMuted ? 0 : descentDucked ? .28 : 1;
  if(scene==='jump')return jumpMuted ? 0 : jumpDucked ? .43 : 1;
  return scene==='christmas'&&christmasDucked ? .36 : 1;
}
function refreshJumpAudio(){
  if(musicTrack?.scene==='jump')musicTrack.gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel('jump'),audio.currentTime,.06);
  if(mediaScene==='jump')updateMediaVolume();
}
export function setJumpAudio(muted){
  jumpMuted=Boolean(muted);
  if(jumpGain)jumpGain.gain.setValueAtTime(jumpMuted?0:1,audio.currentTime);
  if(jumpMuted&&nativeEffect?.src.includes('/audio/jump/'))nativeEffect.pause();
  refreshJumpAudio();
}
export function duckJumpMusic(value){jumpDucked=Boolean(value);refreshJumpAudio();}
export function setDescentAudio(muted,ducked=false){
  descentMuted=Boolean(muted);
  descentDucked=Boolean(ducked);
  if(descentGain)descentGain.gain.setValueAtTime(descentMuted?0:1,audio.currentTime);
  if(descentMuted&&nativeEffect?.src.includes('/audio/descent/'))nativeEffect.pause();
  if(musicTrack?.scene==='descent')musicTrack.gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel('descent'),audio.currentTime,.09);
  if(mediaScene==='descent')updateMediaVolume();
}
export function setBalloonAudio(muted,ducked=false){
  balloonMuted=Boolean(muted);
  balloonDucked=Boolean(ducked);
  if(balloonGain)balloonGain.gain.setValueAtTime(balloonMuted?0:1,audio.currentTime);
  if(balloonMuted&&nativeEffect?.src.includes('/audio/balloon/'))nativeEffect.pause();
  if(musicTrack?.scene==='balloon')musicTrack.gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel('balloon'),audio.currentTime,.075);
  if(mediaScene==='balloon')updateMediaVolume();
}
export function stopNoodleEffects(){
  noodleEffectGeneration++;
  for(const source of activeNoodleEffects)source.stop();
  activeNoodleEffects.clear();
  if(nativeEffect?.src.includes('/audio/noodles/'))nativeEffect.pause();
}
export function setNoodleAudio(muted,ducked=false){
  noodleMuted=Boolean(muted);
  noodleDucked=Boolean(ducked);
  if(noodleGain)noodleGain.gain.setValueAtTime(noodleMuted?0:1,audio.currentTime);
  if(noodleMuted)stopNoodleEffects();
  if(musicTrack?.scene==='noodles')musicTrack.gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel('noodles'),audio.currentTime,.075);
  if(mediaScene==='noodles')updateMediaVolume();
}
export function duckChristmasMusic(value){
  christmasDucked=Boolean(value);
  if(musicTrack?.scene==='christmas')musicTrack.gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel('christmas'),audio.currentTime,.18);
  if(mediaScene==='christmas')updateMediaVolume();
}
function updateMediaVolume(){
  media.muted=musicVolume===0||(mediaScene==='jump'&&jumpMuted)||(mediaScene==='descent'&&descentMuted)||(mediaScene==='balloon'&&balloonMuted)||(mediaScene==='noodles'&&noodleMuted);
  media.volume=musicVolume*sceneMusicLevel(mediaScene);
}
function playMediaMusic(gesture=false){
  if(externalMusic||(!musicOn&&!previewScene)||document.hidden||!foreground){
    if(media&&!media.paused)stopMusic();
    return;
  }
  if(!media){
    if(!gesture)return;
    media=new Audio();
    media.preload='auto';
    media.loop=true;
    media.setAttribute('playsinline','');
    for(const event of ['playing','pause','waiting','ended','error']){
      media.addEventListener(event,()=>{
        mediaStarted=event==='playing'&&!media.paused;
        notifyAudio();
      });
    }
  }
  const scene=previewScene||melody;
  if(mediaScene!==scene){
    if(mediaScene&&!previewScene&&media.currentTime>0)pausedAt.set(mediaScene,media.currentTime);
    mediaScene=scene;
    mediaStarted=false;
    mediaPending=undefined;
    media.src=scene==='apple'?appleMusic:'/assets/audio/'+scene+'.mp3';
    const offset=previewScene?0:pausedAt.get(scene)||0;
    if(offset){
      const url=media.src;
      media.addEventListener('loadedmetadata',()=>{
        if(media.src===url&&offset<media.duration)media.currentTime=offset;
      },{once:true});
    }
  }
  updateMediaVolume();
  if(mediaPending||(!media.paused&&!media.error))return;
  if(media.error)media.load();
  // Call play directly in the touch/click callback. Fetching or decoding first
  // can lose user activation in Safari and embedded mobile browsers.
  const pending=media.play();
  mediaPending=pending;
  Promise.resolve(pending).catch(()=>{}).finally(()=>{
    if(mediaPending!==pending)return;
    mediaPending=undefined;
    notifyAudio();
  });
}
function enableMusic(){
  if(useMediaMusic){playMediaMusic();return;}
  if(externalMusic||(!musicOn&&!previewScene)||document.hidden||!foreground||audio?.state!=='running'){
    if(musicTrack||wantedTrack)stopMusic({immediate:true,remember:true});
    return;
  }
  const scene=previewScene||melody;
  if(wantedTrack===scene)return;
  if(musicTrack?.scene===scene){
    if(wantedTrack){version++;wantedTrack=undefined;}
    return;
  }
  const request=++version;
  wantedTrack=scene;
  decodedAudio(scene).then(buffer=>{
    if(request!==version)return;
    wantedTrack=undefined;
    if(externalMusic||(!musicOn&&!previewScene)||document.hidden||!foreground||audio.state!=='running')return;
    fadeTrack();
    const source=audio.createBufferSource(),gain=audio.createGain();
    source.buffer=buffer;source.loop=true;
    gain.gain.value=0;
    source.connect(gain);gain.connect(audio.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    const when=Math.max(audio.currentTime,quietUntil-.025);
    const preview=Boolean(previewScene);
    const offset=preview?0:pausedAt.get(scene)||0;
    if(!preview)pausedAt.delete(scene);
    source.start(when,offset);
    gain.gain.setTargetAtTime(.44*musicVolume*sceneMusicLevel(scene),when,.15);
    musicTrack={scene,source,gain,start:when,offset,preview};
    notifyAudio();
  }).catch(()=>{
    if(request===version){wantedTrack=undefined;notifyAudio();}
  });
}
export function wakeAudio(force=false){
  if(!musicOn&&!enabled&&force!==true)return;
  if(force){
    requestPlaybackSession();
    // A second deliberate gesture can recover if the Web Audio graph never
    // entered running state or its background track failed to decode.
    if(!useMediaMusic&&musicOn&&musicVolume>0&&lastGesture!==undefined
       &&performance.now()-lastGesture>1400&&!musicPlaying()){
      stopMusic({immediate:true});
      useMediaMusic=true;
    }
    lastGesture??=performance.now();
  }
  if(useMediaMusic)playMediaMusic(force);
  unlockSound(force);
  if(!audio)return;
  decodedAudio('effects').catch(()=>{});
  if(!useMediaMusic){
    if(resuming)resuming.then(enableMusic);
    else enableMusic();
  }
}
for(const event of ['pointerdown','touchend','keydown','click']){
  document.addEventListener(event,event=>{
    if(!event.isTrusted||event.target.closest?.('[data-music-control]'))return;
    wakeAudio(true);
  },{capture:true,passive:true});
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopLoopSound(true);nativeEffect?.pause();stopMusic({immediate:true,remember:true});}
  else if(audio||media)wakeAudio();
});
window.addEventListener('pagehide',()=>{foreground=false;stopLoopSound(true);nativeEffect?.pause();stopMusic({immediate:true,remember:true});});
window.addEventListener('pageshow',()=>{foreground=true;if(audio||media)wakeAudio();});
