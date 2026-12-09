const test=require('node:test'),assert=require('node:assert/strict');
require('../src/art.js');
const A=globalThis.KQArt;
const asset=(id='hero')=>({id,kind:'decorative-ai',title:'旅のイメージ',width:100,height:50,data:'data:image/webp;base64,AAAA'});
const pack=(...assets)=>({schema:A.schema,assets});
test('装飾イラストは独立した許可ID・形式・寸法を検証',()=>{assert.equal(A.valid(pack(asset())),true);assert.equal(A.valid(pack(asset('unknown'))),false);assert.equal(A.valid(pack(asset(),asset())),false);assert.equal(A.valid(pack({...asset(),data:'data:image/svg+xml;base64,AAAA'})),false);assert.equal(A.valid(pack({...asset(),width:0})),false);});
test('場所・テーマ・画面から導入画を選び、未登録はnull',()=>{const p=pack(asset('hero'),asset('buddha'),asset('rail'),asset('samurai'));assert.equal(A.forPlace(p,{id:'daibutsu',category:'history'}).id,'buddha');assert.equal(A.forPlace(p,{id:'hase',category:'station'}).id,'rail');assert.equal(A.forTheme(p,'samurai').id,'samurai');assert.equal(A.forTheme(p,'ocean'),null);assert.equal(A.forTab(p,'fieldbook').id,'hero');});
test('空のイラストパックは従来表示にフォールバック',()=>{assert.equal(A.valid(A.empty()),true);assert.equal(A.forTab(A.empty(),'explore'),null);assert.equal(A.forPlace(A.empty(),{id:'daibutsu',category:'history'}),null);});
