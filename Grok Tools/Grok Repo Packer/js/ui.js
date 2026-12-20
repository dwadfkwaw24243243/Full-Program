'use strict';
const $=id=>document.getElementById(id);
const ns=document.title+'.';
function stored(key,fallback){
 try{return JSON.parse(localStorage.getItem(ns+key))??fallback}catch{return fallback}
}
function persist(key,value){
 try{localStorage.setItem(ns+key,JSON.stringify(value))}
 catch{notify('storage')}
}
let lang=stored('lang',0)===1?1:0;
let toastTimer;
const common={
 copy:['Copy','Копировать'],copied:['Copied','Скопировано'],copyError:['Copy failed. Select the text manually.','Выделите и скопируйте текст вручную.'],
 clear:['Clear','Очистить'],storage:['Storage unavailable or full','Хранилище недоступно или заполнено'],
 demo:['Load example','Загрузить пример'],local:['Local only','Локально'],chars:['Characters','Символы'],lines:['Lines','Строки']
};
const t=key=>(dict[key]||common[key])[lang];
const num=n=>n.toLocaleString(lang?'ru-RU':'en-US');
function notify(key){
 clearTimeout(toastTimer);$('toast').textContent=t(key);$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);notify('copied')}
 catch{
  const input=document.createElement('textarea');input.value=text;document.body.append(input);input.select();
  try{notify(document.execCommand('copy')?'copied':'copyError')}catch{notify('copyError')}finally{input.remove()}
 }
}
function download(name,content,type='text/plain'){
 const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function translate(){
 document.documentElement.lang=lang?'ru':'en';$('toast').hidden=true;
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=t(el.dataset.t);
 for(const el of document.querySelectorAll('[data-placeholder]'))el.placeholder=t(el.dataset.placeholder);
 for(const el of document.querySelectorAll('[data-tip]')){el.title=t(el.dataset.tip);el.setAttribute('aria-label',el.title)}
 ['en','ru'].forEach((id,i)=>{
  $(id).setAttribute('aria-pressed',i===lang);
  $(id).onclick=()=>{if(i===lang)return;lang=i;persist('lang',i);translate();render()};
 });
}
function init(){translate();render()}
