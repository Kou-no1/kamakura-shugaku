
/* Teaching package draft: local export without a server or a sales link. */
(function(root){
'use strict';
const lessons=[
  {
    "title": "第1時：鎌倉の歴史と問い",
    "aim": "史跡や地形から、自分が確かめたい問いをつくる。",
    "steps": [
      [
        "5分",
        "導入",
        "鎌倉で見たい場所はどこ？"
      ],
      [
        "10分",
        "資料調査",
        "鎌倉タイムトラベルで年表を読む。今と昔の違いは？"
      ],
      [
        "20分",
        "個人・班",
        "テーマ探究で二つ以上の場所を比べる。何を根拠にした？"
      ],
      [
        "10分",
        "まとめ",
        "探究手帳の旅の前に問い・予想・方法を記録する。"
      ]
    ],
    "assessment": "問いが具体的で、調べる方法や根拠があるか。",
    "support": "二択の場所カード、地名の読み、問いの書き出し例。"
  },
  {
    "title": "第2時：班別行動を計画する",
    "aim": "地図・時刻表・費用の条件を関連付け、自分たちで計画を立てる。",
    "steps": [
      [
        "5分",
        "導入",
        "集合時刻と予算、必須地点を確認する。"
      ],
      [
        "10分",
        "資料調査",
        "実施日の公式時刻表・地図を読み、条件を整理。"
      ],
      [
        "20分",
        "班活動",
        "班の予定表に徒歩・待ち時間・見学時間と費用を入力。"
      ],
      [
        "10分",
        "見直し",
        "別の班と根拠を確かめ、遅れた場合の対応を相談する。"
      ]
    ],
    "assessment": "時間・費用・安全の条件を踏まえ、計画を根拠とともに説明できるか。",
    "support": "架空時刻表の練習、役割カード、時間の計算欄。"
  },
  {
    "title": "第3時：発見を伝える",
    "aim": "観察したことと考えたことを分け、問いへの答えを発表する。",
    "steps": [
      [
        "5分",
        "導入",
        "旅の前の予想を読み返す。"
      ],
      [
        "10分",
        "個人",
        "旅の中のメモ・資料から根拠を選ぶ。"
      ],
      [
        "20分",
        "班活動",
        "発表カードを作り、事実と解釈を区別して伝え合う。"
      ],
      [
        "10分",
        "まとめ",
        "予想の変化や次の問いを探究手帳に記録する。"
      ]
    ],
    "assessment": "資料・観察を根拠に、自分の考えや変化を説明できるか。",
    "support": "発表の文型、口頭・図・短文など表現方法を選べるようにする。"
  }
];
const checklist=["出発地・集合場所・必須地点・実施日を確認した","実施日の時刻表、運賃、拝観料、通行可否を公式資料と下見で確認した","学校の安全計画・連絡方法・体調不良時の対応を児童と確認した","画像の撮影地・種類・出典・利用許諾を確認した","配布用HTML／JSONを作成し、児童の端末で開けるか確認した","班名・記録に不要な個人情報を含めないことを確認した","通信が使えない場合の紙資料・提出方法を準備した","旅行後の発表と記録の提出・保存方法を決めた"];
const pages=[["01","修学旅行 授業パッケージ","小学6年生／事前2時間・事後1時間のモデル。\\n学習目標：地域の歴史・地形を知り、資料から計画を立て、見学で得た根拠を用いて発表する。\\n本教材は編集・検証用試作。現地の安全計画は学校が別に作成する。"],["02","年間・単元計画への位置付け","社会：鎌倉の歴史、文化、地域の地形。\\n算数：時刻、経過時間、予算。\\n総合：問いづくり、資料収集、整理・分析、発表。\\n旅行の日程と学校の年間計画に合わせて授業時数を調整する。"],["03","事前準備チェック","CHECK"],["04","第1時　歴史と問い","LESSON0"],["05","第1時　児童用ワーク","問い：何を、なぜ調べたい？|予想：今はどう考えている？|方法：何を見たり、どんな資料を読んだりする？"],["06","第1時　史跡比較資料","鶴岡八幡宮：1180年、頼朝が今の場所へ移した。1191年に山の中腹とふもとの配置が整い、後の時代にも建物は再建された。\\n鎌倉大仏：1252年の造立開始の記録がある。完成当初は金箔で覆われ、建物の中にあった。今は屋外にある。\\n共通点・違いを資料に基づいて説明しよう。|どの部分を実際に観察したい？"],["07","第2時　班別行動の計画","LESSON1"],["08","第2時　児童用ワーク","班の出発・集合の条件を書こう。|必須地点と行きたい地点を書こう。|予定表を見て、見学時間・移動・待ち時間・予算を見直そう。"],["09","架空の時刻表チャレンジ","TRAIN"],["10","旅行当日　観察メモ","安全な場所で記入する。歩きながら操作しない。先生の指示を優先。\\n場所と資料の名前を書こう。|見たこと、聞いたこと（事実）。|自分の考え（事実を根拠に）。"],["11","第3時　発見を伝える","LESSON2"],["12","発表カード","調べた問い。|資料や観察の根拠。|わかったこと、最初の予想との違い。|次の問い。"],["13","評価・解答の手引き","第1時：問い・予想・調べ方がつながる。史跡の共通点は鎌倉時代とのつながり、違いは神社の配置と仏像。すべてが当時の建物・景観のままとは限らない。\\n第2時の架空問題：10:05に購入終了。10:12発、10:31着＋徒歩12分＝10:43、集合まで17分。500−250＝250円。10:03発は購入前、10:35発は集合に6分遅れる。\\n第3時：事実と解釈を分け、次の問いが具体的かを確認。発表方法は複数認める。\\n評価：知識・技能（資料を読み取る）、思考・判断・表現（根拠を示す）、主体的な学び（問いや計画を見直す）。得点化や一律の評価基準ではなく、授業に合わせて調整する。"],["14","出典・利用条件・公開前確認","SOURCES"]];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function lessonHTML(i){const l=lessons[i];return '<p class="aim">'+esc(l.aim)+'</p><table><thead><tr><th>時間</th><th>活動</th><th>発問・操作</th></tr></thead><tbody>'+l.steps.map(s=>'<tr>'+s.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table><h3>評価の観点</h3><p>'+esc(l.assessment)+'</p><h3>支援・配慮</h3><p>'+esc(l.support)+'</p>';}
function pageBody(page){
 const body=page[2];
 if(body==='CHECK')return '<ul class="check">'+checklist.map(s=>'<li>□ '+esc(s)+'</li>').join('')+'</ul>';
 if(/^LESSON[0-2]$/.test(body))return lessonHTML(Number(body.slice(-1)));
 if(body==='TRAIN')return '<div class="note">架空の練習資料です。実際の交通計画に使用しないでください。</div><p>10:00 駅A到着。切符購入5分。駅Bから集合場所へ徒歩12分。集合11:00。交通費予算500円。</p><table><tr><th>駅A発</th><th>駅B着</th><th>運賃</th></tr><tr><td>10:03</td><td>10:22</td><td>250円</td></tr><tr><td>10:12</td><td>10:31</td><td>250円</td></tr><tr><td>10:35</td><td>10:54</td><td>250円</td></tr></table>'+['切符購入終了時刻と、選ぶ電車・理由。','集合場所への到着時刻と、集合までの時間。','交通費の残りと、遅れそうな場合の安全な対応。'].map(x=>'<h3>'+x+'</h3><div class="write"></div>').join('');
 if(body==='SOURCES')return '<p>確認資料（2026-12-07）：鎌倉市・文化庁・高徳院・鶴岡八幡宮・鎌倉市観光協会・江ノ島電鉄。画像の転載はしていない。</p><ul>'+Object.values(root.KQHistory.sources).map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.title)+'</a></li>').join('')+'</ul><div class="note">販売前の試作。利用範囲・素材の権利・兼業許可・販売先規約・問い合わせ・訂正版の配布方法を確認する。公開URLとQR、全ページの実寸・白黒印刷・ルビは未検証。</div>';
 if(body.includes('|')){const parts=body.split('|');return parts.map(x=>'<h3>'+esc(x).replace(/\\n/g,'<br>')+'</h3><div class="write"></div>').join('');}
 return body.split('\\n').map(x=>'<p>'+esc(x)+'</p>').join('');
}
const style='*{box-sizing:border-box}body{margin:0;background:#e9edea;color:#253d35;font-family:"BIZ UDPGothic","Noto Sans JP","Yu Gothic",sans-serif;line-height:1.65}.page{width:210mm;min-height:297mm;margin:12px auto;background:white;padding:14mm 16mm 12mm;display:flex;flex-direction:column;gap:10px}.page h1,.page h3,.page p{margin:0}h1{font-size:25px;line-height:1.4;border-bottom:2px solid #285344;padding-bottom:6px}h3{font-size:15px}p,li,td,th{font-size:14px}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{border:1px solid #86968b;padding:8px;overflow-wrap:anywhere}th{background:#eff3ee}th:first-child{width:17%}th:nth-child(2){width:23%}.kicker,footer{font-size:11px;font-weight:bold;color:#285344}footer{margin-top:auto;border-top:1px solid #87958a;padding-top:7px;display:flex;justify-content:space-between}.aim,.note{border:1px solid #819287;border-left:4px solid #285344;padding:10px;border-radius:5px}.write{border:1px solid #a2ada3;min-height:27mm;border-radius:5px}.check{list-style:none;padding-left:0}.check li{padding:9px 0;border-bottom:1px solid #b3bcb5}a{color:#285344;overflow-wrap:anywhere}.print{display:block;margin:16px auto;padding:12px 24px}@page{size:A4;margin:0}@media print{body{background:white;color:black}.page{width:210mm;min-height:297mm;margin:0;break-after:page}.page:last-of-type{break-after:auto}.print{display:none}th,.note{background:white;color:black}}@media screen and (max-width:850px){.page{width:100%;min-height:auto;padding:20px;margin:8px 0}}';
function packHTML(){return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>鎌倉たびクエスト 授業パッケージ 試作</title><style>'+style+'</style></head><body><button type="button" class="print" onclick="window.print()">印刷・PDF保存</button>'+pages.map((p,i)=>'<section class="page"><div class="kicker">まなびたね 学習パックシリーズ ／ KQ-TEACHER v0.1 ／ 編集・検証用</div><h1>'+esc(p[1])+'</h1>'+pageBody(p)+'<footer><span>KQ-TEACHER 試作・未販売</span><span>'+(i+1)+' / '+pages.length+'</span></footer></section>').join('')+'</body></html>';}
root.KQTeacher={lessons,checklist,pages,packHTML,lessonHTML};
})(globalThis);
