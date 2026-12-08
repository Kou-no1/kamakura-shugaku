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
