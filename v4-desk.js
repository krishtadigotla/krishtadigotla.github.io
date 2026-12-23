// The things on my desk. Each one is traced with a glowing outline and opens a short story.
window.desk=(()=>{
const canvas=document.querySelector('#stage canvas'),layer=document.querySelector('#things'),note=document.querySelector('#note'),NS='http://www.w3.org/2000/svg'
// Outlines are traced on the opening frame (1920 × 1080). z: how far back the object stands.
const pairs=s=>s.split(' ').map(p=>p.split(',').map((v,i)=>+v+(i?40:0)))
const print=(x,z,turn,w,h)=>[[-w,h],[w,h],[w,-h],[-w,-h]].map(([a,b])=>{const c=Math.cos(turn),s=Math.sin(turn),X=x+c*a-s*b,Z=z+s*a+c*b;return [X,1.65+.136*(9.94-Z),Z]})
const things=[
 {name:'CITA',tag:'left',world:[print(-2.46,9.03,.16,.262,.35),print(-1.87,8.92,-.1,.262,.35),print(-2.17,8.48,.05,.372,.286)],pics:['tree','table','red','bart','green'],title:'Community Impact Through Art',
  text:"I'm the president of CITA, a nonprofit that uses art to give people a way to express themselves and bring communities closer together. We have 13 chapters across Texas.</p><p>We run art projects and partner with local organizations like Denton County Friends of the Family and Denton Village, an assisted living community. Across our initiatives, we've reached 350+ people and helped raise $1,100+.</p><p>Recent session: our Thanksgiving arts and crafts with 35 kids from Denton County Friends of the Family."},
 {name:'Science fair',tag:'below',z:9.95,trace:'1101,84 1116,84 1128,98 1140,108 1147,120 1153,160 1156,205 1153,245 1148,290 1141,330 1136,352 1148,353 1147,385 1148,452 1113,459 1063,448 1066,405 1069,351 1087,353 1079,315 1078,290 1082,250 1086,215 1081,180 1080,155 1075,121 1087,105',title:'Texas Science & Engineering Fair',
  text:"I spent 3 years on one project: helping people with diabetes get the right insulin dose. It started as a simple calculator. By year 3, it was an AI model that personalizes doses, built with a mentor at UVA's Center for Diabetes Technology and tested on simulated patients. 2x state finalist."},
 {name:'Code Quest',tag:'right',z:10.12,trace:'1275,40 1283,27 1305,20 1355,16 1358,45 1345,72 1320,88 1322,98 1335,102 1335,122 1325,145 1313,165 1308,200 1317,228 1318,239 1337,241 1337,288 1342,296 1283,296 1262,270 1262,245 1277,238 1293,228 1296,180 1285,150 1280,120 1286,102 1303,97 1303,86 1288,78',title:'Lockheed Martin Code Quest',
  text:"My team placed 3rd nationally in the Advanced Division. We solved timed coding problems in algorithms, logic, math, and data processing."},
 {name:'Baby Yoda',tag:'above',z:10.1,trace:'1455,424 1475,417 1500,417 1530,427 1560,429 1587,435 1578,448 1562,454 1530,456 1527,461 1542,469 1544,480 1565,482 1584,498 1581,519 1565,524 1546,522 1547,545 1557,571 1535,573 1461,566 1458,520 1452,463 1459,457 1452,446',title:'LEGO Baby Yoda',
  text:"I built my first LEGO set at 4 years old, and it's what sparked my interest in building. Baby Yoda was one of my favorite builds. As crazy as it sounds, I use what I learned from LEGO when I build intelligent software: it's all about how the pieces fit together."},
 {name:"Rubik's Cube",tag:'below',z:10,trace:'1554,530 1570,528 1609,532 1614,581 1559,577',title:"Rubik's Cube",
  text:"I can solve the 2×2, 3×3, and 4×4. My fastest 3×3 is 22.84 seconds."},
 {name:'Kevin Durant',tag:'below',z:10.1,trace:'845,349 911,349 911,432 845,431',title:'Kevin Durant',
  text:"My favorite basketball player. I stand by this: prime KD is 2017 Warriors KD. Absolute peak of his career."},
 {name:'My painting',tag:'right',z:10.05,trace:'1167,654 1367,664 1363,813 1165,799',title:'My giraffe painting',
  text:"My first painting. It sparked my interest in art, and later pottery. My house is covered in my paintings now: the Chicago skyline, flowers, animals, and forests."}]
let shown=false,open=null,hot=null
const svg=document.createElementNS(NS,'svg'),el=(n,a={},to=svg)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);to.append(e);return e}
layer.append(svg)
const shade=el('path',{class:'shade','fill-rule':'evenodd'})
things.forEach((t,i)=>{
 const m=el('mask',{id:'cut'+i,maskUnits:'userSpaceOnUse',x:-3000,y:-3000,width:9000,height:9000});el('rect',{x:-3000,y:-3000,width:9000,height:9000,fill:'#fff'},m);t.hole=el('path',{fill:'#000'},m)
 t.g=el('g',{class:'trace',mask:`url(#cut${i})`,style:`--i:${i}`});t.lines=['halo','line'].map(c=>el('path',{class:c,pathLength:1},t.g))
 const b=t.el=document.createElement('button');b.type='button';b.textContent=t.name;b.style.setProperty('--i',i);layer.append(b)
 b.onclick=()=>show(t);b.onfocus=()=>{if(b.matches(':focus-visible'))light(t)};b.onblur=()=>light(null)
})
function light(t){if(t===hot)return;hot=t;paint()}
function paint(){
 const on=open||hot
 for(const t of things){t.g.classList.toggle('on',t===on||t===hot);t.el.classList.toggle('on',t===on||t===hot)}
 layer.classList.toggle('dim',!!on);if(on)shade.setAttribute('d',`M-50-50H${innerWidth+50}V${innerHeight+50}H-50Z`+on.d)
}
function boxes(project){
 const w=canvas.clientWidth,h=canvas.clientHeight,r=canvas.getBoundingClientRect(),gap=innerWidth<760?7:11
 for(const t of things){
  if(!t.world)t.world=[pairs(t.trace).map(([x,y])=>project.back(x/1920,y/1080,t.z))]
  t.shapes=t.world.map(s=>s.map(p=>{const q=project(p);return [r.left+q[0]*w,r.top+q[1]*h]}))
  const d=t.shapes.map(s=>'M'+s.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z').join('')
  if(d!==t.d){t.d=d;for(const p of[t.hole,...t.lines])p.setAttribute('d',d);if(t===(open||hot))paint()}
  const all=t.shapes.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),l=Math.min(...xs),a=Math.min(...ys),R=Math.max(...xs),B=Math.max(...ys)
  t.box=[l,a,R-l,B-a]
  const bw=t.el.offsetWidth,bh=t.el.offsetHeight,x={left:l-gap-bw,right:R+gap}[t.tag]??(l+R-bw)/2,y={above:a-gap-bh,below:B+gap}[t.tag]??(t.name==='Code Quest'?a+(B-a)*.42:(a+B)/2)-bh/2
  t.label=[x,y,bw,bh];t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
  t.el.tabIndex=x+bw/2>0&&x+bw/2<innerWidth?0:-1
 }
}
const within=(s,x,y)=>{let c=false;for(let i=0,j=s.length-1;i<s.length;j=i++){const [a,b]=s[i],[e,f]=s[j];if(b>y!==f>y&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c}
const find=(x,y)=>shown?things.find(t=>{const [a,b,w,h]=t.label;return x>a&&x<a+w&&y>b&&y<b+h})||things.find(t=>t.shapes.some(s=>within(s,x,y))):null
function seat(){
 if(!open||innerWidth<760)return
 const [l,a,W,H]=open.box,[bx,,bw]=open.label,w=note.offsetWidth,h=note.offsetHeight,gap=26,edge=16,max=document.documentElement.clientWidth-w-edge
 // Clear the object and its name tag, and never run off either side of the window.
 const after=Math.max(l+W,bx+bw)+gap,before=(open.pics?l:Math.min(l,bx))-gap-w
 const right=open.pics?l<230:after<=max&&(before<edge||l+W/2<innerWidth*.6)
 note.style.left=Math.max(edge,Math.min(max,right?after:before))+'px'
 note.style.top=Math.max(80,Math.min(innerHeight-h-(right?92:26),a+H/2-h/2))+'px'
}
function show(t){
 if(open===t){hide();return}
 open=t;layer.classList.add('open');paint()
 note.innerHTML='<button type="button" aria-label="Close">×</button>'+(t.pics?'<div class="reel"><div class="pics" tabindex="0" aria-label="Photos from our session">'+t.pics.map(p=>`<img src="cita/${p}.webp" alt="Art from our Thanksgiving session">`).join('')+'</div><button type="button" class="prev" aria-label="Previous photo">‹</button><button type="button" class="next" aria-label="Next photo">›</button><span></span></div>':'')+`<b>${t.title}</b><p>${t.text}</p>`
 note.firstChild.onclick=hide;note.hidden=false;note.classList.remove('in');seat();void note.offsetWidth;note.classList.add('in')
 if(t.pics)reel()
}
// Swipe, scroll or use the arrows to go through the photos.
function reel(){
 const p=note.querySelector('.pics'),n=p.children.length,at=()=>Math.round(p.scrollLeft/p.clientWidth),say=()=>note.querySelector('.reel span').textContent=at()+1+' / '+n
 const go=d=>p.scrollTo({left:(at()+d+n)%n*p.clientWidth,behavior:'smooth'})
 note.querySelector('.prev').onclick=()=>go(-1);note.querySelector('.next').onclick=()=>go(1)
 p.onclick=()=>go(1);p.onscroll=say;say()
}
function hide(){open=null;note.hidden=true;layer.classList.remove('open');paint()}
addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
return{
 place(p,on){
  if(on!==shown){shown=on;layer.classList.toggle('on',on);if(!on){hot=null;hide()}}
  if(on){boxes(p);seat()}
 },
 hover(x,y){const t=find(x,y);light(t||null);return !!t},
 tap(x,y){const t=find(x,y);t?show(t):hide()}
}
})()
