import pathlib,json
from playwright.sync_api import sync_playwright as P
H=pathlib.Path(__file__).parent; js=(H/'../app/src/main/assets/coach.js').read_text(); mock=(H/'mock.html').read_text()
with P() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':780}); er=[]
    g.on('pageerror',lambda e:er.append(str(e)))
    g.route('**/*',lambda r:r.fulfill(body=mock,content_type='text/html') if 'scp.test' in r.request.url else r.abort())
    g.goto('https://scp.test/tabs/home'); g.evaluate(js); g.wait_for_timeout(9000); g.screenshot(path='/tmp/1.png')
    c=lambda s:g.locator('#coach-root '+s).first.click()
    c('[data-go=session]'); g.wait_for_timeout(9000); g.screenshot(path='/tmp/2.png')
    c('[data-ex="1"]'); g.wait_for_timeout(2500); g.screenshot(path='/tmp/3.png')
    c('[data-next]'); g.wait_for_timeout(500); g.screenshot(path='/tmp/4.png'); c('[data-rx]')
    g.evaluate('__coach.back()'); g.evaluate('__coach.back()'); c('[data-tab=food]'); g.wait_for_timeout(1800); g.screenshot(path='/tmp/5.png')
    c('[data-go=foods]'); g.wait_for_timeout(2500); print(g.evaluate("__coach.state().store['foods|protein'].v"))
    c('nav [data-tab=prog]'); g.wait_for_timeout(3000); g.screenshot(path='/tmp/6.png')
    c('[data-m=bras]'); g.wait_for_timeout(3000)
    s=g.evaluate('__coach.state()'); print(json.dumps({k:v['v'] for k,v in s['store'].items()},ensure_ascii=False)[:2600]); print('err',s['err'],er,'ecritures',g.evaluate('writes'))
    b.close()
