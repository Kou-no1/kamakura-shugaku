/* Observation cards: real-world inquiry is independent of simulated visits. */
(function(root){
'use strict';
const prompts={
  "hachiman": [
    "境内の案内図で、池・橋・参道・山の位置を確かめよう。",
    "建物と地形のつながりを考えよう。昔の配置と今の建物の時代は区別しよう。"
  ],
  "komachi": [
    "道を使う人やお店の様子を、安全な場所から観察しよう。",
    "観光する人と地域で暮らす人が同じ道を使うための工夫を考えよう。"
  ],
  "kamakura": [
    "駅の案内で、路線名・行き先・乗り場を確かめよう。",
    "乗り間違いを防ぐために、どんな情報を班で共有するとよい？"
  ],
  "kencho": [
    "案内図や見学できる場所から、門・建物・山の並びを確かめよう。",
    "神社との違いや、お寺の配置の工夫を考えよう。"
  ],
  "kita": [
    "駅と周りのお寺や山の位置を地図で確かめよう。",
    "地形は、駅から見学する場所を選ぶときにどう関係する？"
  ],
  "meigetsu": [
    "許可された見学場所から、庭・植物・建物の位置を見よう。",
    "季節が変わると変わるもの、変わらないものを考えよう。"
  ],
  "hokoku": [
    "地図や案内図で、ほかの見学先からの位置関係を調べよう。",
    "離れた見学先を選ぶとき、何を計画に入れる必要がある？"
  ],
  "yuiga": [
    "安全な場所から海・浜辺・山の位置を見よう。海には入らない。",
    "地形と人々の暮らしには、どんなつながりがありそう？"
  ],
  "daibutsu": [
    "見学できる場所から、像の形・色・大きさに注目しよう。",
    "公式資料と比べ、今の姿と昔の姿で同じところ・違うところを考えよう。"
  ],
  "hasedera": [
    "案内図や見学場所から、坂・建物・海の位置関係を確かめよう。",
    "高い場所から見える景色と地図をどう結び付けられる？"
  ],
  "hase": [
    "駅の案内で行き先や乗り場を確かめよう。",
    "見学を終えてから電車に乗るまでに必要な時間を考えよう。"
  ],
  "gokuraku": [
    "駅や生活道路の位置を、安全な見学場所や地図から確かめよう。",
    "地域の人と観光する人の移動は、どのようにつながっている？"
  ],
  "inamura": [
    "地図と安全な場所から見える海や山の方向を比べよう。",
    "地形と線路の向きには、どんな関係がありそう？"
  ],
  "shichiri": [
    "地図で海岸線と江の島を探し、安全な場所から景色を確かめよう。",
    "海岸の形と道路・鉄道の位置関係を考えよう。"
  ],
  "kokomae": [
    "人の通行や交通の安全を優先し、混雑していれば資料だけで調べよう。",
    "見学を楽しむことと、地域の安全を守ることをどう両立できる？"
  ],
  "koshigoe": [
    "地図や安全な場所から、道路と線路の関係を確かめよう。",
    "電車・自動車・歩行者が同じ地域で移動するためのルールを考えよう。"
  ],
  "enoshima": [
    "駅の名前と路線、集合場所の位置を案内で確かめよう。",
    "名前が似ている駅を取り違えないために、何を確認するとよい？"
  ],
  "enosui": [
    "展示の説明から、生き物のすみかと水の環境を調べよう。",
    "海の場所や深さと生き物の特徴を結び付けて考えよう。"
  ],
  "island": [
    "地図で島・橋・海岸の位置を調べ、先生が指定した場所で観察しよう。",
    "島を見学する計画には、往復の時間以外に何が必要？"
  ],
  "zeniarai": [
    "案内や見学できる場所から、水と神社の関係を確かめよう。",
    "伝えられてきた話と、自分が見て確かめたことを区別しよう。"
  ],
  "genjiyama": [
    "地図や資料で山と駅の周りの土地の形を比べよう。",
    "山の位置は昔のまちへの出入りにどう関係していた？"
  ],
  "kewaizaka": [
    "資料で坂や道の幅を調べよう。現地は先生が許可した安全な範囲だけで見学しよう。",
    "昔の道と今の道路で、人や物の移動の仕方はどう違いそう？"
  ],
  "daibutsu-pass": [
    "資料で山を切り開いた道の形を見よう。立入禁止の場所には入らない。",
    "道幅や坂は、昔の人や荷物の移動にどう影響したと考えられる？"
  ]
};
const fields=[
  {
    "id": "fact",
    "label": "見たこと・資料で確かめたこと",
    "prompt": "場所や資料を手がかりに、事実を書こう。"
  },
  {
    "id": "thinking",
    "label": "そこから考えたこと",
    "prompt": "どの事実をもとに、そう考えたのかな？"
  },
  {
    "id": "next",
    "label": "もっと調べたいこと",
    "prompt": "わからなかったことや次の問いを残そう。"
  }
];
const limit=1000, maxPlaces=80;
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function empty(){return {selected:[],notes:{}};}
function valid(value,lesson){
 if(value===undefined)return true;
 if(!object(value)||!Array.isArray(value.selected)||!object(value.notes))return false;
 const ids=new Set(lesson.places.map(p=>p.id));
 const validId=id=>typeof id==='string'&&ids.has(id)&&!['constructor','prototype','__proto__'].includes(id);
 if(value.selected.length>maxPlaces||new Set(value.selected).size!==value.selected.length||!value.selected.every(validId)||Object.keys(value.notes).length>maxPlaces)return false;
 return Object.entries(value.notes).every(([id,n])=>validId(id)&&object(n)&&Object.entries(n).every(([key,v])=>fields.some(f=>f.id===key)&&typeof v==='string'&&v.length<=limit));
}
function selection(lesson,previous,ids){
 const allowed=new Set(lesson.places.map(p=>p.id));
 return [...new Set([...previous,...ids])].filter(id=>allowed.has(id));
}
function planned(lesson,state){
 return selection(lesson,[],[lesson.mission.start,...lesson.mission.checkpoints,...state.plan,lesson.mission.goal]);
}
function forPlace(p){
 return owns(prompts,p.id)?prompts[p.id]:['場所の案内や資料を確かめよう。','見つけたことから、自分の問いを考えよう。'];
}
function progress(note){return fields.filter(f=>typeof note?.[f.id]==='string'&&note[f.id].trim()).length;}
root.KQObservation={prompts,fields,limit,maxPlaces,empty,valid,selection,planned,forPlace,progress};
})(globalThis);

/* Comparison notebook: original inquiry prompts, not claims about sites or current access. */
(function(root){
'use strict';
const presets=[
 {ids:['hachiman','kencho'],title:'神社とお寺',question:'案内図で門・参道・建物の並びを比べよう。役割の違いは資料で確かめられるかな？',art:'shrine'},
 {ids:['daibutsu','hasedera'],title:'仏像と祈り',question:'像の姿や材料、建物との関係を資料から比べよう。',art:'buddha'},
 {ids:['genjiyama','kewaizaka'],title:'山と昔の道',question:'地図や資料で山と道の形を比べ、昔の移動を考えよう。',art:'terrain'},
 {ids:['yuiga','island'],title:'海岸と島',question:'海岸線・坂・人の暮らしを地図や資料から比べよう。',art:'coast'},
 {ids:['kamakura','koshigoe'],title:'駅と暮らし',question:'駅周辺の道路と線路の関係を地図で比べよう。',art:'rail'},
 {ids:['meigetsu','hokoku'],title:'庭と建物',question:'公開されている写真や案内図で庭・植物・建物の関係を比べよう。',art:'shrine'},
 {ids:['kita','hase'],title:'駅から見学先へ',question:'駅と見学先の位置や移動の条件を地図で比べよう。',art:'rail'},
 {ids:['gokuraku','kokomae'],title:'観光と生活道路',question:'安全に配慮し、資料を使って人の通行や周囲の道を比べよう。',art:'community'},
 {ids:['inamura','shichiri'],title:'海沿いの地形',question:'地図や資料で海岸と線路の向き、周囲の土地の形を比べよう。',art:'coast'},
 {ids:['enoshima','enosui'],title:'交通と見学施設',question:'駅と見学施設の位置、集合場所の確認方法を比べよう。',art:'rail'},
 {ids:['zeniarai','komachi'],title:'まちと人の目的',question:'訪れる人の目的や場所の使い方を、案内や資料で比べよう。',art:'community'},
 {ids:['kewaizaka','daibutsu-pass'],title:'二つの切通',question:'資料の写真や地図で坂・道幅・周囲の地形を比べよう。立入禁止の場所には入らない。',art:'terrain'}
];
const fields=[
 {id:'same',label:'同じところ',prompt:'二つの場所に共通することは？'},
 {id:'different',label:'違うところ',prompt:'見たことや資料から、どんな違いに気づいた？'},
 {id:'evidence',label:'考えの根拠',prompt:'どの案内図・資料・観察をもとに考えた？'},
 {id:'next',label:'次に調べたいこと',prompt:'まだわからないことは？'}
];
const limit=1000,maxPairs=60;
const goodId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
function key(ids){return Array.isArray(ids)&&ids.length===2&&ids.every(goodId)&&ids[0]!==ids[1]?[...ids].sort().join('|'):null;}
function available(lesson){const ids=new Set(lesson.places.map(p=>p.id));return presets.filter(p=>p.ids.every(id=>ids.has(id)));}
function normalize(lesson,ids){const allowed=new Set(lesson.places.map(p=>p.id));return Array.isArray(ids)?[...new Set(ids.filter(id=>goodId(id)&&allowed.has(id)))].slice(0,2):[];}
function select(lesson,current,id){const ids=normalize(lesson,current);if(!normalize(lesson,[id]).length)return ids;if(ids.includes(id))return ids.filter(x=>x!==id);if(ids.length===2)return [ids[0],id];return [...ids,id];}
function valid(book){
 if(book===undefined)return true;
 if(!book||typeof book!=='object'||Array.isArray(book)||Object.keys(book).length>maxPairs)return false;
 return Object.entries(book).every(([k,n])=>k===key(k.split('|'))&&n&&typeof n==='object'&&!Array.isArray(n)&&Object.entries(n).every(([f,v])=>fields.some(x=>x.id===f)&&typeof v==='string'&&v.length<=limit));
}
function progress(n){return fields.filter(f=>typeof n?.[f.id]==='string'&&n[f.id].trim()).length;}
function record(book,ids){const k=key(ids);return k&&Object.prototype.hasOwnProperty.call(book||{},k)?book[k]:{};}
function question(ids){const k=key(ids);return presets.find(p=>key(p.ids)===k)?.question||'二つの場所の特徴を、案内や資料で同じ視点から比べよう。';}
root.KQCompare={presets,fields,limit,maxPairs,key,available,normalize,select,valid,progress,record,question};
})(globalThis);
