/* Source-checked historical field guide; no changes to lesson hashes or saved journal schema. */
(function(root){
'use strict';
const sources={
  "city": {
    "title": "鎌倉市の歴史",
    "url": "https://www.city.kamakura.kanagawa.jp/rekibun-rekishi.html",
    "checkedAt": "2026-12-07"
  },
  "shrine": {
    "title": "文化庁 日本遺産・鶴岡八幡宮",
    "url": "https://japan-heritage.bunka.go.jp/ja/culturalproperties/result/1851/",
    "checkedAt": "2026-12-07"
  },
  "shrineNow": {
    "title": "鶴岡八幡宮・宝物",
    "url": "https://www.hachimangu.or.jp/sightseeing/homotsu/",
    "checkedAt": "2026-12-07"
  },
  "buddha": {
    "title": "高徳院・鎌倉大仏と高徳院",
    "url": "https://www.kotoku-in.jp/about.html",
    "checkedAt": "2026-12-07"
  },
  "gold": {
    "title": "高徳院・鎌倉大仏と歴史資料",
    "url": "https://www.kotoku-in.jp/history.html",
    "checkedAt": "2026-12-07"
  },
  "temple": {
    "title": "鎌倉市観光協会・建長寺",
    "url": "https://www.trip-kamakura.com/facility/detail.php?id=20",
    "checkedAt": "2026-12-07"
  },
  "pass": {
    "title": "文化庁 日本遺産・大仏切通",
    "url": "https://japan-heritage.bunka.go.jp/ja/culturalproperties/result/1886/",
    "checkedAt": "2026-12-07"
  },
  "pass2": {
    "title": "文化庁 日本遺産・仮粧坂",
    "url": "https://japan-heritage.bunka.go.jp/ja/culturalproperties/result/1885/",
    "checkedAt": "2026-12-07"
  },
  "rail": {
    "title": "江ノ電博物館・鉄道施設情報",
    "url": "https://www.enoden.co.jp/fan/museum/facilities/",
    "checkedAt": "2026-12-07"
  }
};
const events=[
  {
    "id": "h1180",
    "year": 1180,
    "title": "頼朝が鎌倉へ",
    "body": "源頼朝は鎌倉に入り、鶴岡八幡宮を今の場所へ移した。",
    "sources": [
      "shrine"
    ],
    "places": [
      "hachiman"
    ]
  },
  {
    "id": "h1191",
    "year": 1191,
    "title": "八幡宮の配置が整う",
    "body": "火事の後、山の中腹とふもとに社殿を整えた。今につながる配置が生まれた。",
    "sources": [
      "shrine",
      "shrineNow"
    ],
    "places": [
      "hachiman"
    ]
  },
  {
    "id": "h1192",
    "year": 1192,
    "title": "征夷大将軍になる",
    "body": "源頼朝が征夷大将軍に任じられた。武士による政治の仕組みは、それより前から少しずつ整えられていた。",
    "sources": [
      "city"
    ],
    "places": [
      "hachiman",
      "genjiyama"
    ]
  },
  {
    "id": "h1252",
    "year": 1252,
    "title": "大仏づくりの記録",
    "body": "『吾妻鏡』に青銅の大仏づくりが始まったことが記されている。作者など、まだわからないこともある。",
    "sources": [
      "buddha"
    ],
    "places": [
      "daibutsu"
    ]
  },
  {
    "id": "h1253",
    "year": 1253,
    "title": "建長寺が開かれる",
    "body": "北条時頼が中国から僧を迎え、建長寺を開いた。中国から伝わった文化を学ぶ場所でもあった。",
    "sources": [
      "temple",
      "city"
    ],
    "places": [
      "kencho"
    ]
  },
  {
    "id": "h1333",
    "year": 1333,
    "title": "鎌倉幕府が終わる",
    "body": "鎌倉幕府は滅びた。その後も社寺や道などは受け継がれ、まちは姿を変えていった。",
    "sources": [
      "city"
    ],
    "places": []
  },
  {
    "id": "h1902",
    "year": 1902,
    "title": "江ノ電が開通する",
    "body": "藤沢と江ノ島を結ぶ区間で江ノ電が開通した。昔の道に加え、鉄道という移動の手段が生まれた。",
    "sources": [
      "rail"
    ],
    "places": [
      "enoshima"
    ]
  },
  {
    "id": "h1910",
    "year": 1910,
    "title": "鎌倉までつながる",
    "body": "江ノ電は鎌倉の小町まで全線が開通した。当時の終点と今の駅の位置は同じとは限らない。",
    "sources": [
      "rail"
    ],
    "places": [
      "kamakura",
      "hase"
    ]
  }
];
const comparisons=[
  {
    "id": "shrine",
    "title": "神社の場所はどう受け継がれた？",
    "places": [
      "hachiman"
    ],
    "then": "頼朝の時代に、山の中腹とふもとの社殿の配置が整えられた。",
    "now": "配置は今につながるが、火事などの後に建物が再建されてきた。",
    "observe": "境内図で山と参道の位置を確かめ、配置と建物が建てられた時代を区別する。",
    "question": "今の建物から、昔のまちづくりについて何を考えられる？",
    "sources": [
      "shrine",
      "shrineNow"
    ]
  },
  {
    "id": "buddha",
    "title": "大仏は昔と同じ姿なの？",
    "places": [
      "daibutsu"
    ],
    "then": "高徳院の資料では、完成当初は金箔で覆われ、建物の中に安置されていた。",
    "now": "現在は屋外にあり、昔の建物は残っていない。像そのものは造立当初の姿をおおむね保っている。",
    "observe": "顔や手の形、材料の色を写真や公式資料で確かめる。大きさは台座を含まない像の高さで比べる。",
    "question": "同じ像でも時代によって見え方が変わるのはなぜ？",
    "sources": [
      "buddha",
      "gold"
    ]
  },
  {
    "id": "temple",
    "title": "お寺から中国とのつながりを探そう",
    "places": [
      "kencho"
    ],
    "then": "建長寺は1253年に開かれた。中国の禅寺にならった建物の配置だったと考えられている。",
    "now": "現在の建物の多くは、後の時代に建て直したり移したりしたものである。",
    "observe": "案内図で門と建物の並びを調べ、建物ができた年とお寺が開かれた年を比べる。",
    "question": "昔の文化は、建物を建て直しても受け継がれるのだろうか？",
    "sources": [
      "temple"
    ]
  },
  {
    "id": "pass",
    "title": "山を越える道にはどんな意味がある？",
    "places": [
      "kewaizaka",
      "daibutsu-pass"
    ],
    "then": "山に囲まれた鎌倉と外の地域を結ぶために、山を切り開いた道が使われた。",
    "now": "昔の道の一部が史跡として残っている。今の通行可否や安全は別に確認する。",
    "observe": "昔の道幅や坂の形を資料で調べ、今の道路との違いから人や物の移動を考える。",
    "question": "地形は、まちの守りや人の移動にどう関係していた？",
    "sources": [
      "pass",
      "pass2"
    ]
  }
];
const challenge=['h1192','h1252','h1333','h1902'];
function checkOrder(ids){
 if(!Array.isArray(ids)||ids.length>challenge.length||new Set(ids).size!==ids.length||ids.some(id=>!challenge.includes(id)))return 'invalid';
 if(ids.length<challenge.length)return 'incomplete';
 return ids.every((id,i)=>id===challenge[i])?'correct':'retry';
}
function heightRows(person=1.4){
 if(!Number.isFinite(person)||person<1||person>2)throw Error('身長は1〜2mの範囲にしてください。');
 return [{id:'buddha',metres:11.3,percent:100},{id:'person',metres:person,percent:100*person/11.3}];
}
root.KQHistory={sources,events,comparisons,challenge,checkOrder,heightRows};
})(globalThis);
