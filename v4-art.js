// Scroll-driven drawings. Each gets (context, width, height, progress 0..1).
window.art=(()=>{
const sat=n=>Math.min(1,Math.max(0,n)),ease=n=>(n=sat(n))*n*(3-2*n),mix=(a,b,t)=>a+(b-a)*t
const GOLD='#ffd099',LILAC='#c7b7fa',DIM='#8d96a9',font=(s,w=500)=>w+' '+s+'px -apple-system,"Helvetica Neue",Arial,sans-serif'
const rnd=(s=>()=>((s=(s*1664525+1013904223)>>>0)/4294967296))(77)
function text(c,s,x,y,size,color,align='left',w=500){c.font=font(size,w);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)}
function box(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}

const visits=[['Screening','Day -28 to -1',[1,1,0]],['Visit 1','Day 1',[1,1,1]],['Visit 2','Day 15',[1,1,1]],['Visit 3','Day 22',[1,0,1]],['Visit 4','Day 29',[1,1,1]]],tests=['Blood','Heart','Vitals']
function tick(c,x,y,u,color){c.strokeStyle=color;c.lineWidth=2.3*u;c.lineCap='round';c.beginPath();c.moveTo(x-5*u,y);c.lineTo(x-1.5*u,y+4*u);c.lineTo(x+6*u,y-5*u);c.stroke();c.lineCap='butt'}
function easi(c,w,h,p){
 const u=Math.min(w/560,h/520),cols=20,rows=12,pw=17*u,ph=22*u,gx=22.5*u,gy=27*u,ox=(w-cols*gx)/2,oy=(h-rows*gy)/2+26*u
 const cardW=Math.min(w-28*u,484*u),rowH=47*u,cx=(w-cardW)/2,cy=(h-rowH*5-66*u)/2+52*u,colX=k=>cx+(300+k*68)*u
 for(let i=0;i<240;i++){
  const col=i%cols,row=Math.floor(i/cols),k=i%5,t=ease((p-.12-(i*37%240)/240*.24)/.28)
  const x=mix(ox+col*gx,cx+(20+(i%9)*46)*u,t),y=mix(oy+row*gy,cy+k*rowH+rowH/2-ph/2,t),q=1-ease((t-.72)/.28)
  if(q<=0)continue
  c.globalAlpha=q*(.55+(i*13%7)/15);c.fillStyle='#e9e5dc';c.fillRect(x,y,pw,ph)
  c.fillStyle='#8b8a90';for(let l=0;l<4;l++)c.fillRect(x+3*u,y+(4+l*4.4)*u,(l===3?6:11)*u,1.3*u)
 }
 c.globalAlpha=1-ease((p-.12)/.12)
 text(c,'Trial protocol: 240 pages',ox,oy-26*u,20*u,'#f4efe6','left',600);text(c,'By hand: about 3 days',ox+cols*gx-5*u,oy-26*u,16*u,'#ff9f8e','right',600)
 const head=ease((p-.46)/.12);c.globalAlpha=head
 text(c,'With Easi: about 10 minutes',cx,cy-58*u,20*u,'#93e0b5','left',600)
 text(c,'Visit',cx+16*u,cy-20*u,14*u,DIM);text(c,'When',cx+130*u,cy-20*u,14*u,DIM);tests.forEach((t,k)=>text(c,t,colX(k)+16*u,cy-20*u,14*u,DIM,'center'))
 visits.forEach(([v,d,on],k)=>{
  const t=ease((p-.38-k*.045)/.14);if(!t)return
  const y=cy+k*rowH;c.globalAlpha=t;box(c,cx,y+3*u,cardW,rowH-6*u,8*u);c.fillStyle='#1a2031';c.fill()
  text(c,v,cx+16*u,y+rowH/2,17*u,'#f4efe6','left',600);text(c,d,cx+130*u,y+rowH/2,15.5*u,'#c3c9d8')
  on.forEach((o,j)=>{const X=colX(j)+16*u,Y=y+rowH/2,m=ease((p-.52-k*.03-j*.012)/.06);c.globalAlpha=t*m
   if(k===4&&j===1&&p>.80){c.fillStyle=GOLD;c.beginPath();c.arc(X,Y,9*u,0,7);c.fill();text(c,'!',X,Y+u,14*u,'#171a2a','center',750)}
   else if(o)tick(c,X,Y,u,'#6fce9b');else{c.fillStyle='#4d5670';c.fillRect(X-5*u,Y-u,10*u,2*u)}})
 })
 const warn=ease((p-.80)/.08);if(warn){const y=cy+rowH*5+12*u;c.globalAlpha=warn;box(c,cx,y+(1-warn)*12*u,cardW,46*u,9*u);c.fillStyle='rgba(255,208,153,.17)';c.fill();c.strokeStyle=GOLD;c.lineWidth=1.4*u;c.stroke();text(c,'Alert: heart test due tomorrow',cx+16*u,y+23*u+(1-warn)*12*u,17*u,GOLD,'left',650)}
 c.globalAlpha=1
}

const profs=Array.from({length:104},(_,i)=>{const a=i*2.39996,r=Math.sqrt((i+.5)/104);return[Math.cos(a)*r,Math.sin(a)*r]})
const close=(x,y)=>profs.reduce((b,q,i)=>Math.hypot(q[0]-x,q[1]-y)<Math.hypot(profs[b][0]-x,profs[b][1]-y)?i:b,0)
const hits=[[close(.46,-.2),'Cancer biology'],[close(-.52,.1),'Artificial intelligence'],[close(-.12,-.64),'Neuroscience']]
function person(c,x,y,s){c.beginPath();c.arc(x,y-s*.52,s*.42,0,7);c.fill();c.beginPath();c.arc(x,y+s*.78,s*.78,Math.PI,0);c.fill()}
function recon(c,w,h,p){
 const u=Math.min(w/560,h/520),cx=w/2,cy=h*.455,R=Math.min(w*.43,h*.325),sx=w/2,sy=h-52*u
 const scan=ease((p-.12)/.34),found=ease((p-.44)/.14),pick=ease((p-.68)/.12)
 text(c,'100+ research professors',w/2,cy-R-36*u,20*u,'#f4efe6','center',600)
 profs.forEach(([a,b],i)=>{
  const x=cx+a*R,y=cy+b*R,near=sat((scan-(1-(b+1)/2)*.8)/.2),hit=hits.findIndex(q=>q[0]===i)
  if(near>0&&near<1){c.globalAlpha=.28*Math.sin(near*Math.PI);c.strokeStyle=LILAC;c.lineWidth=u;c.beginPath();c.moveTo(sx,sy-20*u);c.lineTo(x,y);c.stroke()}
  if(hit>=0&&found>0)return
  c.globalAlpha=.7-.5*found;c.fillStyle='#8391b5';person(c,x,y,8*u)
 })
 hits.forEach(([i,name],k)=>{
  if(!found)return
  const x=cx+profs[i][0]*R,y=cy+profs[i][1]*R,first=k===0,gold=first&&pick>0
  c.globalAlpha=found*(first?1:1-.72*pick);c.strokeStyle=gold?GOLD:LILAC;c.lineWidth=(gold?3.4:1.6)*u
  c.beginPath();c.moveTo(sx,sy-20*u);c.lineTo(mix(sx,x,found),mix(sy,y+15*u,found));c.stroke()
  c.fillStyle='#0a0d17';c.beginPath();c.arc(x,y,(20+6*(first?pick:0))*u,0,7);c.fill();c.fillStyle=gold?GOLD:LILAC;person(c,x,y,(12+4*(first?pick:0))*u)
  c.font=font(16*u,650);const s=gold&&pick>.5?name+' professor':name,tw=c.measureText(s).width,tx=Math.max(tw/2+14*u,Math.min(w-tw/2-14*u,x))
  box(c,tx-tw/2-10*u,y-54*u,tw+20*u,27*u,7*u);c.fillStyle='#0a0d17';c.fill();text(c,s,tx,y-40*u,16*u,gold?GOLD:'#ece7ff','center',650)
 })
 c.globalAlpha=1;const s=pick>.5?'Matched. Application sent.':'A student who loves cancer research';c.font=font(16.5*u,650);const bw=c.measureText(s).width+64*u
 box(c,sx-bw/2,sy-23*u,bw,46*u,23*u);c.fillStyle='#f3eee4';c.fill();c.fillStyle=pick>.5?'#2f8d5e':'#5a4fb0';person(c,sx-bw/2+26*u,sy,9*u);text(c,s,sx+14*u,sy+u,16.5*u,'#171a2a','center',650)
}

function supply(c,w,h,p){
 const u=Math.min(w/560,h/520),l=40*u,W=w-80*u,scale=W/33,tariff=5*ease((p-.2)/.18),late=4*ease((p-.45)/.15),pick=ease((p-.70)/.1),total=20+tariff+late
 const line=p<.2?'Say two suppliers quote you':p<.45?'Then a tariff is added':p<.68?'Then the shipments run late':'SupplySense shows the real cost'
 text(c,line,l,54*u,26*u,'#f4efe6','left',600)
 const y1=122*u,y2=282*u,bar=64*u,row=(name,y,sum,win)=>{text(c,name,l,y,18*u,'#dfe3ee','left',600);text(c,'$'+sum.toFixed(0)+' each',l+W,y,24*u,win?'#93e0b5':'#f4efe6','right',650)}
 row('Overseas supplier',y1,total,false);row('Local supplier',y2,25,pick>0)
 let x=l;const seg=(v,color,label,ink,y)=>{if(v<.05)return;const ww=v*scale;c.fillStyle=color;c.fillRect(x,y,ww-2*u,bar);c.save();c.beginPath();c.rect(x,y,ww-2*u,bar);c.clip();text(c,label,x+ww/2-u,y+bar/2,(ww<70*u?14:16)*u,ink,'center',650);c.restore();x+=ww}
 c.globalAlpha=1-.2*pick;seg(20,'#7f8fc4','Price $20','#10131f',y1+22*u);seg(tariff,GOLD,'Tariff $5','#2a1c08',y1+22*u);seg(late,'#ff8672','Late $4','#2b0d07',y1+22*u);c.globalAlpha=1
 x=l;seg(25,pick>.5?'#6fce9b':'#7f8fc4','Price $25, on time','#0d1a13',y2+22*u)
 const tag=(s,y,color,q)=>{c.globalAlpha=q;c.font=font(16*u,650);const tw=c.measureText(s).width;box(c,l,y,tw+28*u,34*u,17*u);c.fillStyle=color;c.fill();text(c,s,l+14*u,y+17.5*u,16*u,'#10131f','left',650);c.globalAlpha=1}
 tag('Looks cheaper',y1+100*u,'#cfd6ee',1-ease((p-.2)/.08));if(pick)tag('Best choice: saves $4 on every unit',y2+100*u,'#93e0b5',pick)
}

// A standing person, as a union of rounded limbs. Used to place every cell.
const limbs=[[0,-.82,0,-.82,.125],[0,-.7,0,-.58,.05],[-.17,-.5,.17,-.5,.08],[-.1,-.44,-.065,.04,.115],[.1,-.44,.065,.04,.115],[-.075,.08,.075,.08,.11],[-.245,-.49,-.325,-.14,.052],[-.325,-.14,-.375,.17,.042],[.245,-.49,.325,-.14,.052],[.325,-.14,.375,.17,.042],[-.1,.12,-.115,.52,.082],[-.115,.52,-.12,.95,.058],[.1,.12,.115,.52,.082],[.115,.52,.12,.95,.058]]
function body(){for(;;){const x=rnd()*.86-.43,y=rnd()*2-1;for(const [a,b,c,d,r] of limbs){const vx=c-a,vy=d-b,t=sat(((x-a)*vx+(y-b)*vy)/(vx*vx+vy*vy||1));if(Math.hypot(x-a-t*vx,y-b-t*vy)<r)return[x,y]}}}
const cancers=[['Brain',0,-.84,.62,-.84,.09],['Breast',-.09,-.4,-.62,-.52,.07],['Blood',.31,-.2,.62,-.46,.05],['Liver',-.07,-.21,-.62,-.24,.075],['Kidney',.09,-.12,.62,-.10,.05],['Bladder',-.02,.07,-.62,.05,.042],['Prostate',.02,.15,.62,.24,.035]]
const N=10412,TYPES=19,cell=[],colors=['#ffcb91','#98a9fa','#d4afff','#97e4cc','#ff9d8a','#7fd0f5','#f3e08c','#c0a2ff','#8fdc8f','#f7a9cf','#66c7b9','#e6b07a','#a5b8d9','#ffb3a3','#b3e07a','#8fa0ff','#e59fe6','#6fb8e8','#ffd9a8']
{
 const weight=Array.from({length:TYPES},(_,k)=>1/(1+k*.16)),sum=weight.reduce((a,b)=>a+b),centers=[]
 for(let k=0;k<TYPES;k++){const a=k*2.4+.4,r=.11+.80*Math.sqrt((k+.2)/TYPES);centers.push([Math.cos(a)*r*1.06,Math.sin(a)*r])}
 const gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd())
 for(let k=0,i=0;k<TYPES;k++){
  const n=k===TYPES-1?N-i:Math.round(N*weight[k]/sum),s=.030+.040*Math.sqrt(weight[k]);cell[k]=[]
  for(let j=0;j<n;j++,i++){const a=6.283*rnd(),r=Math.sqrt(rnd());cell[k].push([Math.cos(a)*r*.93,Math.sin(a)*r*.93,centers[k][0]+gauss()*s*1.35,centers[k][1]+gauss()*s,rnd()*.35,...body()])}
 }
}
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),grey=hex('#7d86a0'),rgb=colors.map(hex)
const pale=[150,166,206],gold=[255,190,120]
function research(c,w,h,p){
 const phone=w<700,R=phone?Math.min(w*.44,h*.25):Math.min(h*.455,w*.27),cx=phone?w/2:w*.71,cy=phone?h*.32:h*.5,go=sat((p-.20)/.24),man=sat((p-.60)/.2),size=Math.max(1.5,R/165),lit=ease((p-.78)/.08)
 const near=q=>cancers.some(o=>Math.hypot(q[5]-o[1],q[6]-o[2])<o[5])
 for(let k=0;k<TYPES;k++){
  const t=ease((go-.08)/.6),m2=ease((man-.1)/.7),base=grey.map((g,i)=>mix(mix(g,rgb[k][i],t),pale[i],m2)),css=v=>'rgb('+v.map(Math.round)+')',plain=css(base),hot=css(base.map((v,i)=>mix(v,gold[i],lit)))
  for(const q of cell[k]){
   q[7]??=near(q);c.fillStyle=q[7]?hot:plain
   const m=ease((go-q[4])/.62),b=ease((man-q[4])/.62)
   c.fillRect(cx+mix(mix(q[0],q[2],m),q[5],b)*R,cy+mix(mix(q[1],q[3],m),q[6],b)*R,size,size)
  }
 }
 if(lit)cancers.forEach(([n,x,y,lx,ly],i)=>{
  const t=ease((p-.78-i*.012)/.07),f=phone?.82:1,side=lx>0?1:-1;c.globalAlpha=t
  c.strokeStyle='#ffd099aa';c.lineWidth=1.3;c.beginPath();c.moveTo(cx+x*R,cy+y*R);c.lineTo(cx+(lx-side*.05)*R*f,cy+ly*R);c.stroke()
  c.fillStyle='#fff';c.beginPath();c.arc(cx+x*R,cy+y*R,3,0,7);c.fill()
  text(c,n,cx+lx*R*f,cy+ly*R,phone?14:Math.max(16,R/14),'#ffe3c2',side>0?'left':'right',650)
 });c.globalAlpha=1
}
return{easi,recon,supply,research}
})()
