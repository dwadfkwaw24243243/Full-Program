'use strict';
const dict={
 demoMode:['Demo Mode','Демо-режим'],model:['Model','Модель'],key:['xAI API Key','Ключ API xAI'],hint:['Optional in demo mode','В демо не нужен'],run:['▶  Run test','▶  Запустить тест'],stop:['■  Stop','■  Остановить'],
 variant:['Variant','Вариант'],system:['System prompt','Системный промпт'],user:['User prompt','Пользовательский промпт'],answer:['Response','Ответ'],empty:['Response will stream here…','Здесь появится ответ…'],
 time:['Time','Время'],code:['Code','Код'],yes:['Yes','Да'],no:['No','Нет'],sec:['s','с'],ready:['Ready','Готово к тесту'],running:['Generating','Генерация'],done:['Complete','Готово'],stopped:['Stopped','Остановлено'],error:['Failed','Ошибка'],
 verdict:['Cast your vote','Выберите победителя'],pending:['Vote after both responses finish.','Проголосуйте после получения обоих ответов.'],pick:['Which response better follows the prompt?','Какой ответ лучше соответствует промпту?'],
 winA:['A wins','Победил А'],winB:['B wins','Победил Б'],tie:['Tie','Ничья'],unrated:['Unrated','Без оценки'],history:['Test history','История тестов'],export:['Export JSON','Экспорт JSON'],restore:['Open','Открыть'],live:['Live API','Запрос к API'],
 stored:['Prompts, responses and votes are saved locally. The API key stays in this tab only.','Промпты, ответы и оценки сохраняются локально. API-ключ остаётся только в этой вкладке.'],confirm:['Delete the saved test history?','Удалить историю тестов?'],
 need:['Fill in the model and both user prompts.','Укажите модель и оба пользовательских промпта.'],missing:['Enter an xAI key or enable Demo Mode.','Введите ключ xAI или включите демо-режим.'],
 incomplete:['Response truncated or filtered','Ответ обрезан или отфильтрован'],network:['Network or CORS error','Ошибка сети или CORS'],auth:['Check your API key','Проверьте API-ключ'],invalid:['Invalid or incomplete response','Неполный или неверный ответ'],limit:['Request limit reached','Превышен лимит запросов'],badModel:['Check the model ID','Проверьте ID модели'],timeout:['Response timed out','Время ожидания истекло'],
 simulated:['Demo uses sample responses at different speeds.','В демо используются готовые ответы с разной скоростью.']
};
const sample=[
 {systems:['You are a concise JavaScript tutor. Include one code example.','Explain concepts using structured JSON with a definition and an example.'],user:'Explain debouncing in JavaScript and show a practical use case.',
 answers:['Debouncing delays a function until input pauses. Use it to avoid a search request on every keystroke.\n\n~~~js\nlet timer;\ninput.oninput = () => {\n  clearTimeout(timer);\n  timer = setTimeout(() => search(input.value), 300);\n};\n~~~',
 JSON.stringify({concept:'Debouncing',definition:'Run a function only after a quiet period following the most recent event.',example:{scenario:'Search suggestions',delayMs:300,behavior:'Reset the timer on every keystroke. Search once when typing stops.'}},null,2)]},
 {systems:['Ты преподаватель JavaScript. Отвечай кратко и приводи один пример кода.','Объясняй понятия в формате JSON с определением и примером.'],user:'Объясни отложенный вызов (debounce) в JavaScript и покажи пример применения.',
 answers:['Debounce откладывает вызов функции до паузы во вводе. Это помогает не отправлять поисковый запрос при каждом нажатии клавиши.\n\n~~~js\nlet timer;\ninput.oninput = () => {\n  clearTimeout(timer);\n  timer = setTimeout(() => search(input.value), 300);\n};\n~~~',
 JSON.stringify({concept:'Debounce',definition:'Вызвать функцию только после паузы с момента последнего события.',example:{scenario:'Поисковые подсказки',delayMs:300,behavior:'Сбрасывать таймер при каждом нажатии. Запустить поиск, когда ввод закончится.'}},null,2)]}
];
const ids=['A','B'],votes=['voteA','tie','voteB'];
const voteLabel={voteA:'winA',voteB:'winB',tie:'tie'};
const inputs=()=>ids.map(id=>({system:$(id+'System').value,user:$(id+'User').value}));
const fresh=()=>ids.map(()=>({text:'',ms:0,state:'ready'}));
let rows=fresh(),tests=stored('tests',[]),active=null,demo=true,running=false,controller,clock,previous=lang;
for(const [i,id] of ids.entries()){
 const el=document.createElement('section');el.className='variant panel';el.id=id;
 el.innerHTML='<div class="head row"><h2><span class="tag">'+id+'</span><span data-t="variant"></span> '+id+'</h2><span class="status" id="'+id+'Status"></span></div>'+
 '<div class="pad"><label for="'+id+'System" data-t="system"></label><textarea id="'+id+'System"></textarea>'+
 '<label for="'+id+'User" data-t="user"></label><textarea id="'+id+'User"></textarea>'+
 '<label data-t="answer"></label><pre id="'+id+'Answer" tabindex="0"></pre></div>'+
 '<div class="stats pad">'+['chars','time','json','code'].map(key=>'<div>'+(key==='json'?'<span>JSON</span>':'<span data-t="'+key+'"></span>')+'<b id="'+id+key+'"></b></div>').join('')+'</div>';
 $('variants').append(el);
 $(id+'System').value=sample[lang].systems[i];$(id+'User').value=sample[lang].user;
 $(id+'System').oninput=$(id+'User').oninput=reset;
}
function format(text){
 let json=false;
 const candidates=[text,...Array.from(text.matchAll(/(?:\x60{3}|~~~)(?:json)?\s*([\s\S]*?)(?:\x60{3}|~~~)/gi),m=>m[1])];
 for(const candidate of candidates){
  try{const value=JSON.parse(candidate);if(value&&typeof value==='object')json=true}catch{}
 }
 const code=/(?:\x60{3}|~~~)(?!json\b)[^\n]*\n[\s\S]+?(?:\x60{3}|~~~)|^\s*(?:function\s+\w+|(?:const|let|var)\s+\w+\s*=|def\s+\w+\(|class\s+\w+|import\s+[\w{]|SELECT\s+.+FROM\b)/im.test(text);
 return {json,code};
}
function showRows(){
 rows.forEach((r,i)=>{
  const id=ids[i],area=$(id+'Answer'),check=format(r.text);
  $(id+'Status').textContent=t(r.state);
  area.dataset.empty=t('empty');
  area.classList.toggle('error',!!r.error);
  const text=r.text+(r.error?'\n'+(r.error.code?'HTTP '+r.error.code+' · ':'')+t(r.error.kind):'');
  if(area.textContent!==text){
   const follow=area.scrollHeight-area.scrollTop-area.clientHeight<30;
   area.textContent=text;if(follow&&running)area.scrollTop=area.scrollHeight;
  }
  $(id+'chars').textContent=num(r.text.length);
  $(id+'time').textContent=(r.ms/1000).toFixed(2)+' '+t('sec');
  for(const k of ['code','json'])$(id+k).textContent=r.text?t(check[k]?'yes':'no'):'—';
 });
}
function showHistory(){
 $('count').textContent=num(tests.length);$('list').replaceChildren();
 $('clear').disabled=$('export').disabled=!tests.length||running;
 for(const test of tests){
  const line=document.createElement('div'),title=document.createElement('span'),vote=document.createElement('span'),btn=document.createElement('button');
  line.className='row';vote.className='tag';
  title.textContent=new Date(test.date).toLocaleString(lang?'ru-RU':'en-US')+' · '+test.model+' · '+t(test.demo?'demoMode':'live');
  vote.textContent=t(voteLabel[test.vote]||'unrated');
  btn.textContent=t('restore');btn.disabled=running;
  btn.onclick=()=>{
   active=test;demo=test.demo;$('model').value=test.model;
   ids.forEach((id,i)=>{$(id+'System').value=test.variants[i].system;$(id+'User').value=test.variants[i].user});
   rows=test.variants.map(v=>({...v}));render();window.scrollTo(0,0);
  };
  line.append(title,vote,btn);$('list').append(line);
 }
}
function render(){
 if(previous!==lang){
  if(!running&&!active&&rows.every(r=>r.state==='ready'))ids.forEach((id,i)=>{
   if($(id+'System').value===sample[previous].systems[i])$(id+'System').value=sample[lang].systems[i];
   if($(id+'User').value===sample[previous].user)$(id+'User').value=sample[lang].user;
  });
  previous=lang;
 }
 $('run').textContent=t(running?'stop':'run');
 $('demo').setAttribute('aria-pressed',demo);
 $('demo').title=t('simulated');
 $('result').textContent=t(active?(voteLabel[active.vote]||'pick'):demo?'simulated':'pending');
 for(const id of votes){$(id).disabled=!active||running;$(id).setAttribute('aria-pressed',active?.vote===id)}
 for(const control of document.querySelectorAll('textarea,input,#demo'))control.disabled=running;
 showRows();showHistory();
}
function reset(){rows=fresh();active=null;render()}
async function run(){
 if(running){controller.abort();return}
 const prompts=inputs(),model=$('model').value.trim();
 if(!model||prompts.some(p=>!p.user.trim()))return notify('need');
 if(!demo&&!$('key').value.trim())return notify('missing');
 active=null;running=true;controller=new AbortController();
 const signal=controller.signal,start=performance.now(),language=lang;
 rows=fresh();rows.forEach(r=>r.state='running');render();
 clock=setInterval(()=>{
  rows.forEach(r=>{if(r.state==='running')r.ms=performance.now()-start});showRows();
 },80);
 await Promise.all(rows.map(async(r,i)=>{
  try{
   if(demo){
    const text=sample[language].answers[i].replaceAll('~~~','\u0060\u0060\u0060');
    for(let j=0;j<text.length&&!signal.aborted;j+=5){
     await new Promise(resolve=>setTimeout(resolve,i?58:35));
     if(!signal.aborted)r.text+=text.slice(j,j+5);
    }
   }else{
    const messages=[];
    if(prompts[i].system.trim())messages.push({role:'system',content:prompts[i].system});
    messages.push({role:'user',content:prompts[i].user});
    await request(model,messages,true,signal,part=>{if(typeof part==='string')r.text+=part});
    if(!r.text)throw {kind:'invalid'};
   }
   r.state=signal.aborted?'stopped':'done';
  }catch(e){if(signal.aborted)r.state='stopped';else{r.state='error';r.error=e}}
  r.ms=Math.round(performance.now()-start);showRows();
 }));
 clearInterval(clock);running=false;
 if(rows.every(r=>r.state==='done')){
  active={date:new Date().toISOString(),model,demo,language:language?'ru':'en',vote:null,variants:rows.map((r,i)=>({...prompts[i],...r,characters:r.text.length,...format(r.text)}))};
  tests.unshift(active);persist('tests',tests);
 }
 render();
}
$('key').oninput=()=>{demo=!$('key').value.trim();reset()};
$('model').oninput=reset;
$('demo').onclick=()=>{demo=!demo;reset()};
$('run').onclick=run;
for(const id of votes)$(id).onclick=()=>{if(active){active.vote=id;persist('tests',tests);render()}};
$('export').onclick=()=>download('grok-arena.json',JSON.stringify(tests,null,2),'application/json');
$('clear').onclick=()=>{if(confirm(t('confirm'))){tests=[];active=null;persist('tests',tests);render()}};
init();
