export const memoryLabels = [
  ['笼屉饺子','红陶热茶','姜饼人','辫子面包','汤面','草莓蛋糕'],
  ['垂耳兔','橘猫','猫头鹰','赤狐','锦鲤','蓝雀'],
  ['布面书','绿台灯','黄铅笔','陶咖啡杯','植物画框','复古闹钟'],
  ['木屋摆件','条纹茶杯','流苏台灯','罐中蜡烛','夹叶手账','龟背竹'],
  ['橘子','红苹果','黄梨','莓果','紫李子','金桔'],
  ['雪花红手套','条纹蓝手套','姜黄手套','心形粉手套','棋盘绿手套','罗纹紫手套'],
  ['笑脸虎','眨眼兔','脸红小猪','犯愁小熊','惊讶猫头鹰','开心狐狸'],
  ['草莓奶油蛋糕','巧克力可颂','果酱饼干','花纸糖果','棉花糖可可','莓果蛋白饼'],
  ['迷迭香','冬青枝','松果枝','白水仙','珊瑚果枝','圣诞玫瑰'],
];

export function memoryImage(day,card){return `/assets/memory-${day+1}-${card+1}.webp?v=4`;}
export function roomImage(index){return `/assets/rooms-${index+1}.webp?v=4`;}
export function spotImage(index){return `/assets/spot-${index+1}.webp?v=4`;}
export function propImage(index){return `/assets/prop-${index+1}.webp?v=4`;}

const imageRequests=new Map();
export function sceneImage(path) {
  if(!imageRequests.has(path)){
    imageRequests.set(path,new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>{imageRequests.delete(path);reject(new Error('插画加载失败，请重新打开这一关。'));};
      image.src=path;
    }));
  }
  return imageRequests.get(path);
}
export function imageElement(src,{alt='',className='',lazy=false}={}){
  const image=new Image();image.src=src;image.alt=alt;image.className=className;
  image.decoding='async';
  if(lazy)image.loading='lazy';
  return image;
}

export const props = [
  ['红绒沙发',161],['圆木茶几',133],['喜被木床',171],['新春地毯',174],['木扶手椅',116],
  ['红漆圆凳',85],['红木书架',137],['团圆餐桌',168],['朱漆斗柜',133],['边几',98],
  ['红木屏风',167],['锦缎抱枕',64],['暖灯',73],['烛台',69],['绒布榻',147],
  ['红灯笼',83],['迎春挂饰',76],['花纹春联',112],['如意挂结',80],['新年礼盒',86],
  ['梅花瓶',105],['金桔盆景',109],['山茶花盆',98],['招财猫',75],['金元宝',61],
  ['迎春茶壶',72],['团圆饺子',86],['喜糖盒',77],['扫尘笤帚',83],['鲜橘果篮',88],
];
export const renovationRooms = [
  ['新春客厅',[0,1,3,4,8,9,10,14,11,12,15,16,17,18,19,20,21,23,25,29]],
  ['红墙院子',[4,5,9,10,1,15,16,17,18,19,20,21,22,23,24,26,27,28,29,3]],
  ['新春卧室',[2,3,8,9,10,11,12,13,14,5,15,16,17,18,19,20,21,22,23,24]],
  ['迎春玄关',[5,8,9,3,10,12,13,15,16,17,18,19,20,21,22,23,24,27,28,29]],
  ['新春阳台',[4,5,9,14,1,3,11,12,15,16,18,19,20,21,22,23,25,27,28,29]],
  ['新春餐厅',[7,4,5,8,9,3,11,12,13,15,16,17,18,19,20,21,24,25,26,29]],
  ['迎春书房',[6,4,5,8,9,10,14,3,11,12,13,15,16,18,20,21,22,23,25,27]],
  ['团圆花厅',[0,1,7,8,10,4,14,3,11,12,13,15,16,17,18,19,20,21,24,26]],
  ['立春花房',[4,5,9,14,1,3,10,11,12,13,15,16,18,19,20,21,22,23,25,29]],
].map(([name,items])=>({name,items}));
export const roomItemCount=20;

export function drawRenovation(ctx,index,pieces,photo,itemImages) {
  ctx.clearRect(0,0,480,480);
  ctx.fillStyle='#e4b49d';ctx.fillRect(0,0,480,480);
  if(photo)ctx.drawImage(photo,0,0,480,480);
  for(const {item,x,y,scale,angle} of pieces){
    const global=renovationRooms[index].items[item];
    const image=itemImages[item];if(!image)continue;
    const size=props[global][1]*scale;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
    ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();
  }
}

// Each change sits on a particular illustrated object; feathered edges keep
// the surrounding scene identical between the two pictures.
const localSpots = [
  [[62,52,13],[196,55,13],[104,151,14],[84,216,14],[204,217,14]],
  [[133,29,13],[233,92,14],[79,102,13],[83,225,13],[206,188,14]],
  [[43,35,13],[217,65,14],[155,129,14],[232,181,14],[116,221,14]],
  [[93,72,14],[245,82,13],[40,153,15],[192,203,14],[220,242,14]],
  [[32,45,13],[96,64,14],[143,136,15],[82,213,13],[218,216,15]],
  [[75,32,13],[215,34,13],[45,119,15],[168,163,14],[118,213,14]],
  [[185,27,13],[126,41,14],[192,123,14],[76,158,15],[176,200,14]],
  [[98,30,14],[142,71,13],[220,121,14],[47,220,14],[237,181,14]],
  [[49,24,13],[242,66,14],[111,100,14],[29,214,14],[167,216,14]],
];
export function spotPoints(index){return localSpots[index].map(item=>item.map(value=>Math.round(value*480/270)));}

export function createSpotPair(image,index) {
  function layer(){const board=document.createElement('canvas');board.width=board.height=480;return board;}
  const a=layer(),b=layer();
  const ai=a.getContext('2d'),bi=b.getContext('2d',{willReadFrequently:true});
  ai.drawImage(image,0,0,480,480);bi.drawImage(image,0,0,480,480);
  const edits=[[-36,17,47],[46,-15,10],[12,-26,36],[-26,18,-21],[31,8,-36]];
  spotPoints(index).forEach(([x,y,r],slot)=>{
    const size=r*2+1;
    const patch=bi.getImageData(x-r,y-r,size,size);
    const original=new Uint8ClampedArray(patch.data);
    const [red,green,blue]=edits[(index+slot)%edits.length];
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const radius=Math.hypot(i-r,j-r)/r;
      if(radius>=1)continue;
      const alpha=Math.min(1,(1-radius)*3.8);
      const pixel=(j*size+i)*4;
      if(slot===1||slot===3){
        const offsetX=slot===1?5:-5,offsetY=slot===1?-1:3;
        const sample=(Math.min(size-1,Math.max(0,j+offsetY))*size+Math.min(size-1,Math.max(0,i+offsetX)))*4;
        for(let channel=0;channel<3;channel++)patch.data[pixel+channel]=original[pixel+channel]*(1-alpha)+original[sample+channel]*alpha;
      }else{
        patch.data[pixel]=original[pixel]+red*alpha;
        patch.data[pixel+1]=original[pixel+1]+green*alpha;
        patch.data[pixel+2]=original[pixel+2]+blue*alpha;
      }
    }
    bi.putImageData(patch,x-r,y-r);
  });
  return [a,b];
}
