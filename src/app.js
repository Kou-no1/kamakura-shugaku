(function(){
'use strict';
const SOURCE_TEMPLATE='<!doctype html>\n'+document.documentElement.outerHTML;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {project,shortestPath,timeMinutes,formatTime,validateLesson,reviewLeg}=KQ;
const initial=validateLesson(JSON.parse($('#lesson-data').textContent));
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(36);}
const lessonKey='kq:lesson:'+initial.id+':'+hash(JSON.stringify(initial));
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
let lesson=initial;try{lesson=validateLesson(load(lessonKey,initial));}catch{}
let stateKey;let state;let recoveryKey=null;let recoveryRaw=null;
const visualKey='kq:visuals:v1:'+initial.id;
function embeddedVisuals(){try{const raw=$('#visual-data')?.content?.textContent||'';const x=JSON.parse(raw);return KQVisuals.validState(x)?x:KQVisuals.empty();}catch{return KQVisuals.empty();}}
let visuals=load(visualKey,embeddedVisuals());if(!KQVisuals.validState(visuals))visuals=embeddedVisuals();
function visualPlace(p){return KQVisuals.augment(p,visuals);}
const artKey='kq:art:v1:'+initial.id;
function embeddedArt(){try{const p=JSON.parse($('#art-data')?.content?.textContent||'null');return KQArt.valid(p)?p:KQArt.empty();}catch{return KQArt.empty();}}
let artPack=load(artKey,embeddedArt());if(!KQArt.valid(artPack))artPack=embeddedArt();
function saveVisuals(next){if(!KQVisuals.validState(next))throw Error('素材情報を確認してください。');try{localStorage.setItem(visualKey,JSON.stringify(next));}catch{throw Error('端末に素材を保存できません。空き容量を確認してください。');}visuals=next;}
function newState(){return {schema:'kamakura-journal/1',lessonId:lesson.id,lessonHash:hash(JSON.stringify(lesson)),team:'たんけん班',position:lesson.mission.start,time:lesson.mission.startTime,visits:{},notes:{},legs:[],plan:[],reflection:'',totalFare:'',fareReason:'',color:'#7761a0',completed:false,learning:{},schedule:[],tripDate:'',members:'',scheduleNote:'',items:{},expenses:[],cashRemaining:lesson.mission.allowance,fieldbook:{},inquiryNotes:{},observationBook:KQObservation.empty()};}
function setState(){stateKey='kq:journal:'+lesson.id+':'+hash(JSON.stringify(lesson));state=newState();let raw=null;try{raw=localStorage.getItem(stateKey);if(raw===null)return;const candidate=JSON.parse(raw);if(!validJournal(candidate))throw Error('invalid journal');state=candidate;}catch{if(raw!==null){recoveryKey=stateKey;recoveryRaw=raw;}}}
function validTime(t){return typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);}
function validJournal(s){if(!s||!KQJourney.validOrder(lesson,s.planOrder)||!KQFieldbook.valid(s.fieldbook)||!KQInquiry.valid(s.inquiryNotes)||!KQObservation.valid(s.observationBook,lesson)||!KQCompare.valid(s.comparisonBook)||!validExtras(s)||!validLearning(s)||s.schema!=='kamakura-journal/1'||s.lessonId!==lesson.id||s.lessonHash!==hash(JSON.stringify(lesson))||!place(s.position)||!validTime(s.time)||typeof s.team!=='string'||s.team.length>40||!Array.isArray(s.legs)||s.legs.length>500||!s.visits||typeof s.visits!=='object'||!s.notes||typeof s.notes!=='object'||!Array.isArray(s.plan)||s.plan.some(id=>!place(id))||typeof s.reflection!=='string'||s.reflection.length>10000||!/^#[a-fA-F0-9]{6}$/.test(s.color||''))return false;for(const [id,note]of Object.entries(s.notes))if(!place(id)||typeof note!=='string'||note.length>5000)return false;for(const[id,v]of Object.entries(s.visits))if(!place(id)||!v||!validTime(v.time))return false;for(const leg of s.legs){if(!place(leg.from)||!place(leg.to)||!['walk','train'].includes(leg.mode)||!validTime(leg.depart)||!validTime(leg.arrive)||!Number.isFinite(Number(leg.duration))||Number(leg.duration)<0||Number(leg.duration)>1440||typeof leg.evidence!=='string'||leg.evidence.length>3000||!Array.isArray(leg.revisions)||leg.revisions.length>100)return false;if(leg.mode==='train'&&(!validTime(leg.board)||!validTime(leg.ready)||!Number.isFinite(Number(leg.fare))||Number(leg.fare)<0||Number(leg.fare)>10000))return false;for(const rev of leg.revisions)if(!rev||!validTime(rev.arrive)||typeof rev.evidence!=='string'||rev.evidence.length>3000||!Number.isFinite(Number(rev.duration)))return false;}return true;}
function place(id){return lesson.places.find(p=>p.id===id);}
setState();normaliseExtras();normaliseLearning();
let tab='explore',mapMode='illustrated',zoom=window.innerWidth<560?2.8:1,center=window.innerWidth<560?project(place(state.position).lat,place(state.position).lng):{x:600,y:365},busy=false,currentRoute=null,filter='all',query='',lastFocus=null,tileFailed=false;
let discoverMode='places',activeMission=null,historyOrder=[],historyChecked=false,historyHint=false;
const cat={history:'歴史・文化',nature:'自然',town:'まち・暮らし',station:'駅・交通'};
const paths={map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16M15 5v16"/>',book:'<path d="M12 5C8 2 4 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-6-2-10 1Z"/><path d="M12 5v16"/>',flag:'<path d="M5 22V3m0 0c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="3" fill="currentColor" stroke="none"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v.1"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',train:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M9 3v7m6-7v7M8 18l-2 3m10-3 2 3M8 14h1m6 0h1"/>',walk:'<circle cx="14" cy="4" r="2"/><path d="m12 8-3 5-4 1m7-6 3 4 4 1m-7-1-1 6-4 4m5-9 4 5v5"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>',target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',check:'<path d="m5 12 4 4L20 5"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',leaf:'<path d="M20 3C8 1 2 8 5 16c8 4 16-2 15-13ZM3 21l12-12"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',edit:'<path d="m15 4 5 5M4 16 17 3l4 4L8 20l-5 1 1-5Z"/>',print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6Z"/>',torii:'<path d="M2 4q10 3 20 0M4 10h16M7 5v17M17 5v17M12 6v4"/>',star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>'};
const icon=n=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${paths[n]||paths.pin}</svg>`;
const button=(a,label,kind='',extra='')=>`<button type="button" class="btn ${kind}" data-action="${a}" ${extra}>${label}</button>`;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),4000);}
function persist(){if(recoveryKey===stateKey){toast('以前の記録を保護しています。元の記録を保存し、正常な記録を読み込むか、旅をはじめ直してください。');return;}try{localStorage.setItem(stateKey,JSON.stringify(state));}catch{toast('この端末には保存できません。「記録を書き出す」で手元に残してください。');}}
function persistLesson(){try{localStorage.setItem(lessonKey,JSON.stringify(lesson));return true;}catch{toast('端末の保存容量が足りません。教材HTMLを書き出して保存してください。');return false;}}
function art(p){const base=`<ellipse cx="100" cy="133" rx="78" ry="10" fill="#42634718"/>`;if(p.id==='daibutsu')return base+'<path d="M63 123q-5-34 23-44h28q28 10 23 44Z" fill="#6a8d78"/><ellipse cx="100" cy="69" rx="22" ry="26" fill="#7e9d87"/><path d="M79 56q3-29 21-24 21-5 23 24Z" fill="#557761"/><path d="M83 53h34M88 43h25M90 65h5m11 0h5M94 81q6 3 12 0M68 109q30-16 65 0" fill="none" stroke="#476951" stroke-width="2"/><path d="M53 124h94v9H53Z" fill="#a7b39a"/>';
if(p.category==='station')return base+'<rect x="48" y="44" width="104" height="81" rx="14" fill="#477957"/><path d="M48 98h104v16H48Z" fill="#e9d89a"/><rect x="60" y="55" width="34" height="30" rx="4" fill="#d7e5db"/><rect x="106" y="55" width="34" height="30" rx="4" fill="#d7e5db"/><circle cx="66" cy="102" r="5" fill="#fff6c8"/><circle cx="134" cy="102" r="5" fill="#fff6c8"/><path d="m64 125-10 13m82-13 10 13M85 37h30" stroke="#365a42" stroke-width="5"/>';
if(p.id==='enosui')return base+'<path d="M30 125V65q70-45 140 0v60Z" fill="#85b4b9"/><path d="M50 125V76q50-28 100 0v49" fill="#d7ece5"/><path d="M75 92q25-20 48 0l14-10v25l-14-9q-23 18-48-6Z" fill="#477a86"/><circle cx="91" cy="89" r="2" fill="#fff"/><path d="M60 117q10-12 20 0t20 0 20 0 20 0" fill="none" stroke="#8ab8ba" stroke-width="3"/>';
if(p.category==='nature')return base+'<path d="M24 106q20-17 40 0t40 0 40 0 40 0v25H24Z" fill="#83b8bd"/><path d="m50 107 33-65 35 65Z" fill="#7d9a6f"/><path d="m81 107 33-45 36 45Z" fill="#66835d"/><path d="M24 122q20-10 40 0t40 0 40 0 40 0" fill="none" stroke="#d6e9dc" stroke-width="3"/><circle cx="152" cy="41" r="13" fill="#edcc7a"/>';
if(p.category==='town')return base+'<path d="M34 74h58v54H34ZM108 60h58v68h-58Z" fill="#cfb889"/><path d="m28 74 35-29 35 29Zm74-14 35-29 35 29Z" fill="#9c7154"/><path d="M46 92h13v18H46Zm22 0h13v18H68Zm52-13h13v18h-13Zm22 0h13v18h-13Z" fill="#fff5d8"/><path d="M61 111h16v17H61Zm67-6h17v23h-17Z" fill="#7e775a"/>';
if(p.id==='hachiman')return base+'<path d="M46 38q54 12 108 0v9q-54 10-108 0Z" fill="#b96d50"/><path d="M56 69h88v9H56Zm10-22h9v82h-9Zm59 0h9v82h-9ZM96 49h8v20h-8Z" fill="#c27b55"/><path d="M60 125h20v8H60Zm60 0h20v8h-20Z" fill="#a9ad92"/>';
return base+'<path d="M42 83h116v45H42Z" fill="#c0a77c"/><path d="M27 83q25-9 37-36h72q12 27 37 36Z" fill="#5d7860"/><path d="M42 78h116M61 48h78" stroke="#e1c99d" stroke-width="4"/><path d="M58 91h12v37H58Zm72 0h12v37h-12ZM88 93h24v35H88Z" fill="#6f7857"/>';
}
function artSvg(p){return `<svg viewBox="0 0 200 150" aria-hidden="true">${art(p)}</svg>`;}
function avatarMarkup(train=false){if(train)return `<g transform="translate(-22,-39) scale(.24)">${art({id:'train',category:'station'})}</g>`;return `<ellipse class="player-shadow" cx="0" cy="3" rx="15" ry="5"/><circle class="player-aura" cy="-15" r="29"/><path d="M-10-18q10-8 20 0l3 18h-26Z" fill="${state.color}" stroke="#544771" stroke-width="1.2"/><path d="M-6-2v9m12-9v9" stroke="#4d554c" stroke-width="5"/><path d="M-9-15h-7v13h6" fill="#dfa66c"/><circle cx="0" cy="-28" r="10" fill="#eac6a1"/><path d="M-13-30q1-15 13-15t13 15Z" fill="#d5ad69"/><path d="M-16-29q16 7 32 0" stroke="#a88551" fill="none" stroke-width="3"/><path d="M-4-27v2m8-2v2" stroke="#555249" stroke-width="1.5"/><text class="player-label" y="-52" text-anchor="middle">いまここ</text>`;}
function artImage(asset,cls='',label='旅のイメージ画・AI生成',eager=false){
 if(!asset)return '';
 return `<span class="journey-art ${cls}"><img src="${asset.data}" alt="" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async"><span class="journey-art-label">${esc(label)}</span></span>`;
}
function journeyPreview(entry){
 const picture=KQArt.find(artPack,entry.art);
 return `<span class="journey-preview-wrap">${picture?artImage(picture,'journey-shortcut-picture','導入イメージ・AI生成'):''}<span class="journey-preview-text" aria-hidden="true" ${picture?'hidden':''}>${esc(entry.preview)}</span></span>`;
}

const studyNavKey='kq:study-nav:v1:'+initial.id;
let studyNav=KQStudyNav.read(load(studyNavKey,null));
function saveStudyNav(next){
 studyNav=KQStudyNav.read(next);
 try{localStorage.setItem(studyNavKey,JSON.stringify(studyNav));}catch{toast('学び方の設定はこの端末に保存できませんでした。');}
}
function studyCourseCard(c,i){
 const pic=KQArt.find(artPack,c.art);
 return `<button type="button" class="study-course" data-action="studyCourse" data-course="${esc(c.id)}">${pic?artImage(pic,'study-course-art','学習イメージ・AI生成'):`<span class="study-course-fallback">${esc(c.preview)}</span>`}<span class="study-course-body"><small>${i===0?'まずはここから':'次の学びに'}</small><b>${esc(c.title)}</b><span>${esc(c.goal)}</span><strong>学びをはじめる ${icon('arrow')}</strong></span></button>`;
}
function studyNavHTML(){
 const stage=KQStudyNav.stage(studyNav.stage),last=KQStudyNav.course(studyNav.last);
 return `<section class="study-nav no-print" aria-labelledby="study-nav-title"><div class="study-nav-head"><div><p class="eyebrow">MY LEARNING JOURNEY</p><h2 id="study-nav-title">何から学べばいい？</h2><p>学年に合わせて、おすすめを選ぼう。学年は目安だよ。</p></div>${last?`<button type="button" class="btn study-resume" data-action="studyResume">前回開いた学びへ：${esc(last.title)} ${icon('arrow')}</button>`:''}</div><div class="study-stages" role="group" aria-label="学年を選ぶ">${KQStudyNav.stages.map(s=>`<button type="button" class="study-stage" data-action="studyStage" data-stage="${s.id}" aria-pressed="${studyNav.stage===s.id}">${esc(s.label)}</button>`).join('')}<button type="button" class="study-stage" data-action="studyFree">学年を選ばず学ぶ</button></div>${stage?`<p class="study-why">${esc(stage.label)}向けのおすすめ（${esc(stage.why)}）。ほかの学年も自由に選べます。</p><div class="study-courses">${KQStudyNav.recommend(stage.id).map(studyCourseCard).join('')}</div>`:`<button type="button" class="study-unsure" data-action="studyCourse" data-course="first">学年・単元がわからないときは、見どころから調べる ${icon('arrow')}</button>`}<p class="study-foot">学校の学習順は異なります。正式な単元配当ではなく、鎌倉探究のおすすめです。</p></section>`;
}
function openStudyCourse(c){
 if(!c)return;
 saveStudyNav(KQStudyNav.chooseCourse(studyNav,c.id));
 if(c.mode==='plan'){plannerModal();return;}
 if(c.mode==='fieldbook'){tab='fieldbook';render();document.querySelector('.nav-btn.active')?.focus();return;}
 tab='discover';discoverMode=c.mode;activeMission=null;filter='all';query='';render();document.querySelector('.discover-mode.selected')?.focus();
}
function handleStudyNavAction(action,b){
 if(action==='studyStage'){saveStudyNav(KQStudyNav.chooseStage(studyNav,b.dataset.stage));render();document.querySelector('.study-stage[aria-pressed="true"]')?.focus();return true;}
 if(action==='studyFree'){saveStudyNav(KQStudyNav.chooseStage(studyNav,null));render();document.querySelector('.journey-shortcut')?.focus();return true;}
 if(action==='studyResume'){openStudyCourse(KQStudyNav.course(studyNav.last));return true;}
 if(action==='studyCourse'){openStudyCourse(KQStudyNav.course(b.dataset.course));return true;}
 return false;
}

function travelBanner(){
 const asset=KQArt.forTab(artPack,tab);
 if(tab!=='explore')return asset?`<section class="journey-banner journey-sub no-print" aria-label="学習イメージ"><div class="journey-banner-image">${artImage(asset,'journey-panorama','学習イメージ・AI生成',false)}</div></section>`:'';
 const count=KQJourney.outcomes(state);
 return `<section class="journey-banner journey-home no-print" aria-label="旅の学び方を選ぶ">
 <div class="journey-lead ${asset?'has-art':''}">
  <button type="button" class="journey-primary" data-action="planner" data-purpose="plan">
   <span class="journey-phase">旅のじゅんび　01</span><span class="journey-primary-title">${count.plan||count.schedule?'見学先の計画を見直す':'見学先を選んで、旅の計画をつくる'}</span>
   <span class="journey-primary-description">行きたい場所を決めて、班の予定表や観察カードを用意しよう。</span>
   <span class="journey-primary-meta"><span>${count.schedule?'予定表 '+count.schedule+'行':count.plan?'追加した場所 '+count.plan+'か所':'登録・購入なしで始められる'}</span>${icon('arrow')}</span>
  </button>${asset?`<div class="journey-banner-image">${artImage(asset,'journey-panorama','旅のイメージ画・AI生成（地図ではありません）',true)}</div>`:''}
 </div>${studyNavHTML()}<div class="journey-choices-heading"><h2>やりたいことから始めよう</h2><p>好きな順番で学べるよ。</p></div>
 <div class="journey-shortcuts">${KQJourney.entries.map(entry=>`<button type="button" class="journey-shortcut" data-action="${entry.id==='fieldbook'?'journeyFieldbook':'artDiscover'}" data-mode="${entry.id}">${journeyPreview(entry)}<span class="journey-shortcut-text"><b>${esc(entry.title)}</b><small>${esc(entry.description)}</small><span class="journey-card-open">${icon('arrow')} 開く</span></span></button>`).join('')}</div>
 <a class="journey-map-link" href="#map-stage">地図を見ながら冒険する ${icon('arrow')}</a>
 </section>`;
}
function artSpot(p,cls='journey-spot'){
 return artImage(KQArt.forPlace(artPack,p),cls,'地域・テーマのイメージ画（AI生成）');
}
function artLibrary(){
 openModal('サイトのイラスト',`<p>装飾用のイラスト素材を取り込みます。写真・史実の資料・地図とは別に扱います。素材はこの端末に保存し、配布用HTMLに含められます。</p><p class="notice">生成イメージは実際の景色、建築の正確な形、地形や位置関係を表していません。学習では公式資料を確認してください。</p><label class="btn primary file-label">イラストパックJSONを取り込む<input id="art-import" type="file" accept=".json,application/json"></label><p class="helper">登録：${artPack.assets.length}点 ／ 合計約2.2MBまで。公開・商用利用の可否は素材の利用条件を確認してください。</p><div class="journey-art-library">${artPack.assets.map(x=>`<figure>${artImage(x,'journey-preview','AI生成・導入用')}<figcaption>${esc(x.title)}<br><small>${x.width} × ${x.height}px</small></figcaption></figure>`).join('')||'<p>まだイラストは取り込まれていません。</p>'}</div><div class="field-actions">${button('artExport','イラストパックを保存','small',artPack.assets.length?'':'disabled')}${button('lessonHTML','イラスト入りの配布用HTML','primary')}${button('artClear','端末の追加イラストを初期状態に戻す','small')}${button('teacher','準備室に戻る','small')}</div>`,true);
}
async function importArt(input){
 if(input.id!=='art-import')return false;
 const file=input.files[0];if(!file)return true;
 if(file.size>KQArt.maxBytes+100000)throw Error('イラストファイルが大きすぎます。');
 const p=JSON.parse(await file.text());
 if(!KQArt.valid(p))throw Error('イラストパックの形式を確認してください。');
 for(const x of p.assets){const img=new Image();img.src=x.data;await img.decode();if(img.naturalWidth!==x.width||img.naturalHeight!==x.height)throw Error('画像の寸法が一致しません。');}
 if(!window.confirm('イラストの内容と利用条件を確認しましたか？ 装飾用の生成イメージとして表示します。'))return true;
 try{localStorage.setItem(artKey,JSON.stringify(p));}catch{throw Error('端末に画像を保存できません。容量を確認してください。');}
 artPack=p;render();artLibrary();toast('イラストを取り込みました。');return true;
}
function handleArtAction(action,b){
 if(action==='artDiscover'){
  const m=b.dataset.mode;if(!['places','missions','history','observations'].includes(m))return true;
  tab='discover';discoverMode=m;activeMission=null;render();document.querySelector('.discover-mode.selected')?.focus();return true;
 }
 if(action==='journeyFieldbook'){tab='fieldbook';render();document.querySelector('.nav-btn.active')?.focus();return true;}
 if(action==='artLibrary'){artLibrary();return true;}
 if(action==='artExport'){download('kamakura-art-pack.json',JSON.stringify(artPack),'application/json');return true;}
 if(action==='artClear'){
  if(!window.confirm('端末に追加したイラストを消して、教材に同梱された初期状態に戻しますか？'))return true;
  try{localStorage.removeItem(artKey);}catch{toast('端末の画像を消せませんでした。');return true;}
  artPack=embeddedArt();render();artLibrary();return true;
 }
 return false;
}
function render(){
const m=lesson.mission,vis=Object.keys(state.visits).length,cp=m.checkpoints.filter(x=>state.visits[x]).length;
$('#app').innerHTML=`<div class="shell"><header class="topbar"><div class="brand"><div class="brandmark">${icon('torii')}</div><div><div class="brand-name">鎌倉たびクエスト</div><div class="brand-sub">旅のじゅんびを、冒険に。</div></div></div><nav class="navigation" aria-label="メインメニュー">${[['explore','map','冒険マップ'],['discover','book','鎌倉を知る'],['journal','flag','旅のノート'],['schedule','clock','班の予定表'],['fieldbook','edit','探究手帳']].map(([id,ic,label])=>`<button class="nav-btn ${tab===id?'active':''}" data-action="tab" data-tab="${id}" aria-current="${tab===id?'page':'false'}">${icon(ic)}${label}</button>`).join('')}</nav><div class="top-tools">${button('help',icon('help'),'','aria-label="使い方"')}${button('teacher',icon('settings')+'<span>先生の準備室</span>','','aria-label="先生の準備室"')}</div></header><div class="intro"><div><div class="eyebrow">KAMAKURA FIELD QUEST</div><h1>${tab==='explore'?'次の発見は、どこにある？':tab==='discover'?'知るほど、旅がおもしろい。':tab==='schedule'?'調べたことを、旅の計画へ。':tab==='fieldbook'?'旅で生まれる、わたしの問い。':'わたしたちの、発見の足あと。'}</h1><p>${tab==='explore'?'調べて、考えて、地図を歩こう。きみたちだけの修学旅行をつくろう。':tab==='discover'?'歴史も、自然も、まちの暮らしも。気になる場所からのぞいてみよう。':tab==='fieldbook'?'旅の前・旅の中・旅の後。考えたことを自分の言葉で残そう。':'最初の予想と、調べ直した考え。どちらも大切な学びの記録。'}</p></div><div class="team"><div class="avatar-swatch"><svg viewBox="-24 -52 48 65" width="33" height="41">${avatarMarkup()}</svg></div><div><small>わたしたちの班</small><input aria-label="班の名前" id="team-name" value="${esc(state.team)}" maxlength="40"></div></div></div>${recoveryKey===stateKey?recoveryHTML():''}${travelBanner()}${tab==='explore'?`<main class="workspace"><section class="map-panel"><div class="map-heading"><div class="map-heading-start"><h2>${icon('map')}冒険マップ<small>鎌倉・江の島</small></h2>${button('quizOpen',icon('help')+'鎌倉クイズ','map-quiz-entry')}</div><div class="segmented" aria-label="地図の切り替え"><button data-action="mapmode" data-mode="illustrated" class="${mapMode==='illustrated'?'active':''}" aria-pressed="${mapMode==='illustrated'}">${icon('leaf')}たびマップ</button><button data-action="mapmode" data-mode="real" class="${mapMode==='real'?'active':''}" aria-pressed="${mapMode==='real'}">${icon('globe')}実地図</button></div></div><div id="map-stage" class="map-stage ${mapMode==='real'?'real':''}"><svg id="world-map" viewBox="0 0 1200 730" role="group" aria-label="鎌倉と江の島の冒険マップ。地点を選ぶと学習や移動ができます。" preserveAspectRatio="xMidYMid meet"></svg><div class="map-caption"><b>鎌倉、海と山のあいだ。</b><span>KAMAKURA & ENOSHIMA / NORTH UP</span></div><div class="map-tools"><div class="compass">N<svg viewBox="0 0 30 35" aria-hidden="true"><path d="m15 3 9 27-9-5Z" fill="#486c50"/><path d="M15 3 6 30l9-5Z" fill="#b8c9a5"/></svg></div>${button('zoom',icon('plus'),'icon-btn','data-delta="1" aria-label="地図を拡大"')}${button('zoom',icon('minus'),'icon-btn','data-delta="-1" aria-label="地図を縮小"')}${button('center',icon('target'),'icon-btn','aria-label="キャラクターを中心に表示"')}</div>${!state.legs.length?`<div class="map-intro"><small>さあ、旅のはじまり。</small><h3>歩く前に、考えてみよう。</h3><p>行き先を選んで、移動の時間や根拠を自分たちで調べよう。</p>${button('spot',icon('book')+'いまいる場所を知る','small','data-id="'+state.position+'"')}</div>`:''}<div class="map-legend"><span><i class="legend-line"></i>徒歩の道</span><span><i class="legend-line train"></i>江ノ電</span><span><i class="legend-line hike"></i>山道</span><span><i class="dot"></i>必須ポイント</span></div><div class="map-attribution">${mapMode==='real'?'出典：<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院（地理院タイル）</a> · 道の線は学習用':'位置関係を学ぶ模式図です。実際の道順とは異なります。'}</div></div><div class="travel-bar"><div class="location-icon">${icon('pin')}</div><div class="current-info"><small>いまいる場所</small><b>${esc(place(state.position).name)}</b></div><div class="travel-actions">${button('spot',icon('book')+'見学する','small primary','data-id="'+state.position+'"')}${button('train',icon('train')+'江ノ電','small',canTrain(state.position)?'':'disabled title="江ノ電の駅まで歩いて移動しよう"')}</div><div class="controls-pad" aria-label="方向ボタン">${[['up','↑'],['left','←'],['down','↓'],['right','→']].map(([d,s])=>`<button data-action="direction" data-dir="${d}" aria-label="${{up:'北',left:'西',down:'南',right:'東'}[d]}の道を選ぶ">${s}</button>`).join('')}</div></div><div class="path-note"><span>地点をタップ／矢印キーで行き先を選ぼう</span><span class="map-link-actions"><button data-action="routes">${icon('leaf')}切通と山道のルート</button><button data-action="planner">${icon('edit')}行きたい場所を計画</button></span></div></section><aside class="sidebar"><section class="mission"><div class="eyebrow">きょうの探究ミッション</div><h2>${esc(lesson.title)}</h2><p>${esc(m.prompt)}</p><div class="progress-row"><span>必須チェックポイント</span><b>${cp} / ${m.checkpoints.length}</b></div><div class="progress"><span style="width:${m.checkpoints.length?cp/m.checkpoints.length*100:100}%"></span></div></section><section class="side-card"><div class="side-title"><h3>${icon('flag')}旅の道しるべ</h3><small>順番は自分たちで</small></div><ol class="timeline">${[m.start,...m.checkpoints.filter(id=>id!==m.start&&id!==m.goal),m.goal].map((id,i,arr)=>`<li><div class="step ${state.visits[id]?'done':i===arr.length-1?'goal':''}">${state.visits[id]?icon('check'):i===0?'S':i===arr.length-1?'G':i}</div><button class="place-link" data-action="spot" data-id="${id}"><b>${esc(place(id).name)}</b><small>${i===0?'出発地点':i===arr.length-1?'ゴール':'必須チェックポイント'}${state.visits[id]?' · 見学ずみ':''}</small></button></li>`).join('')}</ol>${button('planner',icon('plus')+'寄り道を考える','small subtle','style="margin-top:13px;padding-left:0"')}</section><section class="side-card"><div class="side-title"><h3>${icon('clock')}わたしたちの計算</h3>${button('totals',icon('edit'),'small subtle','aria-label="時刻と交通費を入力"')}</div><div class="stats"><div class="stat"><small>自分で決めた予定時刻</small><strong>${esc(state.time)}</strong></div><div class="stat"><small>ゴールの集合時刻</small><strong>${esc(m.endTime)}</strong></div><div class="stat"><small>自分で合計した交通費</small><strong>${state.totalFare===''?'—':esc(state.totalFare)}<em>円</em></strong></div><div class="stat"><small>見学した場所</small><strong>${vis}<em>か所</em></strong></div></div><p class="notice">時間も交通費も、自動では計算しません。調べたことをもとに、班で考えて入力しよう。</p><div class="next-steps">${button('collection','おみやげ '+Object.keys(state.items).length+'/'+lesson.places.length,'small')}${button('schedule','班の予定表','small')}${lesson.mission.allowanceMode?button('money','おこづかいノート','small'):''}</div></section></aside></main>`:tab==='discover'?discoverHTML():tab==='schedule'?scheduleHTML():tab==='fieldbook'?fieldbookHTML():journalHTML()}<footer class="footer"><span>まなびたね · 鎌倉たびクエスト / 探究する修学旅行</span><span>この端末に記録を保存 · <button data-action="sources">資料・出典</button> · <button data-action="help">使い方</button></span></footer></div>`;
if(tab==='explore')drawMap();
}
function canTrain(id){return lesson.edges.some(e=>e.mode==='train'&&(e.a===id||e.b===id));}
function poly(ids){return ids.map(id=>{const p=place(id),v=project(p.lat,p.lng);return `${v.x},${v.y}`;}).join(' ');}
const labelOffset={hachiman:[29,10,'start'],komachi:[30,-3,'start'],kamakura:[17,23,'start'],kencho:[22,-20,'start'],kita:[-15,-15,'end'],meigetsu:[20,-8,'start'],hokoku:[0,-34,'middle'],yuiga:[0,37,'middle'],daibutsu:[0,-36,'middle'],hasedera:[-22,-5,'end'],hase:[20,22,'start'],gokuraku:[-8,-20,'end'],inamura:[0,30,'middle'],shichiri:[0,-23,'middle'],kokomae:[0,32,'middle'],koshigoe:[15,-23,'start'],enoshima:[0,-34,'middle'],enosui:[12,43,'start'],island:[35,4,'start'],zeniarai:[-36,15,'end'],genjiyama:[18,58,'start'],kewaizaka:[-18,-64,'end'],'daibutsu-pass':[-28,-20,'end']};
function drawMap(){
const svg=$('#world-map');if(!svg)return;
let land='';
const coastPoints=[[139.475,35.309],[139.483,35.3088],[139.49,35.3093],[139.499,35.3053],[139.511,35.3052],[139.5215,35.3016],[139.5275,35.3025],[139.533,35.3065],[139.539,35.3073],[139.546,35.3055],[139.5525,35.3015],[139.561,35.3004],[139.565,35.2985],[139.575,35.2994]].map(([lng,lat])=>project(lat,lng));
const coast=coastPoints.map(v=>`${v.x},${v.y}`).join(' ');const islandP=project(35.3006,139.4815);
if(mapMode==='illustrated'){
land=`<defs><pattern id="paper" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="7" cy="10" r=".6" fill="#bcc69b" opacity=".35"/><circle cx="25" cy="26" r=".6" fill="#bcc69b" opacity=".3"/></pattern><pattern id="waves" width="72" height="40" patternUnits="userSpaceOnUse"><path d="M4 21q10 6 20 0m24 16q10 6 20 0" fill="none" stroke="#c1ddd5" stroke-width="1.3" opacity=".65"/></pattern><symbol id="tree" viewBox="0 0 24 34"><path d="m12 1 10 16h-5l7 11H0l7-11H2Z" fill="#a5bb89"/><path d="M12 16v18" stroke="#82976c" stroke-width="1.3"/></symbol></defs><rect width="1200" height="730" fill="#98c6c6"/><rect width="1200" height="730" fill="url(#waves)"/><polygon points="0,0 1200,0 ${coastPoints.slice().reverse().map(v=>`${v.x},${v.y}`).join(' ')}" fill="#eaf0da"/><polygon points="0,0 1200,0 ${coastPoints.slice().reverse().map(v=>`${v.x},${v.y}`).join(' ')}" fill="url(#paper)"/><polyline points="${coast}" fill="none" stroke="#f5e6bb" stroke-width="13" stroke-linejoin="round"/><path d="M225 96q124-102 252 6t240-14q110-87 201 23t282 12V0H220Z" fill="#ccdbb5"/><path d="M320 165q102-110 243-22t200-45q71-50 110 22t94 27q39-11 53 65t180 99V0H340Z" fill="#dae5c5"/><path d="M390 313q46-128 110-62t96-4q32-42 62 8t66 22q65-49 100-9" fill="none" stroke="#cfddb9" stroke-width="60" stroke-linecap="round"/><ellipse cx="${islandP.x}" cy="${islandP.y}" rx="36" ry="40" fill="#dfe6c5" stroke="#f2e2b4" stroke-width="7"/>`;
for(let i=0;i<58;i++){const x=270+((i*137)%800),y=58+((i*79)%190);land+=`<use href="#tree" x="${x}" y="${y}" width="18" height="28" opacity="${.45+(i%4)*.13}"/>`;}
land+=`<text x="485" y="110" fill="#8ca277" font-size="17" letter-spacing="7" font-family="serif">うみと やまに かこまれた、ぶしの みやこ</text><text x="780" y="656" fill="#4f8f96" opacity=".65" font-family="serif" font-size="27" letter-spacing="12">さ が み わ ん</text><g transform="translate(425,620)" opacity=".75"><path d="M0 12h28l-7 8H6Z" fill="#fff9df"/><path d="M13-20v30H0Z" fill="#f5f3e3"/><path d="M16-11v22h12Z" fill="#e2eddf"/></g><path d="M475 610q4-5 8 0 4-5 8 0M530 644q4-5 8 0 4-5 8 0" stroke="#689da0" fill="none" stroke-width="1.5"/>`;
}else{
land='<rect width="1200" height="730" fill="#e6ebdf"/>';
if(location.protocol==='file:'){land+='<text x="600" y="250" text-anchor="middle" font-size="20" fill="#526b52">じつちずは GitHub Pages などの HTTPS サイトで つかえます</text>';}
else{const z=14,n=2**z,tx=lng=>(lng+180)/360*n,ty=lat=>(1-KQ.merc(lat)/Math.PI)/2*n;for(let x=Math.floor(tx(KQ.bounds.west));x<=Math.floor(tx(KQ.bounds.east));x++)for(let y=Math.floor(ty(KQ.bounds.north));y<=Math.floor(ty(KQ.bounds.south));y++){const lng=x/n*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;const lng2=(x+1)/n*360-180,lat2=Math.atan(Math.sinh(Math.PI*(1-2*(y+1)/n)))*180/Math.PI;const a=project(lat,lng),b=project(lat2,lng2);land+=`<image class="osm-tile" x="${a.x}" y="${a.y}" width="${b.x-a.x+.3}" height="${b.y-a.y+.3}" href="https://cyberjapandata.gsi.go.jp/xyz/std/${z}/${x}/${y}.png"/>`;}}
}
const walks=lesson.edges.filter(e=>e.mode==='walk').map(e=>`<polyline class="path-walk-edge ${e.terrain==='hike'?'hike':''}" points="${poly([e.a,e.b])}"/><polyline class="path-walk ${e.terrain==='hike'?'hike':''}" points="${poly([e.a,e.b])}"/>`).join('');
const trains=lesson.edges.filter(e=>e.mode==='train').map(e=>`<polyline class="path-rail" points="${poly([e.a,e.b])}"/><polyline class="path-rail-ties" points="${poly([e.a,e.b])}"/>`).join('');
let markers=lesson.places.map(p=>{
 const v=project(p.lat,p.lng),[dx,dy,anchor]=labelOffset[p.id]||[0,-32,'middle'];
 const required=lesson.mission.checkpoints.includes(p.id),done=!!state.visits[p.id],station=p.category==='station',compact=['zeniarai','genjiyama','kewaizaka','daibutsu-pass'].includes(p.id);
 const name=p.mapName||p.name,phonetic=KR.reading(name),fontSize=station?12:15,labelWidth=Math.max(name.length*fontSize,phonetic.length*(station?7:8.2)),lx=anchor==='middle'?dx-labelWidth/2:anchor==='end'?dx-labelWidth:dx;
 const minX=Math.min(-25,lx),maxX=Math.max(25,lx+labelWidth),minY=Math.min(-25,dy-30),maxY=Math.max(25,dy+6),radius=station?8:compact?12:18;
 return `<g class="map-point" transform="translate(${v.x} ${v.y})" tabindex="0" role="button" data-action="spot" data-id="${p.id}" aria-label="${esc(p.name)}${required?'、必須チェックポイント':''}${done?'、見学ずみ':''}"><title>${esc(p.name)}</title><rect x="${minX}" y="${minY}" width="${maxX-minX}" height="${maxY-minY}" fill="transparent"/><circle r="${station?17:24}" fill="transparent"/>${required?'<circle class="checkpoint-ring" r="25"/>':''}<circle class="marker-circle" r="${radius}"/>${station?'<rect x="-3" y="-4" width="6" height="7" rx="1.5" fill="#56745b"/>':`<g transform="translate(${-radius-1},${-radius-4}) scale(${(radius*2+2)/200})">${art(p)}</g>`}${done?'<circle cx="14" cy="-16" r="7" fill="#356447"/><path d="m10-16 3 3 6-7" fill="none" stroke="white" stroke-width="1.5"/>':''}<text class="point-reading ${station?'station-reading':''}" x="${dx}" y="${dy-16}" text-anchor="${anchor}" aria-hidden="true">${esc(phonetic)}</text><text class="point-label ${station?'station-label':''}" x="${dx}" y="${dy}" text-anchor="${anchor}">${esc(name)}</text>${p.id===lesson.mission.goal?'<text x="0" y="-45" text-anchor="middle" fill="#a16c29" font-size="11" font-weight="800">GOAL</text>':''}</g>`;
}).join('');
const v=project(place(state.position).lat,place(state.position).lng);
svg.innerHTML=land+`<g opacity="${mapMode==='real'?.58:1}">${walks}${trains}</g>`+(currentRoute?`<polyline class="route-highlight" points="${poly(currentRoute)}"/>`:'')+markers+`<g id="player" transform="translate(${v.x} ${v.y})" aria-label="探検キャラクター">${avatarMarkup(busy&&currentRoute?.mode==='train')}</g>`;
svg.querySelectorAll('.osm-tile').forEach(img=>img.addEventListener('error',()=>{if(!tileFailed){tileFailed=true;const d=document.createElement('div');d.className='tile-failed';d.textContent='実地図を読み込めませんでした。通信を確かめるか、「たびマップ」で続けてください。';$('#map-stage').append(d);}}, {once:true}));updateView();
}
function updateView(){const svg=$('#world-map');if(!svg)return;const w=1200/zoom,h=730/zoom;center.x=Math.max(w/2,Math.min(1200-w/2,center.x));center.y=Math.max(h/2,Math.min(730-h/2,center.y));svg.setAttribute('viewBox',`${center.x-w/2} ${center.y-h/2} ${w} ${h}`);}
function filteredSpots(){return KQInquiry.search(lesson.places,filter,query,s=>KR.reading(s));}
function discoverHTML(){
 const spots=filteredSpots(),missions=KQInquiry.available(lesson);
 const selected=missions.find(m=>m.id===activeMission);
 return `<main class="section-panel discover-rebuild"><div class="section-heading"><div><div class="eyebrow">KAMAKURA FIELD GUIDE</div><h2>鎌倉の発見ずかん</h2><p>場所を知る。比べて考える。自分の問いを見つけよう。</p></div><span class="tag">${lesson.places.length}か所の発見</span></div>
 <div class="discover-choice no-print" aria-label="学び方を選ぶ">
 <button type="button" class="discover-mode ${discoverMode==='places'?'selected':''}" data-action="discoverMode" data-mode="places" aria-pressed="${discoverMode==='places'}"><span class="mode-index">01</span><span><b>場所から探す</b><small>見学場所を選んで調べる</small></span></button>
 ${missions.length?`<button type="button" class="discover-mode ${discoverMode==='missions'?'selected':''}" data-action="discoverMode" data-mode="missions" aria-pressed="${discoverMode==='missions'}"><span class="mode-index">02</span><span><b>テーマで探究</b><small>${missions.length}つのテーマから考える</small></span></button>`:''}
 <button type="button" class="discover-mode ${discoverMode==='history'?'selected':''}" data-action="discoverMode" data-mode="history" aria-pressed="${discoverMode==='history'}"><span class="mode-index">03</span><span><b>鎌倉タイムトラベル</b><small>昔と今を比べて学ぶ</small></span></button>
 <button type="button" class="discover-mode ${discoverMode==='observations'?'selected':''}" data-action="discoverMode" data-mode="observations" aria-pressed="${discoverMode==='observations'}"><span class="mode-index">04</span><span><b>観察ミッション</b><small>旅で確かめる・記録する</small></span></button>
 <button type="button" class="discover-mode ${discoverMode==='compare'?'selected':''}" data-action="discoverMode" data-mode="compare" aria-pressed="${discoverMode==='compare'}"><span class="mode-index">05</span><span><b>くらべる探究</b><small>二つの場所を見比べる</small></span></button>
 </div>
 ${discoverMode==='compare'?compareHTML():discoverMode==='observations'?observationHTML():discoverMode==='history'?historyHTML():discoverMode==='missions'&&missions.length?selected?inquiryDetail(selected):inquiryCards(missions):`<div class="search-row"><input id="spot-search" type="text" placeholder="場所・気になる言葉でさがす" aria-label="場所を検索" value="${esc(query)}">${[['all','すべて'],...Object.entries(cat)].map(([v,label])=>`<button class="filter-btn ${filter===v?'active':''}" aria-pressed="${filter===v}" data-action="filter" data-value="${v}">${label}</button>`).join('')}</div><p id="spot-count" class="discover-count" role="status">${spots.length}か所</p><div id="spot-grid" class="spot-grid">${spotCards(spots)}</div>`}
 </main>`;
}
function spotCards(spots){
 return spots.map(raw=>{const p=visualPlace(raw);return `<button class="spot-card place-card" data-action="spot" data-id="${p.id}"><div class="spot-art ${p.category}">${p.photos.length?`<img src="${p.photos[0]}" alt="${esc(KQMedia.getMeta(p,0).caption||p.name+"の画像")}" loading="lazy" decoding="async"><span class="art-kind">${esc(KQMedia.kinds[KQMedia.getMeta(p,0).kind])}</span>`:`${artSpot(p)||artSvg(p)+'<span class="art-kind">イメージ図</span>'}`}${state.visits[p.id]?'<span class="tag" style="position:absolute;right:9px;top:9px">見学ずみ</span>':''}</div><div class="spot-text"><small>${cat[p.category]}${lesson.mission.checkpoints.includes(p.id)?' · 必須ポイント':''}</small><h3>${esc(p.name)}</h3><p>${esc(p.headline||'この場所を調べよう')}</p><div class="spot-observation"><b>見るポイント</b><span>${esc(KQInquiry.observation(p))}</span></div></div></button>`;}).join('')||'<p class="empty">見つからなかったよ。別の言葉で探してみよう。</p>';
}
function inquiryCards(missions){
 return `<div class="inquiry-intro"><h3>どのテーマを調べたい？</h3><p>場所を比べると、一つの場所だけでは見つからない問いが生まれるよ。</p></div><div class="inquiry-grid">${missions.map((m,i)=>{
 const progress=KQInquiry.progress(state.inquiryNotes?.[m.id]);
 return `<button type="button" class="inquiry-card inquiry-${m.color}" data-action="inquiryOpen" data-id="${m.id}">${artImage(KQArt.forTheme(artPack,m.id),"journey-theme","導入イメージ・AI生成")}<span class="inquiry-card-top"><span class="inquiry-number">${String(i+1).padStart(2,'0')}</span><span>${esc(m.subtitle)}</span></span><h3>${esc(m.title)}</h3><p>${esc(m.question)}</p><div class="inquiry-card-bottom"><span>${m.places.length}か所を比べる</span><span>${progress.done}/${progress.total} 記録</span></div></button>`;
 }).join('')}</div><p class="helper">順番は自由。すべてのテーマを終える必要はありません。</p>`;
}
function inquiryDetail(m){
 const record=state.inquiryNotes?.[m.id]||{},progress=KQInquiry.progress(record);
 return `<div class="inquiry-detail inquiry-${m.color}"><div class="field-actions no-print">${button('inquiryBack','テーマ一覧へ戻る','small')}${button('inquiryUse','この問いを探究手帳に追加','small primary','data-id="'+m.id+'"')}</div><div class="inquiry-hero">${artImage(KQArt.forTheme(artPack,m.id),"journey-section","導入イメージ・AI生成")}<span class="eyebrow">${esc(m.subtitle)}</span><h3>${esc(m.title)}</h3><p>${esc(m.question)}</p></div>
 <h3 class="inquiry-heading">比べる場所</h3><div class="compare-grid">${m.places.map(id=>{
 const p=visualPlace(place(id));return `<article class="compare-place"><div class="compare-media ${p.category}">${p.photos.length?`<img loading="lazy" decoding="async" src="${p.photos[0]}" alt="${esc(KQMedia.getMeta(p,0).caption||p.name+"の画像")}"><span class="art-kind">${esc(KQMedia.kinds[KQMedia.getMeta(p,0).kind])}</span>`:`${artSpot(p)||'<span class="compare-kind">'+esc(cat[p.category])+'</span>'}`}</div><div class="compare-copy"><h4>${esc(p.name)}</h4><p>${esc(KQInquiry.observation(p))}</p><div class="field-actions">${button('spot','場所をくわしく見る','small','data-id="'+id+'"')}<a class="btn small" href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">参考資料</a></div></div></article>`;
 }).join('')}</div>
 <h3 class="inquiry-heading">調べるヒント</h3><ol class="inquiry-hints">${m.hints.map(h=>`<li>${esc(h)}</li>`).join('')}</ol>
 <div class="inquiry-note"><div class="section-heading"><div><h3>自分の考えを記録</h3><p>資料で確かめたことと、自分の考えを分けて書こう。</p></div><b id="inquiry-progress" role="status">${progress.done}/${progress.total} 記録</b></div>
 ${KQInquiry.fields.map(f=>`<div class="inquiry-field"><label for="inquiry-${f.id}">${esc(f.label)}</label><textarea id="inquiry-${f.id}" data-inquiry="${m.id}" data-field="${f.id}" maxlength="${KQInquiry.limit}" rows="3" placeholder="${esc(f.placeholder)}">${esc(record[f.id]||'')}</textarea></div>`).join('')}
 <p class="helper">記録はこの端末と旅の記録JSONに保存されます。個人情報は書かないでね。</p></div>
 <div class="field-actions no-print">${button('journalExport','記録を書き出す','small')}${button('tab','班の予定表へ','small','data-tab="schedule"')}</div></div>`;
}
function historySources(ids){
 return '<div class="history-sources">'+ids.map(id=>{const s=KQHistory.sources[id];return '<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>';}).join(' · ')+'</div>';
}
function historyPlaces(ids){
 return ids.filter(id=>place(id)).map(id=>button('spot',esc(place(id).name)+'を調べる','small','data-id="'+id+'"')).join('');
}
function historyHeight(){
 return `<section class="history-scale"><h4>大仏の大きさを比べよう</h4><p>像の高さは約11.3m（台座を含まない）。身長1.4mの人を例にして同じ縮尺で比べています。</p><div class="height-bars" role="img" aria-label="大仏約11.3メートル、人の身長の例1.4メートル。同じ縮尺の比較。">${KQHistory.heightRows().map(row=>`<div class="height-row"><div><b>${row.id==='buddha'?'大仏の像':'人の身長の例'}</b><span>${row.metres} m</span></div><div class="height-track"><span class="height-fill ${row.id}" style="width:${row.percent}%"></span></div></div>`).join('')}</div><p class="helper">長さを比べるための模式図。外見を再現した絵ではありません。</p></section>`;
}
function historyChallenge(){
 const get=id=>KQHistory.events.find(e=>e.id===id),result=historyChecked?KQHistory.checkOrder(historyOrder):'';
 return `<section class="history-game no-print"><div class="eyebrow">TIME CHALLENGE</div><h3>時代の順番チャレンジ</h3><p>古い出来事から順番にタップしよう。いつでもやり直せるよ。</p><div class="history-picks">${historyOrder.length?historyOrder.map((id,i)=>`<div class="history-pick"><b>${i+1}</b><span>${esc(get(id).title)}</span></div>`).join(''):'<p>まだ選んでいないよ。</p>'}</div><div class="history-options">${['h1333','h1902','h1192','h1252'].map(id=>button('historyPick',esc(get(id).title),'','data-id="'+id+'" '+(historyOrder.includes(id)?'disabled':''))).join('')}</div><div class="field-actions">${button('historyUndo','一つ戻す','small',historyOrder.length?'':'disabled')}${button('historyReset','最初から','small')}${button('historyHint','ヒント','small')}${button('historyCheck','順番を確かめる','primary',historyOrder.length===4?'':'disabled')}</div>${historyHint?'<p class="history-feedback">ヒント：年表で頼朝の政治、大仏づくり、幕府の終わり、鉄道の開通の年を比べよう。</p>':''}<p id="history-feedback" tabindex="-1" class="history-feedback" role="status">${result==='correct'?'正しい順番だね。出来事の間にどんな変化があったか考えよう。':result==='retry'?'もう一度、年表の年代を比べてみよう。何度でもやり直せるよ。':''}</p></section>`;
}
function historyHTML(){
 return `<div class="history-page"><section class="history-hero">${artImage(KQArt.find(artPack,"history")||KQArt.find(artPack,"samurai"),"journey-section","歴史学習のイメージ画・AI生成")}<div class="eyebrow">KAMAKURA TIME TRAVEL</div><h3>今の鎌倉から、昔の鎌倉へ。</h3><p>建物・道・文化は、長い時間をかけて変わりながら受け継がれてきた。今の景色から昔のまちを想像しよう。</p><div class="history-options no-print"><a class="btn" href="#history-timeline">年表を見る</a><a class="btn" href="#history-compare">昔と今を比べる</a><a class="btn" href="#history-challenge">順番チャレンジ</a></div></section>
 <section id="history-timeline" class="history-section"><h3>鎌倉の歴史をたどる</h3><p class="history-note">1192年は頼朝が征夷大将軍になった年。幕府の成立は何を基準にするかで説明が異なります。年表の間隔は実際の年数に比例しません。</p><ol class="history-timeline">${KQHistory.events.map(e=>`<li class="history-event"><div class="history-year"><b>${e.year}</b><small>年</small></div><article><h4>${esc(e.title)}</h4><p>${esc(e.body)}</p>${historySources(e.sources)}<div class="field-actions no-print">${historyPlaces(e.places)}</div></article></li>`).join('')}</ol></section>
 <section id="history-compare" class="history-section"><h3>昔と今のくらべっこ</h3><p>資料からわかることと、自分の予想を分けて考えよう。</p><div class="history-comparisons">${KQHistory.comparisons.map(c=>`<article class="history-comparison"><h4>${esc(c.title)}</h4><div class="history-pair"><div><b>昔・資料から</b><p>${esc(c.then)}</p></div><div><b>今・資料から</b><p>${esc(c.now)}</p></div></div><div class="observe-callout"><b>観察のポイント</b><p>${esc(c.observe)}</p></div>${historyVisuals(c)}${c.id==='buddha'?historyHeight():''}<p class="history-question">${esc(c.question)}</p>${historySources(c.sources)}<div class="field-actions no-print">${historyPlaces(c.places)}${button('historyUse','問いを探究手帳に追加','small primary','data-id="'+c.id+'"')}</div></article>`).join('')}</div></section>
 <div id="history-challenge">${historyChallenge()}</div><p class="helper">資料確認日：2026-12-07。資料の画像は転載していません。現地の見学は先生の指示と最新の案内を優先しよう。</p></div>`;
}
function handleHistoryAction(action,b){
 const refresh=selector=>{render();document.querySelector(selector)?.focus();};
 if(action==='historyPick'){const id=b.dataset.id;if(KQHistory.challenge.includes(id)&&!historyOrder.includes(id)&&historyOrder.length<4)historyOrder.push(id);historyChecked=false;refresh('.history-options button:not(:disabled), [data-action="historyCheck"]:not(:disabled)');return true;}
 if(action==='historyUndo'){historyOrder.pop();historyChecked=false;refresh('[data-action="historyUndo"]:not(:disabled), [data-action="historyReset"]');return true;}
 if(action==='historyReset'){historyOrder=[];historyChecked=false;historyHint=false;refresh('.history-options button:not(:disabled)');return true;}
 if(action==='historyHint'){historyHint=!historyHint;refresh('[data-action="historyHint"]');return true;}
 if(action==='historyCheck'){if(historyOrder.length===4){historyChecked=true;refresh('#history-feedback');}return true;}
 if(action==='historyUse'){
  const c=KQHistory.comparisons.find(x=>x.id===b.dataset.id);if(!c)return true;
  const old=state.fieldbook?.question||'';
  if(!old.split('\n').includes(c.question)){const next=old.trim()?old+'\n'+c.question:c.question;if(next.length>KQFieldbook.limit){toast('探究手帳の問いが文字数の上限に近いため、追加できません。');return true;}state.fieldbook??={};state.fieldbook.question=next;persist();}
  tab='fieldbook';render();$('#field-question')?.focus();toast('探究手帳に問いを追加しました。');return true;
 }
 return false;
}

let compareIds=[];
function comparePlaceCard(raw){
 const p=visualPlace(raw),notes=state.observationBook?.notes?.[p.id]||{};
 const media=p.photos.length?`<img src="${p.photos[0]}" loading="lazy" decoding="async" alt="${esc(KQMedia.getMeta(p,0).caption||p.name+'の画像')}"><span class="art-kind">${esc(KQMedia.kinds[KQMedia.getMeta(p,0).kind])}</span>`:(artSpot(p)||`<span class="compare-kind">${esc(cat[p.category])}</span>`);
 return `<article class="lab-place"><div class="compare-media lab-media">${media}</div><div class="lab-place-body"><small>${esc(cat[p.category])}</small><h4>${esc(p.name)}</h4><p>${esc(p.headline||'場所を調べよう')}</p><b>見るポイント</b><p>${esc(KQObservation.forPlace(p)[0])}</p><div class="lab-evidence"><b>自分の観察メモ</b><p class="lab-note">${esc(notes.fact||'まだ記録していません。資料や現地で確かめよう。')}</p>${notes.thinking?`<b>そこから考えたこと</b><p class="lab-note">${esc(notes.thinking)}</p>`:''}</div><div class="field-actions no-print">${button('spot','場所のくわしい説明','small','data-id="'+esc(p.id)+'"')}${p.source?`<a class="btn small" href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">参考資料</a>`:''}${button('observationOpen','観察カードに書く','small','data-id="'+esc(p.id)+'"')}</div></div></article>`;
}
function compareHTML(){
 compareIds=KQCompare.normalize(lesson,compareIds);
 const picks=compareIds.map(place),presets=KQCompare.available(lesson),key=KQCompare.key(compareIds),notes=KQCompare.record(state.comparisonBook,compareIds),progress=KQCompare.progress(notes);
 return `<div id="compare-lab" class="lab-compare"><section class="inquiry-hero lab-intro">${artImage(KQArt.find(artPack,'history'),'journey-section no-print','探究のイメージ画・AI生成')}<span class="eyebrow">KAMAKURA COMPARE LAB</span><h3>くらべる探究ラボ</h3><p>二つの場所を並べ、同じところ・違うところを自分で見つけよう。資料で確かめたことと予想を分けてね。</p><p class="helper">イメージ画は史実や実際の形を表す資料ではありません。現地では先生の指示と安全を優先してください。</p></section>
 <section class="no-print lab-picker"><h3>おすすめの組み合わせ</h3><div class="lab-presets">${presets.map(p=>`<button type="button" class="lab-preset" data-action="comparePreset" data-a="${esc(p.ids[0])}" data-b="${esc(p.ids[1])}" aria-pressed="${key===KQCompare.key(p.ids)}">${artImage(KQArt.find(artPack,p.art),'lab-preset-art','導入イメージ・AI生成')}<span><b>${esc(p.title)}</b><small>${esc(p.ids.map(id=>place(id).name).join(' × '))}</small></span></button>`).join('')||'<p>下から二つの場所を選べます。</p>'}</div><div class="section-heading"><div><h3>自分で二つの場所を選ぶ</h3><p>選んだ場所をもう一度押すと外せるよ。二つ選んだ後は右の場所を入れ替えます。</p></div><b role="status">${picks.length}/2</b></div><div class="lab-selection">${lesson.places.map(p=>`<button type="button" class="observation-option lab-option" data-action="compareSelect" data-id="${esc(p.id)}" aria-pressed="${compareIds.includes(p.id)}"><span class="observation-check" aria-hidden="true">${compareIds.includes(p.id)?compareIds.indexOf(p.id)+1:'＋'}</span><span><b>${esc(p.name)}</b><small>${esc(cat[p.category])}</small></span></button>`).join('')}</div><div class="field-actions">${button('compareClear','選択を外す','small',picks.length?'':'disabled')}</div></section>
 ${key?`<section id="lab-work" aria-label="二つの場所を比較する"><h3 tabindex="-1" id="lab-work-title">${esc(picks[0].name)} × ${esc(picks[1].name)}</h3><p class="lab-prompt">${esc(KQCompare.question(compareIds))}</p><div class="lab-pair">${picks.map(comparePlaceCard).join('')}</div><section class="inquiry-note lab-record"><div class="section-heading"><div><h3>くらべてわかったこと</h3><p>あとから同じ二つの場所を選ぶと記録を見直せるよ。</p></div><b id="lab-progress" role="status">${progress}/4 記録</b></div>${KQCompare.fields.map(f=>`<div class="inquiry-field"><label for="lab-${f.id}">${esc(f.label)}</label><p>${esc(f.prompt)}</p><textarea class="no-print" id="lab-${f.id}" data-compare-field="${f.id}" maxlength="${KQCompare.limit}" rows="3">${esc(notes[f.id]||'')}</textarea><p class="print-only lab-note" id="lab-print-${f.id}">${esc(notes[f.id]||'')}</p></div>`).join('')}<div class="field-actions no-print">${button('comparePrint','比較シートを印刷・PDF','primary')}${button('journalExport','記録を書き出す','small')}${button('tab','旅のノートを見る','small','data-tab="journal"')}</div><p class="helper no-print">個人情報は書かないでね。記録はこの端末と旅の記録JSONに保存されます。</p></section></section>`:'<p class="empty">おすすめを押すか、自分で二つの場所を選んでね。</p>'}</div>`;
}
function comparisonJournal(){
 const entries=Object.entries(state.comparisonBook||{}).filter(([key,n])=>KQCompare.normalize(lesson,key.split('|')).length===2&&KQCompare.progress(n));
 if(!entries.length)return '';
 return `<section class="observation-journal"><h3>くらべる探究の記録</h3>${entries.map(([k,n])=>{const ids=k.split('|');return `<article class="journal-entry"><h4>${esc(ids.map(id=>place(id).name).join(' × '))}</h4>${KQCompare.fields.filter(f=>n[f.id]?.trim()).map(f=>`<p><b>${esc(f.label)}</b></p><p class="inquiry-journal-answer">${esc(n[f.id])}</p>`).join('')}${button('comparePreset','比較シートを開く','small no-print','data-a="'+esc(ids[0])+'" data-b="'+esc(ids[1])+'"')}</article>`;}).join('')}</section>`;
}
function handleComparisonAction(action,b){
 if(!['compareOpen','comparePreset','compareSelect','compareClear','comparePrint'].includes(action))return false;
 if(action==='comparePrint'){if(KQCompare.key(KQCompare.normalize(lesson,compareIds))){render();window.print();}return true;}
 if(action==='compareOpen'){const id=b.dataset.id;if(id&&place(id)){const p=KQCompare.available(lesson).find(p=>p.ids.includes(id));compareIds=p?[id,...p.ids.filter(x=>x!==id)]:[id];}}
 if(action==='comparePreset'){compareIds=KQCompare.normalize(lesson,[b.dataset.a,b.dataset.b]);}
 if(action==='compareSelect'){compareIds=KQCompare.select(lesson,compareIds,b.dataset.id);}
 if(action==='compareClear')compareIds=[];
 closeModal();tab='discover';discoverMode='compare';activeMission=null;render();
 if(action==='compareSelect'){Array.from(document.querySelectorAll('.lab-option')).find(el=>el.dataset.id===b.dataset.id)?.focus();}
 else if(compareIds.length===2){$('#lab-work-title')?.focus();}
 else document.querySelector('.discover-mode.selected')?.focus();
 return true;
}
function handleComparisonInput(e){
 const el=e.target,field=el.dataset.compareField,k=KQCompare.key(KQCompare.normalize(lesson,compareIds));
 if(!field||!k||!KQCompare.fields.some(f=>f.id===field))return false;
 const book=state.comparisonBook||{};
 if(!Object.prototype.hasOwnProperty.call(book,k)&&Object.keys(book).length>=KQCompare.maxPairs){el.value='';toast('比較記録は60組までです。これまでの記録を書き出しておこう。');return true;}
 state.comparisonBook??={};state.comparisonBook[k]??={};state.comparisonBook[k][field]=el.value.slice(0,KQCompare.limit);
 const out=$('#lab-print-'+field);if(out)out.textContent=state.comparisonBook[k][field];
 const status=$('#lab-progress');if(status)status.textContent=KQCompare.progress(state.comparisonBook[k])+'/4 記録';
 persist();return true;
}

function observationBook(){return state.observationBook||(state.observationBook=KQObservation.empty());}
function observationHTML(){
 const book=observationBook(),selected=book.selected.map(place).filter(Boolean);
 const completed=selected.filter(p=>KQObservation.progress(book.notes[p.id])>0).length;
 return `<div id="observations" class="observation-page"><section class="observation-hero">${artImage(KQArt.find(artPack,"observation"),"journey-section no-print","観察のイメージ画・AI生成")}<div class="eyebrow">KAMAKURA FIELD MISSIONS</div><h3>見つけよう、わたしだけの発見。</h3><p>見学の予定に合わせてカードを選ぼう。資料で調べたことや旅で見たことを、事実と考えに分けて記録するよ。</p><p class="observation-warning">現地では先生の指示を優先し、安全な場所で紙のカードなどに記録しよう。歩きながら画面を見たり、危険な場所へ行ったりしない。ここでの記録は実際の訪問を証明するものではないよ。</p><div class="field-actions no-print">${button('observationPlan','見学プランの場所を追加','primary')}${button('compareOpen','二つの場所をくらべる','small')}${button('observationPrint','選んだカードを印刷・PDF','small',selected.length?'':'disabled')}${button('journalExport','記録を書き出す','small')}</div></section>
 ${selected.length?`<nav class="observation-jumps no-print" aria-label="選んだ観察カード"><h4>選んだカードに書く（${selected.length}か所）</h4><div>${selected.map(p=>button('observationJump',esc(p.name),'small','data-id="'+esc(p.id)+'"')).join('')}</div></nav>`:''}
 <section class="observation-select no-print" id="observation-picker-area"><div class="section-heading"><div><h3>観察したい場所を選ぼう</h3><p>選択を外しても、書いた記録は残るよ。</p></div><b>${selected.length} か所を選択</b></div><div class="observation-picker">${lesson.places.map(p=>{const on=book.selected.includes(p.id);return `<button type="button" class="observation-option" aria-pressed="${on}" data-action="observationToggle" data-id="${esc(p.id)}"><span class="observation-check" aria-hidden="true">${on?'✓':'＋'}</span><span><b>${esc(p.name)}</b><small>${esc(cat[p.category])}${KQObservation.progress(book.notes[p.id])?' · 記録あり':''}</small></span></button>`;}).join('')}</div></section>
 <section class="observation-cards"><div class="section-heading"><div><h3>地点別観察カード</h3><p>すべてを書かなくても大丈夫。自分の問いを大切にしよう。</p></div><b id="observation-progress" class="no-print" role="status">${completed} / ${selected.length} か所に記録</b></div>
 ${selected.length?selected.map(p=>observationCard(p,book.notes[p.id]||{})).join(''):'<p class="empty">上から見学先を選ぶか、見学プランの場所を追加してね。</p>'}</section>
 <div class="field-actions no-print">${button('tab','旅のノートを見る','','data-tab="journal"')}${button('tab','探究手帳へ','','data-tab="fieldbook"')}</div></div>`;
}
function observationCard(p,notes){
 const tips=KQObservation.forPlace(p),progress=KQObservation.progress(notes);
 return `<article class="observation-card" id="observation-card-${esc(p.id)}"><header class="observation-card-head"><div><small>${esc(cat[p.category])}</small><h4>${esc(p.name)}</h4></div><span class="observation-card-count no-print" id="observation-count-${esc(p.id)}">${progress}/3 記録</span></header><p class="print-only observation-card-name">班：${esc(state.team)}　日付：＿＿＿＿＿＿</p>
 <div class="observation-prompts"><div><b>01　見る・調べる</b><p>${esc(tips[0])}</p></div><div><b>02　考える</b><p>${esc(tips[1])}</p></div></div>
 <p class="observation-question"><b>この場所の問い</b>　${esc(p.question)}</p>
 <p class="observation-source"><a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">参考資料を開く</a></p>
 <div class="observation-records">${KQObservation.fields.map(f=>`<div class="observation-field"><label for="observation-${esc(p.id)}-${f.id}">${esc(f.label)}</label><p>${esc(f.prompt)}</p><textarea class="no-print" id="observation-${esc(p.id)}-${f.id}" data-observation="${esc(p.id)}" data-field="${f.id}" maxlength="${KQObservation.limit}" rows="3">${esc(notes[f.id]||'')}</textarea><div class="print-only observation-answer" id="observation-print-${esc(p.id)}-${f.id}">${esc(notes[f.id]||'')}</div></div>`).join('')}</div>
 <p class="helper no-print">個人情報は書かないでね。記録はこの端末と旅の記録JSONに残ります。</p><div class="no-print">${button("observationBack","場所を選ぶところへ戻る","small")}${button("compareOpen","この場所とほかの場所をくらべる","small",'data-id="'+esc(p.id)+'"')}</div></article>`;
}
function observationJournal(){
 const book=state.observationBook;
 if(!book)return '';
 const rows=lesson.places.filter(p=>KQObservation.progress(book.notes[p.id]));
 if(!rows.length)return '';
 return `<section class="observation-journal"><h3>地点別の観察・資料調査の記録</h3><p class="helper">実際の訪問の証明ではなく、自分で書いた学習記録です。</p>${rows.map(p=>`<article class="journal-entry"><h4>${esc(p.name)}</h4>${KQObservation.fields.filter(f=>book.notes[p.id][f.id]?.trim()).map(f=>`<p><b>${esc(f.label)}</b></p><p class="inquiry-journal-answer">${esc(book.notes[p.id][f.id])}</p>`).join('')}</article>`).join('')}</section>`;
}
function handleObservationInput(e){
 const target=e.target,id=target.dataset.observation,key=target.dataset.field;
 if(!id||!place(id)||!KQObservation.fields.some(f=>f.id===key))return false;
 const book=observationBook();book.notes[id]??={};book.notes[id][key]=target.value.slice(0,KQObservation.limit);
 const out=document.getElementById('observation-print-'+id+'-'+key);if(out)out.textContent=book.notes[id][key];
 const count=document.getElementById('observation-count-'+id);if(count)count.textContent=KQObservation.progress(book.notes[id])+'/3 記録';
 const status=$('#observation-progress');if(status)status.textContent=book.selected.filter(x=>KQObservation.progress(book.notes[x])>0).length+' / '+book.selected.length+' か所に記録';
 persist();return true;
}
function handleObservationAction(action,b){
 if(!['observationOpen','observationPlan','observationToggle','observationPrint','observationJump','observationBack'].includes(action))return false;
 const book=observationBook();
 if(action==='observationJump'){
  const id=b.dataset.id,card=book.selected.includes(id)&&document.getElementById('observation-card-'+id);
  if(card){card.scrollIntoView({block:'start'});card.querySelector('textarea')?.focus({preventScroll:true});}return true;
 }
 if(action==='observationBack'){const el=document.getElementById('observation-picker-area');el?.scrollIntoView({block:'start'});el?.querySelector('button')?.focus({preventScroll:true});return true;}
 if(action==='observationOpen'){
  const id=b.dataset.id;if(id&&place(id)){book.selected=KQObservation.selection(lesson,book.selected,[id]);persist();}
  closeModal();tab='discover';discoverMode='observations';render();
  if(id&&place(id)){const el=document.getElementById('observation-card-'+id);el?.scrollIntoView({block:'start'});el?.querySelector('textarea')?.focus({preventScroll:true});}else document.querySelector('.discover-mode.selected')?.focus();
  return true;
 }
 if(action==='observationPlan'){
  book.selected=KQObservation.selection(lesson,book.selected,selectedJourneyPlaces());persist();render();document.querySelector('[data-action="observationPlan"]')?.focus();toast('出発・必須地点・見学プラン・ゴールを追加しました。');return true;
 }
 if(action==='observationToggle'){
  const id=b.dataset.id;if(!place(id))return true;
  book.selected=book.selected.includes(id)?book.selected.filter(x=>x!==id):KQObservation.selection(lesson,book.selected,[id]);
  persist();render();document.querySelectorAll('[data-action="observationToggle"]').forEach(el=>{if(el.dataset.id===id)el.focus();});return true;
 }
 if(action==='observationPrint'&&book.selected.length){render();window.print();}
 return true;
}
function inquiryJournal(){
 const items=KQInquiry.missions.filter(m=>KQInquiry.progress(state.inquiryNotes?.[m.id]).done);
 if(!items.length)return '';
 return `<section class="inquiry-journal"><h3>テーマ探究の記録</h3>${items.map(m=>`<article class="journal-entry"><h3>${esc(m.title)}</h3>${KQInquiry.fields.filter(f=>state.inquiryNotes[m.id][f.id]?.trim()).map(f=>`<p><b>${esc(f.label)}</b></p><p class="inquiry-journal-answer">${esc(state.inquiryNotes[m.id][f.id])}</p>`).join('')}</article>`).join('')}</section>`;
}
function handleInquiryInput(e){
 const target=e.target,id=target.dataset.inquiry,key=target.dataset.field;
 if(!id||!KQInquiry.missions.some(m=>m.id===id)||!KQInquiry.fields.some(f=>f.id===key))return false;
 state.inquiryNotes??={};state.inquiryNotes[id]??={};
 state.inquiryNotes[id][key]=target.value.slice(0,KQInquiry.limit);
 const p=KQInquiry.progress(state.inquiryNotes[id]),status=$('#inquiry-progress');
 if(status)status.textContent=p.done+'/'+p.total+' 記録';
 persist();return true;
}
function handleInquiryAction(action,b){
 if(action==='discoverMode'){
  discoverMode=b.dataset.mode==='compare'?'compare':b.dataset.mode==='observations'?'observations':b.dataset.mode==='history'?'history':b.dataset.mode==='missions'&&KQInquiry.available(lesson).length?'missions':'places';activeMission=null;render();document.querySelector('.discover-mode.selected')?.focus();return true;
 }
 if(action==='inquiryOpen'){
  const m=KQInquiry.available(lesson).find(x=>x.id===b.dataset.id);if(!m)return true;
  discoverMode='missions';activeMission=m.id;render();document.querySelector('[data-action="inquiryBack"]')?.focus();return true;
 }
 if(action==='inquiryBack'){
  const prev=activeMission;activeMission=null;render();document.querySelector('[data-action="inquiryOpen"][data-id="'+prev+'"]')?.focus();return true;
 }
 if(action==='inquiryUse'){
  const m=KQInquiry.available(lesson).find(x=>x.id===b.dataset.id);if(!m)return true;
  const own=state.inquiryNotes?.[m.id]?.question?.trim(),text=own||m.question,old=state.fieldbook?.question||'';
  if(!old.split('\n').includes(text)){
   const next=old.trim()?old+'\n'+text:text;
   if(next.length>KQFieldbook.limit){toast('探究手帳の問いが文字数の上限に近いため、追加できません。');return true;}
   state.fieldbook??={};state.fieldbook.question=next;persist();
  }
  tab='fieldbook';render();$('#field-question')?.focus();toast('探究手帳に問いを追加しました。');return true;
 }
 return false;
}
function journalHTML(){const m=lesson.mission;return `<main class="section-panel" id="journal"><div class="section-heading"><div><h2>${esc(state.team)}の旅のノート</h2><p>教材：${esc(lesson.title)} · 計算や予想は自分たちの記録です。</p></div><div class="modal-actions" style="margin-top:0">${button('journalExport',icon('download')+'記録を書き出す','small')}${button('print',icon('print')+'印刷・PDF','small')}<label class="btn small file-label">記録を読み込む<input type="file" accept=".json,application/json" id="journal-import"></label></div></div>${state.completed?'<div class="celebrate"><div class="big">✧</div><h3>見学ミッション、達成！</h3><p>集合時刻や予算にも合う計画かな？ 調べたことや、考えが変わったことを振り返ってみよう。</p></div>':''}<div class="modal-actions no-print" style="margin:0 0 15px">${button('schedule',icon('clock')+'班の予定表をつくる','small primary')}${button('tab',icon('edit')+'探究手帳','small','data-tab="fieldbook"')}${button('collection','おみやげ図鑑','small')}${lesson.mission.allowanceMode?button('money','お金のノート','small'):''}</div><div class="journal-summary"><span>見学 <b>${Object.keys(state.visits).length}か所</b></span><span>移動の記録 <b>${state.legs.length}件</b></span><span>自分で合計した交通費 <b>${state.totalFare===''?'未計算':esc(state.totalFare)+'円'}</b></span><span>集合時刻 <b>${m.endTime}</b></span>${button('totals','計算を記録する','small subtle')}</div><h3 style="font-size:15px">移動の見通しと、学び直し</h3>${state.legs.length?state.legs.map((l,i)=>{const hints=reviewLeg(l,m.ticketMinutes);return `<article class="journal-entry"><span class="tag">${l.mode==='train'?'江ノ電':'徒歩'}</span> <small>${esc(l.depart)} → ${esc(l.arrive)} / 自分の計算 ${esc(l.duration)}分</small><h3>${esc(place(l.from).name)} → ${esc(place(l.to).name)}</h3>${l.mode==='train'?`<small>切符購入後 ${esc(l.ready)} / 選んだ電車 ${esc(l.board)}発 / 調べた運賃 ${esc(l.fare)}円</small>`:''}<p>${esc(l.evidence)}</p>${hints.length?`<div class="tip">見直すヒント：${hints.map(esc).join(' ／ ')}</div>`:''}${l.revisions.length?`<details><summary style="font-size:11px">前の考えを見る（${l.revisions.length}回見直し）</summary>${l.revisions.map(r=>`<p><small>${esc(r.depart)} → ${esc(r.arrive)} / ${esc(r.duration)}分</small><br>${esc(r.evidence)}</p>`).join('')}</details>`:''}${button('revise',icon('edit')+'調べ直して修正','small no-print','data-index="'+i+'"')}</article>`;}).join(''):'<div class="empty">まだ移動の記録がないよ。地図から行き先を選んでみよう。</div>'}<h3 style="font-size:15px;margin-top:28px">見学と発見のメモ</h3>${Object.entries(state.visits).map(([id,v])=>`<article class="journal-entry"><small>見学を終えた予定時刻 ${esc(v.time)}</small><h3>${esc(place(id).name)}</h3><p>${esc(state.notes[id]||'まだメモがありません。')}</p>${button('spot','メモを開く','small no-print','data-id="'+id+'"')}</article>`).join('')||'<p class="helper">見学を終えた場所がここに並びます。</p>'}${inquiryJournal()}${observationJournal()}${comparisonJournal()}<section class="reflection"><label for="reflection">はじめの予想と、調べてわかったことは、どう変わった？</label><textarea id="reflection" maxlength="10000" placeholder="時間の見積もり、時刻表、歴史の問い、班で相談したこと…">${esc(state.reflection)}</textarea><p class="print-only">${esc(state.reflection)}</p><p class="helper no-print">入力内容はこの端末に保存されます。提出するときは記録を書き出して先生に渡そう。</p></section><div class="no-print">${button('reset','この端末の旅をはじめ直す','small danger')}</div></main>`;}
function openModal(title,body,wide=false){const previous=$('#modal-root dialog');const trigger=previous?lastFocus:document.activeElement;closeModal();lastFocus=trigger;const d=document.createElement('dialog');d.className=wide?'wide':'';d.setAttribute('aria-labelledby','active-modal-title');d.innerHTML=`<div class="modal-head"><h2 id="active-modal-title">${esc(title)}</h2><button class="icon-btn" data-action="close" aria-label="閉じる">${icon('close')}</button></div><div class="modal-body">${body}</div>`;$('#modal-root').append(d);d.addEventListener('close',()=>{d.remove();if(!$('#modal-root dialog')&&trigger?.isConnected)trigger.focus();});d.showModal();return d;}
function closeModal(){const d=$('#modal-root dialog');if(d){d.close();d.remove();}}
function spotModal(id){if(busy)return;const p=place(id);if(!p)return;const here=state.position===id,visited=!!state.visits[id];openModal(p.name,`${galleryHTML(visualPlace(p))}<span class="tag">${cat[p.category]}</span>${lesson.mission.checkpoints.includes(id)?' <span class="tag orange">必須チェックポイント</span>':''}<h3 style="margin-top:9px">${esc(p.headline||p.name)}</h3><p>${esc(p.story)}</p><div class="observe-callout"><b>見るポイント</b><p>${esc(KQInquiry.observation(p))}</p>${button('observationOpen','この場所の観察カードをつくる','small','data-id="'+p.id+'"')}${button('compareOpen','ほかの場所とくらべる','small','data-id="'+esc(p.id)+'"')}</div>${learningOverview(p)}<div class="question"><small>考えてみよう</small><p>${esc(p.question)}</p></div><div class="tip">${esc(p.tip)}</div><p class="source">参考：<a href="${esc(p.source||'https://education.trip-kamakura.com/')}" target="_blank" rel="noopener">公式資料でくわしく調べる ↗</a></p>${here||visited?`<form data-form="visit" data-id="${id}"><label class="form-label" for="spot-note">見つけたこと・まだわからないこと${lesson.mission.requireNote?'（必須）':''}</label><textarea id="spot-note" name="note" maxlength="5000" ${lesson.mission.requireNote?'required':''} placeholder="地図や資料から考えたことを書こう">${esc(state.notes[id]||'')}</textarea>${here?`<label class="form-label" style="margin-top:13px">見学を終える予定時刻（自分たちで計算）<input name="finish" type="time" value="${esc(state.time)}" required></label>`:''}${here?paymentFields(p):''}<div class="modal-actions"><button class="btn primary" type="submit" ${!visited&&!KQ.chapterProgress(lesson,state,id).complete?'disabled aria-disabled="true"':''}>${icon('check')}${visited?'メモを保存する':'見学を終えてスタンプを押す'}</button>${here&&canTrain(id)?button('train',icon('train')+'江ノ電に乗る','small'):''}</div></form>`:`<div class="modal-actions">${button('move',icon('walk')+'ここへ歩いていく','primary','data-id="'+id+'"')}${button('addPlan',icon('plus')+'見学プランに追加','','data-id="'+id+'"')}</div><p class="helper">移動の前に、時間と根拠を自分たちで調べます。</p>`}<div class="modal-actions">${externalMapLinks(p)}</div>`);}
function externalMapLinks(p){return `<a class="btn small" href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}" target="_blank" rel="noopener">${icon('map')}Googleマップ ↗</a><a class="btn small" href="https://earth.google.com/web/search/${encodeURIComponent(p.name)}" target="_blank" rel="noopener">${icon('globe')}Google Earth ↗</a>`;}
function inquiryForm(to,mode='walk',editIndex=null){const from=editIndex===null?state.position:state.legs[editIndex].from;const old=editIndex===null?null:state.legs[editIndex],target=place(to),train=mode==='train';if(from===to)return;const route=shortestPath(lesson,from,to,mode);if(!route){toast('この場所への道が見つかりませんでした。');return;}
openModal(editIndex===null?'調べて、移動の見通しを立てよう':'調べ直して、考えを更新しよう',`<span class="tag">${train?'江ノ電':'徒歩'}</span><h3 style="margin-top:10px;font-size:21px">${esc(place(from).name)} → ${esc(target.name)}</h3><p class="helper">答えを自動で出すことはしません。地図・資料${train?'・時刻表':''}を調べて、班で相談して入力しよう。</p>${train?`<div class="tip"><b>先生が決めた条件：切符を買うのに ${lesson.mission.ticketMinutes}分かかります。</b><br>駅に着く → 切符を買う → ホームで待つ → 乗車、の順に考えよう。</div>`:''}<form data-form="leg" data-to="${to}" data-from="${from}" data-mode="${mode}" ${editIndex===null?'':'data-index="'+editIndex+'"'}><div class="form-grid" style="margin-top:18px"><label>${train?'駅に着く予定時刻':'出発の予定時刻'}<input name="depart" type="time" value="${esc(old?.depart||state.time)}" required></label>${train?`<label>切符を買い終える時刻<input name="ready" type="time" value="${esc(old?.ready||'')}" required></label><label>調べて選んだ電車の発車時刻<input name="board" type="time" value="${esc(old?.board||'')}" required></label><label>調べた運賃（子ども1人分・円）<input name="fare" type="number" min="0" max="10000" value="${esc(old?.fare??'')}" required></label>`:''}<label>到着の予定時刻<input name="arrive" type="time" value="${esc(old?.arrive||'')}" required></label><label>${train?'切符購入・待ち時間も含む全体の':'自分たちで計算した'}移動時間（分）<input name="duration" type="number" min="0" max="1440" value="${esc(old?.duration??'')}" placeholder="自分たちで計算しよう" required></label><label class="span2">どう調べた？ どう計算した？<textarea name="evidence" maxlength="3000" required placeholder="見た資料の名前・日付・時刻表の曜日・計算や予想の根拠を書こう">${esc(old?.evidence||'')}</textarea></label></div><div class="modal-actions">${button('hint','ヒントを1つ見る','small','data-level="1" data-mode="'+mode+'"')}<a class="btn small" href="${train?'https://www.enoden.co.jp/train/':'https://www.trip-kamakura.com/img_data/pdf/annaizu2025_zentai.pdf'}" target="_blank" rel="noopener">${icon('book')}${train?'江ノ電の公式時刻表・駅情報':'公式の観光案内図'} ↗</a>${train?'<a class="btn small" href="https://www.enoden.co.jp/train/fare/" target="_blank" rel="noopener">運賃を調べる ↗</a>':''}</div><div id="inquiry-hints"></div><div id="leg-review" role="status"></div><div class="modal-actions"><button class="btn" type="button" data-action="reviewLeg">見直すポイントを確かめる</button><button class="btn primary" type="submit">${editIndex===null?'この見通しを記録して移動する':'修正して保存する'}${icon('arrow')}</button></div><p class="helper">見直しのヒントが出ても、自分たちの考えとして記録できます。調べ直した内容は、旅のノートから何度でも修正できます。</p></form>`,true);
}
function readLeg(form){const f=new FormData(form);const leg={from:form.dataset.from,to:form.dataset.to,mode:form.dataset.mode,depart:f.get('depart'),arrive:f.get('arrive'),duration:Number(f.get('duration')),evidence:String(f.get('evidence')).trim(),revisions:[]};if(leg.mode==='train'){leg.ready=f.get('ready');leg.board=f.get('board');leg.fare=Number(f.get('fare'));}return leg;}
function showReview(form){if(!form.reportValidity())return;const leg=readLeg(form),notes=reviewLeg(leg,lesson.mission.ticketMinutes);$('#leg-review').innerHTML=`<div class="${notes.length?'tip':'notice'}" style="margin-top:14px">${notes.length?notes.map(n=>'<div>・'+esc(n)+'</div>').join(''):'入力した時刻同士に大きな食い違いは見つかりませんでした。資料の読み方や道の条件も、班で確かめよう。'}</div>`;}
function trainModal(){if(busy)return;if(!canTrain(state.position)){toast('江ノ電の駅まで歩いて移動しよう。');return;}const stations=lesson.places.filter(p=>p.id!==state.position&&canTrain(p.id)&&shortestPath(lesson,state.position,p.id,'train'));openModal('江ノ電で、次のエリアへ',`<div class="modal-art">${artSvg({category:'station'})}</div><h3>${esc(place(state.position).name)}から乗車する</h3><p>降りる駅を選んだら、切符の購入時間と時刻表を確かめよう。</p><div class="tip">切符を買う時間：<b>${lesson.mission.ticketMinutes}分</b>（先生が設定した学習条件）</div><div class="train-grid">${stations.map(p=>`<button class="train-stop" data-action="railDestination" data-id="${p.id}"><span><b>${esc(p.name)}</b><small>発車・到着・運賃を自分で調べる</small></span>${icon('arrow')}</button>`).join('')}</div><p class="helper">地図では一部の途中駅を省略しています。公式時刻表では、途中駅と行き先も確かめてください。</p>`);}
async function travel(leg){const route=shortestPath(lesson,leg.from,leg.to,leg.mode);if(!route)return;busy=true;currentRoute=route.ids;closeModal();tab='explore';render();let cancelled=false;const startPosition=state.position;const player=$('#player');if(leg.mode==='train'&&player)player.innerHTML=avatarMarkup(true);const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{for(let i=1;i<route.ids.length;i++){const a=project(place(route.ids[i-1]).lat,place(route.ids[i-1]).lng),b=project(place(route.ids[i]).lat,place(route.ids[i]).lng);if(reduce){player?.setAttribute('transform',`translate(${b.x} ${b.y})`);continue;}await new Promise(resolve=>{const start=performance.now(),ms=leg.mode==='train'?450:600;function tick(now){const t=Math.min((now-start)/ms,1),q=t*t*(3-2*t);player?.setAttribute('transform',`translate(${a.x+(b.x-a.x)*q} ${a.y+(b.y-a.y)*q})`);if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});}
state.legs.push(leg);state.position=leg.to;state.time=leg.arrive;state.completed=false;persist();}catch{cancelled=true;state.position=startPosition;toast('移動をやり直してください。');}finally{busy=false;currentRoute=null;render();if(!cancelled)spotModal(leg.to);}}
function direction(dir){if(busy||tab!=='explore'||$('dialog'))return;const p=project(place(state.position).lat,place(state.position).lng),vector={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];const choices=lesson.edges.filter(e=>e.mode==='walk'&&(e.a===state.position||e.b===state.position)).map(e=>{const id=e.a===state.position?e.b:e.a,v=project(place(id).lat,place(id).lng),dx=v.x-p.x,dy=v.y-p.y;return{id,score:(dx*vector[0]+dy*vector[1])/Math.hypot(dx,dy)};}).filter(c=>c.score>.25).sort((a,b)=>b.score-a.score);if(choices.length)inquiryForm(choices[0].id);else toast('その方向に道はありません。地図の地点を選んでみよう。');}
function selectedJourneyPlaces(){return KQJourney.orderedPlaces(lesson,state.plan,state.planOrder);}
function plannerModal(){
 const m=lesson.mission,ids=selectedJourneyPlaces(),counts=KQJourney.outcomes(state);
 openModal('見学先を選んで、旅の計画をつくる',`<div class="plan-workflow"><div class="plan-steps"><span><b>01</b> 場所と順番を決める</span><span><b>02</b> 予定表をつくる</span><span><b>03</b> 観察カードを用意</span></div>
 <p class="notice">先生の出発・集合地点と必須地点は最初から含みます。行きたい場所を追加し、上へ・下へで班の見学順を考えよう。実際の道、時間、運賃は資料と先生の指示で確かめてね。</p>
 <section class="plan-output"><h3>班で考えた見学順 <span>${ids.length}か所</span></h3>
 <p class="helper">出発・ゴールは固定。必須地点も順番を変えられます。安全な経路や最短ルートを自動判定する機能ではありません。</p>
 <ol class="plan-order-list" aria-label="班の見学順">${ids.map((id,i)=>{
  const fixed=i===0||i===ids.length-1,required=m.checkpoints.includes(id),name=place(id)?.name||id;
  const badge=i===0?'出発':i===ids.length-1?'ゴール':required?'必須地点':'班で追加';
  return `<li data-plan-place="${esc(id)}" class="${fixed?'plan-order-fixed':''}"><span class="plan-order-number">${i+1}</span><span class="plan-order-name"><small>${badge}</small><b>${esc(name)}</b></span>${fixed?'':`<div class="plan-order-controls"><button type="button" data-action="planOrderMove" data-id="${esc(id)}" data-delta="-1" aria-label="${esc(name)}を上へ" ${i<=1?'disabled':''}>↑ 上へ</button><button type="button" data-action="planOrderMove" data-id="${esc(id)}" data-delta="1" aria-label="${esc(name)}を下へ" ${i>=ids.length-2?'disabled':''}>↓ 下へ</button>${required?'':`<button type="button" data-action="planOrderRemove" data-id="${esc(id)}" aria-label="${esc(name)}を外す">外す</button>`}</div>`}</li>`;
 }).join('')}</ol>
 ${counts.schedule?'<p class="notice">見学順を変更しても、作成済みの予定表はそのままです。予定表の行を確認して自分たちで調整しよう。</p>':''}
 <div class="plan-out-actions">${button('planSchedule',counts.schedule?'今の予定表を開く':ids.length*2-1>100?'移動だけの予定表をつくる':'見学・移動の予定表をつくる','primary')}${!counts.schedule&&ids.length*2-1<=100?button('planScheduleCompact','移動だけの下書き',''):''}${button('planObservation','選んだ場所の観察カードをつくる','')}</div>
 <p class="helper">${counts.schedule?'作成済みの予定表は上書きしません。':ids.length*2-1>100?'100行までのため、全地点を含む移動だけの下書きを作ります。必要な行を追加・調整してください。':'見学と移動を別の行にします。出発時刻以外の時刻・所要時間・運賃・交通手段は自分たちで調べ、昼食や休憩も追加しよう。'}　観察カードを追加しても以前の記録は消えません。</p></section>

 <h3>気になる場所を追加する</h3><div class="plan-place-grid">${lesson.places.map(p=>{
  const required=p.id===m.start||p.id===m.goal||m.checkpoints.includes(p.id),selected=state.plan.includes(p.id);
  const picture=artSpot(visualPlace(p),'plan-place-art');
  return `<button type="button" class="plan-place ${required?'required':''}" data-action="planToggle" data-id="${esc(p.id)}" aria-pressed="${required||selected}" ${required?'disabled':''}>${picture}<span class="plan-place-copy"><b>${esc(p.name)}</b><small>${esc(cat[p.category])}</small><span class="plan-place-state">${required?'先生の条件':selected?'✓ 選択済み':'＋ 追加する'}</span></span></button>`;
 }).join('')}</div><p class="helper">追加・解除はこの端末に保存されます。すでに書いた観察メモや予定表は消しません。</p>
 <div class="field-actions">${button('close','閉じる','small')}</div></div>`,true);
}
function handlePlanAction(action,b){
 if(action==='planOrderMove'){
  const id=b.dataset.id,order=KQJourney.movedOrder(lesson,state.plan,state.planOrder,id,Number(b.dataset.delta));
  if(!order)return true;
  const prior=$('dialog .modal-body')?.scrollTop||0;
  state.planOrder=order;persist();plannerModal();
  const body=$('dialog .modal-body');if(body)body.scrollTop=prior;
  const candidates=Array.from(document.querySelectorAll('[data-action="planOrderMove"]')).filter(el=>el.dataset.id===id&&!el.disabled);
  (candidates.find(el=>el.dataset.delta===b.dataset.delta)||candidates[0])?.focus({preventScroll:true});
  return true;
 }
 if(action==='planOrderRemove'){
  const id=b.dataset.id,m=lesson.mission;
  if(!place(id)||id===m.start||id===m.goal||m.checkpoints.includes(id))return true;
  const prior=$('dialog .modal-body')?.scrollTop||0;
  state.plan=state.plan.filter(x=>x!==id);
  if(Array.isArray(state.planOrder))state.planOrder=state.planOrder.filter(x=>x!==id);
  persist();plannerModal();
  const body=$('dialog .modal-body');if(body)body.scrollTop=prior;
  document.querySelector('[data-action="planSchedule"]')?.focus({preventScroll:true});
  return true;
 }
 if(action==='planToggle'){
  const id=b.dataset.id,m=lesson.mission;if(!place(id)||id===m.start||id===m.goal||m.checkpoints.includes(id))return true;
  const prior=$('dialog .modal-body')?.scrollTop||0;
  const removing=state.plan.includes(id);
  state.plan=removing?state.plan.filter(x=>x!==id):[...state.plan,id];
  if(removing&&Array.isArray(state.planOrder))state.planOrder=state.planOrder.filter(x=>x!==id);
  persist();plannerModal();
  const body=$('dialog .modal-body');if(body)body.scrollTop=prior;
  Array.from(document.querySelectorAll('[data-action="planToggle"]')).find(x=>x.dataset.id===id)?.focus({preventScroll:true});
  return true;
 }
 if(action==='planSchedule'||action==='planScheduleCompact'){
  normaliseExtras();if(!state.schedule.length){const make=action==='planScheduleCompact'?KQJourney.draft:KQJourney.detailedDraft;state.schedule=make(lesson,state.plan,KQS.createRow,state.planOrder);persist();}
  closeModal();tab='schedule';render();document.querySelector('.nav-btn.active')?.focus();return true;
 }
 if(action==='planObservation'){
  const book=observationBook();book.selected=KQObservation.selection(lesson,book.selected,selectedJourneyPlaces());persist();
  closeModal();tab='discover';discoverMode='observations';render();document.querySelector('.discover-mode.selected')?.focus();return true;
 }
 return false;
}
function totalsModal(){openModal('班で計算したことを記録しよう',`<form data-form="totals"><div class="form-grid"><label>いまの予定時刻<input name="time" type="time" value="${state.time}" required></label><label>自分たちで合計した交通費（1人分・円）<input name="totalFare" type="number" min="0" max="100000" value="${esc(state.totalFare)}" placeholder="合計を自分たちで計算"></label><label class="span2">合計や時間の考え方<textarea name="fareReason" maxlength="3000" placeholder="切符の代金をどう合計したか、残り時間をどう考えたか…">${esc(state.fareReason||'')}</textarea></label></div><p class="tip">先生の条件：交通費の予算は1人 <b>${lesson.mission.budget}円</b>。集合時刻は <b>${lesson.mission.endTime}</b>。入場料はこの予算に含みません。</p><div class="modal-actions"><button class="btn primary" type="submit">計算を記録する</button></div></form>`);}
function teacherModal(view='settings',id=lesson.places[0].id){const m=lesson.mission,p=place(id)||lesson.places[0];openModal('先生の準備室',`<p class="helper">出発地・ゴール・問い・写真を準備し、教材HTMLまたは教材JSONを配布できます。ここでの編集はこの端末に保存されます。</p><div class="teacher-guide-entry">${button('teacherGuide','授業での使い方','small')}${button('visualLibrary','歴史復元画・素材ライブラリ','small')}${button('artLibrary','サイトのイラスト','small')}</div><div class="teacher-tabs">${[['settings','旅の条件'],['content','場所・写真・問い'],['share','教材を配布']].map(([key,label])=>`<button class="${view===key?'active':''}" data-action="teacherTab" data-view="${key}">${label}</button>`).join('')}</div>${view==='settings'?`<form data-form="teacherSettings"><div class="form-grid"><label class="span2">ミッションの名前<input type="text" name="title" value="${esc(lesson.title)}" maxlength="100" required></label><label>出発地点<select name="start">${placeOptions(m.start)}</select></label><label>ゴール<select name="goal">${placeOptions(m.goal)}</select></label><label>出発時刻<input name="startTime" type="time" value="${m.startTime}" required></label><label>集合時刻<input name="endTime" type="time" value="${m.endTime}" required></label><label>切符購入に必要な時間（分）<input name="ticketMinutes" type="number" min="0" max="60" value="${m.ticketMinutes}" required></label><label>1人あたりの交通費予算（円）<input name="budget" type="number" min="0" max="100000" value="${m.budget}" required></label><label class="span2" style="display:flex;gap:8px;align-items:center"><input style="width:auto" name="allowanceMode" type="checkbox" ${m.allowanceMode?'checked':''}>おこづかいモードを使う（各場所の料金は場所の編集で設定）</label><label>最初の持ち金（1人分・円）<input name="allowance" type="number" min="0" max="100000" value="${m.allowance}" required></label><label class="span2">児童に渡すミッション<textarea name="prompt" maxlength="2000" required>${esc(m.prompt)}</textarea></label><div class="span2"><div class="form-label">必須チェックポイント（順不同）</div><div class="check-grid" style="margin-top:8px">${lesson.places.map(p=>`<label><input name="checkpoints" type="checkbox" value="${p.id}" ${m.checkpoints.includes(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')}</div></div><label class="span2" style="display:flex;gap:8px"><input style="width:auto" type="checkbox" name="requireNote" ${m.requireNote?'checked':''}>スタンプを押す前に、発見メモを必須にする</label></div><p class="notice">時間・運賃の答えは表示しません。設定の保存後、この端末の旅は新しい条件で最初から始まります。必要な児童記録は先に書き出してください。</p><div class="modal-actions"><button class="btn primary" type="submit">旅の条件を保存して、はじめ直す</button></div></form>`:view==='content'?`<label class="form-label">編集する場所<select id="teacher-place">${placeOptions(p.id)}</select></label><form data-form="teacherContent" data-id="${p.id}"><div class="form-grid" style="margin-top:18px"><label>場所の名前<input type="text" name="name" value="${esc(p.name)}" maxlength="80" required></label><label>見出し<input type="text" name="headline" value="${esc(p.headline||'')}" maxlength="100"></label><label class="span2">歴史・自然のエピソード<textarea name="story" maxlength="5000" required>${esc(p.story)}</textarea></label><label class="span2">児童が考える問い<textarea name="question" maxlength="1000" required>${esc(p.question)}</textarea></label><label class="span2">マナー・安全のひとこと<textarea name="tip" maxlength="1000" required>${esc(p.tip)}</textarea></label><label>学習用の拝観料・入館料（1人分・円）<input type="number" name="fee" min="0" max="100000" value="${p.fee??''}" placeholder="未設定は空欄／無料は0"></label><label>デジタルおみやげの名前<input type="text" name="itemName" maxlength="80" value="${esc(itemFor(p.id).name)}" required></label><label class="span2">おみやげに添える学びの説明<input type="text" name="itemDescription" maxlength="300" value="${esc(itemFor(p.id).description)}" required></label><label class="span2">参考資料のURL<input type="url" name="source" value="${esc(p.source)}" required></label></div><div class="modal-actions"><button type="submit" class="btn primary">文章と問いを保存</button></div></form>${p.chapters?.length?`<div class="notice">${button('teacherChapters','境内探検の項目を編集','small','data-place="'+p.id+'"')}<p class="helper">ふりがなを指定するときは<code data-no-ruby>漢字《かんじ》</code>の形で入力できます。</p></div>`:''}<h4 style="font-size:13px;margin:25px 0 8px">見学場所の写真（4枚まで）</h4><div class="photo-grid">${p.photos.map((src,i)=>`<div class="teacher-img"><img src="${src}" alt="${esc(p.name)}の写真${i+1}"><span class="teacher-photo-kind">${esc(KQMedia.kinds[KQMedia.getMeta(p,i).kind])}</span><button data-action="photoRemove" data-id="${p.id}" data-index="${i}" aria-label="画像${i+1}を削除">×</button></div>`).join('')}</div><label class="btn small file-label">${icon('plus')}写真を追加<input id="photo-upload" data-id="${p.id}" type="file" accept="image/jpeg,image/png,image/webp" multiple ${p.photos.length>=4?'disabled':''}></label><p class="helper">画像は端末内で縮小して教材に含めます。文章は先に保存してください。ネット上へのアップロードは行いません。実景写真と復元イメージの区別・利用許諾を設定してください。</p><div class="media-edit-list">${p.photos.map((_,i)=>button("photoMeta","画像"+(i+1)+"の種類・出典を編集","small",'data-id="'+p.id+'" data-index="'+i+'"')).join("")}</div><details class="import-zone"><summary>新しい見学場所を追加</summary><p class="helper">追加した場所は、選んだ地点への徒歩の道でつながります。道は学習用の模式図です。</p><form data-form="addPlace"><div class="form-grid"><label>場所の名前<input type="text" name="name" maxlength="80" required></label><label>種類<select name="category">${Object.entries(cat).filter(([k])=>k!=='station').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>緯度<input type="number" name="lat" step="any" min="${KQ.bounds.south}" max="${KQ.bounds.north}" required></label><label>経度<input type="number" name="lng" step="any" min="${KQ.bounds.west}" max="${KQ.bounds.east}" required></label><label class="span2">徒歩でつなぐ場所<select name="connect">${placeOptions(p.id)}</select></label></div><div class="modal-actions"><button class="btn" type="submit">場所を追加する</button></div></form></details>`:`<h3>写真と問いを、班の冒険へ。</h3><p>教材HTMLを書き出すと、このアプリと先生の設定・写真が1つのファイルにまとまります。GitHub Pagesの <code>index.html</code> として公開できます。</p><div class="modal-actions">${button('lessonHTML',icon('download')+'配布用の教材HTML','primary')}${button('lessonJSON',icon('download')+'教材JSON','')}</div><div class="import-zone"><h4>別の教材を読み込む</h4><p class="helper">教材JSONを読み込むと条件が変わり、この端末の旅は新しく始まります。</p><label class="btn file-label">教材JSONを選ぶ<input id="lesson-import" type="file" accept=".json,application/json"></label></div><div class="notice">児童の回答や班名は教材に含めません。先生と児童の端末が自動で同期する機能はありません。児童は「旅のノート」から記録を書き出し、学校の提出方法で渡せます。</div><div class="teacher-foot">${button('journalExport','この端末の児童記録を書き出す','small')}${button('restoreLesson','標準教材に戻す','small danger')}</div>`}`,true);}
function placeOptions(selected){return lesson.places.map(p=>`<option value="${p.id}" ${p.id===selected?'selected':''}>${esc(p.name)}</option>`).join('');}
function download(name,content,type='application/json'){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function exportHTML(){const data=JSON.stringify(lesson).replace(/</g,'\\u003c');let markup=SOURCE_TEMPLATE.replace(/<script id="lesson-data" type="application\/json">[\s\S]*?<\/script>/,()=>'<script id="lesson-data" type="application/json">'+data+'<'+ '/script>');markup=markup.replace(/<template id="visual-data">[\s\S]*?<\/template>/,()=>'<template id="visual-data">'+esc(JSON.stringify(KQVisuals.distributed(visuals)))+'</template>');markup=markup.replace(/<template id="art-data">[\s\S]*?<\/template>/,()=>'<template id="art-data">'+esc(JSON.stringify(artPack))+'</template>');markup=markup.replace(/<link\b[^>]*data-external-icon[^>]*>/g,'');download('kamakura-quest-lesson.html',markup,'text/html;charset=utf-8');toast('写真・先生の設定入りの教材HTMLを書き出しました。');}
function saveLesson(next,restart=false){lesson=validateLesson(next);persistLesson();stateKey='kq:journal:'+lesson.id+':'+hash(JSON.stringify(lesson));if(restart){state=newState();}else{state.lessonHash=hash(JSON.stringify(lesson));}normaliseExtras();normaliseLearning();persist();render();}
function helpModal(){openModal('探究の冒険の進め方',`<h3>調べる → 見通す → 動く → 学び直す</h3><p>① 地図の場所をタップして、エピソードと問いを読もう。<br>② 「ここへ歩いていく」で出発・到着予定時刻、移動時間と根拠を入力しよう。<br>③ 江ノ電の駅では「江ノ電」から降りる駅を選び、切符を買う時間と公式時刻表を調べよう。<br>④ 到着したら、問いへの考えや発見を記録してスタンプを押そう。<br>⑤ 旅のノートで最初の考えを調べ直し、修正してみよう。</p><div class="question"><small>答えを急がない</small><p>時間と交通費は自動で計算されません。段階的なヒントを使って、自分たちで確かめよう。</p></div><p>キャラクターは、場所を選ぶと道に沿って動きます。パソコンでは矢印キー、タブレットでは方向ボタンでも次の道を選べます。</p><p class="helper">「班の予定表」で、旅の記録から時刻入りのたたき台を作り、昼食・休憩も追加できます。Excelとスプレッドシート用CSVに書き出せます。見学するとデジタルおみやげが集まります。先生はおこづかいモードと各場所の学習用料金も設定できます。<br><br>地図と道は事前学習用です。実際の旅行では先生の指示・公式の道案内・運行情報に従ってください。実地図と外部資料には通信が必要です。端末の位置情報は使いません。</p><div class="modal-actions">${button('close','冒険マップにもどる','primary')}</div>`);}
function sourcesModal(){openModal('資料・出典',`<h3>本物の資料から、確かめよう。</h3><p>この教材のエピソードは、次の公式資料などをもとに児童向けに書き起こしています。写真は先生が追加したものを使用します。</p><ul style="font-size:12px;line-height:2.3"><li><a href="https://www.trip-kamakura.com/img_data/pdf/annaizu2025_zentai.pdf" target="_blank" rel="noopener">鎌倉市観光案内図（参考地図）</a></li><li><a href="https://education.trip-kamakura.com/" target="_blank" rel="noopener">鎌倉市観光協会「いざ、鎌倉」旅のしおり</a></li><li><a href="https://www.hachimangu.or.jp/matsuri/" target="_blank" rel="noopener">鶴岡八幡宮 公式</a></li><li><a href="https://www.kotoku-in.jp/about.html" target="_blank" rel="noopener">高徳院「鎌倉大仏と高徳院」</a></li><li><a href="https://www.hasedera.jp/about/" target="_blank" rel="noopener">長谷寺 公式</a></li><li><a href="https://www.enoden.co.jp/train/" target="_blank" rel="noopener">江ノ島電鉄 駅情報・時刻表</a></li><li><a href="https://www.enosui.com/" target="_blank" rel="noopener">新江ノ島水族館 公式</a></li><li><a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">実地図：国土地理院 地理院タイル</a></li></ul><p class="helper">デフォルメ地図は独自に作成した模式図です。参考PDFの画像は転載していません。Google Earthは外部サイトを別タブで開きます。3D地図の組み込み機能はありません。</p>`);}

function recoveryHTML(){
  return `<section class="recovery-panel no-print" role="alert"><strong>以前の記録を保護しています</strong><p>読み込めない記録が見つかりました。上書きはしていません。この状態では新しい入力は自動保存されません。元の記録を保存してから、正常な記録を読み込むか、旅をはじめ直してください。</p><div class="field-actions">${button('recoveryExport','元の記録を保存','primary')}${button('journalExport','今の記録を書き出す')}${button('tab','旅のノートを開く','','data-tab="journal"')}</div></section>`;
}
function fieldbookHTML(){
  const p=KQFieldbook.progress(state.fieldbook),record=state.fieldbook||{};
  return `<main class="section-panel fieldbook" id="fieldbook">
    <div class="section-heading"><div><div class="eyebrow">FIELD NOTES / 01—03</div><h2>わたしの探究手帳</h2><p>ひとつの問いを、旅の前から旅の後まで育てよう。</p></div><div class="field-actions no-print">${button('journalExport',icon('download')+'記録を書き出す','small')}${button('fieldbookPrint',icon('print')+'印刷・PDF','small primary')}</div></div>
    <div class="field-status no-print"><div><strong id="field-progress" aria-live="polite">${p.done} / ${p.total} 項目に記録</strong><p>全部うめなくても大丈夫。自分の言葉で書こう。</p></div><div class="field-actions">${button('tab','鎌倉を知る','','data-tab="discover"')}${button('tab','班の予定表','','data-tab="schedule"')}${button('observationOpen','地点別観察カード','small')}</div></div>
    <p class="field-safety">この手帳は事前学習と振り返り用です。現地では先生の指示に従い、歩きながら画面を操作せず、安全な場所で紙の手帳などに記録しよう。名前や連絡先などの個人情報は書かないでね。</p>
    <p class="print-only field-print-name">班：${esc(state.team)}　　日付：＿＿＿＿＿＿</p>
    <div class="field-stages">${KQFieldbook.stages.map(stage=>`<section class="field-stage field-${stage.id}"><div class="field-stage-head"><span class="field-num" aria-hidden="true">${stage.number}</span><div><h3>${stage.title}</h3><p>${stage.subtitle}</p></div></div>${stage.fields.map(f=>`<div class="field-entry"><label for="field-${f.id}">${f.label}</label><p>${f.prompt}</p><textarea id="field-${f.id}" data-fieldbook="${f.id}" maxlength="${KQFieldbook.limit}" rows="3" class="no-print" aria-describedby="field-hint-${f.id}">${esc(record[f.id]||'')}</textarea><span class="field-hint no-print" id="field-hint-${f.id}">2000文字まで・端末に保存</span><div class="print-only field-answer" id="field-print-${f.id}">${esc(record[f.id]||'')}</div></div>`).join('')}</section>`).join('')}</div>
    <div class="field-actions no-print">${button('tab','旅のノートを見る','','data-tab="journal"')}${button('fieldbookPrint','手帳を印刷する','primary')}</div>
  </main>`;
}
function handleFieldbookInput(e){
  const target=e.target,id=target.dataset.fieldbook;
  if(!id||!KQFieldbook.fields.some(f=>f.id===id))return false;
  if(!state.fieldbook)state.fieldbook={};
  state.fieldbook[id]=target.value.slice(0,KQFieldbook.limit);
  const printField=document.getElementById('field-print-'+id);if(printField)printField.textContent=state.fieldbook[id];
  const p=KQFieldbook.progress(state.fieldbook),status=$('#field-progress');
  if(status){const next=p.done+' / '+p.total+' 項目に記録';if(status.textContent!==next)status.textContent=next;}
  persist();return true;
}
function historyVisuals(c){
 const items=KQVisuals.forComparison(visuals,c.id).filter(x=>place(x.placeId));
 if(!items.length)return '';
 return '<div class="historical-visuals">'+items.map(x=>`<figure class="historical-figure"><div class="historical-label">${esc(KQMedia.kinds[x.kind])} · ${esc(x.credit)}</div><img src="${x.data}" alt="${esc(x.title)}" loading="lazy" decoding="async"><figcaption><b>${esc(x.title)}</b><p>${esc(x.caption)}</p><p class="helper">参照：<a href="${esc(x.source)}" target="_blank" rel="noopener noreferrer">資料を見る</a>（${esc(x.sourceCheckedAt)} 確認）</p>${button('visualOpen','画像をくわしく見る','small','data-id="'+x.id+'"')}</figcaption></figure>`).join('')+'</div>';
}
function visualLibrary(){
 openModal('歴史復元画・素材ライブラリ',`<div class="visual-library"><p>画像の復元案を教材データと別に保存します。取り込んだだけでは児童画面に表示しません。資料と利用条件を確認し、授業で使う画像だけを選びます。</p><label class="btn primary file-label">素材パックJSONを取り込む<input id="visual-import" type="file" accept=".json,application/json"></label><p class="helper">最大24点・合計約3.6MB。未確認の画像を公開・販売用に転用しないでください。生成画像は正確な復元図ではありません。</p><div class="visual-library-grid">${visuals.pack.assets.map(x=>`<article><img src="${x.data}" alt="${esc(x.title)}" loading="lazy"><div class="visual-library-copy"><small>${esc(KQMedia.kinds[x.kind])}／${visuals.enabled.includes(x.id)?'授業用表示中':'未確認・非表示'}</small><h3>${esc(x.title)}</h3><p>${esc(x.caption)}</p><p class="helper">元画像 ${x.originalWidth} × ${x.originalHeight}px ／ 表示画像 ${x.webWidth} × ${x.webHeight}px<br>${esc(x.credit)} ／ <a href="${esc(x.source)}" target="_blank" rel="noopener noreferrer">参考資料</a></p>${!place(x.placeId)?'<p class="notice">この教材に対応する地点がありません。</p>':''}<div class="field-actions">${button(visuals.enabled.includes(x.id)?'visualDisable':'visualEnable',visuals.enabled.includes(x.id)?'児童画面から非表示':'授業用に表示する','small', 'data-id="'+x.id+'" '+(!place(x.placeId)?'disabled':''))}${button('visualDelete','取り除く','small','data-id="'+x.id+'"')}</div></div></article>`).join('')||'<p class="helper">まだ素材は登録されていません。</p>'}</div><div class="field-actions">${button('visualExport','素材パックを保存','small',visuals.pack.assets.length?'':'disabled')}${button('lessonHTML','表示する素材を含めた配布用HTML','primary')}${button('teacher','準備室へ戻る','small')}</div><p class="helper">児童用HTMLには表示を選んだ画像のみ含まれます。児童の記録・教材の保存キーには影響しません。</p></div>`,true);
}
function handleVisualAction(action,b){
 if(action==='visualLibrary'){visualLibrary();return true;}
 if(action==='visualOpen'){
  const x=visuals.pack.assets.find(v=>v.id===b.dataset.id&&visuals.enabled.includes(v.id)),p=x&&place(x.placeId);
  if(!p)return true;const augmented=visualPlace(p),i=p.photos.length+KQVisuals.forPlace(visuals,p.id).findIndex(v=>v.id===x.id);
  openModal(x.title,galleryHTML(augmented,i),true);return true;
 }
 if(action==='visualExport'){download('kamakura-visual-pack.json',JSON.stringify(visuals.pack),'application/json');return true;}
 if(!['visualEnable','visualDisable','visualDelete'].includes(action))return false;
 const x=visuals.pack.assets.find(v=>v.id===b.dataset.id);if(!x)return true;
 try{
  if(action==='visualEnable'){if(!place(x.placeId))throw Error('対応する地点がありません。');if(!window.confirm('史料との違い・推定部分と、学校での利用条件を確認しましたか？ 確認した素材のみ授業用に表示します。販売・公開の許可ではありません。'))return true;saveVisuals(KQVisuals.approve(visuals,x.id,true));}
  else if(action==='visualDisable')saveVisuals(KQVisuals.approve(visuals,x.id,false));
  else{if(!window.confirm('この端末から素材を取り除きますか？ 元の素材パックは別に保存してください。'))return true;saveVisuals(KQVisuals.remove(visuals,x.id));}
  render();visualLibrary();
 }catch(error){toast(error.message);}
 return true;
}
async function importVisuals(input){
 if(input.id!=='visual-import')return false;
 const file=input.files[0];if(!file)return true;
 if(file.size>KQVisuals.maxBytes+100000)throw Error('素材ファイルが大きすぎます。');
 const pack=JSON.parse(await file.text());
 if(!KQVisuals.validPack(pack))throw Error('素材パックの形式・画像・容量を確認してください。');
 // Check that the stated web dimensions match decodable image bytes.
 for(const a of pack.assets){const img=new Image();img.src=a.data;await img.decode();if(img.naturalWidth!==a.webWidth||img.naturalHeight!==a.webHeight)throw Error('画像の寸法が素材情報と一致しません。');}
 saveVisuals(KQVisuals.merge(visuals,pack));render();visualLibrary();toast('素材を取り込みました。表示する前に確認してください。');return true;
}
function galleryHTML(p,index=0,zoom=false){
 if(!p.photos.length)return `${artSpot(p,"journey-detail")||`<div class="modal-art ${p.category} ${p.chapters?.length?'hidden':''}">${artSvg(p)}<span class="art-kind">イメージ図</span></div>`}<p class="helper">実際の写真はまだ登録されていません。イメージ画はその場所の正確な姿ではありません。公式資料で確かめよう。</p>`;
 const meta=KQMedia.getMeta(p,index),label=KQMedia.kinds[meta.kind];
 return `<section id="spot-gallery" class="media-gallery" data-id="${p.id}" data-index="${index}" data-zoom="${zoom?'yes':'no'}" aria-label="見学場所の画像"><div class="media-gallery-head"><b>${esc(label)}</b><span>${index+1} / ${p.photos.length}</span></div><div class="media-view ${zoom?'zoomed':''}" tabindex="0" aria-label="画像表示。拡大時はスクロールできます。"><img src="${p.photos[index]}" alt="${esc(meta.caption||p.name+'の画像')}"></div><div class="media-toolbar">${button('galleryZoom',zoom?'元の大きさ':'画像を拡大','small','aria-pressed="'+zoom+'"')}${p.photos.length>1?button('galleryPrev','前の画像','small',index===0?'disabled':'')+button('galleryNext','次の画像','small',index===p.photos.length-1?'disabled':''):''}</div><p class="media-caption">${esc(meta.caption||'画像の説明は未登録です。')}${meta.kind==='reconstruction'?'<br>歴史資料を参考にした推定のイメージです。実際の写真ではありません。':''}${meta.kind==='unknown'?'<br>画像の種類は先生による確認前です。実景とは限りません。':''}</p><p class="media-credit">${meta.credit?'出典・制作者：'+esc(meta.credit):'出典・制作者：未登録'}${meta.source?' · <a href="'+esc(meta.source)+'" target="_blank" rel="noopener noreferrer">出典を開く</a>':''}</p>${p.photos.length>1?`<div class="media-thumbs">${p.photos.map((src,i)=>`<button type="button" data-action="gallerySelect" data-index="${i}" aria-pressed="${i===index}" aria-label="画像${i+1}：${esc(KQMedia.kinds[KQMedia.getMeta(p,i).kind])}"><img src="${src}" alt="" loading="lazy"><span>${i+1} · ${esc(KQMedia.kinds[KQMedia.getMeta(p,i).kind])}</span></button>`).join('')}</div>`:''}</section>`;
}
function photoMetaModal(p,i){
 if(!p||!p.photos[i])return;const m=KQMedia.getMeta(p,i);
 openModal('画像の種類と出典',`<p class="helper">実際に撮影した写真と生成・推定した復元イメージを区別します。確認前は種類未確認としてください。</p><img class="media-meta-preview" src="${p.photos[i]}" alt=""><form data-form="photoMeta" data-id="${p.id}" data-index="${i}"><fieldset class="media-kind-options"><legend>画像の種類</legend>${Object.entries(KQMedia.kinds).map(([id,label])=>`<label><input type="radio" name="kind" value="${id}" ${m.kind===id?'checked':''}> ${esc(label)}</label>`).join('')}</fieldset><label>画像の説明・代替テキスト<input name="caption" maxlength="180" value="${esc(m.caption)}"></label><label>出典・制作者<input name="credit" maxlength="180" value="${esc(m.credit)}"></label><label>出典URL（https・任意）<input type="url" name="source" maxlength="500" value="${esc(m.source)}"></label><fieldset class="media-kind-options"><legend>利用条件（先生による確認）</legend>${[['unchecked','未確認'],['school','学校での配布を確認済み'],['commercial','商用・印刷・再配布を確認済み']].map(([id,label])=>`<label><input type="radio" name="permission" value="${id}" ${m.permission===id?'checked':''}> ${label}</label>`).join('')}</fieldset><p class="notice">自己申告の記録です。アプリが権利や史実を保証するものではありません。生成画像には復元イメージ等の表示を付け、確認前の画像は公開・販売教材へ転用しないでください。</p><div class="field-actions"><button type="submit" class="btn primary">画像情報を保存</button>${button('photoMetaBack','戻る','','data-id="'+p.id+'"')}</div></form>`,true);
}
function handleMediaAction(action,b){
 if(action==='photoMeta'){photoMetaModal(place(b.dataset.id),Number(b.dataset.index));return true;}
 if(action==='photoMetaBack'){teacherModal('content',b.dataset.id);return true;}
 if(action==='teacherPack'){download('kamakura-teacher-pack-draft.html',KQTeacher.packHTML(),'text/html;charset=utf-8');toast('授業パッケージの試作HTMLを書き出しました。');return true;}
 if(!['galleryZoom','gallerySelect','galleryPrev','galleryNext'].includes(action))return false;
 const node=$('#spot-gallery'),base=node&&place(node.dataset.id),p=base&&visualPlace(base);if(!p)return true;
 let i=Number(node.dataset.index),zoom=node.dataset.zoom==='yes';
 if(action==='galleryZoom')zoom=!zoom;else{if(action==='galleryPrev')i--;if(action==='galleryNext')i++;if(action==='gallerySelect')i=Number(b.dataset.index);zoom=false;}
 if(!Number.isInteger(i)||i<0||i>=p.photos.length)return true;
 node.outerHTML=galleryHTML(p,i,zoom);
 const control=action==='gallerySelect'?'[data-action="gallerySelect"][aria-pressed="true"]':'[data-action="'+action+'"]:not(:disabled)';
 const updated=$('#spot-gallery');(updated.querySelector(control)||updated.querySelector('[data-action="galleryZoom"]'))?.focus();return true;
}
function handleMediaSubmit(f,fd){
 if(f.dataset.form!=='photoMeta')return false;
 const next=JSON.parse(JSON.stringify(lesson)),p=next.places.find(x=>x.id===f.dataset.id);if(!p)throw Error('場所が見つかりません。');
 KQMedia.setMeta(p,Number(f.dataset.index),{kind:fd.get('kind'),caption:String(fd.get('caption')||'').trim(),credit:String(fd.get('credit')||'').trim(),source:String(fd.get('source')||'').trim(),permission:fd.get('permission')});
 saveLesson(next,false);teacherModal('content',p.id);toast('画像情報を保存しました。');return true;
}
function teacherGuide(){
 openModal('授業での使い方',`<div class="field-guide"><h3>事前2時間・事後1時間の授業モデル</h3><p>学校の日程と学習計画に合わせて調整してください。</p><div class="teacher-lessons">${KQTeacher.lessons.map((l,i)=>`<details ${i===0?'open':''}><summary>${esc(l.title)}（45分）</summary><div>${KQTeacher.lessonHTML(i)}</div></details>`).join('')}</div><h3>旅行当日</h3><p>探究手帳や地点別観察カードを印刷して、安全な場所で記録する。模式図は実際の道順ではありません。先生の指示と実施日の安全計画を優先します。</p><h3>準備のチェック</h3><div class="teacher-checklist">${KQTeacher.checklist.map(s=>`<label><input type="checkbox"> <span>${esc(s)}</span></label>`).join('')}</div><p class="helper">チェックはこの画面の確認用で、児童情報を記録しません。</p><div class="teacher-pack"><h3>授業パッケージ・試作</h3><p>全14ページ構成のA4編集用HTML。授業案、児童ワーク、架空時刻表、観察メモ、発表カード、解答例、出典を含みます。未販売の試作です。PDFのページ数は自動確認済みですが、学校のプリンターでの印刷確認は必要です。</p>${button('teacherPack',icon('download')+'授業パッケージを書き出す','primary')}</div><div class="field-actions">${button('close','閉じる')}${button('teacher','準備室に戻る','small')}</div></div>`,true);
}

// @QUIZ@
// @LEARNING@
// @EXTRAS@
document.addEventListener('error',e=>{const img=e.target;if(!img?.matches?.('.journey-art img'))return;const art=img.closest('.journey-art');if(art){art.hidden=true;const fallback=art.closest('.journey-preview-wrap')?.querySelector('.journey-preview-text');if(fallback)fallback.hidden=false;}},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action;if(busy&&!['close','zoom','center'].includes(a)){toast('キャラクターが移動しています。少し待ってね。');return;}
if(handleComparisonAction(a,b)||handleStudyNavAction(a,b)||handlePlanAction(a,b)||handleArtAction(a,b)||handleObservationAction(a,b)||handleVisualAction(a,b)||handleMediaAction(a,b)||handleHistoryAction(a,b)||handleInquiryAction(a,b)||handleQuizAction(a,b)||handleLearningAction(a,b)||handleExtraAction(a,b))return;
if(a==='fieldbookPrint'){tab='fieldbook';render();window.print();}else if(a==='recoveryExport'){if(recoveryKey===stateKey&&recoveryRaw!==null)download('kamakura-journal-recovery.txt',recoveryRaw,'text/plain;charset=utf-8');}else if(a==='teacherGuide')teacherGuide();else if(a==='close')closeModal();else if(a==='tab'){tab=b.dataset.tab;render();document.querySelector('.nav-btn.active')?.focus();}else if(a==='help')helpModal();else if(a==='sources')sourcesModal();else if(a==='spot')spotModal(b.dataset.id);else if(a==='mapmode'){mapMode=b.dataset.mode;tileFailed=false;render();}else if(a==='zoom'){zoom=Math.max(1,Math.min(3.5,zoom+Number(b.dataset.delta)*.5));if(zoom===1)center={x:600,y:365};updateView();}else if(a==='center'){const p=place(state.position);center=project(p.lat,p.lng);zoom=Math.max(zoom,1.75);updateView();}else if(a==='move')inquiryForm(b.dataset.id);else if(a==='train')trainModal();else if(a==='railDestination')inquiryForm(b.dataset.id,'train');else if(a==='direction')direction(b.dataset.dir);else if(a==='teacher')teacherModal();else if(a==='teacherTab')teacherModal(b.dataset.view);else if(a==='filter'){filter=b.dataset.value;render();}else if(a==='addPlan'){if(!state.plan.includes(b.dataset.id))state.plan.push(b.dataset.id);persist();toast('見学プランに追加しました。');}else if(a==='planner')plannerModal();else if(a==='planRemove'){state.plan.splice(Number(b.dataset.index),1);persist();plannerModal();}else if(a==='planUp'){const i=Number(b.dataset.index);[state.plan[i-1],state.plan[i]]=[state.plan[i],state.plan[i-1]];persist();plannerModal();}else if(a==='totals')totalsModal();else if(a==='revise'){const i=Number(b.dataset.index),l=state.legs[i];inquiryForm(l.to,l.mode,i);}else if(a==='reviewLeg')showReview(b.closest('form'));else if(a==='hint'){const level=Number(b.dataset.level),train=b.dataset.mode==='train';const hints=train?['平日と土休日、乗る方向、出発する駅を先に確かめよう。','駅に着く時刻に、切符購入の時間を足してみよう。その後に発車する電車を探そう。','同じ電車の発車と到着の欄を見よう。駅に着いてからの全体の時間には、購入・待ち時間も含まれているかな？']:['地図の縮尺や道の長さを手がかりにしよう。直線距離と歩く道の長さは同じかな？','歩く速さを班で仮定して、距離からかかる時間を考えてみよう。信号や混雑の時間も必要かな？','出発時刻から到着時刻までの差と、計算した移動時間を比べよう。資料を変えると予想は変わるかな？'];const div=document.createElement('div');div.className='question';div.innerHTML='<small>ヒント '+level+'</small><p>'+esc(hints[level-1])+'</p>';$('#inquiry-hints').append(div);b.dataset.level=String(level+1);if(level>=3){b.disabled=true;b.textContent='3つのヒントを見たよ';}else b.textContent='次のヒントを見る';}else if(a==='journalExport'){download('kamakura-journal-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(state,null,2));toast('提出用の記録を書き出しました。');}else if(a==='lessonJSON'){download('kamakura-quest-lesson.json',JSON.stringify(lesson,null,2));}else if(a==='lessonHTML')exportHTML();else if(a==='photoRemove'){const next=JSON.parse(JSON.stringify(lesson)),p=next.places.find(x=>x.id===b.dataset.id);if(p){if(!KQMedia.remove(p,Number(b.dataset.index)))return;saveLesson(next,false);teacherModal('content',p.id);}}else if(a==='print'){tab='journal';render();window.print();}else if(a==='reset'){openModal('旅をはじめ直す',`<p>この端末の見学・移動・メモを消して、出発地点へ戻ります。必要な記録は先に書き出してください。</p><div class="modal-actions">${button('journalExport','先に記録を書き出す')}${button('resetConfirmed','記録を消してはじめ直す','danger')}</div>`);}else if(a==='resetConfirmed'){if(recoveryKey===stateKey){recoveryKey=null;recoveryRaw=null;}state=newState();persist();closeModal();tab='explore';zoom=1;render();toast('新しい旅がはじまりました。');}else if(a==='restoreLesson'){openModal('標準教材に戻す',`<p>この端末の先生の編集を標準教材に戻します。編集した教材を残すには、先に教材HTMLを書き出してください。</p><div class="modal-actions">${button('lessonHTML','先に教材HTMLを書き出す')}${button('restoreConfirmed','標準教材に戻す','danger')}</div>`);}else if(a==='restoreConfirmed'){saveLesson(JSON.parse(JSON.stringify(initial)),true);closeModal();toast('標準教材に戻しました。');}
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const fd=new FormData(f);try{
if(handleMediaSubmit(f,fd)||handleLearningSubmit(f,fd)||handleExtraSubmit(f,fd))return;
if(f.dataset.form==='visit'){const id=f.dataset.id,note=String(fd.get('note')).trim();if(!state.visits[id]&&!KQ.chapterProgress(lesson,state,id).complete){toast('すべての学習項目を終えて100％にしてから、スタンプを押そう。');return;}if(lesson.mission.requireNote&&!note){toast('発見メモを書いてみよう。');return;}state.notes[id]=note;if(state.position===id){const finish=fd.get('finish');if(timeMinutes(finish)<timeMinutes(state.time)){toast('見学を終える時刻が、到着より前になっています。確かめよう。');return;}recordVisitPayment(place(id),fd);state.time=finish;state.visits[id]={time:state.time};awardItem(id);}persist();const all=lesson.mission.checkpoints.every(id=>state.visits[id]);if(id===lesson.mission.goal&&state.position===id){if(all){state.completed=true;persist();closeModal();tab='journal';render();toast('ミッション達成！自分たちの学びを振り返ろう。');}else{closeModal();render();toast('まだ見学していない必須ポイントがあるよ。地図で確かめよう。');}}else{closeModal();render();toast('発見を記録。'+itemFor(id).name+'をゲット！');}}
else if(f.dataset.form==='leg'){const leg=readLeg(f);if(!leg.evidence){toast('調べたことや計算の根拠を書こう。');return;}if(f.dataset.index!==undefined){const i=Number(f.dataset.index),old=state.legs[i];const {revisions,...snapshot}=old;leg.revisions=[...revisions,snapshot];if(leg.revisions.length>100)throw Error('この移動の修正回数が上限に達しました。');state.legs[i]=leg;persist();closeModal();tab='journal';render();toast('前の考えも残して、修正しました。');}else travel(leg);}
else if(f.dataset.form==='totals'){state.time=fd.get('time');state.totalFare=fd.get('totalFare')===''?'':Number(fd.get('totalFare'));state.fareReason=String(fd.get('fareReason'));persist();closeModal();render();toast('自分たちの計算を記録しました。');}
else if(f.dataset.form==='addPlan'){const id=fd.get('place');if(id&&!state.plan.includes(id))state.plan.push(id);persist();plannerModal();}
else if(f.dataset.form==='teacherSettings'){const next=JSON.parse(JSON.stringify(lesson));next.title=String(fd.get('title')).trim();next.version=Date.now();next.mission={start:fd.get('start'),goal:fd.get('goal'),checkpoints:fd.getAll('checkpoints'),startTime:fd.get('startTime'),endTime:fd.get('endTime'),ticketMinutes:Number(fd.get('ticketMinutes')),budget:Number(fd.get('budget')),allowanceMode:fd.has('allowanceMode'),allowance:Number(fd.get('allowance')),prompt:String(fd.get('prompt')).trim(),requireNote:fd.has('requireNote')};saveLesson(next,true);teacherModal();toast('新しい条件を保存しました。');}
else if(f.dataset.form==='teacherContent'){const next=JSON.parse(JSON.stringify(lesson)),p=next.places.find(p=>p.id===f.dataset.id);for(const key of ['name','headline','story','question','tip','source','itemName','itemDescription'])p[key]=String(fd.get(key)).trim();p.fee=fd.get('fee')===''?null:Number(fd.get('fee'));saveLesson(next,false);teacherModal('content',p.id);toast('文章と問いを保存しました。');}
else if(f.dataset.form==='addPlace'){const next=JSON.parse(JSON.stringify(lesson)),id='custom-'+Date.now().toString(36);next.places.push({id,name:String(fd.get('name')).trim(),category:fd.get('category'),lat:Number(fd.get('lat')),lng:Number(fd.get('lng')),headline:'自分たちの問いを見つけよう',story:'先生がこの場所のエピソードを入力してください。',question:'この場所で何を調べたい？',tip:'見学ルールを確かめよう。',source:'https://education.trip-kamakura.com/',photos:[],fee:null,itemName:String(fd.get('name')).trim()+'の思い出',itemDescription:'この場所で学んだ証。',itemType:'medal'});next.edges.push({a:id,b:fd.get('connect'),mode:'walk'});saveLesson(next,false);teacherModal('content',id);toast('新しい場所を追加しました。エピソードを編集できます。');}
}catch(error){toast(error.message||'保存できませんでした。入力を確かめてください。');}});
document.addEventListener('input',e=>{if(handleComparisonInput(e)||handleObservationInput(e)||handleInquiryInput(e)||handleFieldbookInput(e)||handleLearningInput(e)||handleExtraInput(e))return;if(e.target.id==='team-name'){state.team=e.target.value;persist();}else if(e.target.id==='reflection'){state.reflection=e.target.value;persist();}else if(e.target.id==='spot-search'){query=e.target.value;const spots=filteredSpots();$('#spot-grid').innerHTML=spotCards(spots);$('#spot-count').textContent=spots.length+'か所';}});
document.addEventListener('change',async e=>{const input=e.target;try{if(await importArt(input)||await importVisuals(input)||handleLearningChange(input)||handleExtraChange(input))return;if(input.id==='teacher-place'){teacherModal('content',input.value);}else if(input.id==='lesson-import'){const file=input.files[0];if(!file)return;if(file.size>18000000)throw Error('教材ファイルが大きすぎます。');const next=validateLesson(JSON.parse(await file.text()));saveLesson(next,true);teacherModal('share');toast('教材を読み込みました。');}else if(input.id==='journal-import'){const file=input.files[0];if(!file)return;if(file.size>3000000)throw Error('記録ファイルが大きすぎます。');const next=JSON.parse(await file.text());if(!validJournal(next))throw Error('記録の形式が異なるか、別の教材の記録です。同じ教材を開いてください。');if(!window.confirm('今の端末の記録を、読み込んだ記録に置き換えますか？ 必要な記録は先に書き出してください。')){input.value='';return;}if(recoveryKey===stateKey){recoveryKey=null;recoveryRaw=null;}state=next;normaliseExtras();normaliseLearning();persist();render();toast('記録を読み込みました。');}else if(input.id==='photo-upload'){const p=place(input.dataset.id),files=[...input.files];if(p.photos.length+files.length>4)throw Error('写真は各場所4枚までです。');const results=[];for(const file of files){if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('JPEG・PNG・WebPの写真を選んでください。');if(file.size>20000000)throw Error('写真は1枚20MB以下で選んでください。');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);results.push(c.toDataURL('image/jpeg',.78));}finally{URL.revokeObjectURL(url);}}const next=JSON.parse(JSON.stringify(lesson));KQMedia.append(next.places.find(x=>x.id===p.id),results);saveLesson(next,false);teacherModal('content',p.id);toast('写真を追加しました。');}}catch(error){toast(error.message||'ファイルを読み込めませんでした。');input.value='';}});
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select')||e.target.isContentEditable)return;if(e.target.matches('.map-point')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();spotModal(e.target.dataset.id);return;}const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(d&&tab==='explore'&&!$('dialog')&&e.target.closest('#world-map,.controls-pad')){e.preventDefault();direction(d);}});
let pointerStart=null;
document.addEventListener('pointerdown',e=>{if(e.target.closest('#world-map')&&!e.target.closest('.map-point')&&zoom>1){pointerStart={x:e.clientX,y:e.clientY,c:{...center}};}});
document.addEventListener('pointermove',e=>{if(!pointerStart||!$('#world-map'))return;const box=$('#world-map').getBoundingClientRect(),scale=Math.min(box.width/(1200/zoom),box.height/(730/zoom));center={x:pointerStart.c.x-(e.clientX-pointerStart.x)/scale,y:pointerStart.c.y-(e.clientY-pointerStart.y)/scale};updateView();});
document.addEventListener('pointerup',()=>pointerStart=null);document.addEventListener('pointercancel',()=>pointerStart=null);
window.addEventListener('beforeunload',()=>persist());
render();
KR.install();
if(location.protocol==='file:'){document.querySelectorAll('link[data-external-icon]').forEach(link=>link.remove());}
})();
