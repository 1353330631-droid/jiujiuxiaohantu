import {BALLOON_COUNT} from './balloon-model.js';
import {DESCENT_TARGET} from './descent-model.js';
export const APPLE_TARGET=10;
export const START = '2026-12-22';
export const END = '2027-03-12';
export const SPRING = '2027-02-04';
export const ZONE = 'Asia/Shanghai';
export const COUNT = 81;
const dayMs = 86400000;
const startTime = Date.parse(START);
const solarFormat = new Intl.DateTimeFormat('en-CA', {timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit'});

export function shanghaiDate(timestamp = Date.now()) {
  const parts = Object.fromEntries(solarFormat.formatToParts(timestamp).map(({type,value}) => [type,value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function dayNumber(date) { return Math.round((Date.parse(date) - startTime) / dayMs) + 1; }
export function dateFor(day) { return new Date(startTime + (day - 1) * dayMs).toISOString().slice(0,10); }
export function dateLabel(date) { const [,m,d] = date.split('-').map(Number); return `${m}月${d}日`; }
export const weekdays = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];

export const groups = [
  {nine:'一九', name:'冬日有色', type:'paint', icon:'paint', badge:'冬日色彩收藏家', hue:'#efc2b1', note:'用小小颜色，暖一暖日子。'},
  {nine:'二九', name:'拼出美好', type:'puzzle', icon:'grid', badge:'美好拼图师', hue:'#b9d8e8', note:'把冬日里遇见的小美好拼起来。'},
  {nine:'三九', name:'冬日记忆', type:'memory', icon:'cards', badge:'冬日记忆收藏家', hue:'#eddba5', note:'翻开一对对被藏起来的快乐。'},
  {nine:'四九', name:'消除烦恼', type:'match', icon:'sparkle', badge:'快乐能量收集者', hue:'#d6c8e7', note:'清掉一点小烦恼，腾出一点好心情。'},
  {nine:'五九', name:'新春准备中', type:'decorate', icon:'house', badge:'新春装饰设计师', hue:'#edb0a3', note:'慢慢摆放，把生活打扮成喜欢的样子。'},
  {nine:'六九', name:'接住好运', type:'catch', icon:'gift', badge:'新春好运收藏家', hue:'#f3d5ae', note:'接住飘下来的小小好兆头。'},
  {nine:'七九', name:'美好相连', type:'connect', icon:'heart', badge:'美好连接师', hue:'#f0cbd3', note:'用一根线，把相遇的事物连起来。'},
  {nine:'八九', name:'发现春意', type:'spot', icon:'search', badge:'春日观察家', hue:'#cee0b8', note:'春天藏在值得多看一眼的地方。'},
  {nine:'九九', name:'春日萌芽', type:'plant', icon:'plant', badge:'春日守护者', hue:'#b9d5a7', note:'给一颗种子一点时间，也给自己一点时间。'},
];

const names = [
  ['给饺子一点颜色','今日烦恼清零','画一颗平安果','装饰我的圣诞树','周末咖啡馆','给生活添点颜色','NEW','YEAR','LOADING'],
  ['跨年烟花','元旦新年礼物','冬日小屋','周末早餐','新年办公桌','小寒暖茶','冬日围巾','雪地小动物','冬日城市'],
  ['冬日美食','可爱小动物','办公室用品','温暖生活用品','冬季水果','彩色手套','趣味表情','周末甜品','冬日植物'],
  ['消除坏心情','消除工作压力','大寒暖冬元素','消除疲惫','冬日水果','周末甜品','彩色小花','幸运星星','快乐表情'],
  ['布置新春客厅','布置红墙院子','布置新春卧室','北方小年 · 迎春玄关','南方小年 · 新春阳台','布置新春餐厅','布置迎春书房','布置团圆花厅','立春花房 · 全屋焕新'],
  ['除夕 · 接住团圆饺子','春节 · 接住新年红包','接住美好祝福','接住快乐星星','接住幸运糖果','接住金元宝','接住顺利','接住健康与好运','接住春日花朵'],
  ['连接爱心','连接可爱动物','连接生活用品','连接幸运符号','连接春日花朵','连接雨滴和嫩芽','连接灯笼与汤圆','连接春日色彩','连接美好愿望'],
  ['初春窗台','春日办公桌','公园小路','花店','周末野餐','春日书房','小动物的家','春日自行车','即将开放的花园'],
  ['挑选一颗种子','为种子翻松泥土','惊蛰 · 唤醒种子入盆','给种子浇水','装饰春日花盆','向着阳光生长','清理小小杂草','长出一片嫩叶','把小树种进花园'],
];

const quotes = [
  ['冬至有暖，岁岁团圆。愿你的生活热气腾腾，日子甜甜暖暖。','工作可以很忙，快乐不能缺席。','愿你岁岁平安，所遇皆温柔，所行皆坦途。','愿所有美好如期而至，所有期待都有惊喜。','周末的快乐，从一杯热咖啡开始。','今天不赶时间，只负责好好生活。','新的故事，可以从一点颜色开始。','给过去一年涂上喜欢的颜色。','新的一年，愿你继续做让自己亮起来的事。'],
  ['把烟火留在眼里，把心愿留给来年。','新年快乐，愿平凡日子也常有礼物般的惊喜。','愿远方有风景，归处有灯。','一份好吃的早餐，值得慢慢享用。','把想做的事，轻轻写在新的一页上。','小寒时节，愿你有一盏热茶，也有一刻闲暇。','把冷风留在围巾外，把温柔围在心里。','雪地有小小脚印，日子有小小欢喜。','总有一扇暖窗，照着回家的路。'],
  ['热乎乎的食物，让冬天也很亲切。','小动物的小日子，也藏着大大的可爱。','忙碌的桌面上，也可以放一朵花。','愿你今天被一件小事轻轻暖到。','选一颗喜欢的水果，把清甜留给自己。','两只手套，两份暖意。','每一种心情都值得被看见。','愿你保有留一口甜给自己的习惯。','在冬日里安静等一棵新芽。'],
  ['把坏心情放下来，今天可以轻一点。','工作间隙，记得给自己几口空气。','大寒已至，暖意在路上。愿你添衣，也添欢喜。','累了就缓一缓，慢慢也会到达。','给干燥的冬天一点水果的清甜。','甜点就在眼前，今天值得庆祝。','小花也有认真开放的理由。','愿你今天的好运像星星一样亮。','愿下一次微笑，出现在意料之外。'],
  ['准备过年的日子，也可以慢慢来。','挂起一盏灯，把暖光留给相聚。','把好祝愿装进一只小小的红包。','北方小年，把旧尘扫去，把团圆和甜甜的糖瓜迎进门。','南方小年，愿烟火温柔，灶边的灶糖甜到新岁。','打开一扇窗，听听新年的风。','把福字贴好，也给未来留一点期待。','愿桌上有饭，身旁有惦记的人。','立春快乐，愿所有念想都能长出新绿。'],
  ['除夕团圆，愿你和家人共享热气腾腾的一餐。','春节快乐，愿新岁每一步都踏实自在。','初二迎喜，愿你所念常相见。','初三安闲，愿你有时间好好休息。','初四接福，愿日常简单而甜。','初五迎财，愿努力都有好收成。','初六送旧，愿往后的路走得顺畅。','初七人日快乐，愿你平安健康。','接一朵花，把好兆头留到春天。'],
  ['情人节快乐，愿你热爱生活，也被温柔惦记。','愿所有小小身影都能找到伙伴。','熟悉的物件，能把平淡日子照得很亮。','顺手收下一点幸运，留给未来的自己。','风过花开，春意慢慢相连。','雨水时节，愿你听见雨滴，也等到新芽。','元宵快乐，愿灯火可亲，团圆可期。','挑一种春天的颜色穿在身上。','愿未说出口的小愿望，也找到自己的路。'],
  ['窗台上的一抹绿，先替你欢迎春天。','给办公桌添一点绿，也给自己一点放松。','沿着小路走，春天可能在转角。','花店里有很多可以带回家的好心情。','草地和面包，都是春天想送你的礼物。','翻书时风吹了一页，正好读到春天。','每一只小动物，都值得一个温暖的小家。','骑慢一点，路边的风景正在开花。','花还在准备，春天已经有了模样。'],
  ['选一颗种子，等它慢慢长大。','松一松土，也让心情透透气。','惊蛰到了，愿每一份沉睡的期待都轻轻醒来。','今天浇一点水，相信慢慢就会绿。','国际妇女节快乐，愿你自在生长，拥有自己选择的春天。','给小苗留一束阳光，也照一照自己。','拔掉小杂草，把地方留给真正想种下的东西。','嫩叶有自己的速度，你也一样。','植树节快乐。走过漫长冬日，愿所有美好生根发芽。'],
];

// Solar terms and lunar dates checked against the HKO conversion tables (2026, 2027).
const observances = {
  '2026-12-22':['','冬至','节气'],
  '2026-12-24':['平安夜','','国际节日'],
  '2026-12-25':['圣诞节','','国际节日'],
  '2026-12-31':['跨年夜','','公历纪念日'],
  '2027-01-01':['元旦','','法定节日'],
  '2027-01-05':['','小寒','节气'],
  '2027-01-20':['','大寒','节气'],
  '2027-01-30':['北方小年','','传统节日'],
  '2027-01-31':['南方小年','','传统节日'],
  '2027-02-04':['','立春','节气'],
  '2027-02-05':['除夕','','法定节日'],
  '2027-02-06':['春节 · 正月初一','','法定节日'],
  '2027-02-07':['正月初二','','法定节日'],
  '2027-02-08':['正月初三','','法定节日'],
  '2027-02-09':['正月初四','','传统年俗'],
  '2027-02-10':['正月初五','','传统年俗'],
  '2027-02-11':['正月初六','','传统年俗'],
  '2027-02-12':['正月初七 · 人日','','传统年俗'],
  '2027-02-14':['情人节','','国际节日'],
  '2027-02-19':['','雨水','节气'],
  '2027-02-20':['元宵节','','传统节日'],
  '2027-03-06':['','惊蛰','节气'],
  '2027-03-08':['国际妇女节','','国际节日'],
  '2027-03-12':['植树节','','纪念日'],
};

const typeInfo = {
  paint:['用画笔绘画，或用填色工具点满封闭区域。',1,'绘制至少一笔'],
  dumpling:['擀皮、做馅、包好，再煮一盘饺子。',9,'煮熟并盛出九个饺子'],
  wood:['轻轻敲，慢慢放松。',1,'至少敲击一次'],
  'cookie-bake':['揉面、自由造型并烤出一盘饼干。',1,'烤好并尝完至少一块饼干'],
  'warm-tea':['选茶、烧水、冲泡，最后喝完一杯暖茶。',5,'喝完一杯暖茶'],
  'ad-cleanup':['滑动逐层撕下广告，再清理胶带和纸屑。',12,'清除广告和全部残留物'],
  couplet:['贴好春联和四张窗花，看看能得多少分。',8,'完成贴春联与贴窗花'],
  'eight-treasure':['煮糯米、分六层铺料、上锅蒸，再倒扣装盘。',6,'制作完成八宝饭'],
  'new-year-sweep':['选一把扫把，滑动清扫客厅里的灰尘。',100,'清扫全部灰尘'],
  'new-year':['点击夜空召唤礼花棒，再点亮十场烟花。',10,'释放十次礼花'],
  'cat-nook':['点两下猫窝，和小猫自由互动。',1,'和小猫互动一次'],
  noodles:['选一种泡面，跟着小猫做一碗热腾腾的面。',1,'完成制作并吃完泡面'],
  balloon:['长按任意气球，充气五秒就会爆破。',BALLOON_COUNT,'爆破全部十个气球'],
  descent:['左右滑动，躲开障碍，收集爱心和星星。',DESCENT_TARGET,'累计降落得分达到 30 分'],
  jump:['看准方块滑入的时机，点一下跳上去。',10,'成功叠加 10 个方块'],
  christmas:['自由装饰圣诞树，再亲手点亮。',1,'点亮圣诞树'],
  apple:['接满十个苹果，削皮吃完后把果核送进厨余桶。',APPLE_TARGET,'完成四个步骤'],
  boss:['点一点绷着脸的卡通小老板，放走一点烦恼。',30,'点击 30 次'],
  puzzle:['点选两块交换位置，或把一块拖到另一块上。',9,'9 块碎片归位'],
  memory:['翻开两张牌，找出 6 对相同的图案。',6,'配对 6 组'],
  match:['交换相邻元素，连成三个或以上相同图案。',21,'累计消除指定数量'],
  decorate:['从 20 件新春家具和装饰中挑选，布置属于你的房间。',3,'摆放至少 3 件装饰'],
  catch:['左右移动篮子接好运。避开炸弹与乌云，三条命用完就要重开。',10,'接住指定数量'],
  connect:['按住左边图案画一根线，连到右边对应图案。也可依次点选。',5,'连成 5 对'],
  spot:['两幅画藏着 5 处细微变化。可以分别放大，再找小物件的位置或颜色变化。',5,'找到 5 处不同'],
  plant:['用手指和你的植物互动，完成今天的成长小任务。',3,'完成今日植物互动'],
};

export const calendar = names.flatMap((group, groupIndex) => group.map((title, index) => {
  const day = groupIndex * 9 + index + 1;
  const date = dateFor(day);
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  const [festival,term,occasion] = observances[date] ?? ['','',''];
  const type = ['dumpling','wood','apple','christmas','jump','descent','balloon','noodles','cat-nook','new-year','new-year-sweep','eight-treasure','couplet','ad-cleanup','warm-tea',,'cookie-bake'][day-1] ?? groups[groupIndex].type;
  title = ['包饺子小厨房','敲木鱼','皆平安','开心过圣诞','跳跳方块','降落小冒险','气球爆爆乐','泡面小厨房','猫咪小窝','跨年礼花','扫尘除新·元旦快乐','制作八宝饭','贴春联','清除小广告','一盏暖茶',,'饼干捏捏乐'][day-1] ?? title;
  const [hint,defaultTarget,condition] = typeInfo[type];
  const target = type === 'match' ? 18 + index : type === 'catch' ? 12 + Math.floor(index / 2)
    : type === 'plant' ? [1,3,1,5,3,1,4,3,1][index] : defaultTarget;
  return {day,date,weekday:weekdays[weekday],weekend:weekday===0||weekday===6,
    group:groupIndex,index,title,type,theme:title,festival,term,
    dayKind:occasion || (weekday===0||weekday===6?'公历周末':'公历平日'),
    folklore:date==='2027-01-30'?'扫尘、糖瓜':date==='2027-01-31'?'扫尘、灶糖':'',
    art:type==='puzzle'?`./assets/puzzle-${index+1}.webp?v=4`:type==='memory'?`./assets/memory-${index+1}-1.webp?v=4`
      :type==='decorate'?`./assets/rooms-${index+1}.webp?v=4`:type==='spot'?`./assets/spot-${index+1}.webp?v=4`:`${type}/${index+1}`,
    hint,target,condition,quote:day===1?'冬至快乐，愿你三餐温暖，岁岁团圆。':day===3?'愿你岁岁平安，日日欢喜。':day===4?'愿所有美好，都在这个冬日被点亮。':day===5?'周末愉快，愿每一次小小跳跃都带来好心情。':quotes[groupIndex][index],reward:index===8?groups[groupIndex].badge:'每日纪念卡'};
}));

export function badgesFor(records) {
  const completed = new Set(records.map(item => item.day));
  return groups.map((group, index) => ({...group,index,earned:Array.from({length:9},(_,slot)=>index*9+slot+1).every(day=>completed.has(day))}));
}
