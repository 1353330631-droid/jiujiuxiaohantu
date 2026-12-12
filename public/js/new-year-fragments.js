import {wandArt} from './new-year-art.js';

const shapeWidth=290,shapeHeight=355,left=-45,top=-51,lifetime=1.65;
const headPieces=[5,4,5,5,4,5,6,6,5,8];
const atlases=new Map();

function fragmentRegions(index){
  const regions=[];
  const divisions=headPieces[index];
  for(let i=0;i<divisions;i++){
    const angle=(i/divisions-.25)*Math.PI*2;
    const edge=side=>[100+Math.cos(angle+side*Math.PI/divisions)*280,
      93+Math.sin(angle+side*Math.PI/divisions)*280];
    const path=new Path2D();
    path.rect(left,top,shapeWidth,216);
    const slice=new Path2D();
    slice.moveTo(100,93);
    slice.lineTo(...edge(-1));
    slice.lineTo(...edge(1));slice.closePath();
    regions.push({path,slice,x:100+Math.cos(angle)*47,y:93+Math.sin(angle)*47,angle});
  }
  for(const [x,y,w,h,angle] of [
    [left,165,119,51,-2.6],[74,165,52,48,-1.3],[126,165,119,51,-.55],
    [left,216,119,82,-2.2],[126,216,119,82,-.85],
    [74,213,52,19,-2.35],[74,232,52,23,-.6],[74,255,52,20,-2.75],[74,275,52,25,-.3],
  ]){
    const path=new Path2D();path.rect(x,y,w,h);
    regions.push({path,x:x+w*.5,y:y+h*.5,angle});
  }
  return regions;
}

export function prepareWandFragments(index){
  if(atlases.has(index))return atlases.get(index);
  const sprite=new Image();
  const url=URL.createObjectURL(new Blob([wandArt(index,{sprite:true})],{type:'image/svg+xml'}));
  const art={sprite,regions:fragmentRegions(index)};
  atlases.set(index,art);
  sprite.onload=()=>URL.revokeObjectURL(url);
  sprite.onerror=()=>{URL.revokeObjectURL(url);atlases.delete(index);};
  sprite.src=url;
  return art;
}

export function burstWand(index,svg,canvas,width,height){
  const transform=svg.getScreenCTM();
  const bounds=canvas.getBoundingClientRect();
  const scale=Math.min(bounds.width/width,bounds.height/height);
  const xOffset=bounds.left+(bounds.width-width*scale)/2;
  const yOffset=bounds.top+(bounds.height-height*scale)/2;
  const convert=(x,y)=>({
    x:(transform.a*x+transform.c*y+transform.e-xOffset)/scale,
    y:(transform.b*x+transform.d*y+transform.f-yOffset)/scale,
  });
  const {sprite,regions}=prepareWandFragments(index);
  return {origin:convert(100,[26,47,22,34,38,25,35,29,43,23][index]),sprite,
    scale:Math.hypot(transform.a,transform.b)/scale,
    pieces:regions.map((piece,i)=>({...piece,screen:convert(piece.x,piece.y),
      speed:85+(i*53)%136,spin:(i%2===0?1:-1)*(2.1+i*.21)}))};
}

export function paintFragments(ctx,fragments,age,still){
  if(!fragments||!fragments.sprite.naturalWidth||age>=lifetime)return;
  const t=still?.13:age+.035;
  for(const piece of fragments.pieces){
    const spread=(1-Math.exp(-t*2.8))/2.8;
    const {x,y}=piece.screen;
    ctx.save();
    ctx.translate(x+Math.cos(piece.angle)*piece.speed*spread,
      y+Math.sin(piece.angle)*piece.speed*spread+115*t*t);
    ctx.rotate(t*piece.spin);
    ctx.scale(fragments.scale,fragments.scale);
    ctx.translate(-piece.x,-piece.y);
    ctx.clip(piece.path);
    if(piece.slice)ctx.clip(piece.slice);
    ctx.globalAlpha=Math.min(1,(lifetime-age)*1.25);
    ctx.drawImage(fragments.sprite,left,top,shapeWidth,shapeHeight);
    ctx.restore();
  }
}
