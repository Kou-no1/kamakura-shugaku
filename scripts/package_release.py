"""Prepare a static, free-app release candidate; this never deploys to a server."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, re, os, subprocess, html as html_entities

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
OUT=ROOT/'outputs'/'release'
OUT.mkdir(parents=True,exist_ok=True)
VERSION='2026.12.08-illustrated-rc2'
FILES=[
    'index.html','site.webmanifest','.nojekyll',
    'icon/apple-touch-icon.png','icon/favicon-16.png','icon/favicon-32.png',
    'icon/favicon-48.png','icon/favicon.ico','icon/favicon.svg',
    'icon/icon-192.png','icon/icon-512.png','icon/maskable-512.png'
]
def check_site():
    html=(DIST/'index.html').read_text(encoding='utf-8')
    assert html==(ROOT/'index.html').read_text(encoding='utf-8'),'Generated HTML differs'
    assert not re.search(r'<script\b[^>]*\bsrc=',html),'External JS'
    assert not re.search(r'<link\b[^>]*rel="stylesheet"',html),'External CSS'
    assert '<template id="visual-data"></template>' in html,'Unreviewed historical assets must not be embedded'
    art=json.loads(html_entities.unescape(re.search(r'<template id="art-data">([\s\S]*?)</template>',html).group(1)))
    assert art==json.loads((ROOT/'src/art-pack.json').read_text(encoding='utf-8'))
    assert art['schema']=='kamakura-art-pack/1' and len(art['assets'])==14
    assert all(a['kind']=='decorative-ai' and a['data'].startswith('data:image/webp;base64,') for a in art['assets'])
    assert all(a['width']>0 and a['height']>0 for a in art['assets'])
    lesson=json.loads(re.search(r'<script id="lesson-data" type="application/json">([\s\S]*?)</script>',html).group(1))
    assert len(lesson['places'])==23
    assert all(not p.get('photos') and not p.get('photoMeta') for p in lesson['places']),'Unreviewed photos must not ship'
    assert not re.search(r'(?:PRIVATE-QA-JOURNAL-DO-NOT-EXPORT|QA synthetic test image)',html)
    assert json.loads((DIST/'site.webmanifest').read_text())['start_url']=='./'
    for path in FILES:
        assert (DIST/path).is_file(),path
    assert all((DIST/icon['src']).is_file() for icon in json.loads((DIST/'site.webmanifest').read_text())['icons'])
    assert not any(x.startswith(('docs/','src/','tests/','qa-')) for x in FILES)
    return lesson

lesson=check_site()
commit=os.environ.get('GITHUB_SHA') or subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
zip_path=OUT/'kamakura-free-app-2026.12.08-illustrated-rc2.zip'
with ZipFile(zip_path,'w',compression=ZIP_DEFLATED) as z:
    for name in FILES:
        z.write(DIST/name,name)
with ZipFile(zip_path) as z:
    assert z.testzip() is None
    assert set(z.namelist())==set(FILES)
    for name in FILES:
        assert z.read(name)==(DIST/name).read_bytes()
manifest={
    'appId':'kamakura-shugaku','title':'鎌倉たびクエスト','version':VERSION,
    'status':'release-candidate-not-deployed','commit':commit,
    'placeCount':len(lesson['places']),'defaultVisualAssets':0,'decorativeIllustrations':14,
    'zip':zip_path.name,'zipSha256':sha256(zip_path.read_bytes()).hexdigest(),
    'files':{name:{'bytes':(DIST/name).stat().st_size,'sha256':sha256((DIST/name).read_bytes()).hexdigest()} for name in FILES}
}
(OUT/'release-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Release candidate:',zip_path.name,'files:',len(FILES),'sha256:',manifest['zipSha256'])
