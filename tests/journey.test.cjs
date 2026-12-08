const test=require('node:test'),assert=require('node:assert/strict');
require('../src/core.js');require('../src/schedule.js');require('../src/art.js');
const J=globalThis.KQJourney,lesson=require('../src/lesson.json');
test('目的別の5入口と計画の主入口を設計し、安定IDを維持',()=>{assert.equal(J.entries.length,5);assert.deepEqual(J.entries.map(x=>x.id),['places','missions','history','observations','fieldbook']);assert.ok(J.entries.every(x=>x.title&&x.description&&x.preview));});
test('先生の条件、追加地点、ゴールを重複なく並べる',()=>{const ids=J.orderedPlaces(lesson,['kencho','daibutsu','hachiman','enosui','kencho','unknown']);assert.equal(ids[0],lesson.mission.start);assert.equal(ids.at(-1),lesson.mission.goal);assert.equal(new Set(ids).size,ids.length);assert.ok(lesson.mission.checkpoints.every(id=>ids.includes(id)));assert.ok(ids.includes('kencho'));assert.ok(!ids.includes('unknown'));});
test('下書きは地点と出発条件だけをコピーし、時間・運賃を計算しない',()=>{const rows=J.draft(lesson,['kencho'],KQS.createRow);assert.ok(KQS.validateRows(rows));assert.equal(rows[0].start,lesson.mission.startTime);assert.ok(rows.every(r=>r.end===''&&r.fare===''&&r.minutes===''));assert.ok(rows.some(r=>r.activity==='建長寺'));});
test('成果の表示に旧記録の任意項目がなくてもよい',()=>{assert.deepEqual(J.outcomes({}),{plan:0,schedule:0,observations:0});assert.deepEqual(J.outcomes({plan:['a'],schedule:[{}],observationBook:{selected:['a','b']}}),{plan:1,schedule:1,observations:2});});


test('見学・移動の下書きは出発地からゴールまで全地点を交互の行にする',()=>{
 const ids=J.orderedPlaces(lesson,['kencho']),rows=J.detailedDraft(lesson,['kencho'],KQS.createRow),names=ids.map(id=>lesson.places.find(p=>p.id===id).name);
 assert.ok(KQS.validateRows(rows));assert.equal(rows.length,ids.length*2-1);
 assert.equal(rows[0].start,lesson.mission.startTime);
 assert.deepEqual(rows.filter(r=>r.kind==='見学').map(r=>r.from),names);
 assert.deepEqual(rows.filter(r=>r.kind==='移動').map(r=>r.activity),names.slice(1));
 assert.ok(rows.slice(1).every(r=>r.start===''));
 assert.ok(rows.every(r=>r.end===''&&r.transport===''&&r.minutes===''&&r.fare===''));
});
test('多地点の独自教材でも100行上限を超えず、全ての目的地を残す',()=>{
 const ids=Array.from({length:51},(_,i)=>'p'+i),custom={places:ids.map(id=>({id,name:id})),mission:{start:ids[0],goal:ids.at(-1),checkpoints:ids.slice(1,-1),startTime:'09:00'}};
 const rows=J.detailedDraft(custom,[],KQS.createRow);
 assert.equal(rows.length,50);assert.ok(KQS.validateRows(rows));assert.deepEqual(rows.map(r=>r.activity),ids.slice(1));
});

test('旧記録の順番を保持し、必須地点を含む順番を任意に変更できる',()=>{
 const plan=['kencho'],legacy=J.orderedPlaces(lesson,plan),m=lesson.mission;
 assert.deepEqual(legacy,[m.start,...m.checkpoints,'kencho',m.goal]);
 const first=J.movedOrder(lesson,plan,undefined,'kencho',-1);
 const second=J.movedOrder(lesson,plan,first,'kencho',-1);
 assert.deepEqual(second,['kencho',...m.checkpoints]);
 assert.deepEqual(J.orderedPlaces(lesson,plan,second),[m.start,'kencho',...m.checkpoints,m.goal]);
 assert.equal(J.movedOrder(lesson,plan,second,'kencho',-1),null);
 assert.equal(J.movedOrder(lesson,plan,second,m.start,1),null);
 assert.equal(J.movedOrder(lesson,plan,second,m.goal,-1),null);
 assert.ok(J.validOrder(lesson,second));assert.ok(J.validOrder(lesson,undefined));
 assert.equal(J.validOrder(lesson,['kencho','kencho']),false);
 assert.equal(J.validOrder(lesson,['not-a-place']),false);
 assert.equal(J.validOrder(lesson,'kencho'),false);
 assert.deepEqual(plan,['kencho']);
});
test('削除や追加後に候補順を整え、両方の下書きが同じ順番になる',()=>{
 const order=['kencho','enoshima','daibutsu'];
 const expected=[lesson.mission.start,'enoshima','daibutsu','hasedera',lesson.mission.goal];
 assert.deepEqual(J.orderedPlaces(lesson,['hasedera'],order),expected);
 const names=expected.map(id=>lesson.places.find(p=>p.id===id).name);
 assert.deepEqual(J.draft(lesson,['hasedera'],KQS.createRow,order).map(r=>r.activity),names.slice(1));
 const rows=J.detailedDraft(lesson,['hasedera'],KQS.createRow,order);
 assert.deepEqual(rows.filter(r=>r.kind==='見学').map(r=>r.from),names);
 assert.ok(KQS.validateRows(rows));
});
