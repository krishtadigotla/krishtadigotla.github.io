import {river} from './river.js';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=()=>innerWidth<=760;
const clamp=n=>Math.max(0,Math.min(1,n));
const ids=['start','brooklyn','markets','work','campus','about','hobbies','contact'],stops=ids.map(id=>$('#'+id)),shelf=$('.shelf'),header=$('header');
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
 let i=0;while(i<(ids.length-1)-1&&y>=coords[i+1])i++;
 const goal=i+clamp((y-coords[i])/(coords[i+1]-coords[i]));
 const gap=goal-at;
 // Time-based damping: no queue of missed stops.
 const tau=44+18*Math.min(1,Math.abs(gap));
 at+=gap*(-Math.expm1(-dt/tau));
 if(Math.abs(goal-at)<.001||reduced.matches)at=goal;else update();
 header.classList.toggle('dawn',goal<.21);
 seek();
}
reduced.addEventListener('change',update);
addEventListener('pageshow',measure);
let disposePreview;
let loading=false,paint=null,display=null;
const index=()=>reduced.matches?0:Math.round(at*96);
function seek(){paint?.(index())}
function show(element,i,portrait){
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
 const response=await fetch(new URL('v8-'+name+'.mp4',mediaRoot));
 if(!response.ok)throw Error('Movie unavailable');
 return response.arrayBuffer()
}
async function start(){
 if(loading||reduced.matches)return;
 loading=true;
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

 }catch{loading=false}
}
start();reduced.addEventListener('change',start);
const dialog=$('#photo');
all('.print').forEach(btn=>btn.onclick=()=>{const img=btn.firstElementChild;dialog.lastElementChild.src=img.src;dialog.lastElementChild.alt=img.alt;dialog.showModal()});dialog.onclick=()=>dialog.close();
measure();addEventListener('scroll',update,{passive:true});addEventListener('resize',measure);addEventListener('load',measure);
new ResizeObserver(measure).observe(trip);


const books=[
 ['pricing',12,'Algorithmic pricing','Quantitative finance · Preprint','Who keeps the savings?','I trained two pricing agents across 960 runs. In one setting, they passed on 55.6% and 44% of their cost savings to buyers.','55.6%','44%',.556,.44],
 ['housing',8,'Wages and rent','Economics · Research paper','Whose rent is affordable?','I compared rents with wages across 40 metros. A one-bedroom cost over 30% of median cashier pay in 39 of them. For registered nurses, the count was zero.','39 / 40','0 / 40',.975,0],
 ['gambling',29,'The cost of online betting','M3 Challenge · Team 18616','What does a bet cost in 30 years?','Our team modeled gambling losses and the savings they displaced. For moderate-risk players, projected losses took a larger share of disposable income at $40,000 than at $120,000.','2.5%','2.1%',.83,.7],
 ['clinical',5,'Clinical prediction','Machine learning · Critical review','Can a risk score be trusted?','If a model predicts a 20% risk, does one in five patients experience the outcome? My review of GT-BEHRT found that its evaluation left that question unanswered.'],
 ['protein',9,'Protein structure','Machine learning · Benchmark','How often is confidence earned?','I tested three classifiers on protein secondary structure. The linear SVM led at about 60% test accuracy. Its confidence tracked its results much better than naïve Bayes did.']
];
const reader=$('#reader'),pages=$('#pages'),pause=$('#pause'),meter=$('.meter i');
let active=0,elapsed=0,paused=reduced.matches,visible=false,last=performance.now();
function art(i){
 const [,,,,,,a,b,x,y]=books[i];
 const labels=[['A','B'],['Cashiers','Nurses'],['$40k','$120k']];
 let body='';
 if(i<3) [x,y].forEach((v,j)=>{let X=49+j*86,H=v*85;body+='<g fill="'+(j?'#cdbaff':'#ffc87a')+'"><rect x="'+(X-20)+'" width="40" height="'+Math.max(1,H)+'" y="'+(110-H)+'"/><text x="'+X+'" y="'+(101-H)+'">'+(j?b:a)+'</text><text x="'+X+'" y="131">'+labels[i][j]+'</text></g>'});
 else if(i===3){for(let j=0;j<5;j++)body+='<circle cx="'+(22+35*j)+'" cy="62" r="12" fill="'+(j?'#4c5373':'#ffd38a')+'"/>';body+='<text fill="#e2d7ff" x="92" y="107">1 in 5</text>'}
 else {for(let j=0;j<34;j++){let a=j*.52;body+='<circle cx="'+(14+4.8*j)+'" cy="'+(65+32*Math.sin(a))+'" r="'+(5+2*Math.cos(a))+'" fill="'+(Math.cos(a)>0?'#ffd38a':'#bdacff')+'"/>'}}
 return '<svg aria-hidden="true" viewBox="0 0 185 138">'+body+'</svg>'
}
books.forEach(([key,n,name],i)=>{
 const a=document.createElement('a');a.className='pick';a.href=asset('papers/'+key+'.pdf');a.innerHTML='0'+(i+1)+' &nbsp; '+name+'<span>↗</span>';a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();openBook(i)}};$('#list').append(a)
});
function select(i){
 active=i;elapsed=0;meter.style.width='0%';const [key,n,name,kind,title,copy]=books[i];
 $('#cover img').src=asset('papers/'+key+'.jpg');$('#cover').setAttribute('aria-label','Read '+name);
 $('#plot').innerHTML=art(i);
 $('#summary').innerHTML='<small>'+kind+'</small><h2>'+title+'</h2><p>'+copy+'</p><button class="read">Read paper ↗</button>';
 $('.read').onclick=()=>openBook(i);
 all('.pick').forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));
}
function openBook(i){
 select(i);const [key,n,name]=books[i];
 $('#docname').textContent=name;$('#pdf').href=asset('papers/'+key+'.pdf');
 pages.classList.remove('wide');$('#zoom').textContent='＋';
 pages.innerHTML=Array.from({length:n},(_,j)=>'<img loading="'+(j<2?'eager':'lazy')+'" width="1240" height="1610" src="'+asset('papers/')+key+(j+1)+'.jpg" alt="'+name+', page '+(j+1)+' of '+n+'">').join('');
 reader.showModal();pages.scrollTop=pages.scrollLeft=0;pages.focus();pages.onscroll=()=>{const children=[...pages.children];let num=children.filter(el=>el.offsetTop<=pages.scrollTop+pages.clientHeight*.45).length;$('#count').textContent='Page '+Math.max(1,num)+' of '+n};pages.onscroll()
}
$('#zoom').onclick=()=>{let pos=pages.scrollTop/pages.scrollHeight;$('#zoom').textContent=pages.classList.toggle('wide')?'−':'＋';pages.scrollTop=pages.scrollHeight*pos};
$('#back').onclick=()=>reader.close();reader.onclick=e=>{if(e.target===reader)reader.close()};
reader.onclose=()=>{pages.replaceChildren();elapsed=0};
$('#cover').onclick=()=>openBook(active);
function state(){pause.textContent=paused?'Play':'Pause'}pause.onclick=()=>{paused=!paused;state()};state();select(0);
new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=.32},{threshold:[0,.32]}).observe(shelf);
setInterval(()=>{const now=performance.now(),dt=now-last;last=now;
 if(!visible||document.hidden||paused||$('dialog[open]')||$('#summary').matches(':hover,:focus-within')||$('#cover').matches(':hover,:focus-visible'))return;
 elapsed+=Math.min(dt,150);meter.style.width=elapsed/50+'%';if(elapsed>=5000)select((active+1)%books.length)
},50)
