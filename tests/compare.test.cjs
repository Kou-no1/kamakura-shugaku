const test=require('node:test'),assert=require('node:assert/strict');require('../src/observation.js');const C=KQCompare,lesson=require('../src/lesson.json');
test('12個の比較テーマで標準23地点すべてをカバーする',()=>{
 assert.equal(C.presets.length,12);
 assert.equal(new Set(C.presets.flatMap(p=>p.ids)).size,23);
 assert.ok(lesson.places.every(p=>C.presets.some(x=>x.ids.includes(p.id))));
 assert.ok(C.presets.every(p=>p.question&&p.art&&C.key(p.ids)));
 assert.equal(C.available({places:[{id:'hachiman'}]}).length,0);
});
test('順番を変えても同じ記録を読み、異なる組は混ぜない',()=>{
 const key=C.key(['hachiman','kencho']),book={[key]:{same:'根拠'}};
 assert.equal(C.key(['kencho','hachiman']),key);
 assert.deepEqual(C.record(book,['kencho','hachiman']),{same:'根拠'});
 assert.deepEqual(C.record(book,['hachiman','daibutsu']),{});
 assert.equal(C.key(['hachiman','hachiman']),null);
});
test('任意の二地点と未知IDを扱い、三つ目は右を入れ替える',()=>{
 assert.deepEqual(C.normalize(lesson,['unknown','hachiman','hachiman','kencho']),['hachiman','kencho']);
 assert.deepEqual(C.select(lesson,['hachiman','kencho'],'daibutsu'),['hachiman','daibutsu']);
 assert.deepEqual(C.select(lesson,['hachiman','kencho'],'hachiman'),['kencho']);
 assert.deepEqual(C.select(lesson,['hachiman'],'missing'),['hachiman']);
});
test('旧ジャーナルと正しい比較記録を許可、不正キー・文字数・型を拒否',()=>{
 const key=C.key(['hachiman','kencho']);
 assert.ok(C.valid(undefined));assert.ok(C.valid({[key]:{same:'事実',evidence:'資料'}}));
 assert.equal(C.progress({same:'　',evidence:'資料'}),1);
 for(const b of [{[key]:{invalid:'x'}},{[key]:{same:'x'.repeat(1001)}},{[key]:{same:3}},{'kencho|hachiman':{same:'x'}},{'constructor|kencho':{same:'x'}},[]])assert.equal(C.valid(b),false);
});
