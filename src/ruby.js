(function(root){
'use strict';
const kanji=/[\u3400-\u9fff々]/,safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function indexDictionary(dict){const buckets={};for(const key of Object.keys(dict)){(buckets[key[0]]??=[]).push(key);}for(const list of Object.values(buckets))list.sort((a,b)=>b.length-a.length);return buckets;}
function segments(text,dict=root.KRDictionary||{}){text=String(text??'');const buckets=dict===root.KRDictionary?defaultIndex:indexDictionary(dict);const result=[];let plain='',i=0;const flush=()=>{if(plain){result.push({base:plain,reading:''});plain='';}};
while(i<text.length){const explicit=text.slice(i).match(/^([\u3400-\u9fff々]+)《([ぁ-ゖァ-ヺー\s]+)》/);if(explicit){flush();result.push({base:explicit[1],reading:explicit[2].replace(/\s/g,'')});i+=explicit[0].length;continue;}const key=(buckets[text[i]]||[]).find(key=>text.startsWith(key,i));if(key){flush();result.push({base:key,reading:dict[key]});i+=key.length;}else{plain+=text[i];i++;}}flush();return result;}
function reading(text,dict=root.KRDictionary||{}){return segments(text,dict).map(x=>x.reading||x.base).join('');}
function html(text,dict=root.KRDictionary||{}){return segments(text,dict).map(x=>x.reading?`<ruby>${safe(x.base)}<rt aria-hidden="true">${safe(x.reading)}</rt></ruby>`:safe(x.base)).join('');}
const defaultIndex=indexDictionary(root.KRDictionary||{});
function decorate(container){if(!container?.isConnected)return;const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT,{acceptNode(node){const parent=node.parentElement;if(!parent||parent.namespaceURI==='http://www.w3.org/2000/svg'||parent.closest('ruby,rt,rp,script,style,textarea,select,option,input,[data-no-ruby]'))return NodeFilter.FILTER_REJECT;return kanji.test(node.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){const parts=segments(node.nodeValue);if(!parts.some(p=>p.reading))continue;const fragment=document.createDocumentFragment();for(const part of parts){if(!part.reading){fragment.append(document.createTextNode(part.base));continue;}const ruby=document.createElement('ruby'),rt=document.createElement('rt');ruby.append(document.createTextNode(part.base));rt.textContent=part.reading;rt.setAttribute('aria-hidden','true');ruby.append(rt);fragment.append(ruby);}node.replaceWith(fragment);}
for(const option of container.querySelectorAll('option')){if(option.dataset.rubySource!==undefined)continue;const original=option.textContent;if(!kanji.test(original))continue;option.dataset.rubySource=original;if(!option.hasAttribute('value'))option.setAttribute('value',original);option.textContent=original+'（'+reading(original)+'）';}
for(const input of container.querySelectorAll('input[placeholder],textarea[placeholder]')){if(input.dataset.rubyPlaceholder!==undefined)continue;input.dataset.rubyPlaceholder=input.getAttribute('placeholder');input.setAttribute('placeholder',reading(input.dataset.rubyPlaceholder));}
}
let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;observer?.disconnect();for(const id of ['app','modal-root','toast']){const el=document.getElementById(id);if(el)decorate(el);}observer?.observe(document.body,{childList:true,subtree:true,characterData:true});});}
// A reading preview must not shift a button between pointerdown and click.
let observer;
function install(){
 if(!root.document)return;
 observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,characterData:true});schedule();
 let pointerActive=false,releaseTimer=null;
 const pending=new Set();
 function preview(input){
  if(!input.isConnected||document.activeElement===input)return;
  const text=input.value;
  let el=input.nextElementSibling;
  if(!kanji.test(text)){if(el?.classList.contains('reading-preview'))el.remove();return;}
  if(!el?.classList.contains('reading-preview')){el=document.createElement('div');el.className='reading-preview';input.after(el);}
  el.innerHTML=html(text);
 }
 function flush(){
  pointerActive=false;clearTimeout(releaseTimer);releaseTimer=null;
  for(const input of pending)preview(input);pending.clear();
 }
 function release(delay){
  clearTimeout(releaseTimer);releaseTimer=setTimeout(flush,delay);
 }
 document.addEventListener('pointerdown',()=>{clearTimeout(releaseTimer);pointerActive=true;},true);
 // If there is no click (drag or release outside a target), still update the preview.
 document.addEventListener('pointerup',()=>release(400),true);
 document.addEventListener('pointercancel',()=>release(0),true);
 // The capture listener schedules work AFTER the click handlers, never during the click.
 document.addEventListener('click',()=>{if(pointerActive)release(0);},true);
 root.addEventListener('blur',()=>{if(pointerActive)release(0);});
 document.addEventListener('blur',event=>{
  const input=event.target;
  if(!input.matches?.('input[type="text"],input:not([type]),textarea')||input.closest('[data-no-ruby]'))return;
  if(pointerActive)pending.add(input);else preview(input);
 },true);
}
root.KR={segments,reading,html,decorate,install};
})(globalThis);
