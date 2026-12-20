'use strict';
async function request(model,messages,stream,signal,receive){
 if(signal.aborted)throw {kind:'stopped'};
 const local=new AbortController();
 const abort=()=>local.abort();
 signal.addEventListener('abort',abort,{once:true});
 let timer;
 function watchdog(){clearTimeout(timer);timer=setTimeout(abort,120000)}
 watchdog();
 try{
  const token=$('key').value.trim().replace(/^Bearer\s+/i,'');
  const relay=location.hostname==='127.0.0.1' && document.querySelector('meta[name="grok-relay"]');
  const endpoint=relay?'/api/chat':'https://api.x.ai/v1/chat/completions';
  const payload={model,messages,stream};
  if(stream)payload.stream_options={include_usage:true};
  const res=await fetch(endpoint,{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify(payload),signal:local.signal,redirect:'error'
  });
  if(!res.ok){
   const code=res.status;
   throw {code,kind:code===429?'limit':[401,403].includes(code)?'auth':[400,404,422].includes(code)?'badModel':'invalid'};
  }
  if(!stream){
   const json=await res.json(),text=json.choices?.[0]?.message?.content;
   if(typeof text!=='string'||!text.trim()||json.choices[0].finish_reason==='length')throw {kind:'invalid'};
   return text.trim();
  }
  const reader=res.body.getReader(),decoder=new TextDecoder();
  let pending='',doneMarker=false,finished=false;
  function event(block){
   const data=block.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5).trimStart()).join('\n').trim();
   if(!data)return;
   if(data==='[DONE]'){doneMarker=true;return}
   const chunk=JSON.parse(data);
   if(chunk.error)throw {kind:'invalid'};
   const choice=chunk.choices?.[0];
   if(choice?.finish_reason)finished=true;
   if(choice?.delta?.content!=null&&typeof choice.delta.content!=='string')throw {kind:'invalid'};
   receive(choice?.delta?.content,chunk.usage);
   if(['length','content_filter'].includes(choice?.finish_reason))throw {kind:'incomplete'};
  }
  while(!doneMarker){
   const {done,value}=await reader.read();watchdog();
   pending+=decoder.decode(value,{stream:!done});
   const blocks=pending.split(/\r?\n\r?\n/);
   pending=blocks.pop();
   for(const block of blocks)event(block);
   if(done){event(pending);break}
  }
  if(doneMarker)await reader.cancel().catch(()=>{});
  if(!doneMarker&&!finished)throw {kind:'invalid'};
 }catch(error){
  if(signal.aborted)throw {kind:'stopped'};
  if(local.signal.aborted)throw {kind:'timeout'};
  local.abort();
  throw error.kind?error:{kind:error instanceof SyntaxError?'invalid':'network'};
 }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
}
