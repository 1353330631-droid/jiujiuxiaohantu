const base='/assets/festival/';
const names=[
  'kitchen-title','kitchen-home','kitchen-next','kitchen-done','kitchen-hearts',
  'flour','dumpling','pin','scallion','mushrooms','seasoning','meat','bowl-front','pot-front','board-grain',
  'wood-home','wood-settings','wood-continue','wood-fish','mallet','merit','award-continue',
  'apple-title','apple-back','apple','basket','peeler','apple-core','bin','apple-blessing','apple-tree-left','apple-tree-right',
  ...Array.from({length:4},(_,i)=>['kitchen-step-'+i,'kitchen-track-'+i]).flat(),
  ...Array.from({length:5},(_,i)=>'award-'+i),
];
const images=new Map();
export function festivalURL(name){return base+name+'.webp';}
export function festivalImage(name){
  if(!images.has(name)){
    const image=new Image();image.decoding='async';image.src=festivalURL(name);
    images.set(name,image);
  }
  return images.get(name);
}
export function preloadFestival(){for(const name of names)festivalImage(name);}
export function sprite(ctx,name,x,y,width,height){
  const image=festivalImage(name);
  if(!image.complete||!image.naturalWidth)return false;
  ctx.drawImage(image,x,y,width,height??width*image.naturalHeight/image.naturalWidth);
  return true;
}
export function labelArt(element,name){
  const image=festivalImage(name).cloneNode();
  image.alt='';image.className='festival-label-art';
  const label=document.createElement('span');label.className='sr-only';label.textContent=element.textContent;
  element.replaceChildren(label,image);
}
