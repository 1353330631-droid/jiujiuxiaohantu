export const teas=[
 {name:'茉莉花茶',color:'#d9dc90',leaf:'#67834c',petal:'#fff8df',accent:'#a9b687',kind:'jasmine'},
 {name:'绿茶',color:'#b6cc79',leaf:'#628750',petal:null,accent:'#819c69',kind:'green'},
 {name:'红茶',color:'#c87439',leaf:'#824329',petal:null,accent:'#ad6c55',kind:'black'},
 {name:'桂花茶',color:'#efb64e',leaf:'#a27436',petal:'#f7c259',accent:'#ba8b42',kind:'osmanthus'},
 {name:'玫瑰花茶',color:'#d99884',leaf:'#966050',petal:'#df8493',accent:'#ba7c84',kind:'rose'},
];
export const BOIL_SECONDS=5;
export const BREW_SECONDS=8;
export const SIP_COUNT=5;
export const clampTea=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export function teaFlow(angle){
 return clampTea((angle-.24)/.91)*.52;
}
