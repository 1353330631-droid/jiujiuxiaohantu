import {sourceGeometry} from './noodle-source-geometry.js';

const xScale=390/941;
const yScale=700/1672;
const base='/assets/noodles/original/';

const waterStates=new Set(['sink','tap','fill','stopTap','stove','ignite','boil','alert']);
const waitStates=new Set(['fork','wait','remove','reopen']);
export function plateFor(state){
  if(state==='select')return 'shop-plate';
  if(state==='failure')return 'failure-plate';
  if(state==='open'||state==='take')return 'prep-plate';
  if(state==='season')return 'season-plate';
  if(waterStates.has(state))return 'water-plate';
  if(waitStates.has(state))return 'wait-plate';
  return null;
}
export function artwork(name,x=0,y=0,w=390,h=700){
  return `<image href="${base+name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
}
export function crop(name,originX=0,originY=0){
  const [left,top,right,bottom]=sourceGeometry[name];
  return artwork(name,left*xScale-originX,top*yScale-originY,(right-left)*xScale,(bottom-top)*yScale);
}
export function centered(name,x,y,width,height){
  return artwork(name,x-width/2,y-height/2,width,height);
}
