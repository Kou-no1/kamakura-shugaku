"""Chromium smoke checks and print artifacts; no real student data or external services."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading, json, subprocess, re, traceback
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa-artifacts'
OUT.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
results=[]
def case(name,fn):
    try:
        fn()
        results.append({'name':name,'status':'pass'})
        print('PASS',name,flush=True)
    except Exception as exc:
        results.append({'name':name,'status':'fail','error':str(exc)})
        print('FAIL',name,flush=True)
        traceback.print_exc()

def route_local(route):
    if route.request.url.startswith((base+'/', 'data:', 'blob:')):
        route.continue_()
    else:
        route.abort()

def new_page(browser,width=1440,height=900,no_art=False):
    ctx=browser.new_context(viewport={'width':width,'height':height},accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',route_local)
    if no_art:
        ctx.add_init_script("""if(location.origin.startsWith('http://127.0.0.1:')){const t=document.createElement('template');localStorage.setItem('kq:art:v1:kamakura-demo-v1', JSON.stringify({schema:'kamakura-art-pack/1',assets:[]}));}""")
    page=ctx.new_page()
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('dialog',lambda dialog:dialog.accept())
    page.goto(base+'/index.html',wait_until='domcontentloaded')
    page.locator('.nav-btn').first.wait_for()
    return ctx,page,errors

def plain(locator):
    return locator.evaluate("el => {const copy=el.cloneNode(true);copy.querySelectorAll('rt,rp').forEach(n=>n.remove());return copy.textContent}")

def act(page,name,extra=''):
    return page.locator('[data-action="'+name+'"]'+extra).first
def click(page,name,extra=''):
    act(page,name,extra).click()
def tab(page,name):
    click(page,'tab','[data-tab="'+name+'"].nav-btn')
def mode(page,name):
    tab(page,'discover')
    click(page,'discoverMode','[data-mode="'+name+'"]')
def check_overflow(page,label):
    dims=page.evaluate('''() => ({viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})''')
    assert dims['scroll']<=dims['viewport']+3,(label,dims)
def download(page,name,extra=''):
    with page.expect_download() as info:
        click(page,name,extra)
    d=info.value
    path=OUT/d.suggested_filename
    d.save_as(path)
    return path

def widths(browser,width):
    ctx,p,errors=new_page(browser,width,900)
    try:
        check_overflow(p,'map')
        assert p.locator('.nav-btn').count()==5
        assert p.locator('#world-map').is_visible()
        p.screenshot(path=str(OUT/f'{width}-map.png'),full_page=True)
        for m in ['places','missions','history','observations']:
            mode(p,m)
            assert p.locator('.discover-mode.selected').get_attribute('data-mode')==m
            check_overflow(p,m)
        p.screenshot(path=str(OUT/f'{width}-observations.png'),full_page=True)
        tab(p,'fieldbook')
        assert p.locator('#field-question').is_visible()
        check_overflow(p,'fieldbook')
        tab(p,'schedule')
        click(p,'scheduleAdd')
        assert p.locator('[data-srow="0"][data-sfield="start"]').is_visible()
        check_overflow(p,'schedule')
        p.screenshot(path=str(OUT/f'{width}-schedule.png'),full_page=True)
        assert not errors,errors
    finally:ctx.close()

def record_roundtrip(browser):
    ctx,p,errors=new_page(browser,390,844)
    try:
        tab(p,'fieldbook')
        p.locator('#field-question').fill('鎌倉の道を調べる')
        assert plain(p.locator('#field-print-question'))=='鎌倉の道を調べる'
        mode(p,'observations')
        click(p,'observationToggle','[data-id="daibutsu"]')
        p.locator('#observation-daibutsu-fact').fill('資料で高さを確認した')
        click(p,'observationToggle','[data-id="daibutsu"]')
        assert p.locator('#observation-daibutsu-fact').count()==0
        click(p,'observationToggle','[data-id="daibutsu"]')
        assert p.locator('#observation-daibutsu-fact').input_value()=='資料で高さを確認した'
        p.reload(wait_until='domcontentloaded')
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()=='鎌倉の道を調べる'
        mode(p,'observations')
        assert p.locator('#observation-daibutsu-fact').input_value()=='資料で高さを確認した'
        tab(p,'journal')
        path=download(p,'journalExport')
        record=json.loads(path.read_text())
        assert record['fieldbook']['question']=='鎌倉の道を調べる'
        assert record['observationBook']['notes']['daibutsu']['fact']=='資料で高さを確認した'
        assert record['schema']=='kamakura-journal/1'
        # Import in a fresh context: the original page persists on unload.
        assert not errors,errors
        ctx.close()
        ctx,p,errors=new_page(browser,390,844)
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()==''
        tab(p,'journal')
        p.locator('#journal-import').set_input_files(str(path))
        p.wait_for_function("""() => Object.keys(localStorage).some(k=>k.startsWith('kq:journal:')&&JSON.parse(localStorage.getItem(k)).fieldbook?.question==='鎌倉の道を調べる')""")
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()=='鎌倉の道を調べる'
        assert not errors,errors
    finally:ctx.close()

def protect_corrupt(browser):
    ctx,p,errors=new_page(browser)
    try:
        tab(p,'fieldbook')
        p.locator('#field-question').fill('保存テスト')
        key=p.evaluate("() => Object.keys(localStorage).find(k=>k.startsWith('kq:journal:'))")
        assert key
        ctx.close()
        ctx=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
        ctx.route('**/*',route_local)
        ctx.add_init_script("if(location.origin.startsWith('http://127.0.0.1:'))localStorage.setItem("+json.dumps(key)+",' {broken');")
        p=ctx.new_page()
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda exc:errors.append(str(exc)))
        p.goto(base+'/index.html',wait_until='domcontentloaded')
        assert p.locator('.recovery-panel').is_visible()
        tab(p,'fieldbook')
        p.locator('#field-question').fill('新しい入力')
        assert p.evaluate("(k)=>localStorage.getItem(k)",key)==' {broken'
        raw=download(p,'recoveryExport')
        assert raw.read_text()==' {broken'
        assert not errors,errors
    finally:ctx.close()

def history_quiz(browser):
    ctx,p,errors=new_page(browser)
    try:
        mode(p,'history')
        assert p.locator('.history-event').count()==8
        for eid in ['h1192','h1252','h1333','h1902']:
            click(p,'historyPick','[data-id="'+eid+'"]')
        click(p,'historyCheck')
        assert '正しい順番' in plain(p.locator('#history-feedback'))
        click(p,'historyUse','[data-id="buddha"]')
        assert p.locator('#field-question').input_value()
        tab(p,'explore')
        click(p,'quizOpen')
        click(p,'quizLevel','[data-level="easy"]')
        click(p,'quizAnswer','[data-choice="0"]')
        click(p,'quizNext')
        assert p.locator('[data-action="quizAnswer"]').count()==4
        assert not errors,errors
    finally:ctx.close()

def pdf_pages(browser,filename,expected):
    ctx=browser.new_context(viewport={'width':1440,'height':900})
    ctx.route('**/*',route_local)
    p=ctx.new_page()
    try:
        p.goto(base+'/docs/'+filename+'.html',wait_until='load')
        p.evaluate('document.fonts.ready')
        assert p.locator('section.page').count()==expected
        path=OUT/(filename+'.pdf')
        p.pdf(path=str(path),prefer_css_page_size=True,print_background=True)
        meta=subprocess.check_output(['pdfinfo',str(path)],text=True)
        pages=int(re.search(r'^Pages:\s+(\d+)',meta,re.M).group(1))
        print(filename,'PDF pages:',pages,flush=True)
        subprocess.run(['pdftoppm','-r','110','-png',str(path),str(OUT/filename)],check=True)
        assert pages==expected,(filename,pages,expected)
        # All PDF pages should have extractable text; visual review remains separate.
        for i in range(1,pages+1):
            content=subprocess.check_output(['pdftotext','-f',str(i),'-l',str(i),str(path),'-'],text=True)
            assert content.strip('\x0c \n\t'),(filename,i,'blank page')
    finally:ctx.close()


def keyboard_cards(browser):
    ctx,p,errors=new_page(browser,320,844)
    try:
        mode(p,'observations')
        click(p,'observationPlan')
        assert p.locator('.observation-jumps button').count()>=4
        click(p,'observationJump','[data-id="daibutsu"]')
        assert p.evaluate("document.activeElement.id")=='observation-daibutsu-fact'
        p.locator('#observation-daibutsu-fact').fill('資料で形を確認した')
        click(p,'observationBack')
        assert p.evaluate("document.activeElement.dataset.action")=='observationToggle'
        tab(p,'explore')
        point=p.locator('.map-point[data-id="hachiman"]').first
        point.focus()
        p.keyboard.press('Enter')
        assert p.get_by_role('dialog').is_visible()
        assert p.locator('dialog').get_attribute('aria-labelledby')=='active-modal-title'
        p.keyboard.press('Escape')
        p.locator('dialog').wait_for(state='detached')
        p.wait_for_function("document.activeElement?.dataset?.id==='hachiman'")
        assert not errors,errors
    finally:ctx.close()

def test_png():
    # A synthetic 1px PNG for transport tests, not a teaching image.
    import struct,zlib,base64
    def chunk(kind,content):
        return struct.pack('>I',len(content))+kind+content+struct.pack('>I',zlib.crc32(kind+content)&0xffffffff)
    raw=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b'\x00\x33\x66\x99'))+chunk(b'IEND',b'')
    return 'data:image/png;base64,'+base64.b64encode(raw).decode()

def asset(id,title):
    return {'id':id,'placeId':'daibutsu','comparisonId':'buddha','kind':'reconstruction','title':title,'caption':'QA synthetic test image','credit':'QA fixture','source':'https://example.org/','sourceCheckedAt':'2026-12-08','reviewStatus':'draft','licenseStatus':'unchecked','originalWidth':1,'originalHeight':1,'webWidth':1,'webHeight':1,'data':test_png()}

def visual_offline(browser):
    ctx,p,errors=new_page(browser,no_art=True)
    try:
        tab(p,'fieldbook')
        p.locator('#field-question').fill('PRIVATE-QA-JOURNAL-DO-NOT-EXPORT')
        click(p,'teacher')
        click(p,'visualLibrary')
        pack={'schema':'kamakura-visual-pack/1','assets':[asset('qa-asset-approved','QA approved'),asset('qa-asset-hidden','QA hidden')]}
        p.locator('#visual-import').set_input_files({'name':'qa-visual.json','mimeType':'application/json','buffer':json.dumps(pack).encode()})
        act(p,'visualEnable','[data-id="qa-asset-approved"]').wait_for()
        assert act(p,'visualEnable','[data-id="qa-asset-hidden"]').is_visible()
        click(p,'close')
        mode(p,'places')
        card=p.locator('.spot-card[data-id="daibutsu"]')
        assert card.locator('img').count()==0
        click(p,'teacher')
        click(p,'visualLibrary')
        click(p,'visualEnable','[data-id="qa-asset-approved"]')
        act(p,'visualDisable','[data-id="qa-asset-approved"]').wait_for()
        path=download(p,'lessonHTML')
        markup=path.read_text()
        assert 'qa-asset-approved' in markup
        assert 'qa-asset-hidden' not in markup
        assert 'PRIVATE-QA-JOURNAL-DO-NOT-EXPORT' not in markup
        assert not re.search(r'<script\b[^>]*\bsrc=',markup)
        click(p,'close')
        mode(p,'places')
        card=p.locator('.spot-card[data-id="daibutsu"]')
        assert card.locator('img').count()==1
        card.click()
        assert '復元イメージ' in plain(p.locator('#spot-gallery .media-gallery-head'))
        click(p,'galleryZoom')
        assert p.locator('#spot-gallery').get_attribute('data-zoom')=='yes'
        click(p,'close')
        assert not errors,errors
        ctx.close()
        # New file-origin, offline, with no localStorage from the teacher.
        ctx=browser.new_context(viewport={'width':390,'height':844},offline=True,accept_downloads=True)
        p=ctx.new_page()
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda exc:errors.append(str(exc)))
        p.goto(path.as_uri(),wait_until='domcontentloaded')
        mode(p,'places')
        card=p.locator('.spot-card[data-id="daibutsu"]')
        assert card.locator('img').count()==1
        assert card.locator('img').evaluate('img=>img.complete&&img.naturalWidth===1')
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()==''
        p.locator('#field-question').fill('オフラインの記録')
        mode(p,'history')
        assert p.locator('.history-event').count()==8
        assert p.locator('.historical-figure').count()==1
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()=='オフラインの記録'
        tab(p,'explore')
        assert p.locator('#world-map').is_visible()
        assert not errors,errors
    finally:ctx.close()

def dynamic_print(browser):
    ctx,p,errors=new_page(browser,390,844)
    try:
        tab(p,'fieldbook')
        p.locator('#field-question').fill('紙面確認の問い')
        p.locator('#field-conclusion').fill('紙面確認の結論')
        p.evaluate('document.fonts.ready')
        p.pdf(path=str(OUT/'fieldbook-print.pdf'),format='A4',print_background=True,margin={'top':'10mm','bottom':'10mm','left':'10mm','right':'10mm'})
        text=subprocess.check_output(['pdftotext',str(OUT/'fieldbook-print.pdf'),'-'],text=True)
        assert '紙面確認の問い' in re.sub(r'\s','',text)
        assert '紙面確認の結論' in re.sub(r'\s','',text)
        mode(p,'observations')
        click(p,'observationToggle','[data-id="daibutsu"]')
        click(p,'observationToggle','[data-id="hachiman"]')
        p.locator('#observation-daibutsu-fact').fill('紙面確認の観察記録')
        p.locator('#observation-hachiman-thinking').fill('紙面確認の考え')
        assert p.locator('.observation-card-name').count()==2
        p.evaluate('document.fonts.ready')
        p.pdf(path=str(OUT/'observation-print.pdf'),format='A4',print_background=True,margin={'top':'10mm','bottom':'10mm','left':'10mm','right':'10mm'})
        text=subprocess.check_output(['pdftotext',str(OUT/'observation-print.pdf'),'-'],text=True)
        assert '紙面確認の観察記録' in re.sub(r'\s','',text)
        assert '紙面確認の考え' in re.sub(r'\s','',text)
        for name in ['fieldbook-print','observation-print']:
            subprocess.run(['pdftoppm','-r','110','-png',str(OUT/(name+'.pdf')),str(OUT/name)],check=True)
        assert not errors,errors
    finally:ctx.close()


def legacy_upgrade(browser):
    # The exact previous main HTML is fetched from the immutable commit in CI.
    old=ROOT/'qa-artifacts'/'legacy-main.html'
    assert old.is_file(),'Previous main fixture missing'
    ctx=browser.new_context(viewport={'width':1280,'height':900},accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',route_local)
    p=ctx.new_page()
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    try:
        p.goto(base+'/qa-artifacts/legacy-main.html',wait_until='domcontentloaded')
        p.locator('.nav-btn').first.wait_for()
        p.locator('#team-name').fill('旧版QA班')
        tab(p,'schedule')
        click(p,'scheduleAdd')
        p.locator('[data-srow="0"][data-sfield="start"]').fill('09:10')
        p.locator('[data-srow="0"][data-sfield="activity"]').fill('旧版の予定')
        tab(p,'journal')
        p.locator('#reflection').fill('旧版の振り返り')
        keys=p.evaluate("() => Object.keys(localStorage).filter(k=>k.startsWith('kq:journal:'))")
        assert len(keys)==1,keys
        before=p.evaluate("(k)=>JSON.parse(localStorage.getItem(k))",keys[0])
        assert before['team']=='旧版QA班'
        assert before['reflection']=='旧版の振り返り'
        assert before['schedule'][0]['activity']=='旧版の予定'
        p.goto(base+'/index.html',wait_until='domcontentloaded')
        tab(p,'journal')
        assert p.locator('#reflection').input_value()=='旧版の振り返り'
        assert p.locator('#team-name').input_value()=='旧版QA班'
        tab(p,'schedule')
        assert p.locator('[data-srow="0"][data-sfield="start"]').input_value()=='09:10'
        assert p.locator('[data-srow="0"][data-sfield="activity"]').input_value()=='旧版の予定'
        tab(p,'fieldbook')
        p.locator('#field-question').fill('新版の問い')
        after=p.evaluate("(k)=>JSON.parse(localStorage.getItem(k))",keys[0])
        assert after['fieldbook']['question']=='新版の問い'
        assert after['reflection']==before['reflection']
        assert after['schedule']==before['schedule']
        assert after['lessonHash']==before['lessonHash']
        assert p.evaluate("() => Object.keys(localStorage).filter(k=>k.startsWith('kq:journal:'))")==keys
        assert not errors,errors
    finally:ctx.close()


def decorative_art(browser):
    ctx,p,errors=new_page(browser,390,844)
    try:
        tab(p,'fieldbook')
        p.locator('#field-question').fill('ART-QA-LEARNING-NOTE')
        click(p,'teacher')
        click(p,'artLibrary')
        pack={'schema':'kamakura-art-pack/1','assets':[{'id':id,'kind':'decorative-ai','title':'QA image','width':1,'height':1,'data':test_png()} for id in ['hero','shrine','buddha','samurai','history','observation','planning','notebook']]}
        p.locator('#art-import').set_input_files({'name':'qa-art.json','mimeType':'application/json','buffer':json.dumps(pack).encode()})
        # Bundled illustrations are already present before async import/confirmation.
        # Wait for the actual replacement, not merely for the first figure.
        p.wait_for_function("document.querySelectorAll('.journey-art-library figure').length === 8")
        assert p.locator('.journey-art-library figure').count()==8
        path=download(p,'lessonHTML')
        markup=path.read_text()
        assert 'kamakura-art-pack/1' in markup
        assert 'ART-QA-LEARNING-NOTE' not in markup
        click(p,'close')
        tab(p,'explore')
        assert p.locator('.journey-home .journey-panorama img').count()==1
        click(p,'artDiscover','[data-mode="places"]')
        card=p.locator('.spot-card[data-id="daibutsu"]')
        assert card.locator('.journey-spot img').count()==1
        card.click()
        assert p.locator('.journey-detail img').count()==1
        click(p,'close')
        mode(p,'missions')
        assert p.locator('.inquiry-card[data-id="samurai"] .journey-theme img').count()==1
        mode(p,'history')
        assert p.locator('.history-hero .journey-section img').count()==1
        mode(p,'observations')
        assert p.locator('.observation-hero .journey-section img').count()==1
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()=='ART-QA-LEARNING-NOTE'
        check_overflow(p,'decorated fieldbook')
        assert not errors,errors
        ctx.close()
        ctx=browser.new_context(viewport={'width':390,'height':844},offline=True)
        p=ctx.new_page()
        p.goto(path.as_uri(),wait_until='domcontentloaded')
        assert p.locator('.journey-home .journey-panorama img').count()==1
        tab(p,'fieldbook')
        assert p.locator('#field-question').input_value()==''
    finally:ctx.close()


def purpose_cta(browser,width,height):
    ctx,p,errors=new_page(browser,width,height,no_art=True)
    try:
        hero=p.locator('[data-purpose="plan"]')
        assert hero.count()==1
        assert p.locator('.journey-shortcut').count()==5
        assert p.locator('.journey-home .journey-panorama').count()==0
        bounds=hero.bounding_box()
        assert bounds['width']>=48 and bounds['height']>=48 and bounds['y']>=0 and bounds['y']+bounds['height']<=height+2,(width,height,bounds)
        for b in p.locator('.journey-shortcut').all():
            rect=b.bounding_box()
            assert rect['width']>=48 and rect['height']>=48
        check_overflow(p,'purpose home')
        p.screenshot(path=str(OUT/f'cta-after-{width}x{height}.png'),full_page=True)
        hero.click()
        assert p.locator('.plan-workflow').is_visible()
        optional=p.locator('[data-action="planToggle"][data-id="kencho"]')
        assert optional.get_attribute('aria-pressed')=='false'
        optional.click()
        assert p.locator('[data-action="planToggle"][data-id="kencho"]').get_attribute('aria-pressed')=='true'
        check_overflow(p,'plan dialog')
        click(p,'planSchedule')
        assert p.locator('#schedule').is_visible()
        activities=p.locator('[data-sfield="activity"]').evaluate_all("els=>els.map(el=>el.value)")
        assert '建長寺' in activities
        assert '建長寺の見学' in activities
        kinds=p.locator('[data-sfield="kind"]').evaluate_all("els=>els.map(el=>el.value)")
        assert kinds[0]=='見学' and kinds[1]=='移動'
        assert p.locator('[data-sfield="transport"]').evaluate_all("els=>els.every(el=>el.value==='')")
        assert p.locator('[data-sfield="end"]').evaluate_all("els=>els.every(el=>el.value==='')")
        p.locator('[data-srow="0"][data-sfield="evidence"]').fill('CTA QA 根拠')
        tab(p,'explore')
        hero.click()
        click(p,'planSchedule')
        assert p.locator('[data-srow="0"][data-sfield="evidence"]').input_value()=='CTA QA 根拠'
        tab(p,'explore')
        hero.click()
        click(p,'planObservation')
        assert p.locator('#observation-card-kencho').count()==1
        p.locator('#observation-kencho-fact').fill('CTA QA 観察')
        tab(p,'explore')
        click(p,'artDiscover','[data-mode="observations"]')
        assert p.locator('#observation-kencho-fact').input_value()=='CTA QA 観察'
        tab(p,'explore')
        click(p,'journeyFieldbook')
        assert p.locator('#field-question').is_visible()
        assert not errors,errors
    finally:ctx.close()

def reordered_plan_roundtrip(browser):
    ctx,p,errors=new_page(browser,390,844,no_art=True)
    try:
        p.locator('[data-purpose="plan"]').click()
        click(p,'planToggle','[data-id="kencho"]')
        def order():
            return p.locator('.plan-order-list > li').evaluate_all("els=>els.map(el=>el.dataset.planPlace)")
        assert order()==['hachiman','daibutsu','enoshima','kencho','enosui']
        click(p,'planOrderMove','[data-id="kencho"][data-delta="-1"]')
        click(p,'planOrderMove','[data-id="kencho"][data-delta="-1"]')
        assert order()==['hachiman','kencho','daibutsu','enoshima','enosui']
        assert p.locator('[data-action="planOrderMove"][data-id="kencho"][data-delta="-1"]').is_disabled()
        assert p.locator('[data-action="planOrderRemove"][data-id="daibutsu"]').count()==0
        assert p.locator('[data-action="planOrderMove"][data-id="hachiman"]').count()==0
        check_overflow(p,'ordered plan')
        p.screenshot(path=str(OUT/'plan-order-390.png'),full_page=True)
        p.reload(wait_until='domcontentloaded')
        p.locator('[data-purpose="plan"]').click()
        assert order()==['hachiman','kencho','daibutsu','enoshima','enosui']
        click(p,'planSchedule')
        visits=p.locator('[data-sfield="activity"]').evaluate_all("els=>els.map(el=>el.value)")
        assert visits.index('建長寺')<visits.index('鎌倉大仏（高徳院）')
        p.locator('[data-srow="0"][data-sfield="evidence"]').fill('並べ替え後も保存')
        tab(p,'explore')
        p.locator('[data-purpose="plan"]').click()
        click(p,'planOrderMove','[data-id="kencho"][data-delta="1"]')
        assert order()==['hachiman','daibutsu','kencho','enoshima','enosui']
        click(p,'planSchedule')
        assert p.locator('[data-srow="0"][data-sfield="evidence"]').input_value()=='並べ替え後も保存'
        assert p.locator('[data-sfield="activity"]').evaluate_all("els=>els.map(el=>el.value)")==visits
        assert not errors,errors
    finally:ctx.close()

def compact_plan_draft(browser):
    ctx,p,errors=new_page(browser,390,844,no_art=True)
    try:
        p.locator('[data-purpose="plan"]').click()
        click(p,'planToggle','[data-id="kencho"]')
        click(p,'planScheduleCompact')
        assert p.locator('#schedule').is_visible()
        activities=p.locator('[data-sfield="activity"]').evaluate_all("els=>els.map(el=>el.value)")
        assert '建長寺' in activities and '建長寺の見学' not in activities
        assert p.locator('[data-sfield="kind"]').evaluate_all("els=>els.every(el=>el.value==='移動')")
        tab(p,'explore')
        p.locator('[data-purpose="plan"]').click()
        assert p.locator('[data-action="planScheduleCompact"]').count()==0
        click(p,'planSchedule')
        assert p.locator('[data-sfield="activity"]').evaluate_all("els=>els.map(el=>el.value)")==activities
        assert not errors,errors
    finally:ctx.close()

def cta_art_and_prior(browser):
    ctx,p,errors=new_page(browser,390,844)
    try:
        old=OUT/'previous-release.html'
        assert old.is_file()
        p.goto(base+'/qa-artifacts/previous-release.html',wait_until='domcontentloaded')
        p.screenshot(path=str(OUT/'cta-before-390x844.png'),full_page=True)
        p.goto(base+'/index.html',wait_until='domcontentloaded')
        click(p,'teacher')
        click(p,'artLibrary')
        pack={'schema':'kamakura-art-pack/1','assets':[{'id':id,'kind':'decorative-ai','title':'QA image','width':1,'height':1,'data':test_png()} for id in ['hero','shrine','samurai','history','observation','notebook']]}
        p.locator('#art-import').set_input_files({'name':'qa-art.json','mimeType':'application/json','buffer':json.dumps(pack).encode()})
        p.locator('.journey-art-library figure').first.wait_for()
        click(p,'close')
        tab(p,'explore')
        hero=p.locator('[data-purpose="plan"]')
        assert hero.bounding_box()['y']+hero.bounding_box()['height']<=844
        assert p.locator('.journey-shortcut img').count()==5
        p.screenshot(path=str(OUT/'cta-after-art-390x844.png'),full_page=True)
        # Simulate a failed decorative image without disabling the actual button.
        p.locator('.journey-shortcut img').first.evaluate("img=>img.src='data:image/png;base64,invalid'")
        p.locator('.journey-shortcut .journey-preview-text').first.wait_for(state='visible')
        click(p,'artDiscover','[data-mode="places"]')
        assert p.locator('#spot-grid').is_visible()
        assert not errors,errors
    finally:ctx.close()


def bundled_artwork(browser):
    ctx,p,errors=new_page(browser,390,844)
    try:
        counts=p.evaluate("""async()=>{const x=JSON.parse(document.querySelector('#art-data').content.textContent);const ok=await Promise.all(x.assets.map(async a=>{const im=new Image();im.src=a.data;await im.decode();return im.naturalWidth===a.width&&im.naturalHeight===a.height}));return {count:x.assets.length,decoded:ok.filter(Boolean).length}}""")
        assert counts=={'count':14,'decoded':14},counts
        assert p.locator('.journey-home .journey-panorama img').count()==1
        assert p.locator('.journey-shortcut img').count()==5
        assert p.locator('[data-purpose="plan"]').bounding_box()['y']+p.locator('[data-purpose="plan"]').bounding_box()['height']<=844
        p.screenshot(path=str(OUT/'art-real-home-390.png'),full_page=True)
        click(p,'artDiscover','[data-mode="places"]')
        assert p.locator('.spot-card .journey-spot img').count()==23
        p.screenshot(path=str(OUT/'art-real-catalog-390.png'),full_page=True)
        mode(p,'missions')
        assert p.locator('.inquiry-card .journey-theme img').count()==6
        p.screenshot(path=str(OUT/'art-real-themes-390.png'),full_page=True)
        assert not errors,errors
        p.set_viewport_size({'width':1440,'height':900})
        tab(p,'explore')
        check_overflow(p,'decorated desktop home')
        p.screenshot(path=str(OUT/'art-real-home-1440.png'),full_page=True)
    finally:ctx.close()


def study_navigation(browser,width):
    ctx,p,errors=new_page(browser,width,900,no_art=True)
    try:
        assert p.locator('#study-nav-title').count()==1
        click(p,'studyStage','[data-stage="elementary56"]')
        assert p.locator('[data-stage="elementary56"]').get_attribute('aria-pressed')=='true'
        assert p.locator('.study-course').first.get_attribute('data-course')=='history'
        check_overflow(p,'study nav')
        click(p,'studyCourse','[data-course="history"]')
        assert p.locator('#history-timeline').is_visible()
        tab(p,'explore')
        click(p,'studyStage','[data-stage="secondary"]')
        assert p.locator('.study-course').first.get_attribute('data-course')=='inquiry'
        p.reload()
        assert p.locator('[data-stage="secondary"]').get_attribute('aria-pressed')=='true'
        click(p,'studyResume')
        assert p.locator('#history-timeline').is_visible()
        tab(p,'explore')
        click(p,'studyCourse','[data-course="compare"]')
        assert p.locator('#compare-lab').is_visible()
        tab(p,'explore')
        p.reload()
        click(p,'studyResume')
        assert p.locator('#compare-lab').is_visible()
        tab(p,'explore')
        click(p,'studyFree')
        assert p.locator('.study-course').count()==0
        assert p.locator('[data-purpose="plan"]').count()==1
        click(p,'studyCourse','[data-course="first"]')
        assert p.locator('.discover-mode.selected').get_attribute('data-mode')=='places'
        assert not errors,errors
    finally:ctx.close()


def compare_lab(browser,width):
    ctx,p,errors=new_page(browser,width,900,no_art=True)
    try:
        mode(p,'observations')
        click(p,'observationToggle','[data-id="daibutsu"]')
        fact=p.locator('#observation-daibutsu-fact')
        fact.fill('比較ラボ QA 観察')
        # A real pointer press must not insert a reading preview and shift its target.
        target=act(p,'compareOpen','[data-id="daibutsu"]')
        target.scroll_into_view_if_needed()
        rect=target.bounding_box()
        assert rect is not None
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
        p.mouse.move(x,y)
        p.mouse.down()
        assert not p.locator('#observation-daibutsu-fact + .reading-preview').count(), 'preview shifted layout before click'
        p.mouse.up()
        assert not errors, f'Comparison navigation JavaScript error: {errors}'
        try:
            p.locator('#compare-lab').wait_for(state='visible',timeout=4000)
        except Exception as exc:
            p.screenshot(path=str(OUT/f'compare-navigation-failure-{width}.png'),full_page=True)
            selected=p.locator('.discover-mode.selected').all_text_contents()
            raise AssertionError(f'Comparison view did not render: selected={selected}, pageerrors={errors}') from exc
        assert p.locator('.lab-place').count()==2
        assert '比較ラボ QA 観察' in plain(p.locator('.lab-evidence').first)
        p.locator('#lab-same').fill('QA-COMMON-POINT')
        p.locator('#lab-evidence').fill('比較ラボ QA 根拠')
        click(p,'comparePreset','[data-a="hachiman"][data-b="kencho"]')
        assert p.locator('#lab-same').input_value()==''
        click(p,'comparePreset','[data-a="daibutsu"][data-b="hasedera"]')
        assert p.locator('#lab-same').input_value()=='QA-COMMON-POINT'
        check_overflow(p,'compare lab')
        p.screenshot(path=str(OUT/f'compare-lab-{width}.png'),full_page=True)
        p.reload()
        mode(p,'compare')
        click(p,'comparePreset','[data-a="daibutsu"][data-b="hasedera"]')
        assert p.locator('#lab-evidence').input_value()=='比較ラボ QA 根拠'
        record=json.loads(download(p,'journalExport').read_text(encoding='utf-8'))
        assert record['comparisonBook']['daibutsu|hasedera']['same']=='QA-COMMON-POINT'
        assert record['observationBook']['notes']['daibutsu']['fact']=='比較ラボ QA 観察'
        if width==1440:
            p.emulate_media(media='print')
            out=OUT/'compare-lab-print.pdf'
            p.pdf(path=str(out),format='A4',print_background=True)
            txt=subprocess.check_output(['pdftotext',str(out),'-'],text=True)
            assert 'QA-COMMON-POINT' in txt.replace('\n',' ')
            p.emulate_media(media='screen')
        tab(p,'journal')
        assert 'QA-COMMON-POINT' in plain(p.locator('#journal'))
        assert not errors,errors
    finally:ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    try:
        for width in [320,390,768,1024,1440]:
            case(f'{width}px viewport',lambda width=width:widths(browser,width))
        case('learning record + export/import',lambda:record_roundtrip(browser))
        case('upgrade from actual previous main journal',lambda:legacy_upgrade(browser))
        case('corrupt journal protection',lambda:protect_corrupt(browser))
        case('timeline + quiz',lambda:history_quiz(browser))
        case('keyboard and selected observation shortcuts',lambda:keyboard_cards(browser))
        case('approved media and offline standalone export',lambda:visual_offline(browser))
        case('decorative art import, screen coverage and offline export',lambda:decorative_art(browser))
        for width,height in [(320,640),(375,667),(390,844),(768,1024),(1024,768),(1440,900)]:
            case(f'purpose CTA and plan outcome {width}x{height}',lambda width=width,height=height:purpose_cta(browser,width,height))
        for width in [320,390,768,1440]:
            case(f'study navigation and resume {width}px',lambda width=width:study_navigation(browser,width))
        for width in [390,1440]:
            case(f'comparison notebook and print {width}px',lambda width=width:compare_lab(browser,width))
        case('reordered plan, reload and existing schedule preservation',lambda:reordered_plan_roundtrip(browser))
        case('compact plan draft and existing row preservation',lambda:compact_plan_draft(browser))
        case('CTA with art and failed image + before screenshot',lambda:cta_art_and_prior(browser))
        case('bundled illustration decoding and real screenshots',lambda:bundled_artwork(browser))
        case('dynamic notebook and observation PDF',lambda:dynamic_print(browser))
        case('mini pack PDF (6 pages)',lambda:pdf_pages(browser,'mini-pack-draft',6))
        case('teacher pack PDF (14 pages)',lambda:pdf_pages(browser,'teacher-pack-draft',14))
    finally:browser.close()
server.shutdown()
(OUT/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
failed=[r for r in results if r['status']!='pass']
print(f'Browser/print QA: {len(results)-len(failed)}/{len(results)} passed',flush=True)
raise SystemExit(1 if failed else 0)
