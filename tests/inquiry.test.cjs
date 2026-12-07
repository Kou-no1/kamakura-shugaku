const test=require('node:test'),assert=require('node:assert/strict');
require('../src/inquiry.js');
const I=globalThis.KQInquiry,lesson=require('../src/lesson.json');
test('全23地点に固有の観察ポイントがある',()=>{assert.equal(Object.keys(I.observations).length,23);assert.ok(lesson.places.every(p=>I.observations[p.id]&&I.observations[p.id].length>10));});
test('テーマ6件は安定IDで既存地点を複数比較する',()=>{const a=I.available(lesson);assert.equal(a.length,6);assert.equal(new Set(a.map(m=>m.id)).size,6);assert.ok(a.every(m=>m.places.length>=2&&m.places.every(id=>lesson.places.some(p=>p.id===id))));});
test('先生の教材から地点がなくなれば比較できないテーマを表示しない',()=>assert.deepEqual(I.available({places:[{id:'hachiman'}]}),[]));
test('旧版記録を受け入れ、不明なIDと不正な値は拒否',()=>{assert.equal(I.valid(undefined),true);assert.equal(I.valid({samurai:{question:'調べる'}}),true);assert.equal(I.valid({unknown:{question:'x'}}),false);assert.equal(I.valid({samurai:{question:'x'.repeat(2001)}}),false);assert.equal(I.valid({samurai:{question:1}}),false);});
test('進捗は記録欄だけを数え、空白を数えない',()=>assert.deepEqual(I.progress({question:' ',evidence:'資料',conclusion:'考え'}),{done:2,total:3}));
test('検索は複数語と読み・カテゴリを使える',()=>{const rows=[{id:'a',name:'鎌倉駅',category:'station',story:'電車'},{id:'b',name:'寺',category:'history',story:'電車'}];const read=s=>s==='鎌倉駅'?'かまくらえき':s;assert.equal(I.search(rows,'all','カマクラ  電車',read)[0].id,'a');assert.equal(I.search(rows,'history','カマクラ',read).length,0);assert.equal(I.search(rows,'station','',read).length,1);});
test('JSON往復で記述を維持する',()=>{const notes={ocean:{question:'海\nとまち',conclusion:'自分の考え'}};assert.deepEqual(JSON.parse(JSON.stringify(notes)),notes);assert.equal(I.valid(JSON.parse(JSON.stringify(notes))),true);});
test('先生の追加地点でも観察ポイントを表示できる',()=>assert.ok(I.observation({id:'custom-new'}).length>0));

test('観察ポイント・テーマの問い・ヒント・記述欄に読みが付く',()=>{
 globalThis.KRDictionary=require('../src/ruby-dictionary.json');require('../src/ruby.js');
 const texts=[...Object.values(I.observations),...I.missions.flatMap(m=>[m.title,m.subtitle,m.question,...m.hints]),...I.fields.flatMap(f=>[f.label,f.placeholder])];
 const missing=texts.flatMap(text=>KR.segments(text).filter(p=>!p.reading&&/[\u3400-\u9fff々]/.test(p.base)).map(p=>p.base));
 assert.deepEqual(missing,[]);
});
