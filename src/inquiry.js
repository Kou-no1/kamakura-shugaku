/* Stable inquiry data and pure helpers. Keep separate from lesson.json to preserve existing journal hashes. */
(function(root){
'use strict';
const observations={
  "hachiman": "池、橋、参道、建物の並びを地図や境内の案内図と比べよう。",
  "komachi": "道を使う人の目的や、お店の前での歩き方の工夫を考えよう。",
  "kamakura": "駅の案内図で、路線名、改札、乗り場、行き先を見分けよう。",
  "kencho": "門、参道、建物の並び、周りの山に注目しよう。",
  "kita": "駅と周辺のお寺を地図で探し、山側の道を調べよう。",
  "meigetsu": "季節が変わった庭の写真を資料で比べ、変わるものと変わらないものを見つけよう。",
  "hokoku": "駅や鶴岡八幡宮との位置関係から、地図で行き方を考えよう。",
  "yuiga": "海岸と山の位置を地図で見比べ、土地の形を言葉にしよう。",
  "daibutsu": "公式資料で像の高さや材料を調べ、人の身長と比べよう。",
  "hasedera": "案内図や写真をもとに、建物、坂、海の位置を比べよう。",
  "hase": "見学先から駅に戻る時刻、切符を買う時間、発車時刻を区別しよう。",
  "gokuraku": "地図で線路と生活道路を探し、地域の人の移動を考えよう。",
  "inamura": "海岸と線路の向き、山との位置関係を地図で比べよう。",
  "shichiri": "海岸線の形と江の島の位置を地図で確かめよう。",
  "kokomae": "写真を撮ることより、人の通行と安全を優先する行動を考えよう。",
  "koshigoe": "道路と線路が近い区間を地図で探し、安全のためのルールを考えよう。",
  "enoshima": "名前が似ている三つの駅を案内図で区別し、集合場所を確かめよう。",
  "enosui": "公式の展示案内を読み、生き物のすみかを岩場や沖などの環境と結び付けよう。",
  "island": "島、橋、海岸を地図で探し、往復の計画に必要なことを考えよう。",
  "zeniarai": "由来として伝わる話と、現在の見学で確かめられることを分けよう。",
  "genjiyama": "地図で山の上と駅の周りを比べ、道のつながりを調べよう。",
  "kewaizaka": "昔の道の幅や坂と、今の道路を写真や資料で比べよう。",
  "daibutsu-pass": "古道の形と荷物を運ぶ人の移動を、資料から想像しよう。"
};
const missions=[
  {
    "id": "samurai",
    "title": "武士のまち鎌倉",
    "subtitle": "歴史・文化",
    "color": "history",
    "places": [
      "hachiman",
      "kencho",
      "daibutsu"
    ],
    "question": "武士の時代のまちには、どのような建物や祈りの場所があったのだろう？",
    "hints": [
      "それぞれの場所について、公式資料から時代や由来を調べる。",
      "建物の役割や見た目を比べ、同じところと違うところを探す。",
      "わかったことと、まだわからないことを分けて説明する。"
    ]
  },
  {
    "id": "terrain",
    "title": "山に囲まれたまち",
    "subtitle": "地形・歴史",
    "color": "terrain",
    "places": [
      "genjiyama",
      "kewaizaka",
      "daibutsu-pass"
    ],
    "question": "山の多い鎌倉で、昔の人はどのようにまちへ出入りしたのだろう？",
    "hints": [
      "山、駅、切通の位置を地図で見つける。",
      "写真や資料で坂や道幅を比べ、昔の移動を想像する。",
      "現地の通行可否は先生が最新情報で確認する。"
    ]
  },
  {
    "id": "ocean",
    "title": "海とともに生きる",
    "subtitle": "自然・環境",
    "color": "ocean",
    "places": [
      "yuiga",
      "island",
      "enosui"
    ],
    "question": "海の近くにあるまちと海の中の生き物は、土地や水の環境とどう関わっている？",
    "hints": [
      "地図で浜辺、島、海の位置を比べる。",
      "水族館の資料から生き物のすみかを調べる。",
      "陸の地形と海の中の環境を、自分の言葉や図で説明する。"
    ]
  },
  {
    "id": "rail",
    "title": "江ノ電のひみつ",
    "subtitle": "交通・算数",
    "color": "rail",
    "places": [
      "kamakura",
      "hase",
      "koshigoe",
      "enoshima"
    ],
    "question": "電車は観光する人と地域の人の暮らしを、どのようにつないでいる？",
    "hints": [
      "地図で駅と線路の向きを追う。",
      "公式時刻表で方向、平日と休日、発車と到着の欄を確かめる。",
      "乗る前と降りた後の徒歩時間も自分で考える。"
    ]
  },
  {
    "id": "community",
    "title": "観光と暮らし",
    "subtitle": "社会・安全",
    "color": "town",
    "places": [
      "komachi",
      "gokuraku",
      "kokomae"
    ],
    "question": "観光に来た人と地域で暮らす人が、気持ちよく過ごすためには何が必要？",
    "hints": [
      "場所を使う人の目的の違いを想像する。",
      "通行の妨げにならない行動を具体的に考える。",
      "混雑したときは写真や寄り道より安全と先生の指示を優先する。"
    ]
  },
  {
    "id": "planning",
    "title": "班別行動チャレンジ",
    "subtitle": "算数・総合",
    "color": "plan",
    "places": [
      "hachiman",
      "daibutsu",
      "hase",
      "enoshima",
      "enosui"
    ],
    "question": "見学したい場所を巡り、集合時刻と予算を守るにはどんな計画がよい？",
    "hints": [
      "先生の条件と地図を確認し、行きたい場所の優先順位を決める。",
      "公式資料で時間や運賃を調べ、移動と見学を分けて自分で計算する。",
      "班の予定表で見直し、予定が変わったときの相談方法も考える。"
    ]
  }
];
const fields=[
  {
    "id": "question",
    "label": "自分の問い",
    "placeholder": "このテーマで、特に調べたいことは？"
  },
  {
    "id": "evidence",
    "label": "資料・観察の根拠",
    "placeholder": "何を見たり、どの資料を読んだりした？"
  },
  {
    "id": "conclusion",
    "label": "比べてわかったこと",
    "placeholder": "同じところ、違うところ、まだわからないことは？"
  }
];
const limit=2000;
const missionIds=new Set(missions.map(m=>m.id)),fieldIds=new Set(fields.map(f=>f.id));
function valid(notes){
 if(notes===undefined)return true;
 if(!notes||typeof notes!=='object'||Array.isArray(notes))return false;
 return Object.entries(notes).every(([id,entry])=>missionIds.has(id)&&entry&&typeof entry==='object'&&!Array.isArray(entry)&&Object.entries(entry).every(([key,v])=>fieldIds.has(key)&&typeof v==='string'&&v.length<=limit));
}
function available(lesson){
 const ids=new Set(lesson.places.map(p=>p.id));
 return missions.map(m=>({...m,places:m.places.filter(id=>ids.has(id))})).filter(m=>m.places.length>=2);
}
function progress(entry){
 const safe=entry&&typeof entry==='object'?entry:{};
 return {done:fields.filter(f=>typeof safe[f.id]==='string'&&safe[f.id].trim()).length,total:fields.length};
}
function observation(place){
 return Object.prototype.hasOwnProperty.call(observations,place.id)?observations[place.id]:'場所の案内図や資料を見て、自分の問いの手がかりを探そう。';
}
function norm(v){return String(v??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96)).trim();}
function search(places,category,query,reading=x=>x){
 const q=norm(query),terms=q.split(/\s+/).filter(Boolean);
 return places.filter(p=>{
  if(category!=='all'&&p.category!==category)return false;
  const values=[p.name,p.headline,p.story,p.question,observation(p)].filter(v=>typeof v==='string');
  const hay=norm(values.concat(values.map(reading)).join(' '));
  return terms.every(term=>hay.includes(term));
 });
}
root.KQInquiry={observations,missions,fields,limit,valid,available,progress,observation,search};
})(globalThis);
