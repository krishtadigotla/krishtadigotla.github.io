(()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const sat=n=>Math.min(1,Math.max(0,n)),ease=n=>sat(n)**2*(3-2*sat(n))
const calm=matchMedia('(prefers-reduced-motion:reduce)')
/* ---- content ---- */
const skills=[
 ['Building & leading','Startup building · Product development · Pitching · Public speaking · Debate · Team leadership'],
 ['AI & machine learning','Agentic coding · MCP · PyTorch · TensorFlow · scikit-learn · Transformers · NLP · Graph neural networks · Reinforcement learning · pandas · NumPy · SciPy'],
 ['Programming','Python · TypeScript · JavaScript · SQL · C++ · Java · R · C · HTML · CSS'],
 ['Quantitative finance & math','Market modeling · Statistical inference · Monte Carlo simulation · Forecasting · Equity research · Econometrics · DCF · CAPM · WACC'],
 ['Tools & platforms','Git · GitHub · Node.js · Linux · Flask · SQLite · Excel · Jupyter · Streamlit · MATLAB · RStudio · LaTeX · Overleaf'],
 ["What I'm into",'Startups · Quant trading · Financial markets · AI · Poker · Badminton · Lifting']]
$('#skills').innerHTML=skills.map(([a,b])=>'<div><h3>'+a+'</h3><p>'+b.split(' · ').map(s=>'<span>'+s+'</span>').join('')+'</p></div>').join('')
const T=(x,y,s,size=13,fill='#e9e6ee',anchor='middle',w=500)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}">${s}</text>`
const curve=(f,x0,x1,y0,H,n=40)=>Array.from({length:n+1},(_,i)=>(i?'L':'M')+(x0+(x1-x0)*i/n).toFixed(1)+' '+(y0-f(i/n)*H).toFixed(1)).join('')
const fall=(to)=>t=>1-(1-to)*ease((t-.12)/.72)
const houses=(y,bad)=>Array.from({length:40},(_,i)=>{const x=6+(i%20)*15.4,Y=y+Math.floor(i/20)*19;return`<path class="r" style="--i:${i}" d="M${x} ${Y+6}l6-6 6 6v8h-12z" fill="${i<bad?'#ff8672':'#6fce9b'}"/>`}).join('')
const man=(x,y,f,i)=>`<g class="r" style="--i:${i}" fill="${f}"><circle cx="${x}" cy="${y}" r="6.5"/><path d="M${x-9} ${y+27}v-9a9 9 0 0 1 18 0v9z"/></g>`
// key, pages, list name, kind, headline, copy, picture
const papers=[
 ['pricing',12,'AI and prices','Economics · arXiv preprint','When AI gets cheaper, do prices follow?','Only partly. I trained AI pricing agents to compete across 960 simulated markets. In one setup, buyers got about half of the savings.',
  '<path class="r" style="--i:30" d="'+curve(fall(.5),10,310,176,136)+curve(fall(0.02),310,10,176,136).replace('M','L').split('L').filter(Boolean).map((_,i,a)=>{const t=1-i/(a.length-1);return'L'+(10+300*t).toFixed(1)+' '+(176-fall(.02)(t)*136).toFixed(1)}).join('')+'Z" fill="#ff867233"/><path class="d" pathLength="1" d="'+curve(fall(.5),10,310,176,136)+'" stroke="#ffd099" stroke-width="5" fill="none"/><path class="d" pathLength="1" d="'+curve(fall(.02),10,310,176,136)+'" stroke="#8f9ad6" stroke-width="5" fill="none"/>'+T(310,92,'What you pay',16,'#ffd099','end',650)+T(200,194,'What AI costs the company',16,'#aab4ea','middle',650)+T(262,136,'Kept by the',14,'#ffb3a3','middle',600)+T(262,153,'company',14,'#ffb3a3','middle',600)],
 ['housing',8,'Wages and rent','Economics · Research paper','Can the people who run a city afford to live there?','I compared rent with pay in 40 U.S. metro areas. A one-bedroom was too expensive for a typical cashier in 39 of them. For a nurse, it was none.',
  T(4,16,'Cashier: too expensive in 39 of 40',16,'#ff9f8e','start',650)+houses(28,39)+T(4,112,'Nurse: too expensive in 0 of 40',16,'#93e0b5','start',650)+houses(124,0)+T(4,190,'Red means rent takes over 30% of pay',12.5,'#9aa3b5','start')],
 ['gambling',29,'The cost of online betting','Math modeling · Team paper','What does a betting habit cost in 30 years?','Up to $74,571 in lost savings, for one risk level our team modeled. We ran 10,000 simulations of losses and what that money could have grown into.',
  [5,10,15,20,25,30].map((y,i)=>{const v=(1.05**y-1)/(1.05**30-1),H=v*132;return`<rect class="gy" style="animation-delay:${i*70}ms" x="${10+i*51}" y="${174-H}" width="40" height="${H}" rx="4" fill="${i===5?'#ffd099':'#6d78a8'}"/>`+T(30+i*51,192,y+(i?'':' yrs'),13,'#aab2c4')}).join('')+T(10,30,'$74,571',34,'#ffd099','start',650)+T(10,52,'gone after 30 years',15,'#d6dae4','start')],
 ['clinical',5,'AI in medicine','Machine learning · arXiv preprint','If AI says your risk is 20%, is it really 20%?','A leading AI ranks patients by heart failure risk very well. My review found its study never showed whether the percentages themselves were right.',
  T(6,18,'AI says: 2 in 10 will get sick',16,'#ffd099','start',650)+Array.from({length:10},(_,i)=>man(16+i*31,42,i<2?'#ffd099':'#4c587d',i)).join('')+T(6,118,'What really happens?',16,'#ffb3a3','start',650)+Array.from({length:10},(_,i)=>`<g class="r" style="--i:${i+16}"><rect x="${5+i*31}" y="132" width="23" height="40" rx="7" fill="#3a2a2c"/>`+T(16.5+i*31,159,'?',19,'#ff9f8e','middle',700)+'</g>').join('')],
 ['protein',9,'Protein structure','Machine learning · Benchmark',"Can simple AI read a protein's shape?",'Shape decides what a protein does. I tested three simple models on 21,617 samples. The best one was right 6 times out of 10.',
  [...'MKVLAAGITQ'].map((l,i)=>`<g class="r" style="--i:${i*2}"><rect x="${5+i*31}" y="4" width="25" height="28" rx="6" fill="#2a3352"/>`+T(17.5+i*31,23.5,l,15,'#dfe5fb','middle',650)+'</g>').join('')+T(160,54,'The code becomes a shape',14,'#aab2c4')+'<path class="d" pathLength="1" d="M8 100C20 60 34 60 40 100S62 140 70 100 92 60 100 100 122 140 130 100 148 72 166 96" stroke="#c7b7fa" stroke-width="11" fill="none" stroke-linecap="round"/><path class="g" style="animation-delay:.5s" d="M172 88h84v-13l50 24-50 24v-13h-84z" fill="#ffd099"/>'+Array.from({length:10},(_,i)=>`<circle class="r" style="--i:${30+i*3}" cx="${17+i*31}" cy="158" r="10" fill="${i<6?'#6fce9b':'#3a4360'}"/>`).join('')+T(6,192,'6 in 10 right',15,'#93e0b5','start',650)]]
$('#list').innerHTML=papers.map((p,i)=>`<button data-link="${p[0]?1:0}"><span>0${i+1}</span>${p[2]}</button>`).join('')
const reader=$('#reader'),pages=$('#pages');let book=-1
function read(){
 const [k,n,name]=papers[book];if(!k)return
 $('#docname').textContent=name;$('#pdf').href='nyc/papers/'+k+'.pdf'
 pages.innerHTML=Array.from({length:n},(_,j)=>`<img loading="${j<2?'eager':'lazy'}" width="1240" height="1610" src="nyc/papers/${k}${j+1}.jpg" alt="Page ${j+1} of ${n}">`).join('')
 reader.showModal();pages.scrollTop=0;pages.onscroll=()=>$('#count').textContent='Page '+Math.max(1,[...pages.children].filter(i=>i.offsetTop<=pages.scrollTop+pages.clientHeight*.45).length)+' of '+n;pages.onscroll()
}
function choose(i){
 if(i===book)return;book=i;const [k,,,kind,title,copy,pic]=papers[i]
 $('#plot').innerHTML='<svg viewBox="0 0 320 200" aria-hidden="true">'+pic+'</svg>'
 $('#cover').style.display=k?'':'none';$('.spread').style.gridTemplateColumns=k?'':'1fr';if(k)$('#cover img').src='nyc/papers/'+k+'.jpg'
 $('#side').innerHTML='<small>'+kind+'</small><h2>'+title+'</h2><p>'+copy+'</p>'+(k?'<button class="action">Read paper ↗</button>':'')
 const b=$('#side button');if(b)b.onclick=read
 all('#list button').forEach((e,j)=>e.setAttribute('aria-current',i===j))
}
$('#cover').onclick=read
all('#list button').forEach((e,i)=>e.onclick=()=>{const w=wins.find(w=>w.id==='papers');if(i===book)return read();scrollTo({top:w.a+(w.b-w.a)*(i+.5)/papers.length,behavior:'smooth'})})
$('#back').onclick=()=>reader.close();reader.onclick=e=>{if(e.target===reader)reader.close()};reader.onclose=()=>pages.replaceChildren()
const info=$('#info');$('.dismiss').onclick=()=>info.close();info.onclick=e=>{if(e.target===info)info.close()}
$('#copy').onclick=async()=>{const m='krish.tadigotla@gmail.com';try{await navigator.clipboard.writeText(m);$('#copy').textContent='Email copied ✓'}catch{$('#copy').textContent=m}}
$('#line').innerHTML='<path pathLength="1" fill="none" stroke="#ffc48d" stroke-width="2" d="M0 74 '+Array.from({length:240},(_,i)=>'L'+i*4+' '+(70-i*.224+Math.sin(i*.15)*10+Math.sin(i*.6)*5+Math.sin(1.71*i)*4)).join(' ')+'"/>'
const city=$('#city'),frame=$('iframe')
// Once the room is in, quietly fetch the light version of the NYC flight so it starts right away.
const early=setInterval(()=>{
 if(!window.steady||!(window.roomReady||window.roomFailed))return
 clearInterval(early)
 if(!navigator.connection?.saveData){
  const url=new URL('nyc/flight/v8-quick.mp4',document.baseURI).href
  window.flight={[url]:steady(url)};flight[url].catch(()=>{delete flight[url]})
  steady('nyc/flight/river-mask.webp').catch(()=>{})
 }
},700)
all('.trip').forEach(b=>b.onclick=()=>{menu(false);frame.src='nyc/index.html?v=9';city.showModal()})
$('#return').onclick=()=>city.close();city.onclose=()=>frame.removeAttribute('src')
const nav=$('nav')
function menu(o){nav.classList.toggle('open',o);$('#menu').setAttribute('aria-expanded',o);$('#menu').textContent=o?'Close':'Menu'}
$('#menu').onclick=()=>menu(!nav.classList.contains('open'))
/* ---- dock ---- */
const apps=[
 ['about','About me','#ef995e','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 6 0 0 1 16 0'],
 ['easi','Easi','#ff7d86','M5 4h14v17H5zM9 2v4M15 2v4M9 13l2.5 2.5L16 11'],
 ['recon','ReCon','#7969ec','M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5'],
 ['supply','SupplySense AI','#2ec6a1','M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9'],
 ['research','Research','#4f9dff','M9 3h6M10 3v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V3M7 15h10'],
 ['markets','Markets','#e9b949','M3 17l5-6 4 4 8-10M15 5h5v5'],
 ['bring','What I bring','#b06bd8','M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z'],
 ['contact','Contact','#518ff6','M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20M15.8 8.2l-2.4 5.2-5.2 2.4 2.4-5.2z']]
const dock=$('#dock')
dock.innerHTML=apps.map(([id,n,bg,d])=>`<a href="#${id}" aria-label="${n}" style="--bg:${bg}"><svg width="23" height="23" viewBox="0 0 24 24"><path d="${d}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg></a>`).join('')
const icon=id=>dock.querySelector('[href="#'+({papers:'research',next:'bring'}[id]||id)+'"]')
/* ---- windows ---- */
const wins=all('.win').map(el=>({el,id:el.dataset.for,canvas:el.querySelector('canvas'),q:0,goal:0}))
let gate,exit,maxY,mood=[],hours=[],wanted=null,shown=null,timer=0,lastY=0,dir=0,queued=false,looping=false
const room=$('#stage'),desk=$('#desktop'),head=$('header'),inside=$('#inside'),line=$('#line path')
const top=id=>inside.offsetTop+document.getElementById(id).offsetTop
const bar=$('#progress')
function measure(){
 const H=innerHeight
 gate=inside.offsetTop-H*.8;exit=$('#end').offsetTop+H*.02;maxY=document.documentElement.scrollHeight-H
 // A window is on screen from the end of the one before it until its own stretch of scroll runs out.
 wins.forEach(w=>{const s=document.getElementById(w.id);w.a=top(w.id)+(w.id==='easi'||w.id==='contact'?-H*.04:0);w.b=top(w.id)+s.offsetHeight-(w.id==='bring'?H*.92:w.id==='contact'?H*.25:0)
  const r=w.el,d=icon(w.id),cx=innerWidth/2
  r.style.setProperty('--dx',innerWidth>900?(innerWidth/2-dock.offsetWidth/2+d.offsetLeft+19-cx)+'px':'0px')
  r.style.setProperty('--dy',innerHeight-45-(r.offsetTop+r.offsetHeight/2)+'px')})
 mood=[[gate,0],[top('about'),.10],[top('easi'),.12],[top('supply'),.10],[top('papers')-H*.3,.12],[top('papers')+H*.3,.42],[top('markets')-H*.4,.42],[top('markets'),.24],[top('bring'),.16],[top('next'),.30],[top('contact'),.12],[exit-H*.5,.20],[exit,.72]]
 // Hour of the day: 0 dawn, 1 midday, 2 golden hour, 3 night.
 hours=[[top('about')+H*.15,0],[top('easi')+H*.7,1],[top('supply')+H*.6,1],[top('research')+H*2.2,1.9],[top('papers')+H*1.5,2.05],[top('markets')+H*1.6,3],[exit,3]]
 paint()
}
function clock(y){
 if(y<=hours[0][0])return 0
 for(let i=1;i<hours.length;i++)if(y<hours[i][0]){const [p,u]=hours[i-1],[q,v]=hours[i];return u+(v-u)*(y-p)/(q-p)}
 return 3
}
function tone(y){
 if(y<=mood[0][0])return 0
 for(let i=1;i<mood.length;i++)if(y<mood[i][0]){const [p,u]=mood[i-1],[q,v]=mood[i];return u+(v-u)*ease((y-p)/(q-p))}
 return .72
}
/* The genie. Rows of the window follow a funnel that narrows into the dock icon. */
const lamp=$('#genie');let magic=0,later=0
function genie(w,opening,done){
 const el=w.el,r=el.getBoundingClientRect(),i=icon(w.id).getBoundingClientRect(),n=32,row=r.height/n,holder=document.createElement('div'),strips=[]
 const base=el.cloneNode(true),live=[...el.querySelectorAll('canvas')].map(c=>[c,c.getBoundingClientRect()])
 base.style.cssText='width:'+r.width+'px;height:'+r.height+'px;left:0'
 for(let k=0;k<n;k++){
  const s=document.createElement('div'),c=base.cloneNode(true);s.style.cssText='width:'+r.width+'px;height:'+(row+1)+'px'
  c.style.top=-k*row+'px'
  // Give each strip only its own slice of the drawing.
  c.querySelectorAll('canvas').forEach((t,j)=>{const [src,q]=live[j],y=r.top+k*row-q.top,z=src.width/q.width;t.width=q.width;t.height=Math.ceil(row+1);t.style.cssText='inset:auto;left:0;top:'+y+'px;width:'+q.width+'px;height:'+t.height+'px';t.getContext('2d').drawImage(src,0,y*z,src.width,t.height*z,0,0,q.width,t.height)})
  s.append(c);strips.push(s)
 }
 const layer=document.createElement('div');layer.append(...strips);lamp.append(layer)
 const D=i.top+i.height/2,L=r.left,T=r.top,mix=(a,b,t)=>a+(b-a)*t,time=560,run=++magic;let t0=0
 const place=t=>{
  const k=ease(t/.45),u=ease((t-.2)/.8),Y=s=>Math.min(D,T+s*(r.height+k*(D-T-r.height))+u*(D-T))
  strips.forEach((s,j)=>{
   // Warp each slice into a trapezoid whose sides sit exactly on the funnel, so the edges stay smooth.
   const y0=Y(j/n),y1=Y((j+1)/n),f=y=>ease((y-T)/(D-T))*k,a0=mix(L,i.left,f(y0)),b0=mix(L+r.width,i.right,f(y0)),a1=mix(L,i.left,f(y1)),b1=mix(L+r.width,i.right,f(y1))
   if(y1-y0<.05){s.style.display='none';return}
   const q=(b0-a0)/(b1-a1);s.style.display='block'
   s.style.transform='matrix3d('+[(b0-a0)/r.width,0,0,0,(a1*q-a0)/row,(y1*q-y0)/row,0,(q-1)/row,0,0,1,0,a0,y0,0,1].join()+')'
  })}
 place(opening?1:0)
 const step=now=>{
  if(!layer.isConnected)return
  t0||=now;const t=Math.min(1,(now-t0)/time);place(opening?1-t:t)
  if(t<1)return requestAnimationFrame(step)
  done?.();layer.remove()
 }
 requestAnimationFrame(step)
}
function show(id){
 if(id===shown)return
 const old=wins.find(w=>w.id===shown),now=wins.find(w=>w.id===id),plain=calm.matches||innerWidth<=900
 clearTimeout(later);lamp.replaceChildren();shown=id
 wins.forEach(w=>w.el.classList.toggle('simple',plain))
 $('#side').classList.toggle('on',id==='papers')
 if(old){
  const was=old.el.classList.contains('open');old.el.inert=true
  if(was&&!plain&&desk.style.visibility==='visible')genie(old,false)
  old.el.classList.remove('open')
 }
 if(!now)return
 now.q=now.goal;render(now)
 later=setTimeout(()=>{
  const d=icon(id);d.classList.remove('hop');void d.offsetWidth;d.classList.add('hop')
  const ready=()=>{now.el.classList.add('open');now.el.inert=false;if(id==='contact')type()}
  if(id==='contact')$('.page').classList.remove('ready'),$('#url').textContent=''
  plain?ready():genie(now,true,ready)
  if(!looping){looping=true;requestAnimationFrame(loop)}
 },old&&!plain?300:0)
}
// Like a real browser: type, press return, wait for the page, then see it.
let typing=0
function type(){
 const q='how to reach Krish Tadigotla',url=$('#url'),bar=$('#load'),page=$('.page'),mine=++typing
 page.classList.remove('ready');bar.className='';url.classList.add('busy');url.textContent=calm.matches?q:''
 let i=calm.matches?q.length:0
 const key=()=>{
  if(mine!==typing||shown!=='contact')return
  if(i<q.length){url.textContent=q.slice(0,++i);return setTimeout(key,i===1?60:28+Math.random()*48)}
  url.classList.remove('busy');bar.className='go'
  setTimeout(()=>{if(mine===typing){bar.className='';page.classList.add('ready')}},calm.matches?0:650)
 }
 setTimeout(key,calm.matches?0:320)
}
function loop(){
 const w=wins.find(w=>w.id===shown)
 if(!w){looping=false;return}
 requestAnimationFrame(loop)
 if(document.hidden)return
 const d=w.goal-w.q
 if(Math.abs(d)>.0004)w.q+=d*(calm.matches?1:.13);else if(w.drawn===w.q&&w.cw===w.el.clientWidth&&w.ch===w.el.clientHeight)return
 render(w)
}
function render(w){
 w.drawn=w.q;w.cw=w.el.clientWidth;w.ch=w.el.clientHeight
 if(w.canvas){
  const c=w.canvas,k=Math.min(2,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight
  if(c.width!==Math.round(W*k)||c.height!==Math.round(H*k)){c.width=Math.round(W*k);c.height=Math.round(H*k)}
  const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,W,H);art[c.dataset.art](g,W,H,w.q)
 }
 if(w.id==='research'){const n=w.q<.20?0:w.q<.60?1:2;w.el.querySelectorAll('.beats>div').forEach((e,i)=>e.classList.toggle('on',i===n))}
 if(w.id==='markets'){w.el.style.setProperty('--x',ease((w.q-.15)/.7)*100+'%')}
 if(w.id==='papers'){const q=Math.min(papers.length-.001,w.q*papers.length);choose(Math.floor(q));w.el.querySelector('.meter b').style.width=q%1*100+'%'}
}
function fade(el,v){el.style.opacity=v}
function paint(){
 queued=false
 const y=Math.max(0,scrollY),h=innerHeight,a=sat(y/gate),out=sat((y-exit)/(maxY-exit))
 const far=y>=maxY-2?1:sat(y/maxY);bar.style.transform=`scaleX(${far})`;bar.classList.toggle('done',far===1)
 const roll=y>exit?.905*(1-ease(out/.82)):.905*a,dusk=y>exit-h?1:0
 const within=y>=gate&&y<=exit,desktop=within&&(window.landed||window.roomFailed||!window.roomReady)
 window.view={inRoom:!desktop,pos:roll,scroll:y,dusk,shut:ease((out-.45)/.30),playing:false,reduced:calm.matches}
 room.style.visibility=desktop?'hidden':'visible';room.style.pointerEvents=within?'none':'auto'
 desk.style.visibility=desktop?'visible':'hidden';inside.style.opacity=desktop?1:0
 $('#windows').style.visibility=lamp.style.visibility=desktop?'':'hidden'
 fade($('.opener'),1-ease((a-.02)/.14));fade($('#outro'),ease((out-.73)/.22))
 all('#outro a').forEach(l=>l.style.pointerEvents=out>.84?'auto':'none');$('#outro').inert=out<.84
 skyline.set(clock(y),desktop?ease((y-gate)/(h*.5))*(1-ease((y-exit+h*.5)/(h*.46))):0)
 desk.style.setProperty('--tint',tone(y));desk.style.setProperty('--zoom',calm.matches?1:1+.055*Math.sin(Math.PI*sat((y-gate)/(exit-gate))))
 let id=null
 wins.forEach(w=>{w.goal=sat((y-w.a)/(w.b-w.a));if(desktop&&y>=w.a&&y<w.b)id=w.id})
 if(id!==wanted){wanted=id;clearTimeout(timer);timer=setTimeout(()=>show(wanted),90)}
 if(!desktop&&shown){clearTimeout(timer);wanted=null;show(null)}
 line.style.strokeDasharray=(calm.matches?1:sat(1.05+(y-top('next'))/h*1.1))+' 1'
 dock.classList.toggle('up',desktop&&y<exit-h*.12);dock.inert=!desktop
 const near=id||(y<top('easi')?'about':'bring')
 all('#dock a').forEach(b=>b.setAttribute('aria-current',b===icon(near)))
 if(y>lastY+2)dir=1;else if(y<lastY-2)dir=-1
 head.classList.toggle('hide',!nav.classList.contains('open')&&y>48&&dir>0&&out<.87)
 lastY=y
}
window.repaint=paint;window.interrupt=()=>{}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button');if(!el)return
 if(el.id!=='menu')menu(false)
 if(!el.matches('a[href^="#"]'))return
 e.preventDefault()
 const id=el.hash.slice(1),w=wins.find(w=>w.id===id)
 const to=id==='home'?0:id==='end'?maxY:w?w.a+(w.b-w.a)*(id==='contact'?.5:.03):top(id)
 // Long jumps cut straight there, so windows in between don't flash open.
 scrollTo({top:to,behavior:calm.matches||Math.abs(to-scrollY)>innerHeight*3.2&&id!=='home'&&id!=='end'?'instant':'smooth'})
})
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(paint)}},{passive:true})
addEventListener('resize',measure);new ResizeObserver(measure).observe($('main'))
wins.forEach(w=>{w.el.inert=true;if(w.id==='papers'||w.id==='research')render(w)})
measure()
})()
