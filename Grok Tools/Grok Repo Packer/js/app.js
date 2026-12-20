'use strict';
const dict={
 drop:['Drop your project folder here','Перетащите папку проекта сюда'],hint:['Build a single prompt from your source files. Nothing is uploaded.','Соберите исходники в один промпт. Все файлы остаются на устройстве.'],
 browse:['Choose folder','Выбрать папку'],tree:['Project files','Файлы проекта'],preview:['Prompt preview','Предпросмотр промпта'],empty:['Select files to build your prompt…','Выберите файлы для сборки промпта…'],
 all:['Select all','Выбрать всё'],ignored:['Excluded','Исключено'],tokens:['Est. tokens','Примерно токенов'],context:['Context window','Окно контекста'],
 review:['Review for secrets before sharing. Binary files, .env and build folders are excluded.','Перед отправкой проверьте текст на секреты. Двоичные файлы, .env и папки сборки исключены.'],
 waiting:['No folder selected','Папка не выбрана'],reading:['Reading files…','Чтение файлов…'],failed:['Some entries could not be read','Не все файлы удалось прочитать'],none:['No suitable text files','Нет подходящих текстовых файлов']
};
const skipDir=/^(?:\.git|\.svn|\.hg|\.idea|\.vscode|node_modules|dist|build|coverage|target|out|\.next|\.nuxt|\.cache|\.venv|venv|__pycache__|vendor|\.gradle|\.turbo|\.pytest_cache)$/i;
const skipFile=/^(?:\.env(?:\..*)?|\.DS_Store|Thumbs\.db|id_(rsa|ed25519|ecdsa).*|\.npmrc|\.netrc|(?:credentials|service[-_]?account|secrets?)\.(?:json|ya?ml|toml)|package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$|\.(?:env|jks|kdbx|der|p8|ppk|png|jpe?g|webp|gif|bmp|ico|svg|avif|heic|psd|zip|tar|gz|rar|7z|pdf|mp[34]|mov|mkv|wav|ogg|webm|exe|dll|so|dylib|wasm|o|obj|pyc|class|jar|woff2?|ttf|eot|otf|db|sqlite3?|map|key|pem|p12|pfx|bin|lock|min\.js|min\.css)$/i;
let skippedFolders=0,files=[],ignored=0,loading=false,sequence=0,loaded=false,boxes=[];
const isExcluded=path=>path.split('/').slice(0,-1).some(s=>skipDir.test(s))||skipFile.test(path.split('/').pop());
function makeTree(items){
 const root={children:new Map(),items:[]};
 for(const file of items){
  let node=root;node.items.push(file);
  for(const part of file.path.split('/')){
   if(!node.children.has(part))node.children.set(part,{name:part,children:new Map(),items:[]});
   node=node.children.get(part);node.items.push(file);
  }
 }
 return root;
}
function branches(node){
 return [...node.children.values()].sort((a,b)=>Number(!!b.children.size)-Number(!!a.children.size)||a.name.localeCompare(b.name));
}
function drawTree(node,parent,depth=0){
 for(const child of branches(node)){
  const folder=child.children.size>0;
  const row=document.createElement('li'),label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';boxes.push({box,items:child.items});
  box.onchange=()=>{for(const f of child.items)f.selected=box.checked;pack()};
  label.append(box,child.name+(folder?'/':''));
  if(folder){
   const details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ul');
   details.open=depth<2;summary.append(label);details.append(summary,list);row.append(details);drawTree(child,list,depth+1);
  }else row.append(label);
  parent.append(row);
 }
}
function ascii(node,prefix=''){
 const children=branches(node);
 return children.map((child,i)=>{
  const last=i===children.length-1;
  return prefix+(last?'\u0060-- ':'|-- ')+child.name+(child.children.size?'/\n'+ascii(child,prefix+(last?'    ':'|   ')):'');
 }).join('\n');
}
function fence(text){
 let size=3;
 for(const run of text.matchAll(/\x60{3,}/g))size=Math.max(size,run[0].length+1);
 return '\u0060'.repeat(size);
}
function pack(){
 const chosen=files.filter(f=>f.selected);
 for(const {box,items} of boxes){
  const count=items.filter(f=>f.selected).length;
  box.checked=count>0&&count===items.length;box.indeterminate=count>0&&count<items.length;
 }
 $('count').textContent=num(chosen.length)+' / '+num(files.length);
 $('all').disabled=!files.length;
 const tree=ascii(makeTree(chosen)),delimiter=fence(tree);
 const chunks=chosen.length?[delimiter+'text\n'+tree+'\n'+delimiter]:[];
 for(const file of chosen){
  const ext=file.path.split('.').pop().toLowerCase();
  const syntax=/^[a-z0-9]{1,12}$/.test(ext)?ext:'text';
  const block=fence(file.text);
  chunks.push('## '+file.path+'\n\n'+block+syntax+'\n'+file.text+(file.text.endsWith('\n')?'':'\n')+block);
 }
 const text=chunks.join('\n\n');
 $('output').value=text;
 const tokens=Math.ceil((text.length+(text.match(/[^\x00-\x7f]/g)||[]).length)/4);
 $('chars').textContent=num(text.length);$('lines').textContent=num(text?text.split('\n').length:0);
 $('tokens').textContent='~'+num(tokens);
 const percent=tokens/Number($('limit').value)*100;
 $('progress').value=Math.min(100,percent);
 $('percent').textContent=percent.toFixed(2)+'%';
 $('progress').style.accentColor=$('percent').style.color=percent>100?'#ff856e':'var(--accent)';
 for(const id of ['copy','txt','md'])$(id).disabled=!text;
}
function render(){
 $('ignored').textContent=t('ignored')+' '+num(ignored+skippedFolders);
 $('tree').replaceChildren();boxes=[{box:$('all'),items:files}];
 if(!files.length)$('tree').textContent=t(loading?'reading':loaded?'none':'waiting');
 else{
  const list=document.createElement('ul');list.style.cssText='list-style:none;margin:0;padding:0;border:0';
  drawTree(makeTree(files),list);$('tree').append(list);
 }
 pack();
}
async function ingest(entries){
 const ticket=++sequence;files=[];ignored=0;skippedFolders=0;loading=true;loaded=true;render();
 const found=[];let failed=false;
 try{
  for await(const item of entries){
   if(ticket!==sequence)return;
   if(item?.folder){skippedFolders++;continue}
   if(!item||isExcluded(item.path)){ignored++;continue}
   try{
    const header=new Uint8Array(await item.file.slice(0,8192).arrayBuffer());
    if(ticket!==sequence)return;
    if(header.includes(0)||header.some(v=>v<8||v>13&&v<32)){ignored++;continue}
    const bytes=item.file.size<=8192?header:new Uint8Array(await item.file.arrayBuffer());
    if(ticket!==sequence)return;
    if(bytes.includes(0)){ignored++;continue}
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n?/g,'\n');
    found.push({path:item.path.replace(/[\r\n]/g,'_'),text,selected:true});
   }catch{if(ticket!==sequence)return;ignored++;failed=true}
  }
 }catch{failed=true}
 if(ticket!==sequence)return;
 files=found.sort((a,b)=>a.path.localeCompare(b.path));loading=false;render();
 if(failed)notify('failed');
}
async function* walk(entry,prefix=''){
 const path=prefix+entry.name;
 if(entry.isFile){
  if(isExcluded(path)){yield null;return}
  yield {path,file:await new Promise((ok,fail)=>entry.file(ok,fail))};return;
 }
 if(skipDir.test(entry.name)){yield {folder:true};return}
 const reader=entry.createReader();
 for(;;){
  const batch=await new Promise((ok,fail)=>reader.readEntries(ok,fail));
  if(!batch.length)break;
  for(const child of batch)yield* walk(child,path+'/');
 }
}
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};
$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{
 e.preventDefault();$('drop').classList.remove('over');
 const entries=Array.from(e.dataTransfer.items,x=>x.webkitGetAsEntry?.()).filter(Boolean);
 if(entries.length)ingest((async function*(){for(const entry of entries)yield* walk(entry)})());
 else ingest(Array.from(e.dataTransfer.files,file=>({path:file.webkitRelativePath||file.name,file})));
};
$('files').onchange=()=>{if($('files').files.length)ingest(Array.from($('files').files,file=>({path:file.webkitRelativePath||file.name,file})));$('files').value=''};
$('browse').onclick=()=>$('files').click();
$('demo').onclick=()=>ingest([
 ['src/app.js',"import { add } from './math.js';\nconsole.log(add(3, 4));"],
 ['src/math.js','export const add = (a, b) => a + b;'],
 ['tests/math.test.js',"import { add } from '../src/math.js';\nconsole.assert(add(1, 2) === 3);"],
 ['package.json','{\n  "name": "tiny-math",\n  "type": "module"\n}'],['.git/config',''],['dist/output.js',''],['.env','']
].map(([name,value])=>({path:'tiny-math/'+name,file:new File([value],name)})));
$('all').onchange=()=>{for(const f of files)f.selected=$('all').checked;pack()};
$('limit').onchange=pack;
$('copy').onclick=()=>copy($('output').value);
for(const ext of ['txt','md'])$(ext).onclick=()=>download('repository.'+ext,$('output').value,ext==='md'?'text/markdown':'text/plain');
init();
