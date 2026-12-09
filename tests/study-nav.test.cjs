const test=require('node:test'),assert=require('node:assert/strict');require('../src/art.js');const N=KQStudyNav;
test('学年は任意、全コースは既存画面へ接続',()=>{
 const modes=new Set(['places','missions','history','observations','fieldbook','plan','compare']);
 assert.ok(N.courses.every(c=>modes.has(c.mode)&&c.title&&c.goal&&c.art));
 assert.equal(new Set(N.courses.map(c=>c.id)).size,N.courses.length);
 assert.ok(N.stages.every(s=>s.recommend.every(id=>N.course(id))));
});
test('学年に応じた入門・歴史・発展',()=>{
 assert.equal(N.recommend('elementary34')[0].id,'first');
 assert.equal(N.recommend('elementary56')[0].id,'history');
 assert.equal(N.recommend('secondary')[0].id,'inquiry');
 assert.equal(N.recommend(null)[0].id,'first');
});
test('不正保存を無害化し学年変更でも前回コースを保持',()=>{
 assert.deepEqual(N.read({stage:'unknown',last:'constructor'}),{stage:null,last:null});
 assert.deepEqual(N.read([]),{stage:null,last:null});
 const old={stage:'elementary56',last:'history'},next=N.chooseStage(old,'secondary');
 assert.deepEqual(old,{stage:'elementary56',last:'history'});
 assert.deepEqual(next,{stage:'secondary',last:'history'});
 assert.deepEqual(N.chooseStage(next,null),{stage:null,last:'history'});
 assert.deepEqual(N.chooseCourse(next,'missing'),next);
 assert.deepEqual(N.chooseCourse(next,'reflect'),{stage:'secondary',last:'reflect'});
});

test('比較探究は小学5・6年生と中学生以上の発展入口から直接開ける',()=>{
 assert.equal(N.course('compare').mode,'compare');
 for(const id of ['elementary56','secondary'])assert.ok(N.recommend(id).some(c=>c.id==='compare'));
 assert.deepEqual(N.chooseCourse({stage:'secondary',last:'history'},'compare'),{stage:'secondary',last:'compare'});
 assert.equal(N.chooseStage({stage:'secondary',last:'compare'},'elementary56').last,'compare');
});
