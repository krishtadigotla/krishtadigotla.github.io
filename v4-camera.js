(()=>{
'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false}),hint=$('#hint'),control=$('input')
function error(e){console.warn(e?.message||e);if(window.roomReady)return;hint.hidden=true;window.roomFailed=true;window.repaint?.()}
addEventListener('error',e=>error(e));addEventListener('unhandledrejection',e=>error(e.reason))
if(!gl)throw Error('WebGL 2 is unavailable. Open the accompanying film.')
const W=1920,H=1080;let currentW=W,settle=0
function shader(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
}
function program(vert,frag){
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vert));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return {p,r:gl.getUniformLocation(p,'R'),e:gl.getUniformLocation(p,'E'),f:gl.getUniformLocation(p,'F'),res:gl.getUniformLocation(p,'res')}
}
const cloud=program(`layout(location=0) in vec3 pos;
layout(location=1) in vec3 cov0;
layout(location=2) in vec3 cov1;
layout(location=3) in vec4 rgba;
uniform mat3 R;
uniform vec3 E;
uniform float F;
uniform vec2 res;
out vec2 coord;
out vec4 ink;
void main(){
 vec3 p=R*(pos-E);
 if(p.z<0.15||rgba.a<.0035){gl_Position=vec4(2.,2.,0.,1.);return;}
 mat3 cv=mat3(cov0,vec3(cov0.y,cov1.xy),vec3(cov0.z,cov1.yz));
 vec2 q=p.xy/p.z;
 mat3 C=R*cv*transpose(R);
 vec3 a=vec3(1,0,-q.x)*F/p.z,b=vec3(0,1,-q.y)*F/p.z;
 float xx=dot(a,C*a)+.30,xy=dot(a,C*b),yy=dot(b,C*b)+.30;
 if(any(greaterThan(abs(q*F),res*.5+3.1*sqrt(vec2(xx,yy))))){gl_Position=vec4(2.,2.,0.,1.);return;}
 float mid=(xx+yy)*.5,d=length(vec2(.5*(xx-yy),xy));
 vec2 dir=abs(xy)>.000001?normalize(vec2(xy,mid+d-xx)):(xx>yy?vec2(1,0):vec2(0,1));
 vec2 uv=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);
 coord=uv*min(3.,sqrt(max(.01,2.*log(255.*rgba.a))));
 vec2 shift=dir*sqrt(mid+d)*coord.x+vec2(-dir.y,dir.x)*sqrt(max(.15,mid-d))*coord.y;
 gl_Position=vec4((q*F+shift)*vec2(2,-2)/res,0.,1.);
 ink=rgba;
}
`,`in vec2 coord;in vec4 ink;out vec4 frag;
void main(){float a=ink.a*exp(-.5*dot(coord,coord));if(a<.003)discard;frag=vec4(ink.rgb,a);}`)
const post=program(`void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`,`uniform sampler2D room, farewell; uniform float evening, closed;
uniform sampler2D titles,scene,screenMap,windowMap,keyboard;
uniform vec2 res;
uniform mat3 R;
uniform vec3 E;
uniform float F,phase,clock,caption;
out vec4 frag;
float sq(float x){return x*x;}
float sig(float x){return exp(-x*x);}
float sd(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float stripe(float v){return smoothstep(-.25,.66,cos(v*17.5));}
uniform sampler2D pages;
const vec3 honey=vec3(1.,.698,.371);
float grain(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
}
// A rectangular opening with shutter slats. Wider penumbra farther from the shutters.
float sun(vec3 pt){
 float d=max(.0,pt.x+3.37);
 float y=pt.y-.393*d,z=pt.z-.527*d;
 float pen=.012+.012*d;
 float slat=abs(mod(y+.03,.44)-.22);
 float trim=(1.-smoothstep(7.62-pen,7.62+pen,z))*smoothstep(3.26,3.74,z)*(1.-smoothstep(.61,.74,y))*smoothstep(-3.1,-2.63,y);
 return trim*(1.-smoothstep(.117-pen,.117+pen,slat))*smoothstep(.038,.048+pen,abs(z-6.48));
}
float oval(vec3 ro,vec3 rd,vec3 cen,vec3 r,out vec3 n){
 vec3 o=(ro-cen)/r,v=rd/r;
 float a=dot(v,v),b=dot(o,v),h=b*b-a*(dot(o,o)-1.);
 if(h<0.)return 100.;
 float t=(-b-sqrt(h))/a;
 n=normalize((o+t*v)/r);
 return t>.01?t:100.;
}
vec3 hardware(vec3 rd,vec3 n,vec3 albedo,float gloss){
 vec3 rr=reflect(rd,n);
 float w=sig((rr.x+.79)*5.)*smoothstep(-.15,.57,-rr.z);
 float l=max(0.,dot(n,normalize(vec3(-1.,-.5,-.42))));
 vec3 c=albedo*(.34+.81*l+.14*rr.x);
 c+=gloss*(vec3(.51,.61,.71)*w+vec3(.95,.74,.48)*pow(max(0.,dot(rr,normalize(vec3(-.63,-.43,-.7)))),48.));
 c+=pow(1.-abs(min(1.,dot(n,-rd))),4.)*.12;
 return c;
}
uniform sampler2D west,east,drawing;
uniform sampler2D gear,hutch,cabinet,sky;
float boxHit(vec3 e,vec3 d,vec3 c,vec3 h,out vec3 normal){
 vec3 v=c-e,j=v/d,m=h/abs(d),a=j-m,b=j+m;
 float t=max(a.x,max(a.y,a.z));
 normal=-sign(d)*step(a.yzx,a)*step(a.zxy,a);
 if(t<.0001||t>min(b.x,min(b.y,b.z)))return 100.;
 vec3 pt=e+t*d-c; vec3 u=pt-clamp(pt,-h+.005,h-.005);
 if(dot(u,u)>.0000002)normal=normalize(u);
 return t;
}
uniform sampler2D daylight,printMap,macroPhoto,lampPhoto,silhouette;
const vec3 lampStand=vec3(-2.195,1.664,10.106);
vec3 plate(vec2 px,float lod){
 return textureLod(macroPhoto,px/vec2(1020,1360),max(0.,lod-.41)).rgb;
}
vec3 fittings(vec2 px,float lod){
 return textureLod(lampPhoto,px/vec2(800,1580),lod).rgb;
}
vec2 quad(vec2 a,vec2 b,vec2 c,vec2 d,vec2 uv){
 return mix(mix(a,b,uv.x),mix(c,d,uv.x),uv.y);
}
// Radiused outer case. The long edges and the vertical corner fillets have different radii.
float mould(vec3 o,vec3 d,vec3 c,vec3 h,float r,float bevel,out vec3 n){
 float t=boxHit(o,d,c,h,n);
 if(t>90.)return t;
 for(int i=0;i<12;i++){
  vec3 a=o+t*d-c;
  vec2 e=a.xz-clamp(a.xz,r-h.xz,h.xz-r);
  vec2 uv=vec2(length(e)-r,abs(a.y)-h.y)+bevel;
  float gap=min(max(uv.x,uv.y),0.)+length(max(uv,0.))-bevel;
  if(gap<.00013){
   vec2 axis=max(vec2(.000001),uv);axis=normalize(axis);
   n=vec3(axis.x*e.x,axis.y*sign(a.y)*max(length(e),.00001),axis.x*e.y);
   n=normalize(n);return t;
  }
  t+=gap;
 }
 return 100.;
}
vec3 lamp(vec3 ro,vec3 rd,vec3 col){
 vec3 o=ro-lampStand,n,p;
 float pitch=length(o)/F;
 float lod=log2(pitch*1040.)-.25;
 float t=100.,z;
 // The plane of the desk slopes toward the camera.
 vec3 baseO=o,baseD=rd;
 baseO.y+=.136*o.z+.0366;baseD.y+=.136*rd.z;
 z=mould(baseO,baseD,vec3(.05,-.049,0.),vec3(.365,.079,.309),.067,.012,n);
 if(z<t){
  t=z;p=baseO+z*baseD;
  vec2 st=clamp(vec2((p.x+.315)/.73,(.309-p.z)/.618),.0,1.);
  float u=st.x,v=clamp(1.+p.y/.128,0.,1.);
  vec2 face=quad(vec2(63,1045),vec2(873,1161),vec2(69,1153),vec2(852,1274),vec2(u,v));
  vec3 dark=plate(face,lod)*.88+vec3(.021,.025,.03);
  dark+=.04*sig((p.x-.318+rd.x*.31)*16.)+.085*sig((v-.065)*34.);
  vec2 key=quad(vec2(88,862),vec2(789,875),vec2(51,1012),vec2(886,1127),st);
  vec3 micro=plate(key,lod);
  // Unobstructed sector of the same pebbled plastic, behind the hinge.
  vec3 fleck=plate(vec2(604.,957.)+vec2(sin(st.x*7.4)*107.,sin(st.y*5.96)*32.),lod);
  float safe=smoothstep(294.,320.,key.x)*smoothstep(903.,925.,key.y);
  vec3 finish=mix(fleck,micro,safe);
  vec3 top=finish*vec3(.555,.581,.61)+.013;
  top*=.74+.28*smoothstep(.41,.96,st.y);
  top*=.46+.54*smoothstep(.0,.108,sd(p.xz-vec2(.023,.125),vec2(.175,.141),.028));
  top*=.42+.58*smoothstep(.0,.049,sd(p.xz-vec2(-.202,-.134),vec2(.069,.067),.019));
  float contact=sd(p.xz-vec2(.202,-.242),vec2(.184,.042),.035);
  vec2 ctrl=(p.xz-vec2(.202,-.242))*vec2(2.71,-11.8)+.5;
  vec2 btn=quad(vec2(365,1370),vec2(644,1421),vec2(362,1415),vec2(638,1467),ctrl);
  vec3 printed=fittings(btn,lod-.65);
  // Use the actual five buttons and monitor lamp, including reflected light in the inset.
  top=mix(top,printed*vec3(1.03,1.,.963),1.-smoothstep(-.004,.002,contact));
  float edge=sd(p.xz-vec2(.05,0.),vec2(.365,.309),.067);
  top*=.64+.36*smoothstep(.011,.02,-edge);
  col=mix(dark,top,smoothstep(.16,.83,-n.y));
  col+=vec3(.22,.207,.177)*sig((n.y+.61)*5.)*(.26+.74*st.x);
 }
 // Molded hinge foot and swiveling support.
 z=mould(o,rd,vec3(-.198,-.166,-.129),vec3(.061,.061,.075),.024,.011,n);
 if(z<t){t=z;p=o+rd*t;col=plate(vec2(190.+(p.x+.198)*580.,956.+(p.y+.166)*606.),lod)*.77;}
 z=mould(o,rd,vec3(-.198,-.903,-.129),vec3(.042,.702,.053),.009,.007,n);
 if(z<t){
  t=z;p=o+rd*t;
  vec2 st=clamp(vec2((p.x+.24)/.084,(p.y+1.605)/1.404),0.,1.);
  vec3 face=plate(vec2(139.+69.*st.x+16.*st.y,34.+859.*st.y),lod-.58);
  vec3 side=plate(vec2(220.+75.*clamp((p.z+.182)/.106,.0,1.),23.+815.*st.y),lod-.53);
  col=mix(face,side,abs(n.x))*.73+.009;
  col+=vec3(.23,.219,.188)*sig((st.x-.945)*26.)*(.44+.55*sig((st.y-.54)*3.1));
  col*=.69+.31*smoothstep(0.,.119,min(st.y,1.-st.y));
 }
 z=oval(o,rd,vec3(-.198,-1.596,-.129),vec3(.042,.052,.048),n);
 if(z<t){t=z;col=hardware(rd,n,vec3(.264,.252,.23),.28)+.043;}
 vec3 a=o-vec3(-.198,-1.64,-.129),b=rd;
 mat2 az=mat2(.994,.1094,-.1094,.994),elev=mat2(.984,.178,-.178,.984);
 a.xz=az*a.xz;b.xz=az*b.xz;a.xy=elev*a.xy;b.xy=elev*b.xy;
 z=mould(a,b,vec3(.61,0,0),vec3(.747,.031,.082),.043,.006,n);
 if(z<t){
  t=z;p=a+z*b;
  vec2 st=clamp(vec2((p.x+.137)/1.494,(p.y+.031)/.062),.0,1.);
  vec2 top=quad(vec2(81,882),vec2(553,760),vec2(79,920),vec2(682,765),vec2(st.x,.5-p.z/.164));
  vec2 side=quad(vec2(63,102),vec2(590,18),vec2(68,119),vec2(591,37),st);
  col=mix(fittings(side,lod-1.35)*.64,fittings(top,lod-1.)*.93,smoothstep(.15,.7,-n.y));
  col+=.118*sig((st.y-.076)*30.)+.065*sig((st.y-.933)*30.);
  col*=1.-.46*abs(n.x);
  col+=vec3(.2,.19,.168)*sig((st.x-.23-rd.x*.43)*8.)*(.16+.84*abs(n.y));
  col+=vec3(.08,.084,.086)*sig((st.y-.18+rd.y*.16)*26.);
  
  if(n.y>.65)col=vec3(.114)+.242*(1.-smoothstep(.0,.004,sd(p.xz-vec2(.649,0),vec2(.631,.058),.014)));
 }
 // The orange and white retractable pens share the rear compartment.
 for(int i=0;i<2;i++){
  float c=i==0?.907:.985,s=sqrt(1.-c*c);
  mat2 bend=mat2(c,-s,s,c);
  a=o-vec3(-.008,-.422,.194+float(i)*.026);b=rd;
  a.xy=bend*a.xy;b.xy=bend*b.xy;
  float ext=i==0?.399:.326;
  z=mould(a,b,vec3(0,-ext*.39,0),vec3(.019,ext*.61,.019),.0185,.004,n);
  if(z<t){
   t=z;p=a+b*z;
   vec3 body=i==0?vec3(.95,.277,.032):vec3(.843,.838,.807);
   col=hardware(b,n,body,.084)+body*.23+.016;
   col+=.114*sig((p.x+.006)*326.);
   if(p.y<.046-ext)col=hardware(b,n,vec3(.85),.1)+.164;
   if(abs(p.y+ext-.046)<.002)col*=.57;
  }
  z=mould(a,b,vec3(0,-ext-.013,0),vec3(.011,.02,.011),.0105,.001,n);
  if(z<t){t=z;col=hardware(b,n,vec3(.811),.23)+.153;if(n.y<-.8)col*=.37;}
 }
 // Shaft continues inside the compartment beneath the torso.
 a=o-vec3(.046,-.460,.099);b=rd;
 mat2 lean=mat2(.764,-.645,.645,.764);
 a.xy=lean*a.xy;b.xy=lean*b.xy;
 z=oval(a,b,vec3(.002,.026,0),vec3(.052,.12,.028),n);
 if(z<t){t=z;p=a+b*z;col=vec3(.782,.776,.734)*(.26+.68*smoothstep(.0,.13,.078-p.y))*(.79-.23*n.x);}
 // Astronaut in its local camera frame. Intersect the curved relief of the suit,
 // equipment and visor in the same metric coordinates as the lamp.
 vec3 N=normalize(vec3(-.265,.311,1.)),U=normalize(cross(vec3(0,1,0),N)),V=cross(N,U);
 mat3 basis=transpose(mat3(U,V,N));
 a=basis*(o-vec3(.059,-.469,.044)); b=basis*rd;
 vec2 uv=(a.xy-a.z*b.xy/b.z)/.001315+vec2(422,614);
 if(all(lessThan(abs(uv-vec2(528,497)),vec2(268,214)))){
  vec2 q=uv;
  vec2 st;
  float relief=0.;
  for(int k=0;k<4;k++){
   vec2 uvh=(q-vec2(582,417))/50.;
   vec2 lines=mat2(.729,.684,-.684,.729)*(q-vec2(489,534));
   float helmet=exp(-dot(uvh,uvh)*.85);
   float sleeve=sig((lines.y+23.)/36.)*sig(lines.x/120.);
   float pack=smoothstep(-9.,27.,lines.y)*smoothstep(-65.,3.,lines.x);
   relief=.040*helmet+.032*sleeve+.046*pack+.008*sig((lines.y-41.)/24.);
   q=uv-(relief/.001315)*b.xy/b.z;
  }
  float level=log2(max(1.,pitch/.001315*3.))-.28;
  st=(q-vec2(350,350))/vec2(360,300);
  float mask=textureLod(silhouette,st,level).r;
  z=(-a.z-relief)/b.z;
  if(mask>.015&&z<t+.024){
   vec3 albedo=plate(q,level);
   vec2 dir=vec2(.68,-.733);
   vec2 textpt=q-vec2(576.,555.);
   vec2 ink=vec2(dot(textpt,dir)/145.,dot(textpt,dir.yx*vec2(-1,1))/32.)+.5;
   if(all(lessThan(abs(ink-.5),vec2(.5)))){
     vec3 metal=plate(q-vec2(8.9,8.15),level);
     float stroke=textureLod(printMap,ink,level+.53).r;
     albedo=mix(albedo,vec3(.623,.571,.514)+.16*(metal-.58),.94)*(.19+.81*stroke);
   }
   vec2 visor=q-vec2(566.,402.);
   vec2 vv=vec2(dot(visor,dir)/40.,dot(visor,vec2(.733,.68))/29.);
   if(vv.y<-.22&&abs(vv.x)<1.){
     float window=1.-smoothstep(.94,1.24,dot(vv,vv));
     vec3 dome=fittings(vec2(358.,1086.)+vec2(vv.x*28.+vv.y*11.,vv.y*26.-vv.x*26.),level-.9);
     vec3 shine=.17*vec3(.77,.9,1.)*sig((vv.x+.2+rd.x)*4.);
     albedo=mix(albedo,min(dome,vec3(.42))*.58+shine,window*(1.-smoothstep(-.48,-.29,vv.y)));
   }
   vec3 curveN=normalize(vec3((q-vec2(582.,417.))*.013,-1.));
   float fres=pow(1.-clamp(dot(curveN,-normalize(b)),0.,1.),3.);
   albedo+=vec3(.18,.204,.217)*fres*sig(length(q-vec2(582.,417.))*.015);
   float glint=sig((q.x+q.y-1013.+rd.x*52.)*.136);
   albedo=albedo*vec3(.915,.928,.948)+vec3(.10,.092,.08)*glint*smoothstep(.58,1.,albedo.r);
   albedo*=.68+.32*smoothstep(0.,65.,627.-q.y);
   col=mix(col,albedo,mask);
   if(mask>.5)t=z;
  }
 }
 // Real two-slot holder. Outer faces use the front fold and sloping return of the cup.
 mat2 cup=mat2(.891,.454,-.454,.891);
 a=o-vec3(.024,-.302,.109);b=rd;
 a.xz=cup*a.xz;b.xz=cup*b.xz;
 for(int k=0;k<5;k++){
  vec3 cen=vec3(0.,0.,k==0?-.129:k==1?.129:0.);
  vec3 h=vec3(.155,.185,.006);
  if(k==2||k==3){cen=vec3(k==2?.149:-.149,0.,0.);h=vec3(.006,.185,.127);}
  z=mould(a,b,cen,h,.004,.002,n);
  if(z<t){
    t=z;p=a+z*b;
    float v=clamp((p.y+.17)/.34,.0,1.);
    vec2 where=k==2?vec2(426.+clamp((p.z+.134)/.268,0.,1.)*91.,655.+v*211.):vec2(306.+clamp((p.x+.155)/.31,0.,1.)*104.,634.+v*263.);
    col=plate(where,lod-.06)*vec3(.685,.716,.752);
    if(k==0)col*=.68+.26*smoothstep(-.15,.07,p.x);
    if(k==2)col*=1.-.56*sig((p.z+.036)*11.)*sig((p.y+.167)*25.);
    if(k==4||(k==1&&n.z<0.))col*=.35;
    col+=.09*sig((p.x-.152)*196.)+.16*sig((p.y+.169)*482.);
    col*=.51+.49*smoothstep(.0,.057,.17-p.y);
  }
 }
 return col;
}

vec3 accessories(vec3 eye,vec3 ray,vec3 desk,vec3 col){
 // Ground plane is measured from the original reconstruction.
 vec3 d=ray,o=eye;o.y+=.136*(eye.z-9.94)-1.65;d.y+=.136*d.z;
 vec3 n;
 mat2 twist=mat2(.956,-.293,.293,.956);
 vec3 r=d,e=o-vec3(1.98,0,8.94);r.xz=twist*r.xz;e.xz=twist*e.xz;
 float t=boxHit(e,r,vec3(0,-.044,0),vec3(.207,.05,.458),n);
 vec3 p=e+t*r;
 if(t<99.){
  vec2 st=vec2(p.x/.414+.5,.5-p.z/.916);
  vec2 px=mix(mix(vec2(714,454),vec2(789,468),st.x),mix(vec2(697,631),vec2(787,660),st.x),st.y);
  col=textureLod(gear,px/vec2(900,675),0.).rgb*.82;
  if(p.y>-.093)col=vec3(.04,.045,.046)+.16*sig((p.y+.075)*166.);
 }
 // Earbud case with lid seam.
 vec3 center=vec3(1.84,-.065,9.72);vec3 s=o-center;s.xz=twist*s.xz;
 t=boxHit(s,r,vec3(0),vec3(.15,.079,.115),n);
 if(t<99.){
  bool hit=false;
  for(int i=0;i<14;i++){
   p=s+r*t;
   vec3 v=abs(p)-vec3(.091,.020,.051);
   float delta=length(max(v,vec3(0.)))+min(max(v.x,max(v.y,v.z)),0.)-.052;
   if(delta<.0006){hit=true;break;}
   t+=delta/length(r);
  }
  if(hit){
   n=normalize(p-clamp(p,vec3(-.091,-.020,-.051),vec3(.091,.020,.051)));
   col=hardware(normalize(r),n,vec3(.79,.789,.774),.135)*.75+.29;
   col*=1.-.46*sig((p.z-.023)*258.);
   col+=vec3(.047)*sig((p.x+.052)*36.)*sig((p.y+.070)*133.);
  }
 }
 return col;
}
vec2 paperUV(vec3 p){
 vec2 q=mat2(.983,.183,-.183,.983)*vec2(p.x-.882,9.195-p.z);
 return q/vec2(1.356,.931)+.5;
}
float fold(float x){
 float u=abs(2.*x-1.);
 return .028+.039*sig((u-.17)*3.1)+.012*(1.-u)-.020*sig(u*33.)+.014*sig((u-.97)*17.);
}
// Photo prints from the CITA event, lying on the desk by day.
vec3 onePrint(vec3 b,vec3 col,vec2 at,float turn,vec2 half2,float cell,float px){
 float cs=cos(turn),sn=sin(turn);vec2 q=mat2(cs,-sn,sn,cs)*(b.xz-at);
 float d=sd(q,half2,.006),drop=sd(q-vec2(.022,-.022),half2,.02);
 col*=mix(1.,.40+.60*smoothstep(-.02,.075,drop),smoothstep(-.004,.0,d));
 vec2 st=vec2(.5+q.x/(2.*half2.x),.5-q.y/(2.*half2.y));
 vec2 rim2=(half2-.028)/half2,in2=(st-.5)/rim2+.5;
 vec3 paper=vec3(.93,.925,.905);
 vec2 cl2=clamp(in2,.004,.996);
 vec3 shot=textureLod(farewell,vec2((cell+cl2.x)/3.,(2880.+cl2.y*1200.)/4080.),px).rgb;
 vec2 e=abs(in2-.5)-.5;paper=mix(paper,shot,step(max(e.x,e.y),0.));
 vec3 light=vec3(.60,.63,.67)+.42*vec3(1.,.80,.52)*sun(b)+.05*sig((q.x+q.y)*3.);
 light*=.90+.10*smoothstep(0.,.03,-d);
 return mix(col,paper*light,1.-smoothstep(-.003,.001,d));
}
vec3 prints(vec3 b,vec3 col,float px){
 col=onePrint(b,col,vec2(-2.46,9.03),.16,vec2(.262,.350),1.,px);
 col=onePrint(b,col,vec2(-1.87,8.92),-.10,vec2(.262,.350),0.,px);
 return onePrint(b,col,vec2(-2.17,8.48),.05,vec2(.372,.286),2.,px);
}
vec3 book(vec3 o,vec3 r,vec3 b,vec3 col){
 vec2 st=paperUV(b);
 float d=sd(st-.5,vec2(.512,.516),.029);
 if(d>.33)return col;
 col*=.49+.51*smoothstep(-.021,.052,d);
 float dep=r.y+.136*r.z;
 if(dep<.085)return col;
 if(d<.0)col=vec3(.052,.043,.039)+.13*step(.72,hash(floor(st*520.)));
 vec3 p=b;
 for(int i=0;i<4;i++)p=b-r*fold(paperUV(p).x)/dep;
 st=paperUV(p);
 float edge=sd(st-.5,vec2(.5),.023);
 vec2 foot=paperUV(b);
 if(foot.y>0.&&foot.y<1.016&&edge>=0.&&foot.x>0.&&foot.x<1.)col=vec3(.42,.363,.28)*(.84+.15*sin(foot.y*510.));
 if(edge<.0){
  float u=abs(2.*st.x-1.);
  vec3 page=textureGrad(pages,st,dFdx(st),dFdy(st)).rgb;
  float bend=.94-.46*sig(u*26.)+.073*cos(11.*u)*exp(-3.*u)-.08*sig((u-.95)*18.);
  vec3 light=vec3(.692,.722,.76)+.34*honey*sun(p)+honey*(.12+.06*(1.-st.x));
  col=page*bend*light;
  vec2 q=st-vec2(.886,.596);vec2 v=mat2(.962,.273,-.273,.962)*q;
  v.x*=1.48;
  float pen=sd(v,vec2(.011,.297),.009);
  col*=.56+.44*smoothstep(-.002,.017,sd(v-vec2(.009,.005),vec2(.012,.309),.009));
  if(pen<0.){
    col=vec3(.044,.057,.066)+.15*sig((v.x+.004)*338.);
    if(v.y<-.266||v.y>.27||abs(v.y+.14)<.006)col=vec3(.79,.6,.32)*(.74+.32*cos(v.x*215.));
  }
 }
 return col;
}

void main(){
 vec2 uv=gl_FragCoord.xy/res,film=(uv-.5)*vec2(1.,-1.);
 vec3 ray=transpose(R)*vec3(film*res/F,1.);
 vec4 sc=texture(scene,uv);
 vec2 dp=1.1/res;
 vec4 soft=(texture(scene,uv+vec2(dp.x,0.))+texture(scene,uv-vec2(dp.x,0.))+texture(scene,uv+vec2(0.,dp.y))+texture(scene,uv-vec2(0.,dp.y)))*.25;
 sc.rgb+=clamp((sc.rgb-soft.rgb)*.65,vec3(-.038),vec3(.038))*smoothstep(.74,1.,sc.a);
 // Each photographed plane uses coordinates from the matching full-size original.
 vec3 wallPt=E+ray*((10.82-E.z)/ray.z);
 vec3 plank=E+ray*((10.45-E.z)/ray.z);
 vec3 hp=E+ray*((9.56-E.z)/ray.z);
 vec3 cp=E+ray*((8.07-E.z)/ray.z);
 vec3 p=plank;
 float isWindow=0.;
 float plaster=.91+.09*grain(wallPt.xy*92.)+.027*grain(wallPt.xy*5.);
 vec3 wallC=vec3(.83,.81,.779)*(.975+.055*grain(wallPt.xy*178.)+.022*grain(wallPt.xy*52.));
 vec3 col=wallC;
 // The far right is the narrow photographed end of the bed.
 vec2 hd=wallPt.xy-vec2(3.92,-.83);
 if(hd.x>-.1&&hd.y>-.1){
  vec2 bedUV=vec2(441.+hd.x*50.,228.+(2.82-abs(hd.y-2.82))*66.);
  vec3 textile=texture(cabinet,clamp(bedUV,vec2(437,222),vec2(538,717))/vec2(540.,720.),-.56).rgb;
  col=mix(col,textile,1.-smoothstep(-.009,.01,sd(hd-vec2(4,4),vec2(4),.116)));
 }
 // Left wall, dimensional shutter blades, ivory jamb, tilted divider and sill.
 if(ray.x<-.0001){
  vec3 w=E+ray*((-3.37-E.x)/ray.x);
  if(w.z<10.82){
   p=w;
   vec3 stucco=vec3(.776,.733,.685)*(.974+.064*grain(w.zy*146.)+.034*grain(w.zy*33.));
   col=stucco*(.69+.25*smoothstep(0.,1.24,10.82-w.z));
   // True pitched slats intersect a recessed glass opening, with a projecting stile.
   float bx=7.64-w.z,by=.688-w.y;
   if(bx>-.32&&by>-.91){
    isWindow=1.;
    vec3 enamel=vec3(.816,.794,.725);
    float shade=.82+.18*smoothstep(-.305,-.13,bx);
    col=enamel*shade*(.944+.052*grain(w.zy*131.));
    col+=.113*sig((bx+.173)*91.)-.177*sig((bx+.153)*99.)-.108*sig((bx+.031)*138.);
    col-=.145*sig((by+.54)*97.);
    if(bx>.0&&by>.0){
     vec3 outside=texture(room,vec2(78.+32.*sin(w.z),202.+18.*sin(w.y*2.))/vec2(1600,1200)).rgb;
     col=vec3(.528,.731,.85)+outside*.235;
     col*=1.-.18*sig((bx-.104)*23.)-.055*sig((bx-.17)*82.);
     col+=.073*grain(w.zy*1.77)-.047*grain(w.zy*6.7);
     col=mix(col,vec3(.985,.972,.813),.28*sig((by-2.08)*.75));
    }
    if(bx>-.55&&by>-.18){
     float tz=(-3.184-E.x)/ray.x;
     vec3 front=E+ray*tz;
     float dy=ray.y/(-ray.x);
     float height=mod(.70-front.y+.02,.44);
     float d=(height-.013)/(dy+.4);
     float chord=clamp(d,.0,.283);
     float slatZ=front.z+chord*ray.z/(-ray.x);
     float lv=chord/.283;
     float lit=.15*pow(lv,1.6);
     vec3 paint=vec3(.503,.592,.684)+vec3(lit);
     paint+=.04*grain(vec2(slatZ*29.,lv*113.));
     paint*=1.-.235*sig((slatZ-7.612)*11.)-.136*sig((slatZ-6.484)*16.);
     float lip=.014-abs(height-.014);
     if(lip>=0.)paint=vec3(.944,.90,.776)*(.68+.35*smoothstep(.0,.021,height))+.134*sig((height-.024)*327.);
     if((lip>=0.||d>=.0&&d<=.283&&height>.014)&&slatZ<7.63&&front.z<7.644&&front.y<.716&&front.y> -3.12)col=paint;
     if(front.z>=7.632&&front.z<7.755)col=enamel*(.78+.18*sig((front.z-7.648)*55.)-.15*sig((front.z-7.731)*106.));
     float rod=front.z-6.48-.014*front.y;
     if(abs(rod)<.051&&front.y<.76)col=enamel*(.74+.332*sig((rod+.026)*28.)-.146*sig((rod-.046)*139.));
    }
   }
   // Horizontal projecting window ledge, cut into the wall.
   vec3 ledge=E+ray*((1.563-E.y)/max(.0001,ray.y));
   if(ray.y>.0&&ledge.x>=-3.37&&ledge.x< -3.02&&ledge.z<7.96){
    col=vec3(.973,.957,.909)*(.82+.18*smoothstep(-3.37,-3.081,ledge.x));isWindow=1.;
   }
   vec3 lip=E+ray*((-3.02-E.x)/ray.x);
   if(lip.y>=1.563&&lip.y<1.626&&lip.z<7.96){col=vec3(.635,.632,.601)+.18*sig((lip.y-1.57)*106.);isWindow=1.;}
  }
 }
 // Rear wood, retaining the grain and wear from the actual panel.
 if(plank.x>=-3.05&&plank.x<3.89&&plank.y> -1.49&&plank.y<2.1){
  p=plank;isWindow=0.;
  vec2 a=vec2((plank.x+2.83)/3.56,(plank.y+.63)/2.31);
  vec2 westPx=mix(mix(vec2(167,528),vec2(569,525),a.x),mix(vec2(211,698),vec2(561,698),a.x),a.y);
  vec3 pat=texture(west,westPx/vec2(800,1066.667),-.39).rgb;
  vec3 wood=pat*vec3(.76,.806,.837)+vec3(.032,.037,.048);
  if(plank.x>.615){
   vec2 aUV=vec2((plank.x-.615)/3.105,(plank.y-.101)/1.562);
   vec2 ap=mix(mix(vec2(50,137),vec2(741,135),aUV.x),mix(vec2(136,428),vec2(650,408),aUV.x),aUV.y);
   ap.x=396.+ap.x*.425;
   wood=texture(drawing,ap/vec2(800,600),-.38).rgb*.66+.024;
   wood*=.74+.26*smoothstep(.0,.29,aUV.x);
  }
  float seam=abs(mod(plank.x+.21,.45)-.225);
  wood+=.028*sig((seam-.007)*220.)-.025*sig(seam*224.);
  col=wood*(.47+.53*smoothstep(.0,.47,min(min(plank.x+2.78,3.64-plank.x),abs(plank.x-.67))));
  col*=.64+.36*smoothstep(-.62,-.02,plank.y);
  col=mix(col,sc.rgb,.045*sc.a);
 }
 // Handpainted name card raised off the back wall.
 vec3 artP=E+ray*((10.281-E.z)/ray.z);
 vec2 ca=(artP.xy-vec2(.887,.589))/vec2(1.223,1.023);
 if(ca.x>-.16&&ca.x<1.2&&ca.y>-.21&&ca.y<1.1){
   float dCard=sd(ca-.5,vec2(.5),.006);
   col*=.5+.5*smoothstep(.0,.091,dCard);
   if(dCard<0.){
    vec2 artpx=mix(mix(vec2(141.,261.),vec2(356.,259.),ca.x),mix(vec2(144.,428.),vec2(357.,426.),ca.x),ca.y);
    col=texture(drawing,artpx/vec2(800.,600.),-.68).rgb*.93;
    col*=.91+.09*smoothstep(.0,.18,ca.x);p=artP;
   }
 }
 // Uprights stand clear of the back panel. Keep their thickness in oblique views.
 for(int sideIndex=0;sideIndex<3;sideIndex++){
  float center=sideIndex==0?-2.811:sideIndex==1?.655:3.699;
  float halfW=sideIndex==1?.054:.126;
  vec3 n;
  float t=boxHit(E,ray,vec3(center,.138,10.049),vec3(halfW,1.543,.454),n);
  if(t<99.){
   vec3 edgePt=E+t*ray;p=edgePt;isWindow=0.;
   float sideUV=edgePt.x-center;
   vec2 baseUV=vec2(125.+3.*sideUV/halfW+44.*((edgePt.y+1.38)/3.),463.+(edgePt.y+1.38)*88.);
   col=vec3(.119,.092,.071)*(.67+.33*abs(n.z))*(.87+.42*grain(vec2(edgePt.x*196.+edgePt.z*162.,edgePt.y*3.)))+.022;
   col+=.061*sig((abs(sideUV)-halfW+.01)*168.)+.021;
  }
 }
 // Independent left cubby and the close view of the right-hand collectibles.
 vec3 rear=E+ray*((9.93-E.z)/ray.z);
 if(hp.x>=-2.7&&hp.x<.67&&hp.y>=-1.392&&hp.y<-.606){
   p=hp;
   vec2 k=vec2((hp.x+2.7)/3.37,(hp.y+1.392)/.786);
   k+=clamp((rear.xy-hp.xy)*vec2(.22,.62),vec2(-.05),vec2(.05))*sin(k*3.14159);
   vec2 cub=mix(mix(vec2(149,435),vec2(600,431),k.x),mix(vec2(161,526),vec2(594,521),k.x),k.y);
   cub=mix(mix(vec2(3.,180.),vec2(744.,196.),k.x),mix(vec2(63.,358.),vec2(739.,369.),k.x),k.y);
   col=texture(daylight,cub/vec2(1440,1080),-.38).rgb*.91+.018;
   col*=1.-.16*sig(k.y*11.);
 }
 if(hp.x>=.665&&hp.x<3.588&&hp.y>=-1.392&&hp.y<.107){
   p=hp;
   vec2 k=vec2((hp.x-.665)/2.923,(hp.y+1.392)/1.499);
   vec2 medals=vec2(255.+9.*k.x,204.+83.*k.y);
   vec3 cd=vec3(.11,.089,.067)+.021*grain(hp.xy*vec2(126.,3.))+.04*sig((hp.y-.049)*59.);
   cd+=vec3(.034)*sig((hp.x-.80)*47.);
   if(hp.x<.838)cd*=.74;
   vec2 q=vec2((hp.x-1.715)/1.873,k.y);
   q+=clamp((rear.xy-hp.xy)*vec2(.18,.39),vec2(-.07),vec2(.07))*sin(q*3.14159);
   vec2 box=mix(mix(vec2(104,531),vec2(713,501),q.x),mix(vec2(127,971),vec2(717,949),q.x),q.y);
   vec3 te=texture(east,box/vec2(800.,1066.667),-.59).rgb;
   col=cd*.89+vec3(.01,.015,.022)+.043*sig((hp.y-.03)*24.);
   col*=1.-.19*sig(k.y*11.);
 }
 // Two high resolution trophy photographs meet along the central ribbon.
 vec3 tp=E+ray*((9.51-E.z)/ray.z);
 float trim=tp.y+1.632;
 float u=(tp.x+3.041)/7.035;
 // Use the complete original crown, shadows and the hand-built ribbon display.
 if(trim<.294&&trim> -3.1&&u>-.12&&u<1.12){
   vec2 point=vec2(438.+1126.*u,301.+trim*161.);
   vec2 offset=ray.xy/ray.z-(tp.xy-vec2(2.145,-1.495))/8.87;
   float tier=smoothstep(.01,.14,-trim);
   point+=offset*vec2(36.,29.)*tier;
   float edge=smoothstep(-.003,.001,u)*(1.-smoothstep(.999,1.003,u));
   edge*=smoothstep(-2.12,-1.86,trim);
   if(trim>-.01)edge*=smoothstep(-.003,.003,u-.035*smoothstep(.05,.294,trim))*(1.-smoothstep(.996,1.,u+.042*smoothstep(.05,.294,trim)));
   vec3 crown=texture(room,point/vec2(1600.,1200.),-.36).rgb; if(point.y<16.)crown=mix(wallC,crown,smoothstep(.0,16.,point.y));
   if(trim<-.005)crown+=vec3(.15,.098,.032)*smoothstep(.19,.49,crown.r-crown.b)*sig((tp.x-.335*E.x+.941)*4.2);
   if(trim<-.012){
     edge*=smoothstep(.0,.051,u)*(1.-smoothstep(.89,.992,u));
     crown=mix(crown,wallC,smoothstep(.7,.84,min(crown.r,min(crown.g+.015,crown.b+.045)))*(1.-smoothstep(.052,.108,crown.r-crown.b)));
   }
   col=mix(col,crown,edge);if(edge>.5){p=tp;isWindow=0.;}
 }
 // Project all the medals together, with the edge at the top of the real wood shelf.
 if(trim>.256&&trim<1.821&&tp.x>.23&&tp.x<3.76){
    float x=tp.x;
    float u0=(x-.23)/3.53;
    float srcX=mix(438.+1126.*u,mix(961.,1506.,u0)-6.5+max(0.,trim-.3)*(-16.)*smoothstep(1.,3.65,x),smoothstep(.292,1.63,trim));
    float srcY=301.+trim*154.+2.;
    vec2 raw=vec2(srcX,srcY);
    float band=smoothstep(.256,.29,trim)*smoothstep(965.,979.,srcX);
    float endU=1509.-.177*(srcY-344.);
    band*=1.-smoothstep(endU-8.,endU,srcX);
    if(srcX<1045.)band*=1.-smoothstep(449.,467.,srcY);
    float tag=1.-smoothstep(16.,18.,length(raw-vec2(1134.,555.)));
    band*=max(tag,1.-smoothstep(546.,554.,srcY));
    vec2 shift=ray.xy/ray.z-(tp.xy-vec2(2.145,-1.495))/8.87;
    float shelfDepth=mix(-.075,.197,smoothstep(1166.,1204.,srcX));
    vec3 ribbons=texture(room,(raw+shift*154.*shelfDepth*band)/vec2(1600.,1200.),-.55).rgb;
    ribbons+=vec3(.157,.107,.05)*smoothstep(.38,.89,ribbons.r)*sig((raw.x+shift.x*293.+raw.y*.19-1173.)*.082);
    col=mix(col,ribbons,band);
 }
 if(cp.y>1.903&&cp.x>=-2.96&&cp.x<=3.91&&E.z<8.05){
   p=cp;
   vec2 door=vec2((cp.x-1.02)/2.89,(cp.y-1.904)/3.35);
   vec2 texel=mix(mix(vec2(182,429),vec2(472,427),door.x),mix(vec2(191,694),vec2(471,697),door.x),door.y);
   col=texture(cabinet,texel/vec2(540,720),-.6).rgb;
   if(cp.x<1.02)col=vec3(.075,.066,.06)+.024*grain(cp.xy*vec2(1,176))+.06*sig((cp.y-2.031)*45.);
 }
 // Directional window key, skylight and reflections on the table.
 vec3 warm=vec3(1.,.716,.406);
 float side=1.-smoothstep(1.9,6.4,p.x);
 float shelf=1.-smoothstep(-1.36,-.62,p.y);
 float bounce=sig((p.x+.65)*.71)*sig((p.y-1.63)*3.2);
 float shadow=sig((p.x+.68)*1.05)*sig((p.y-1.77)*8.);
 float sunSlope=p.y-.435*(p.x+3.43)+.22*(p.z-7.);
 float beam=sig((sunSlope+.43)*.79)*sig((p.z-.7*(p.x+3.43)-6.41)*.52);
 float blades=.16+.84*smoothstep(-.76,.51,cos(sunSlope*16.8+.46));
 float key=sun(p)*(1.-shadow*.88)*(1.-isWindow)*smoothstep(-1.5,-.6,p.y)*(1.-smoothstep(.32,.83,p.x));
 float lightCone=sig((p.x+1.93)/max(.12,.21+.59*p.y))*smoothstep(.32,.51,p.y)*sig((p.y-.67)*1.2);
 
 float gild=smoothstep(.45,.87,col.r)*shelf*side*(1.-isWindow)*smoothstep(.03,.17,col.r-col.b);
 float wallFall=smoothstep(.39,1.,col.g)*(.014+.038*smoothstep(2.55,6.15,p.x));
 float spill=sig((p.x+.37)*.4)*sig((p.y-.32)*.6);
 vec3 lin=max(vec3(0.),col-.038);
 vec3 cool=vec3(.86,.945,1.052);
 vec3 amber=vec3(1.14,1.02,.867);
 vec3 ambient=mix(cool,amber,.26*side+.22*spill);
 col=lin*ambient*(.997+.18*spill+.12*side)*(1.-wallFall)+vec3(.017,.026,.035);
 col+=warm*(key*(.158+.99*lin)+gild*.087+.018*bounce+.007*beam+lightCone*(.006+.05*lin));
 col=mix(col,vec3(.92,.939,.996)*lin+vec3(.01,.032,.07),isWindow);
 col+=vec3(.065,.074,.088)*sig((film.x+.38+.42*phase)*5.15)*sig((film.y+.195)*4.67)*(1.-smoothstep(.17,.53,phase));
 col+=vec3(.014,.018,.023)*sig((p.x+.78)*1.1)*sig((p.y-1.66)*5.);
 col+=warm*.14*sig((p.y+.88)*1.3)*sig((p.x-1.)*.68)*max(vec3(0.),lin-.12);
 col+=vec3(.067,.054,.038)*smoothstep(.62,.95,lin.r)*side*(1.-isWindow);
 col*=1.-.04*smoothstep(3.42,6.65,p.x);
 // The actual keyboard is projected onto the reconstructed hinge and base.
 float lidT=(10.14-E.z-.43*(E.y-1.17))/(ray.z+ray.y*.43);
 vec3 l=E+lidT*ray;
 float baseT=(1.65+.136*9.94-E.y-.136*E.z)/(ray.y+.136*ray.z);
 vec3 b=E+baseT*ray;
 vec2 kb=vec2((b.x+.69)/1.53+.5,(9.945-b.z)/1.055);
 // Suppress the conflicting second laptop position in the training photos.
 vec2 behind=vec2(l.x+.46,l.y-1.22);
 float cover=(1.-smoothstep(.0,.28,sd(behind,vec2(1.09,.55),.08)));
 float baseCover=(1.-smoothstep(0.,.32,sd(vec2(b.x+.56,b.z-9.32),vec2(1.08,.62),.05)))*step(.001,baseT)*smoothstep(.35,.62,l.y);
 float local=max(cover,baseCover);
 float fibers=.003*(cos(l.x*142.)+cos(l.x*61.)+cos(l.x*333.));
 vec3 wood=mix(vec3(.084,.076,.07),vec3(.065,.06,.053),smoothstep(1.48,1.76,l.y));
 float contact=sig((b.z-9.25)*1.27)*sig((b.x+.7)*1.16);
 wood+=vec3(.04,.032,.024)*sig((b.z-8.9)*1.35)+fibers;
 wood*=1.-.6*contact;
 col=mix(col,wood*.37+vec3(0.,.012,.021)+min(col,vec3(.16))*.32+warm*key*.053+vec3(.006,.014,.016)*smoothstep(.47,.76,phase)*sig((l.x+.7)*1.44)*sig((l.y-1.14)*1.81),local*.08);
 if(baseT>0.&&b.x> -2.96&&b.x<3.91&&b.z>8.07&&b.z<10.47){
  float band=grain(b.xz*vec2(4.,189.)+.18*grain(b.xz*21.));
  float pores=grain(b.xz*vec2(25,450));
  float gloss=sig((b.x+2.)*2.94)*sig((b.z-8.96)*1.7);
  float lightPool=sig((b.x+2.12)*1.31)*sig((b.z-9.96)*1.12);
  float ao=smoothstep(.265,.431,distance(b.xz,vec2(-2.15,10.1)));
  vec3 surface=vec3(.096,.073,.056)*(.70+.42*band+.34*pores)+vec3(.003,.013,.024);
  surface+=vec3(.239,.242,.228)*(lightPool*.18+gloss*.12);
  surface+=warm*sun(b)*(.243+.151*band);
  surface+=vec3(.045,.032,.024)*sig((b.z-8.70+.003*band)*157.)*grain(b.xz*28.);
  surface*=.37+.63*smoothstep(-.03,.08,sd(mat2(.956,-.293,.293,.956)*(b.xz-vec2(2.003,8.93)),vec2(.21,.46),.033));
  surface*=1.-.72*sig((b.x-1.86)*6.)*sig((b.z-9.68)*8.);
  surface+=vec3(.033,.049,.06)*sig((b.x+.66)*1.35);
  surface*=(.26+.74*ao)*(.91-.53*contact);
  float tabletop=smoothstep(8.06,8.089,b.z)*(1.-smoothstep(10.405,10.48,b.z));
  vec2 sUV=vec2((b.x+2.96)/6.87,(10.47-b.z)/2.4);
  vec2 woodpx=mix(vec2(378.,708.),vec2(306.,902.),sUV.y)+vec2(153.*sUV.x,1.5*sUV.x);
  vec3 patina=texture(west,woodpx/vec2(800,1066.667),-.48).rgb;
  vec2 roomUV=vec2(1002.+349.*sUV.x,798.+258.*sUV.y);
  vec3 walnut=texture(daylight,roomUV/vec2(1440,1080),-.38).rgb;
  surface+=.21*(patina-vec3(.105,.077,.065))+.86*(walnut-vec3(.116,.09,.067));
  surface+=vec3(.095,.112,.129)*sig((b.x+2.61)*1.24)*(.74+.34*pores);
  surface*=.36+.64*smoothstep(-.015,.105,sd(b.xz-vec2(-2.12,10.1),vec2(.375,.314),.028));
  surface+=vec3(.068,.053,.031)*sig((b.x-1.64)*2.12)*sig((b.z-10.1)*2.5);
  surface*=.69+.31*smoothstep(0.,.25,min(10.51-b.z,2.98+b.x));
  surface*=.41+.59*smoothstep(-.014,.043,sd(mat2(.956,-.293,.293,.956)*(b.xz-vec2(1.84,9.72)),vec2(.14,.106),.047));
  surface*=.33+.67*smoothstep(-.016,.026,sd(b.xz-vec2(-2.145,10.107),vec2(.364,.307),.06));
  surface*=.65+.35*smoothstep(.0,.4,sd(b.xz-vec2(-1.87,10.02),vec2(.42,.34),.06));
  surface+=vec3(.053,.062,.074)*sig((b.x+1.85-.23*(9.6-b.z))*4.5)*sig((b.z-9.45)*2.2);
  col=mix(col,surface,tabletop);
  if(evening<.5&&b.x<-1.5&&b.z<9.6)col=mix(col,prints(b,col,max(0.,log2(1140./res.x*length(E-b))-.6)),tabletop);
  col=book(E,ray,b,col);
 }
 if(baseT>0.&&l.x>1.15&&l.y>.62&&E.z<8.25)col=accessories(E,ray,b,col);
 vec3 lampPlane=E+ray*((10.09-E.z)/ray.z);
 if(lampPlane.x<-.37&&lampPlane.x> -3.22&&lampPlane.y>-.96&&lampPlane.y<1.99&&E.z<8.77)col=lamp(E,normalize(ray),col);
 if(baseT>0.) {
   float ao=sd(kb-vec2(.498,.559),vec2(.507,.54),.053);
   col*=.33+.67*smoothstep(-.02,.081,ao);
   col*=.64+.36*smoothstep(.0,.048,ao);
 }
 if(baseT>0.&&sd(kb-.5,vec2(.5,.545),.038)<0.){
  vec2 device=mix(mix(vec2(301,371),vec2(548,373),kb.x),mix(vec2(279,565),vec2(570,569),kb.x),kb.y);
  col=textureLod(gear,device/vec2(900,675),max(0.,log2(311./res.x*length(E-b)))).rgb*vec3(.839,.87,.92)+vec3(.012,.02,.024);
  col+=warm*(.015+.072*sun(b)+.063*sig((b.x+1.63)*2.))*(1.-kb.x);
  if(kb.y>1.)col=vec3(.13,.125,.117)*(1.-smoothstep(1.,1.045,kb.y));
 }

 float theta=.4061-2.112*closed;
 vec3 hinge=vec3(-.69,1.6414,9.9373);
 vec3 up=vec3(0.,-cos(theta),sin(theta)),faceN=vec3(0.,-sin(theta),-cos(theta));
 float facing=dot(ray,faceN);
 float plane=dot(hinge-E,faceN)/facing;
 vec3 meet=E+plane*ray-hinge;
 vec2 xy=vec2(meet.x,.502-dot(meet,up)/(1.+.135*closed));
 if(plane<.01)xy=vec2(8.);
 
 float rim=sd(xy,vec2(.767,.502),.041);
 float pixel=max(.0001,fwidth(rim));
 float glass=sd(xy,vec2(.745,.467),.026);
 vec2 st=xy/vec2(1.49,.934)+.5;
 vec2 sp=clamp(st,.0015,.9985);
 vec3 wall=texture(screenMap,vec2(sp.x,sp.y*.5),-.6).rgb;
 vec3 boot=texture(screenMap,vec2(sp.x,sp.y*.499+.501),-.5).rgb;
 float asleep=1.-evening;
 float wake=asleep*smoothstep(.755,.835,phase);
 float wakeNight=evening*smoothstep(.72,.86,phase);

 float screen=1.-smoothstep(-pixel,.001,glass);
 float shine=(1.-smoothstep(.67,.846,phase));
 vec3 mirror=vec3(.013,.021,.029)+vec3(.042,.049,.056)*sig((st.y-.062)*3.3);
 mirror+=vec3(.124,.111,.086)*sig((st.x+.13+E.x*.175+phase*.042-st.y*.105)*7.);
 mirror+=vec3(.19,.18,.16)*sig((st.y+.03+.185*E.y+.254*st.x)*63.)*sig((st.x-.19)*4.4);
 float fresnel=pow(1.-abs(dot(normalize(ray),faceN)),2.);
 mirror+=vec3(.132,.17,.209)*fresnel*(.6+.4*cos(36.*st.y+E.x*5.));
 float sweep=st.x-.10*st.y+.33*E.x-.46*phase+.344;
 mirror+=vec3(.075,.106,.127)*sig(sweep*7.8)*(.52+.48*smoothstep(-.7,.6,cos((st.y+st.x*.34+E.y*.2)*42.)));
 mirror+=.005*grain(st*vec2(420,269));
 vec3 lid=mix(vec3(.017,.02,.024),vec3(.011,.019,.025)+mirror*shine,screen);
 float typed=floor(smoothstep(.60,.715,phase)*17.99);
 float caret=.5+(typed-8.5)*41./2560.;
 float booting=asleep*screen*smoothstep(.565,.60,phase)*(1.-smoothstep(.745,.775,phase));
 lid+=booting*boot*(1.-step(caret,st.x));
 vec2 cd=abs(vec2(st.x-caret-.0075,st.y-.5))-vec2(.0058,.019);
 lid+=booting*vec3(1.,.752,.431)*(1.-smoothstep(-.0004,.0008,max(cd.x,cd.y)))*(.55+.45*step(0.,cos(clock*5.1)));
 lid=mix(lid,wall,screen*wake);
 lid=mix(lid,mix(texture(farewell,vec2(sp.x,(1440.+clamp(sp.y,.003,.997)*1440.)/4080.),-.6).rgb,vec3(6.,9.,22.)/255.,.34),screen*wakeNight);
 lid+=vec3(.44,.42,.38)*smoothstep(-.007,-.002,rim);
 lid+=vec3(.036,.033,.024)*sig((glass+.005)*378.);
 if(abs(xy.y+.481)<.009&&abs(xy.x)<.009)lid=vec3(.05,.082,.097);

 float lampOn=smoothstep(.12,.63,evening);
 vec2 hit=lampPlane.xy;
 float lightBar=sig((hit.y-.058+.181*(hit.x+2.393))*104.)*smoothstep(-2.42,-2.33,hit.x)*(1.-smoothstep(-1.23,-1.12,hit.x));
 float halo=sig((hit.y-.045+.181*(hit.x+2.393))*9.)*sig((hit.x+1.8)*1.83);
 float pool=sig((hit.x+1.83)/( .49+.58*max(0.,hit.y)))*smoothstep(-.15,.18,hit.y)*sig((hit.y-.73)*1.13);
 if(baseT>0.&&b.z>8.07&&b.z<10.47)pool=max(pool,sig((b.x+1.66)*.84)*sig((b.z-9.56)*1.14));
 vec3 night=col*vec3(.182,.284,.455)+vec3(.006,.009,.022);
 night+=lampOn*(vec3(1.,.575,.218)*pool*(.11+col*.97)+vec3(1.,.746,.408)*(lightBar*1.21+.215*halo));
 col=mix(col,night,evening);
 // Light escaping the screen as the lid comes down: a wide wash, then a thin line, then nothing.
 float gap=1.-closed,leak=evening*smoothstep(.05,.30,closed)*(1.-smoothstep(.955,.998,closed));
 vec3 icy=vec3(.50,.72,1.);
 float fz=max(0.,8.87-b.z),fx=max(0.,abs(b.x+.69)-.755);
 if(baseT>0.&&leak>.001){
  float reach=.035+.95*gap,wide=.03+.62*gap;
  float wash=exp(-fz/reach)*exp(-pow(fx/wide,1.4))*smoothstep(10.02,9.80,b.z)*step(8.0,b.z);
  float keys=step(fz+fx,.0001);
  col+=leak*icy*wash*mix(.018+.95*col,.012+.62*col,keys);
 }
 vec3 goodbye=texture(farewell,vec2(sp.x,clamp(sp.y,.003,.997)*1440./4080.)).rgb;
 lid+=screen*evening*goodbye*(1.-wakeNight)*(1.-smoothstep(.12,.4,closed));
 lid+=screen*leak*icy*(.14+.30*smoothstep(.2,.6,closed))*(.75+.25*st.y);
 if(facing>0.){
   // Bead-blasted aluminum lid: warm lamp light at the back left, cool window light, a fine machined edge.
   vec2 lampAt=xy-vec2(-.98,.36);
   float dl=length(lampAt*vec2(.86,1.24));
   float warmth=.92*exp(-dl*dl*1.35)+.20*exp(-dl*.95);
   float across=xy.y+.24*xy.x;
   float bar=exp(-pow((across-.20)*4.6,2.))*exp(-pow((xy.x+.42)*1.45,2.));
   float window=smoothstep(.9,-.85,xy.x)*(.62+.38*smoothstep(.5,-.5,xy.y));
   float speck=hash(floor(xy*760.))-.5,soft=grain(xy*vec2(210.,230.))-.5;
   vec3 metal=vec3(.085,.096,.122)+vec3(.052,.076,.128)*window;
   metal+=vec3(1.,.655,.365)*warmth*.335+vec3(1.,.80,.58)*bar*.135;
   metal*=1.+.030*speck+.034*soft;
   metal*=.86+.14*smoothstep(-.0,-.10,rim);
   float side=clamp(dot(normalize(xy+vec2(.0001)),normalize(vec2(-.8,.55))),-1.,1.);
   float edgeW=max(.0045,pixel*1.6);float line=smoothstep(-2.*edgeW,-edgeW,rim)*(.0045/edgeW*.6+.4);
   metal+=line*mix(vec3(.085,.105,.150),vec3(.74,.53,.33),smoothstep(-.35,.85,side))*(.55+.6*warmth);
   
   lid=metal;
 }
 if(closed>.0){
   vec3 normal;
   mat3 rot=transpose(mat3(vec3(1,0,0),up,faceN));
   float bevel=boxHit(rot*(E-hinge),rot*ray,vec3(0,.502*(1.+.135*closed),0),vec3(.765,.498*(1.+.135*closed),.012),normal);
   if(bevel<99.&&abs(normal.z)<.95)col=mix(vec3(.31,.30,.29)*(.66+.29*normal.y),vec3(.060,.066,.082)+vec3(.26,.17,.095)*max(0.,-normal.x)+vec3(.030,.036,.052)*max(0.,-normal.z),smoothstep(.5,.95,closed)*evening);
 }
 col=mix(col,lid,1.-smoothstep(-min(.006,pixel),min(.006,pixel),rim));
 if(baseT>0.&&leak>.001){
  // The seam itself, along the front edge and round the two sides.
  float seam=abs(max(8.87-b.z,abs(b.x+.69)-.755)),front=smoothstep(9.75,8.9,b.z);
  float hot=smoothstep(.76,.93,closed)*leak*step(.0,rim)*front;
  col+=hot*vec3(.72,.86,1.)*(exp(-pow(seam/.011,2.))*.95+exp(-seam/.05)*.26);
 }
 // Integrate the lit sections of the camera ray between the lens and the hutch.
 float haze=0.;
 float farZ=mix(10.22,9.32,1.-smoothstep(-.79,-.51,p.y));
 if(ray.x<-.0001)farZ=min(farZ,(-3.365-E.x)*ray.z/ray.x);
 if(baseT>.0)farZ=min(farZ,b.z);
 float nearZ=max(E.z,4.2);
 float light=(1.-smoothstep(.53,.776,phase))*(1.-.96*evening);
 // Integrate the narrow drifting band of illuminated air across the desk.
 float mid=clamp((6.98+.527*(E.x+3.37)-E.z)/(ray.z-.527*ray.x),.0,20.);
 vec3 centerAir=E+ray*mid;
 float len=clamp(.42/(ray.z-.527*ray.x),.11,.84);
 for(int j=0;j<13;j++){
  float q=(float(j)-6.)/6.;
  vec3 sampleP=centerAir+ray*(q*len);
  float d=max(.0,sampleP.x+3.37);
  float screenY=sampleP.y-.393*d;
  float aperture=sig((screenY+1.12)*.68);
  float scattering=sig(q*1.96)*smoothstep(-3.39,-3.23,sampleP.x)*sig((sampleP.x+2.48)*.425);
  scattering*=smoothstep(E.z,E.z+.38,sampleP.z)*(1.-smoothstep(farZ-.14,farZ,sampleP.z));
  haze+=sun(sampleP)*scattering*aperture;
 }
 haze*=.16;
 float density=.78+.22*grain(centerAir.xy*vec2(2.,4.5)+.03*clock);
 col+=vec3(1.,.784,.468)*haze*.278*density*light;
 float edge=dot(film*vec2(1.32,1.19),film);
 col+=vec3(.199,.157,.096)*sig((centerAir.x+3.24)*2.26)*sig((centerAir.y+1.28)*.84)*light;
 col+=vec3(.086,.064,.036)*sig((film.x+.348+.234*phase)*4.04)*sig((film.y+.17)*4.32)*light;
 col+=vec3(.052,.053,.048)*sig((film.x+.322+.576*phase)*6.84)*sig((film.y+.152)*24.22)*light;
  vec3 exposed=pow(max(col,vec3(.0)),vec3(.931)) * vec3(1.068,1.078,1.092);
 exposed=mix(exposed,vec3(.747)+.254*(1.-exp(-max(vec3(0.),exposed-.747)*3.94)),step(vec3(.747),exposed));
 exposed=exposed*1.055-.027;col=mix(exposed,col,1.-smoothstep(-.001,.003,rim));
 col*=1.-light*edge*.415;
 col=mix(col,col*vec3(1.006,1.003,.984),light*smoothstep(.03,.56,col.r));
 col+=light*vec3(.033,.026,.013)*sig((film.x+.351+.72*phase)*9.)*sig((film.y+.178)*4.11);
 

 col+=light*(hash(gl_FragCoord.xy)-.5)*.007;
 frag=vec4(col,1.);
}
`)
const vao=gl.createVertexArray(),buf=gl.createBuffer()
gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?4:3,gl.FLOAT,false,52,i*12);gl.vertexAttribDivisor(i,1)}
const tex=gl.createTexture(),fb=gl.createFramebuffer()
gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable')
gl.clearColor(0,0,0,0);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
gl.useProgram(post.p)
const typeU=gl.getUniformLocation(post.p,'caption'),timeU=gl.getUniformLocation(post.p,'clock'),phaseU=gl.getUniformLocation(post.p,'phase')
async function loadImage(url,name,unit){
 const im=new Image(),src=URL.createObjectURL(await steady(url));im.src=src;await im.decode()
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);URL.revokeObjectURL(src)
 const ext=gl.getExtension('EXT_texture_filter_anisotropic')
 if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
 for(let d of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,d,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.uniform1i(gl.getUniformLocation(post.p,name),unit)
}
let raw,packed,count,idx,last=[0,0,0]
function sort(t){
 if(t.reduce((a,b,i)=>a+Math.abs(b-last[i]),0)<(recording?.008:.029))return
 last=t;const bins=new Uint32Array(4096)
 for(let i=0,j=0;i<count;i++,j+=13){
 let z=(raw[j]*t[0]+raw[j+1]*t[1]+raw[j+2]*t[2])
 let b=Math.max(0,Math.min(4095,((18-z)*225)|0));idx[i]=b;bins[b]++
 }
 let sum=0;for(let i=0;i<4096;i++){let k=bins[i];bins[i]=sum;sum+=k}
 for(let i=0;i<count;i++){let b=bins[idx[i]]++*13;for(let j=0;j<13;j++)packed[b+j]=raw[13*i+j]}
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,packed,gl.DYNAMIC_DRAW)
}
const norm=v=>{let h=Math.hypot(...v);return v.map(x=>x/h)},cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],cl=(x,m=1)=>Math.max(-m,Math.min(m,x))
let journey=0, durations=[],flightStart=0;let focus=0,focusTarget=0,ready=false,active=false,pos=0,goal=0,x=0,y=0,dx=0,dy=0,start=0,drag=null,prior=0,recording=false

const TH=.4061,CY=1.6414-.502*Math.cos(TH),CZ=9.9373+.502*Math.sin(TH),FAR=1.3
const END=[-.69,CY-Math.sin(TH)*FAR,CZ-Math.cos(TH)*FAR,-.69,CY,CZ,FAR*640/(1.49*.985)]
const frames=[
[2.145,-1.495,.64,-.315,-.418,9.71,517],
[1.962,-1.365,1.002,-.405,-.374,9.735,524],
[1.48,-1.045,2.08,-.57,-.042,9.76,545],
[.407,-.694,3.016,-.668,.409,9.825,565],
[-.709,-.358,4.18,-.786,.849,9.901,589],
[-1.393,-.145,5.37,-.941,1.067,10.,610],
[-1.524,.034,6.48,-.978,1.154,10.08,609],
[-1.122,.186,7.664,-.818,1.184,10.14,589],
[-.754,.459,8.553,-.703,1.183,10.14,576],
END,END]
function path(t){
 const n=frames.length-1,w=n*(Math.min(t,.90)),i=Math.floor(w),u=w-i
 const key=k=>frames[Math.min(n,Math.max(0,k))]
 return key(i).map((b,j)=>{
 let a=key(i-1)[j],c=key(i+1)[j],d=key(i+2)[j]
 if(!i)a=c;if(i===n-2)d=b
 return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(-a+3*b-3*c+d)))})
}
function draw(now=performance.now(),final=false){
 const width=recording?exportSize:renderW
 if(currentW!==width){
  currentW=width;canvas.width=width;canvas.height=width*9/16
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 }

 drawPortal(pos);let a=path(pos)
 let b=(1-smooth((pos-.55)/.26)),ex=a[0]+x*(.74+.57*smooth(pos/.32))*b,ey=a[1]+y*.84*b,ez=a[2]
 let t=norm([a[3]-ex-x*(.024+.396*smooth(pos/.34))*b,a[4]-ey-y*(.03+.35*smooth(pos/.38))*b,a[5]-ez]),u=norm(cross([0,1,0],t)),v=cross(t,u)
 const r=.0016*(1-Math.min(1,Math.max(0,(pos-.38)/.32)))
 u=u.map((q,j)=>Math.cos(r)*q+Math.sin(r)*v[j]);v=cross(t,u)
 cam={u,v,t,e:[ex,ey,ez],f:a[6]/640}
 const room=pos<.79; if(room)sort(t);const rerender=(pos!==prevPos||x!==prevX||y!==prevY||currentW!==prevW);prevPos=pos;prevX=x;prevY=y;prevW=currentW
 for(let obj of [cloud,post]){
 if(obj===cloud&&!rerender)continue;gl.useProgram(obj.p)
 gl.uniformMatrix3fv(obj.r,false,[u[0],v[0],t[0],u[1],v[1],t[1],u[2],v[2],t[2]])
 gl.uniform3f(obj.e,ex,ey,ez);gl.uniform1f(obj.f,a[6]*currentW/640*(1));gl.uniform2f(obj.res,canvas.width,canvas.height)
 if(obj===cloud){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindVertexArray(vao);gl.enable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT);if(room)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count)}
 else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.uniform1f(typeU,(pos>.23?0:1)*(1-Math.min(1,Math.hypot(x,y)*3)));gl.uniform1f(timeU,now*.001);gl.uniform1f(phaseU,pos);gl.uniform1f(duskU,dusk);gl.uniform1f(lidU,shut);gl.drawArrays(gl.TRIANGLES,0,3);dustPass(u,v,t,ex,ey,ez,a[6],now)}
 }
 
}
function upload(c,name,unit){
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.uniform1i(gl.getUniformLocation(post.p,name),unit)
}
const sat=u=>Math.max(0,Math.min(1,u)),smooth=u=>sat(u)**2*(3-2*sat(u))

let prevPos=-5,prevX=0,prevY=0,prevW=-1,exportSize=W

function off(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function props(){
 const m=off(1080,900)
 m.fillStyle='black';m.fillRect(0,0,1080,900)
 m.fillStyle='white';m.scale(3,3);m.translate(-350,-350)
 m.fill(new Path2D('M370 626 L376 619 Q375 610 384 604 L391 599 Q405 582 423 571 Q418 547 430 540 L437 537 L449 527 L485 490 L501 473 Q518 451 540 455 L545 450 Q534 447 537 422 Q536 389 568 377 Q592 363 602 372 L613 382 Q627 374 631 385 L649 368 L670 387 L694 423 L672 449 L683 460 L661 490 L664 496 L659 520 L566 618 L555 614 L553 619 L538 618 L501 606 L486 623 L419 631 Z'))
 upload(m.canvas,'silhouette',14);mips()

 const label=off(768,172)
 label.fillStyle='white';label.fillRect(0,0,768,172)
 label.fillStyle='#11151a';label.font='bold 126px Arial';label.textAlign='center';label.letterSpacing='9px'
 label.scale(1.26,1);label.fillText('SPACEX',301,137)
 label.beginPath();label.moveTo(442,151);label.quadraticCurveTo(512,47,606,13);label.quadraticCurveTo(512,32,427,151);label.fill()
 upload(label.canvas,'printMap',11);mips()
 const g=off(1792,1196)
 g.fillStyle='#fffdfa';g.fillRect(0,0,1792,1196)
 for(let i=0;i<2;i++){
  const x=i*896
  g.fillStyle='#6ca3be88'
  for(let j=130;j<1180;j+=43)g.fillRect(x,j,896,1.6)
  g.fillStyle='#ca766c99';g.fillRect(x+96,0,2,1196)
 }
 let seed=432
 const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 function ink(x,y,s,sz=44){
  g.save();g.translate(x,y);g.rotate((rnd()-.5)*.023);g.fillStyle='#505051cc';g.font=sz+'px Caveat, "Bradley Hand", cursive'
  let v=0;for(const c of s){g.fillText(c,v,rnd()*3);v+=g.measureText(c).width+rnd()-.4}
  g.restore()
 }
 function path(a){g.beginPath();for(const [x,y] of a)g.lineTo(x+rnd()*2,y+rnd()*2);g.strokeStyle='#203d60';g.lineWidth=3;g.stroke()}

 g.globalAlpha=.84
 ink(120,160,'1.    spread    S = A − β B',38)
 ink(197,204,'ΔS  =  ΔA − β ΔB',37)
 ink(174,251,'z = (S − μ) / σ',40)
 ink(323,291,'(2.1 − 1.2) / 0.4  =  2.25',34)
 path([[152,370],[154,643],[753,641]])
 g.lineWidth=1
 for(let j=155;j<740;j+=28)path([[j,510],[j+15,510]])
 let a=[],b=[]
 for(let j=0;j<=68;j++){
  let x=166+j*8.28,l=512-18*Math.sin(j*.477)-.93*j-6*Math.sin(j*1.49),r=100*Math.exp(-(((j-33)/8)**2))
  a.push([x,l-r+rnd()*17]);b.push([x,l+20+r*.53+rnd()*18])
 }
 path(a);path(b);path([[423,376],[449,343],[446,358],[449,343],[436,344]])
 ink(461,354,'entry?',33);ink(556,611,'after fees?',36)
 ink(128,764,'2.    net   =   gross  −  2c',36)
 ink(220,805,'+ slippage',34)
 path([[212,799],[373,796]])
 ink(426,809,'− slippage',37)
 upload(g.canvas,'pages',5);mips()
}
function mips(){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.TEXTURE_WRAP_S===v?gl.CLAMP_TO_EDGE:gl.CLAMP_TO_EDGE)}
let wallpaper=null
// The laptop shows the same relit photo as the desktop: midday on the way in, night on the way out.
function screenPhoto(c,hour,top){
 const lit=skyline.shot(hour)
 if(lit){c.drawImage(lit,0,top);return}
 const h=wallpaper.naturalHeight,w=h*1.49/.934
 c.drawImage(wallpaper,(wallpaper.naturalWidth-w)/2,0,w,h,0,top,2560,1440)
}
function drawPortal(){
 if(prevBoot===1)return
 prevBoot=1
 const c=off(2560,2880)
 c.fillStyle='#030506';c.fillRect(0,0,2560,2880)
 if(wallpaper){
  // Full height of the photo, cropped to the laptop's own proportions.
  screenPhoto(c,1,0)
 }else{
  const g=c.createLinearGradient(0,0,0,1440);g.addColorStop(0,'#6b6f9c');g.addColorStop(.45,'#b08fa6');g.addColorStop(1,'#1c2036')
  c.fillStyle=g;c.fillRect(0,0,2560,1440)
 }
 c.font='66px Menlo,Consolas,monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff4df'
 ;[...'Loading workbench'].forEach((ch,i)=>c.fillText(ch,1280+(i-8)*41,1440+722))
 upload(c.canvas,'screenMap',1);mips()
}
let prevBoot=0

const specs=gl.getExtension('WEBGL_debug_renderer_info'),machine=gl.getParameter(specs?specs.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
const dust=program(`
uniform mat3 R;uniform vec3 E;uniform float F,clock,phase;uniform vec2 res;
out float radiance;
float rand(float i){return fract(sin(i*71.37)*9126.41);}
void main(){
 float i=float(gl_VertexID)+.71,seed=rand(i+.42);
 vec3 pt=vec3(-3.26+4.44*rand(i),-2.03+3.75*rand(i+.6),5.2+4.26*rand(i+2.31));
 pt+=vec3(.32*sin(.32*clock+31.*seed)+.13*cos(.52*clock+i),.26*cos(.4*clock+17.*seed)+.063*sin(clock*.75+6.*i),.24*sin(.25*clock+12.*seed));
 vec3 p=R*(pt-E);
 vec2 film=p.xy/p.z*F/res;float b=pt.y-.393*(pt.x+3.37);
 radiance=(.092+.886*seed*seed)*(.04+.96*smoothstep(-.38,.86,cos((b-.19)*14.28)))*(1.-smoothstep(.53,1.65,abs(pt.z-.527*(pt.x+3.37)-6.88)))*smoothstep(-3.32,-3.03,pt.x)*smoothstep(.75,2.8,p.z)*(1.-smoothstep(.54,.793,phase));
 gl_Position=vec4(film*vec2(2,-2),0,1);gl_PointSize=clamp(2.+seed*5.4+7./max(.75,p.z),2.,10.)*res.x/1920.;
}`,`in float radiance;out vec4 frag;void main(){vec2 p=gl_PointCoord-.5;float a=dot(p,p);frag=vec4(vec3(1.,.856,.598)*radiance*(exp(-a*44.)+.23*exp(-a*10.)),1.);}`)
const dustT=gl.getUniformLocation(dust.p,'clock'),dustP=gl.getUniformLocation(dust.p,'phase')
function dustPass(u,v,t,ex,ey,ez,f,now){
 if(pos>.80)return
 gl.useProgram(dust.p);gl.uniformMatrix3fv(dust.r,false,[u[0],v[0],t[0],u[1],v[1],t[1],u[2],v[2],t[2]])
 gl.uniform3f(dust.e,ex,ey,ez);gl.uniform1f(dust.f,f*currentW/640);gl.uniform2f(dust.res,canvas.width,canvas.height);gl.uniform1f(dustT,now/1000);gl.uniform1f(dustP,pos)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,1120);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.BLEND)
}

const duskU=gl.getUniformLocation(post.p,'evening'),lidU=gl.getUniformLocation(post.p,'closed')
let dusk=0,shut=0,renderW=1920,previous=0,still=0
let photos=[]
function goodnight(){
 const c=off(1920,1200)
 c.fillStyle='#080c12';c.fillRect(0,0,1920,1200)
 c.textAlign='center';c.fillStyle='#f1ece2';c.font='84px Georgia';c.fillText('You can bet on me,',960,543)
 c.fillStyle='#ffcc93';c.font='italic 92px Georgia';c.fillText('I make stuff happen.',960,650)
 c.font='25px Menlo,monospace';c.fillStyle='#9da5b9';c.fillText('KRISH TADIGOTLA',960,806)
 const both=off(2560,4080);both.drawImage(c.canvas,0,0,2560,1440);both.fillStyle='#0b1024';both.fillRect(0,1440,2560,1440)
 if(wallpaper)screenPhoto(both,3,1440)
 photos.forEach((im,i)=>both.drawImage(im,i*2560/3,2880,2560/3,1200))
 upload(both.canvas,'farewell',6);mips()
}
function tick(now){
 requestAnimationFrame(tick)
 const state=window.view
 if(!state||!state.inRoom||document.hidden||!ready||document.querySelector('dialog[open]')){previous=0;return}
 let dt=previous?Math.min(.07,(now-previous)/1000):.045
 goal=state.pos
 if(state.scroll!==journey){journey=state.scroll;dx=0;dy=0;drag=null}
 const moving=Math.abs(goal-pos)+Math.abs(dx-x)+Math.abs(dy-y)+Math.abs(state.shut-shut)>.00015
 if(!moving&&now-previous<42)return
 let k=previous&&!state.playing&&!state.reduced?1-Math.exp(-dt*14):1
 pos+=(goal-pos)*k;dusk=state.dusk;shut+=(state.shut-shut)*k
 if(Math.abs(pos-goal)<.0001)pos=goal
 const there=pos>.9035
 if(there!==!!window.landed){window.landed=there;window.repaint()}
 x+=(dx-x)*(1-Math.exp(-dt*13));y+=(dy-y)*(1-Math.exp(-dt*13))
 if(moving)still=now
 const full=Math.max(1280,Math.min(2880,Math.round(canvas.clientWidth*devicePixelRatio/16)*16))
 renderW=now-still<320?Math.min(full,innerWidth<700?1280:1920):full
 previous=now
 draw(now)
 window.desk?.place(project,pos<.03&&dusk<.5&&!state.dusk)
}
let cam=null
// World point to a fraction of the canvas, and back again at a chosen depth.
function project(p){
 const c=p.map((q,i)=>q-cam.e[i]),dot=w=>c[0]*w[0]+c[1]*w[1]+c[2]*w[2],z=dot(cam.t)
 return [.5+dot(cam.u)/z*cam.f,.5+dot(cam.v)/z*cam.f*16/9]
}
project.back=(fx,fy,z)=>{
 const a=(fx-.5)/cam.f,b=(fy-.5)/cam.f*9/16,r=cam.t.map((q,i)=>q+a*cam.u[i]+b*cam.v[i]),k=(z-cam.e[2])/r[2]
 return r.map((q,i)=>cam.e[i]+q*k)
}
canvas.onpointerdown=e=>{
 if(e.button!==0||pos>.795||!ready)return
 window.interrupt()
 drag={a:e.clientX,b:e.clientY,x,y,moved:0}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag){canvas.style.cursor=e.pointerType!=='touch'&&window.desk?.hover(e.clientX,e.clientY)?'pointer':'';return}
 drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.a,e.clientY-drag.b))
 let a=(e.clientX-drag.a)/Math.min(canvas.clientWidth,innerWidth),b=(e.clientY-drag.b)/canvas.clientHeight
 // Feather the extremes of each axis before the photographed edges run out.
 dx=.73*Math.tanh((drag.x-2.15*a)/.73)
 dy=.39*Math.tanh((drag.y-1.49*b)/.39)
}
canvas.onpointerup=e=>{if(drag&&drag.moved<7)window.desk?.tap(e.clientX,e.clientY);drag=null}
canvas.onpointercancel=()=>{drag=null}
canvas.ondblclick=()=>{dx=dy=0}

async function init(){
 const url='room/scene16.bin'
 let data
 if(url.startsWith('data:')){
  const src=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(src.length)
  for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i)
  data=bytes.buffer
 }else data=await (await steady(url)).arrayBuffer()
 {// 16-bit columns, each stretched back to its own range.
  const head=new Float32Array(data,0,26),v=new Uint16Array(data,104);count=v.length/13;raw=new Float32Array(v.length)
  for(let j=0;j<13;j++)for(let i=0,k=j*count;i<count;i++)raw[i*13+j]=v[k+i]/65535*head[13+j]+head[j]}
 packed=new Float32Array(raw.length);idx=new Uint16Array(count)
 gl.useProgram(post.p)
 await Promise.all([loadImage('room/room.webp','room',15),loadImage('room/detail.webp','macroPhoto',12),loadImage('room/fittings.webp','lampPhoto',13),loadImage('room/new.webp','daylight',10),loadImage('room/left.webp','west',7),loadImage('room/right.webp','east',8),loadImage('room/art.webp','drawing',9),loadImage('room/hutch.webp','hutch',2),loadImage('room/sky.webp','sky',6),loadImage('room/gear.webp','gear',3),loadImage('room/cabinet.webp','cabinet',4),document.fonts.load('40px Caveat')])
 wallpaper=await window.sf
 photos=await Promise.all(['tree','green','table'].map(async n=>{const im=new Image();im.src=URL.createObjectURL(await steady('cita/'+n+'.webp'));await im.decode();return im}))
 props();drawPortal();goodnight()
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(post.p,'scene'),0)
 ready=window.roomReady=true;canvas.classList.add("ready");hint.hidden=true;requestAnimationFrame(tick)
}
init().catch(error)

})();