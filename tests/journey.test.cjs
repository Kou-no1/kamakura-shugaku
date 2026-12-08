const test=require('node:test'),assert=require('node:assert/strict');
require('../src/core.js');require('../src/schedule.js');require('../src/art.js');
const J=globalThis.KQJourney,lesson=require('../src/lesson.json');
test('目的別の5入口と計画の主入口を設計し、安定IDを維持',()=>{assert.equal(J.entries.length,5);assert.deepEqual(J.entries.map(x=>x.id),['places','missions','history','observations','fieldbook']);assert.ok(J.entries.every(x=>x.title&&x.description&&x.preview));});
test('先生の条件、追加地点、ゴールを重複なく並べる',()=>{const ids=J.orderedPlaces(lesson,['kencho','daibutsu','hachiman','enosui','kencho','unknown']);assert.equal(ids[0],lesson.mission.start);assert.equal(ids.at(-1),lesson.mission.goal);assert.equal(new Set(ids).size,ids.length);assert.ok(lesson.mission.checkpoints.every(id=>ids.includes(id)));assert.ok(ids.includes('kencho'));assert.ok(!ids.includes('unknown'));});
test('下書きは地点と出発条件だけをコピーし、時間・運賃を計算しない',()=>{const rows=J.draft(lesson,['kencho'],KQS.createRow);assert.ok(KQS.validateRows(rows));assert.equal(rows[0].start,lesson.mission.startTime);assert.ok(rows.every(r=>r.end===''&&r.fare===''&&r.minutes===''));assert.ok(rows.some(r=>r.activity==='建長寺'));});
test('成果の表示に旧記録の任意項目がなくてもよい',()=>{assert.deepEqual(J.outcomes({}),{plan:0,schedule:0,observations:0});assert.deepEqual(J.outcomes({plan:['a'],schedule:[{}],observationBook:{selected:['a','b']}}),{plan:1,schedule:1,observations:2});});
