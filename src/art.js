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


/* v2.4 purpose-led journey: derive outcomes from the existing lesson and journal. */
(function(root){
'use strict';
const entries=[
 {id:'places',title:'見学先を調べる',description:'気になる場所の見どころと問いを探す',art:'shrine',preview:'大仏・神社・江ノ電'},
 {id:'missions',title:'テーマから問いをつくる',description:'いくつかの場所を比べて、自分の問いを決める',art:'samurai',preview:'比べる → 問い'},
 {id:'history',title:'昔と今を比べる',description:'年表と史跡をつなげ、時代の変化を調べる',art:'history',preview:'1180 → 1252 → 1333'},
 {id:'observations',title:'観察カードをつくる',description:'見学先で確かめたいことを紙に残す',art:'observation',preview:'見る → 考える → 書く'},
 {id:'fieldbook',title:'旅の発見をまとめる',description:'問い・根拠・考えを手帳にまとめる',art:'notebook',preview:'旅の前 → 中 → 後'}
];
// Optional saved order never changes which places are mandatory or the selected candidates.
function validOrder(lesson,order){
 if(order===undefined)return true;
 const available=new Set(lesson.places.map(p=>p.id));
 return Array.isArray(order)&&order.length<=80&&new Set(order).size===order.length&&order.every(id=>typeof id==='string'&&available.has(id));
}
function orderedPlaces(lesson,plan,order){
 const available=new Set(lesson.places.map(p=>p.id)),m=lesson.mission;
 const middle=[...new Set([...m.checkpoints,...(Array.isArray(plan)?plan:[])].filter(id=>id!==m.start&&id!==m.goal&&available.has(id)))];
 const allowed=new Set(middle),preferred=Array.isArray(order)?order.filter(id=>allowed.has(id)):[];
 return [m.start,...new Set([...preferred,...middle]),m.goal].filter(id=>available.has(id));
}
function movedOrder(lesson,plan,order,id,delta){
 const middle=orderedPlaces(lesson,plan,order).slice(1,-1),i=middle.indexOf(id),j=i+delta;
 if(![-1,1].includes(delta)||i<0||j<0||j>=middle.length)return null;
 [middle[i],middle[j]]=[middle[j],middle[i]];
 return middle;
}
function draft(lesson,plan,createRow,order){
 const names=new Map(lesson.places.map(p=>[p.id,p.name])),ids=orderedPlaces(lesson,plan,order);
 return ids.slice(1).map((id,i)=>createRow({start:i===0?lesson.mission.startTime:'',from:names.get(ids[i]),activity:names.get(id),kind:'移動',transport:'',minutes:'',fare:'',end:'',evidence:''}));
}
/* The detailed draft separates visits and travel without guessing any duration, route or fee. */
function detailedDraft(lesson,plan,createRow,order){
 const ids=orderedPlaces(lesson,plan,order),names=new Map(lesson.places.map(p=>[p.id,p.name]));
 // A schedule supports at most 100 rows. Keep every destination when a custom lesson exceeds the limit.
 if(ids.length*2-1>100)return draft(lesson,plan,createRow,order);
 const rows=[];
 for(let i=0;i<ids.length;i++){
  const name=names.get(ids[i]);
  if(i>0)rows.push(createRow({from:names.get(ids[i-1]),activity:name,kind:'移動',transport:''}));
  rows.push(createRow({start:i===0?lesson.mission.startTime:'',from:name,activity:name+'の見学',kind:'見学',transport:''}));
 }
 return rows;
}
function outcomes(state){
 return {plan:(state.plan||[]).length,schedule:(state.schedule||[]).length,observations:(state.observationBook?.selected||[]).length};
}
root.KQJourney={entries,orderedPlaces,validOrder,movedOrder,draft,detailedDraft,outcomes};
})(globalThis);

/* v2.5: optional inquiry navigation, independent of journal data. */
(function(root){
'use strict';
const courses=[
{id:'first',title:'鎌倉の見どころを知る',goal:'場所の特徴を見て、気になることを見つけよう。',mode:'places',art:'shrine',preview:'大仏・お寺・海'},
{id:'history',title:'武士と鎌倉の歴史を調べる',goal:'年表と史跡をつないで昔と今を比べよう。',mode:'history',art:'history',preview:'年表・史跡'},
{id:'inquiry',title:'場所を比べて問いをつくる',goal:'自然・文化・暮らしから探究テーマを見つけよう。',mode:'missions',art:'samurai',preview:'比較 → 問い'},
{id:'compare',title:'二つの場所をくらべる',goal:'同じところ・違うところを見つけ、資料や観察メモを根拠に説明しよう。',mode:'compare',art:'buddha',preview:'共通点・相違点・根拠'},
{id:'plan',title:'班の見学計画をつくる',goal:'行きたい場所を選び、訪問順と予定表を考えよう。',mode:'plan',art:'planning',preview:'見学先 → 予定表'},
{id:'observe',title:'観察カードを用意する',goal:'現地で何を確かめるか決めよう。',mode:'observations',art:'observation',preview:'見る → 記録'},
{id:'reflect',title:'旅の発見をまとめる',goal:'資料や観察を根拠に自分の考えをまとめよう。',mode:'fieldbook',art:'notebook',preview:'問い → 根拠 → 考え'}
];
const stages=[
{id:'elementary34',label:'小学3・4年',recommend:['first','observe'],why:'身近な場所に注目する入門'},
{id:'elementary56',label:'小学5・6年',recommend:['history','plan','observe','compare'],why:'歴史と修学旅行の準備'},
{id:'secondary',label:'中学生以上',recommend:['inquiry','compare','history','reflect'],why:'資料を比較して考える発展'}
];
const course=id=>courses.find(c=>c.id===id)||null,stage=id=>stages.find(s=>s.id===id)||null;
function read(v){if(!v||typeof v!=='object'||Array.isArray(v))return {stage:null,last:null};return {stage:stage(v.stage)?.id||null,last:course(v.last)?.id||null};}
function chooseStage(v,id){return {...read(v),stage:stage(id)?.id||null};}
function chooseCourse(v,id){return course(id)?{...read(v),last:id}:read(v);}
function recommend(id){return (stage(id)?.recommend||['first','plan']).map(course);}
root.KQStudyNav={courses,stages,course,stage,read,chooseStage,chooseCourse,recommend};
})(globalThis);
