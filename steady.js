// Downloads a file and survives a stalled connection: if data slows to a crawl, a second copy
// starts on a fresh connection and whichever finishes first wins. Dropped downloads are retried.
window.steady=url=>new Promise((done,fail)=>{
 url=new URL(url,document.baseURI).href
 const live=new Set;let tries=0,over=false,failed
 const stop=()=>{over=true;for(const c of live)c.abort()}
 async function go(){
  const n=tries++,c=new AbortController;live.add(c)
  let got=0,seen=0,helped=false
  const watch=setInterval(()=>{const slow=got-seen<160000;seen=got;if(slow&&!helped&&tries<6&&live.size<2){helped=true;go()}},4000)
  try{
   // Browsers keep requests with and without credentials on separate connections.
   const r=await fetch(url,{signal:c.signal,credentials:n%2?'omit':'same-origin'})
   if(!r.ok)throw Error(url+' '+r.status)
   const parts=[],read=r.body.getReader()
   for(;;){const x=await read.read();if(x.done)break;parts.push(x.value);got+=x.value.length}
   if(!over){live.delete(c);stop();done(new Blob(parts,{type:r.headers.get('content-type')||''}))}
  }catch(e){
   live.delete(c);if(over)return
   failed=e
   if(tries<6)setTimeout(()=>{if(!over&&!live.size)go()},400*tries)
   else if(!live.size){over=true;fail(failed)}
  }finally{clearInterval(watch)}
 }
 go()
})
