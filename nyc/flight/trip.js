import {river} from './river.js';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=()=>innerWidth<=760;
const clamp=n=>Math.max(0,Math.min(1,n));
const stops=all('.stop'),last=stops.length-1;
if(self===top)$('#home').hidden=false;
const trip=$('.trip'),scene=$('.scene'),world=$('#world');
const mediaRoot=new URL('.',import.meta.url);
const asset=path=>new URL('../'+path,mediaRoot).href;
const water=river(world,reduced);
let coords=[],frame=0,at=0,lastFrame=0;

function measure(){
 coords=stops.map(e=>e.getBoundingClientRect().top+scrollY);update()
}
function update(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(now){
 frame=0;
 const y=scrollY;
 const dt=now-lastFrame>400?16:Math.max(1,now-lastFrame);lastFrame=now;
 let i=0;while(i<last-1&&y>=coords[i+1])i++;
 const goal=i+clamp((y-coords[i])/(coords[i+1]-coords[i]));
 const sky=1-clamp((goal-.03)/.30);document.body.style.setProperty('--sky',sky*sky*(3-2*sky));document.body.style.setProperty('--skyv',sky?'visible':'hidden');
 const gap=goal-at;
 // Time-based damping: no queue of missed stops.
 const tau=44+18*Math.min(1,Math.abs(gap));
 at+=gap*(-Math.expm1(-dt/tau));
 if(Math.abs(goal-at)<.001||reduced.matches)at=goal;else update();
 seek();
}
reduced.addEventListener('change',update);
addEventListener('pageshow',measure);
let disposePreview;
let loading=false,paint=null,display=null;
const index=()=>reduced.matches?0:Math.round(at*96);
function seek(){paint?.(index())}
function show(element,i,portrait){
 $('#wait').hidden=true;
 if(element!==display){
  world.prepend(element);
  display?.remove();
  display=element
  if(disposePreview){disposePreview();disposePreview=null}
 }
 world.dataset.frame=i;
 water(i,portrait)
}
function nativePlayer(buffer,step){
 const v=document.createElement('video'),url=URL.createObjectURL(new Blob([buffer],{type:'video/mp4'}));
 v.muted=true;v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true;
 let requested=-1,last=0;
 function render(i){
  const dest=Math.round(i/step);
  if(!v.readyState||dest===requested||(v.seeking&&performance.now()-last<64))return;
  requested=dest;last=performance.now();v.currentTime=(dest+.1)/30
 }
 v.onloadedmetadata=()=>{if(paint===render)seek()};
 v.onseeked=()=>{
  if(paint!==render)return;
  $('#wait').hidden=true;
  if(step===1||requested!==0||display===v)show(v,requested*step,v.videoWidth===768);
  seek()
 };
 function release(){
  v.onseeked=v.onloadedmetadata=v.onerror=null;
  v.removeAttribute('src');v.load();URL.revokeObjectURL(url)
 }
 v.onerror=release;
 v.src=url;paint=render;seek();
 return release
}
async function movie(name){
 const url=new URL('v8-'+name+'.mp4',mediaRoot).href;
 // The main page may already have this file, or be part way through it.
 let ready;try{ready=parent!==self&&parent.flight?.[url]}catch{}
 return (await (ready||steady(url))).arrayBuffer()
}
async function start(){
 if(loading||reduced.matches)return;
 loading=true;$('#wait').hidden=!!display;
 const portrait=mobile()||innerWidth/innerHeight<.85;
 let release;
 try{release=nativePlayer(await movie('quick'),3)}catch{}
 if(release&&navigator.connection?.saveData)return;
 try{
  const buffer=await movie(portrait?'mobile':'desktop');
  disposePreview=release;
  const fallback=()=>nativePlayer(buffer,1);
  try{
   if(!window.VideoDecoder)throw Error('Use native video');
   const {framePlayer}=await import('./frames.js');
   paint=await framePlayer(buffer,portrait,show,fallback);
   seek()
  }catch{fallback()}

 }catch{loading=false;$('#wait').hidden=true;setTimeout(start,5000)}
}
start();reduced.addEventListener('change',start);
const dialog=$('#photo');
all('.print').forEach(btn=>btn.onclick=()=>{const img=btn.firstElementChild;dialog.lastElementChild.src=img.src;dialog.lastElementChild.alt=img.alt;dialog.showModal()});dialog.onclick=()=>dialog.close();
measure();addEventListener('scroll',update,{passive:true});addEventListener('resize',measure);addEventListener('load',measure);
new ResizeObserver(measure).observe(trip);
