// Both v8 masters contain exactly one contiguous, video-only H.264 track.
// All 673 frames are sync samples. Reject any other layout and use native video.
function samples(buffer){
 const bytes=new Uint8Array(buffer), view=new DataView(buffer);
 const header=new TextDecoder('latin1').decode(bytes.subarray(0,8192));
 const avc=header.indexOf('avcC'), sizes=header.indexOf('stsz'), data=header.indexOf('mdat');
 if(avc<4||sizes<4||data<4||header.slice(0,data).includes('stss')||
   view.getUint32(sizes+8)!==0||view.getUint32(sizes+12)!==673)throw Error('Unexpected movie');
 const offsets=[data+4];
 for(let i=0;i<673;i++)offsets.push(offsets[i]+view.getUint32(sizes+16+i*4));
 if(offsets[673]!==bytes.length)throw Error('Unexpected sample table');
 const description=bytes.slice(avc+4,avc-4+view.getUint32(avc-4));
 const codec='avc1.'+Array.from(description.slice(1,4),n=>n.toString(16).padStart(2,'0')).join('');
 return {config:{codec,description,optimizeForLatency:true},sample:i=>bytes.subarray(offsets[i],offsets[i+1])}
}

export async function framePlayer(buffer,portrait,show,fallback){
 const {config,sample}=samples(buffer);
 if(!(await VideoDecoder.isConfigSupported(config)).supported)throw Error('Unsupported codec');
 const canvas=document.createElement('canvas');
 canvas.className='flight-frames';
 canvas.width=portrait?768:1440;canvas.height=portrait?864:810;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Missing canvas');
 let goal=-1,shown=-1,direction=1,dead=false,timer;
 const pending=new Set(),cache=new Map();
 function fail(){
  if(dead)return;
  dead=true;clearTimeout(timer);
  if(decoder.state!=='closed')decoder.close();
  for(const frame of cache.values())frame.close();
  cache.clear();fallback()
 }
 function present(index,frame){
  ctx.drawImage(frame,0,0,canvas.width,canvas.height);
  shown=index;
  show(canvas,index,portrait)
 }
 const decoder=new VideoDecoder({error:fail,output(frame){
  const i=frame.timestamp;
  pending.delete(i);
  if(dead){frame.close();return}
  if(!pending.size)clearTimeout(timer);
  cache.set(i,frame);
  if(shown===-1||i===goal||Math.abs(i-goal)<Math.abs(shown-goal))present(i,frame);
  while(cache.size>2){
   const oldest=cache.keys().next().value;
   cache.get(oldest).close();cache.delete(oldest)
  }
  if(shown!==goal)request(goal)
 }});
 decoder.configure(config);
 function request(i){
  if(dead||i<0||i>672||pending.size>=3||pending.has(i)||cache.has(i))return;
  if(!pending.size)timer=setTimeout(fail,1500);
  pending.add(i);
  try{decoder.decode(new EncodedVideoChunk({type:'key',timestamp:i,data:sample(i)}))}
  catch{fail()}
 }
 return index=>{
  if(dead||goal===index)return;
  const delta=index-goal;
  direction=Math.sign(delta);
  goal=index;
  if(cache.has(index))present(index,cache.get(index));
  else request(index);
  // Predict only nearby frames. Never enqueue the intervening path on a jump.
  if(Math.abs(delta)<=2&&pending.size<2)request(index+direction)
 }
}
