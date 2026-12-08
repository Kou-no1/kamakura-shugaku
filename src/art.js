/* Decorative travel illustrations: separate from factual photos, lessons and student journals. */
(function(root){
'use strict';
const schema='kamakura-art-pack/1',maxBytes=2200000;
const keys=['hero','buddha','shrine','rail','coast','samurai','terrain','ocean','community','planning','observation','notebook','quiz','history'];
const keySet=new Set(keys);
const image=/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const dimensions=n=>Number.isInteger(n)&&n>0&&n<=3000;
function valid(p){
 return !!p&&p.schema===schema&&Array.isArray(p.assets)&&p.assets.length<=keys.length&&new Set(p.assets.map(a=>a?.id)).size===p.assets.length&&p.assets.every(a=>a&&keySet.has(a.id)&&typeof a.data==='string'&&a.data.length<=1000000&&image.test(a.data)&&a.data.split(',')[1].length%4===0&&dimensions(a.width)&&dimensions(a.height)&&typeof a.title==='string'&&a.title.length>0&&a.title.length<=100&&a.kind==='decorative-ai')&&JSON.stringify(p).length<=maxBytes;
}
function empty(){return {schema,assets:[]};}
function find(p,id){return p.assets.find(a=>a.id===id)||null;}
function forPlace(p,place){
 const specific={hachiman:'shrine',daibutsu:'buddha',komachi:'community',enosui:'ocean',yuiga:'coast',island:'coast',genjiyama:'terrain',kewaizaka:'terrain','daibutsu-pass':'terrain'};
 const fallback={history:'shrine',nature:'coast',station:'rail',town:'community'};
 const direct=Object.prototype.hasOwnProperty.call(specific,place.id)?specific[place.id]:fallback[place.category];
 return find(p,direct)||null;
}
function forTheme(p,id){return find(p,({samurai:'samurai',terrain:'terrain',ocean:'ocean',rail:'rail',community:'community',planning:'planning'})[id])||null;}
function forTab(p,tab){return find(p,({explore:'hero',discover:'hero',journal:'notebook',schedule:'planning',fieldbook:'observation'})[tab])||find(p,'hero');}
root.KQArt={schema,maxBytes,keys,valid,empty,find,forPlace,forTheme,forTab};
})(globalThis);
