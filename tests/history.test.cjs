const test=require('node:test'),assert=require('node:assert/strict');
require('../src/history.js');
const H=globalThis.KQHistory,lesson=require('../src/lesson.json');
test('8件の年表は時系列で重複IDがなく資料と地点IDが有効',()=>{assert.equal(H.events.length,8);assert.equal(new Set(H.events.map(e=>e.id)).size,8);assert.deepEqual(H.events.map(e=>e.year),[1180,1191,1192,1252,1253,1333,1902,1910]);assert.ok(H.events.every(e=>e.sources.length&&e.sources.every(s=>H.sources[s])&&e.places.every(id=>lesson.places.some(p=>p.id===id))));});
test('資料9件にhttpsと確認日がある',()=>{assert.equal(Object.keys(H.sources).length,9);assert.ok(Object.values(H.sources).every(s=>s.url.startsWith('https://')&&s.checkedAt==='2026-12-07'));});
test('4件の比較に昔・今・問い・資料がある',()=>{assert.equal(H.comparisons.length,4);assert.ok(H.comparisons.every(c=>c.then&&c.now&&c.question&&c.observe&&c.sources.every(id=>H.sources[id])&&c.places.every(id=>lesson.places.some(p=>p.id===id))));});
test('正しい順番だけを正解にする',()=>{assert.equal(H.checkOrder(H.challenge),'correct');assert.equal(H.checkOrder([...H.challenge].reverse()),'retry');});
test('未完了と不正な入力を区別',()=>{assert.equal(H.checkOrder([]),'incomplete');assert.equal(H.checkOrder(['h1192','h1192']),'invalid');assert.equal(H.checkOrder(['bad']),'invalid');assert.equal(H.checkOrder(null),'invalid');});
test('像高11.3mと人の身長1.4mを同じ比率で描く',()=>{const rows=H.heightRows();assert.equal(rows[0].metres,11.3);assert.equal(rows[0].percent,100);assert.ok(Math.abs(rows[1].percent-100*1.4/11.3)<1e-9);assert.throws(()=>H.heightRows(0));});

test('年表と比較教材に漢字の読みが割り当てられる',()=>{
 globalThis.KRDictionary=require('../src/ruby-dictionary.json');require('../src/ruby.js');
 const texts=[...Object.values(H.sources).map(s=>s.title),...H.events.flatMap(e=>[e.title,e.body]),...H.comparisons.flatMap(c=>[c.title,c.then,c.now,c.question,c.observe])];
 assert.deepEqual(texts.flatMap(s=>KR.segments(s).filter(p=>!p.reading&&/[\u3400-\u9fff々]/.test(p.base)).map(p=>p.base)),[]);
});
