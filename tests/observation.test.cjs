const test=require('node:test'),assert=require('node:assert/strict');
require('../src/observation.js');
const O=globalThis.KQObservation,lesson=require('../src/lesson.json');
test('標準23地点それぞれに観察と考える活動がある',()=>{assert.equal(Object.keys(O.prompts).length,23);assert.ok(lesson.places.every(p=>O.prompts[p.id]?.length===2));assert.equal(O.forPlace({id:'custom-new'}).length,2);});
test('既存の保存記録に観察カードがなくても受け入れる',()=>{assert.equal(O.valid(undefined,lesson),true);assert.equal(O.valid(O.empty(),lesson),true);});
test('見学先を追加しても重複しない・存在しない場所を入れない',()=>{const first=lesson.places[0].id;assert.deepEqual(O.selection(lesson,[first],[first,'unknown','daibutsu']),[first,'daibutsu']);});
test('見学プランを追加すると必須地点と出発・ゴールも含む',()=>{const ids=O.planned(lesson,{plan:['daibutsu','daibutsu']});assert.equal(new Set(ids).size,ids.length);assert.ok([lesson.mission.start,...lesson.mission.checkpoints,lesson.mission.goal,'daibutsu'].every(id=>ids.includes(id)));});
test('選択を外しても記録は保持でき、訪問情報を要求しない',()=>{const b={selected:[],notes:{daibutsu:{fact:'資料を読んだ',thinking:'考えた'}}};assert.equal(O.valid(b,lesson),true);assert.equal(O.progress(b.notes.daibutsu),2);assert.equal(O.progress({fact:'　',next:'次の問い'}),1);});
test('記録の文字数とID・型を検証し不正な入力を拒否する',()=>{assert.equal(O.valid({selected:['unknown'],notes:{}},lesson),false);assert.equal(O.valid({selected:['daibutsu','daibutsu'],notes:{}},lesson),false);assert.equal(O.valid({selected:[],notes:{daibutsu:{fact:'あ'.repeat(1001)}}},lesson),false);assert.equal(O.valid({selected:[],notes:{daibutsu:{unknown:'x'}}},lesson),false);assert.equal(O.valid({selected:[],notes:{daibutsu:{fact:42}}},lesson),false);assert.equal(O.valid({selected:[],notes:{daibutsu:[]}},lesson),false);});
test('日本語と改行をJSON往復で保持',()=>{const b={selected:['daibutsu'],notes:{daibutsu:{fact:'像の形\n資料を読んだ'}}};const round=JSON.parse(JSON.stringify(b));assert.deepEqual(round,b);assert.equal(O.valid(round,lesson),true);});

test('観察・思考ポイントと記述欄の学習文章に読みが割り当てられる',()=>{
 globalThis.KRDictionary=require('../src/ruby-dictionary.json');require('../src/ruby.js');
 const texts=[...Object.values(O.prompts).flat(),...O.fields.flatMap(f=>[f.label,f.prompt]),...O.forPlace({id:'custom-new'})];
 assert.deepEqual(texts.flatMap(s=>KR.segments(s).filter(p=>!p.reading&&/[\u3400-\u9fff々]/.test(p.base)).map(p=>p.base)),[]);
});
