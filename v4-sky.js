// Relights the San Francisco photo as the page scrolls: midday, golden hour, night.
window.skyline=(()=>{
const c=document.createElement('canvas');c.id='sky';document.querySelector('#desktop>div').append(c)
const g=c.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!g)return{set(){},shot(){}}
const vs=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`
const fs=`#version 300 es
precision highp float;uniform sampler2D pic;uniform vec2 res,crop;uniform float hour,t,calm;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res;
 // Same crop as the wallpaper: 145.33% wide, centred.
 vec2 uv=(q-.5)*crop+.5;
 float fogArea=smoothstep(.19,.26,uv.y)*(1.-smoothstep(.62,.72,uv.y));
 vec3 c=texture(pic,uv).rgb;
 float L=dot(c,vec3(.3,.55,.15));
 float hill=smoothstep(.30,.17,L)*smoothstep(.62,.72,uv.y);
 float sky=1.-smoothstep(.172,.192,uv.y);
 vec2 tw0=abs(uv-vec2(.4305,.443))-vec2(.0205,.095);
 float red=smoothstep(.30,.46,(c.r-c.g)/max(c.r,.05))*(1.-smoothstep(0.,.004,max(tw0.x,tw0.y)))*(1.-smoothstep(.465,.528,uv.y));
 float up=clamp(uv.y/.18,0.,1.);
 float fog=smoothstep(.22,.74,L);
 float drift=n(vec2(uv.x*3.-t*.010,uv.y*11.))*.6+n(vec2(uv.x*7.-t*.016,uv.y*26.))*.4;
 fog=clamp(fog+(drift-.5)*.20*fogArea*(1.-calm),0.,1.);
 // Midday
 vec3 day=mix(vec3(.43,.57,.75),vec3(1.,.995,.985),pow(fog,.8));
 day=mix(day,mix(vec3(.25,.52,.86),vec3(.80,.90,.98),pow(up,1.25)),sky);
 day=mix(day,c*vec3(1.75,2.0,1.45)+vec3(.035,.05,.02),hill);
 day=mix(day,vec3(.80,.235,.13)*(.45+1.5*L),red);
 // Golden hour, sun low on the left
 vec2 sunAt=vec2(.245,.100+.100*clamp(hour-1.2,0.,1.5));float sd=length((uv-sunAt)*vec2(2.284,1.));
 vec3 gold=mix(vec3(.36,.24,.40),vec3(.98,.66,.45),pow(fog,1.2));
 gold=mix(gold,mix(vec3(.40,.33,.56),vec3(1.,.62,.30),pow(up,1.1)),sky);
 gold=mix(gold,c*vec3(2.1,1.35,.85)+vec3(.05,.02,.012),hill);
 gold=mix(gold,vec3(.74,.19,.08)*(.35+1.5*L),red);
 vec3 sunlight=vec3(1.,.50,.20)*(.50*exp(-sd*5.)+.26*exp(-sd*1.9))*(1.-.75*hill);
 gold=1.-(1.-min(gold,1.))*(1.-min(sunlight,1.));
 gold=mix(gold,vec3(1.,.80,.44),(1.-smoothstep(.028,.036,sd))*sky*smoothstep(1.4,1.9,hour));
 gold+=vec3(1.,.66,.36)*.16*exp(-pow((uv.x-sunAt.x)*9.,2.))*smoothstep(.18,.2,uv.y)*exp(-(uv.y-.18)*7.)*fog;
 // Night
 vec3 night=mix(vec3(.018,.032,.085),vec3(.165,.225,.40),pow(fog,1.3));
 night=mix(night,mix(vec3(.010,.018,.055),vec3(.060,.088,.19),up),sky);
 night=mix(night,c*vec3(.16,.19,.30),hill);
 vec2 cell=uv*vec2(2.284,1.)*150.,id=floor(cell);float s=h(id+3.7);
 vec2 at=vec2(h(id+9.1),h(id+5.3))*.6+.2;
 float tw=mix(.72+.28*sin(t*(1.+2.*h(id))+s*90.),.8,calm);
 night+=vec3(.85,.91,1.)*step(.90,s)*exp(-dot(fract(cell)-at,fract(cell)-at)*(60.+120.*h(id+1.)))*tw*(.35+.9*h(id+2.))*sky*(1.-.6*up)*smoothstep(2.55,3.,hour);
 // What glows in the real photo keeps glowing: tower floodlights, beacons, the town under the fog.
 vec2 gl=(uv-vec2(.437,.535))*vec2(2.284,1.);
 float tower=exp(-dot(gl*vec2(3.4,6.6),gl*vec2(3.4,6.6)));
 night=mix(night,c*vec3(.92,.50,.36),red*.92);
 night+=vec3(1.,.50,.19)*tower*.60*(.4+.8*fog);
 night+=vec3(1.,.47,.18)*.16*exp(-dot(gl*vec2(1.4,2.5),gl*vec2(1.4,2.5)));
 float warm=smoothstep(.03,.22,c.r-c.b)*smoothstep(.5,.8,c.r)*(1.-sky)*(1.-smoothstep(.12,.16,uv.x))*smoothstep(.85,.88,uv.y);
 night+=c*vec3(1.,.62,.32)*warm*.95;
 vec2 b1=(uv-vec2(.4165,.338))*vec2(2.284,1.),b2=(uv-vec2(.9225,.277))*vec2(2.284,1.);
 float blink=mix(.35+.65*smoothstep(-.1,.5,sin(t*2.)),1.,calm);
 night+=vec3(1.,.10,.09)*blink*(exp(-dot(b1,b1)*60000.)*1.3+.5*exp(-length(b1)*55.)+exp(-dot(b2,b2)*60000.)+.4*exp(-length(b2)*60.));
 vec3 r=hour<1.?mix(c,day,smoothstep(0.,1.,hour)):hour<2.?mix(day,gold,smoothstep(0.,1.,hour-1.)):mix(gold,night,smoothstep(0.,1.,hour-2.));
 o=vec4(r+(h(gl_FragCoord.xy)-.5)/200.,1);
}`
const sh=(k,s)=>{const x=g.createShader(k);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(x));return x}
const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,vs));g.attachShader(p,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(p);g.useProgram(p)
const u=k=>g.getUniformLocation(p,k),U={res:u('res'),hour:u('hour'),t:u('t'),calm:u('calm'),crop:u('crop')},still=matchMedia('(prefers-reduced-motion: reduce)')
let ok=false,hour=1,vis=0,settle=0,last=-1,was=-1
const wide=[1/1.4533,.5625/(1.4533*1681/3840)]
window.sf.then(im=>{if(!im)return;g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(const w of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE);ok=true})
function render(w,H,at,now,calm,crop){
 g.viewport(0,0,w,H);g.uniform2f(U.res,w,H);g.uniform2f(U.crop,...crop);g.uniform1f(U.hour,at);g.uniform1f(U.t,now/1000);g.uniform1f(U.calm,still.matches?1:calm);g.drawArrays(g.TRIANGLES,0,3)
}
function tick(now){
 requestAnimationFrame(tick)
 if(!ok||!vis||document.hidden||document.querySelector('dialog[open]'))return
 if(hour===was&&(still.matches||now-last<40))return
 draw(now)
}
function draw(now){
 const w=Math.min(innerWidth<760?1280:1920,Math.round(c.clientWidth*Math.min(1.5,devicePixelRatio||1)));if(!w)return
 const H=Math.round(w*.5625);if(c.width!==w||c.height!==H){c.width=w;c.height=H}
 last=now;was=hour;render(w,H,hour,now,settle,wide)
}
requestAnimationFrame(tick)
return{
 set(h,on,calm){
  const begin=ok&&on&&!vis
  hour=h;settle=calm;vis=ok&&on;c.style.opacity=vis?1:0
  if(begin)draw(performance.now())
 },
 // The same view, cropped the way the laptop's own screen shows it, so both match exactly.
 shot(at){
  if(!ok)return null
  c.width=2560;c.height=1440;render(2560,1440,at,0,1,[1681/3840*1.49/.934,1]);was=-1
  const k=document.createElement('canvas');k.width=2560;k.height=1440;k.getContext('2d').drawImage(c,0,0);return k
 }
}
})()
