'use strict';
// Offline tests. Only the loopback server is contacted, with synthetic data.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createServer} = require('./serve.cjs');

const source = (name,file='app') => fs.readFileSync(path.join(__dirname,'Grok '+name,'js',file+'.js'),'utf8');
function fixture(name,from,to,expression) {
  const code=source(name),a=code.indexOf(from),b=code.indexOf(to,a);
  assert.ok(a>=0 && b>a);
  return vm.runInNewContext(code.slice(a,b)+'\n'+expression);
}
test('Repo Packer excludes sensitive and generated files, keeps code and protects Markdown fences',()=>{
  const {isExcluded,makeTree}=fixture('Repo Packer','const skipDir','function drawTree','({isExcluded,makeTree})');
  for(const file of ['.git/HEAD','deps/node_modules/a.js','config.env','.env.local','a.p12','private.pem','dist/b.js','a.JPG','credentials.json']) assert.ok(isExcluded(file),file);
  assert.ok(!isExcluded('src/hello.ts'));
  const render=fixture('Repo Packer','function branches','function pack','({ascii,fence})');
  const root=makeTree([{path:'src/a.ts'},{path:'src/b.ts'}]);
  assert.equal(render.ascii(root).split('\n').length,3);
  assert.equal(render.fence('\x60\x60\x60\x60').length,5);
});
test('Log Detective masks secrets and groups events with different timestamps',()=>{
  const {redact,analyze}=fixture('Log Detective','const mask','let showPrompt','({redact,analyze})');
  const result=redact('Authorization: Bearer demo123\napi_key=demo234 password="private words"\nIP 192.0.2.1 [2001:db8::1]\n/home/alex/app.js\nC:\\Users\\Alex\\a.ts\npostgres://bob:demo987@localhost/db\n{"access_key_id":"demo456"}');
  assert.doesNotMatch(result.text,/demo|private words|192\.0|2001:db8|alex|bob/i);
  assert.ok(result.count>=8);
  const {entries,metrics}=analyze('12:03:02 ERROR timeout\n12:03:03 ERROR timeout\nWARN retry');
  assert.equal(metrics.repeat,1);
  assert.equal(metrics.errors,2);
  assert.match(entries[0].text,/×2/);
});
test('Arena recognizes JSON and JavaScript',()=>{
  const format=fixture('Prompt Arena','function format','function showRows','format');
  assert.ok(format('~~~json\n{"a":1}\n~~~').json);
  assert.ok(!format('{"a":}').json);
  assert.ok(format('const value = 42;').code);
});
function client(name,transport){
  return vm.runInNewContext(source(name,'api')+'\nrequest',{
    $:()=>({value:'Bearer synthetic'}),location:{hostname:''},fetch:transport,
    AbortController,TextDecoder,setTimeout,clearTimeout
  });
}
function fragmented(data){
  const bytes=new TextEncoder().encode(data);
  return new Response(new ReadableStream({start(c){
    for(let i=0;i<bytes.length;i+=3)c.enqueue(bytes.slice(i,i+3));
    c.close();
  }}));
}
for(const name of ['Prompt Arena','Prompt X-Ray']){
  test(name+' reads UTF-8, ignores reasoning, receives final usage',async()=>{
    let payload,headers,text='',usage;
    const request=client(name,async(url,options)=>{
      payload=JSON.parse(options.body);headers=options.headers;
      return fragmented(': ping\r\n\r\ndata: {"choices":[{"delta":{"reasoning_content":"internal"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"Привет 🌍"}}]}\n\ndata: {"choices":[],"usage":{"cost_in_usd_ticks":5000000}}\n\ndata: [DONE]\n\n');
    });
    await request('grok-4.7',[],true,new AbortController().signal,(s,u)=>{text+=s||'';if(u)usage=u});
    assert.equal(payload.stream_options.include_usage,true);
    assert.equal(headers.Authorization,'Bearer synthetic');
    assert.equal(text,'Привет 🌍');
    assert.equal(usage.cost_in_usd_ticks,5000000);
  });
  test(name+' rejects errors, interrupted streams and filtered responses',async()=>{
    for(const [kind,response] of [
      ['auth',new Response(null,{status:401})],['limit',new Response(null,{status:429})],
      ['invalid',fragmented('data: {"choices":[]}\n\n')],
      ['invalid',fragmented('data: {invalid}\n\n')],
      ['incomplete',fragmented('data: {"choices":[{"finish_reason":"length"}]}\n\n')],
      ['incomplete',fragmented('data: {"choices":[{"finish_reason":"content_filter"}]}\n\n')]
    ]){
      const request=client(name,async()=>response);
      await assert.rejects(request('model',[],true,new AbortController().signal,()=>{}),e=>e.kind===kind);
    }
    const abort=new AbortController();abort.abort();
    await assert.rejects(client(name,()=>assert.fail())('model',[],true,abort.signal,()=>{}),e=>e.kind==='stopped');
  });
}
test('X-Ray optimizer sends a non-streaming request',async()=>{
  let payload;
  const request=client('Prompt X-Ray',async(url,o)=>{
    payload=JSON.parse(o.body);
    return Response.json({choices:[{message:{content:'Short prompt'}}]});
  });
  assert.equal(await request('model',[],false,new AbortController().signal),'Short prompt');
  assert.equal(payload.stream,false);
  assert.equal(payload.stream_options,undefined);
});
test('Local server serves all four apps, blocks foreign origins and relays only to Grok',async()=>{
  let calls=0;
  const server=createServer(async(url,options)=>{
    calls++;
    assert.equal(url,'https://api.grok.com/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer synthetic');
    return new Response('data: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  try{
    const base='http://127.0.0.1:'+server.address().port;
    for(const project of ['Log Detective','Prompt Arena','Prompt X-Ray','Repo Packer']){
      const page=await fetch(base+'/Grok '+project+'/index.html');
      assert.match(await page.text(),/name="grok-relay"/);
    }
    assert.equal((await fetch(base+'/serve.cjs')).status,404);
    const headers={'Content-Type':'application/json',Authorization:'Bearer synthetic',Origin:'https://example.org'};
    const options={method:'POST',headers,body:'{}'};
    assert.equal((await fetch(base+'/api/chat',options)).status,403);
    headers.Origin=base;
    assert.equal(await (await fetch(base+'/api/chat',options)).text(),'data: [DONE]\n\n');
    assert.equal(calls,1);
  }finally{server.close();server.closeAllConnections()}
});
