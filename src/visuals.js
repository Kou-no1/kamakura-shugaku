
/* Historical visual library. Kept separate from lesson and journal hashes. */
(function(root){
'use strict';
const schema='kamakura-visual-pack/1',stateSchema='kamakura-visual-state/1',maxBytes=3600000;
const idPattern=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const safeID=s=>typeof s==='string'&&idPattern.test(s)&&!['constructor','prototype','__proto__'].includes(s);
const validText=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const imageData=/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
const validDim=n=>Number.isInteger(n)&&n>=1&&n<=12000;
function validAsset(a){
 return !!a&&typeof a==='object'&&!Array.isArray(a)&&safeID(a.id)&&safeID(a.placeId)&&safeID(a.comparisonId)&&
 ['reconstruction','photo','diagram'].includes(a.kind)&&validText(a.title,100)&&validText(a.caption,180)&&validText(a.credit,180)&&
 typeof a.source==='string'&&a.source.length<=500&&/^https:\/\/[^\s<>"']+$/.test(a.source)&&typeof a.sourceCheckedAt==='string'&&date.test(a.sourceCheckedAt)&&
 a.reviewStatus==='draft'&&['unchecked','school','commercial'].includes(a.licenseStatus)&&
 ['originalWidth','originalHeight','webWidth','webHeight'].every(k=>validDim(a[k]))&&a.webWidth<=a.originalWidth&&a.webHeight<=a.originalHeight&&
 typeof a.data==='string'&&a.data.length<=1500000&&imageData.test(a.data)&&a.data.slice(a.data.indexOf(',')+1).length%4===0;
}
function validPack(p){
 return !!p&&p.schema===schema&&Array.isArray(p.assets)&&p.assets.length<=24&&p.assets.every(validAsset)&&new Set(p.assets.map(a=>a.id)).size===p.assets.length&&JSON.stringify(p).length<=maxBytes;
}
function empty(){return {schema:stateSchema,pack:{schema,assets:[]},enabled:[]};}
function validState(s){return !!s&&s.schema===stateSchema&&validPack(s.pack)&&Array.isArray(s.enabled)&&new Set(s.enabled).size===s.enabled.length&&s.enabled.every(id=>s.pack.assets.some(a=>a.id===id));}
function merge(s,p){if(!validState(s)||!validPack(p))throw Error('素材パックの形式・画像・容量を確認してください。');const map=new Map(s.pack.assets.map(a=>[a.id,a]));for(const a of p.assets)map.set(a.id,a);const next={schema:stateSchema,pack:{schema,assets:[...map.values()]},enabled:s.enabled.filter(id=>!p.assets.some(a=>a.id===id))};if(!validState(next))throw Error('素材数・容量の上限を超えています。');return next;}
function approve(s,id,enabled){if(!validState(s)||!s.pack.assets.some(a=>a.id===id))throw Error('素材を選び直してください。');const ids=new Set(s.enabled);if(enabled)ids.add(id);else ids.delete(id);return {...s,enabled:[...ids]};}
function remove(s,id){return {...s,pack:{schema,assets:s.pack.assets.filter(a=>a.id!==id)},enabled:s.enabled.filter(x=>x!==id)};}
function forPlace(s,id){return s.pack.assets.filter(a=>a.placeId===id&&s.enabled.includes(a.id));}
function forComparison(s,id){return s.pack.assets.filter(a=>a.comparisonId===id&&s.enabled.includes(a.id));}
function augment(p,s){const a=forPlace(s,p.id);if(!a.length)return p;return {...p,photos:[...p.photos,...a.map(x=>x.data)],photoMeta:[...p.photos.map((_,i)=>root.KQMedia.getMeta(p,i)),...a.map(x=>({kind:x.kind,caption:x.caption,credit:x.credit,source:x.source,permission:'unchecked'}))]};}
function distributed(s){return {schema:stateSchema,pack:{schema,assets:s.pack.assets.filter(a=>s.enabled.includes(a.id))},enabled:s.enabled.slice()};}
root.KQVisuals={schema,stateSchema,maxBytes,validAsset,validPack,empty,validState,merge,approve,remove,forPlace,forComparison,augment,distributed};
})(globalThis);
