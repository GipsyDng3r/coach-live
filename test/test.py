import pathlib,json
from playwright.sync_api import sync_playwright as P
H=pathlib.Path(__file__).parent; js='\n'.join((H/'../app/src/main/assets'/f).read_text() for f in ['fonts.js','art.js','poses.js','coach.js']); mock=(H/'mock.html').read_text()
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
    w0=g.evaluate('writes'); c('nav [data-tab=home]'); g.wait_for_timeout(1500); c('[data-go=session]'); g.wait_for_timeout(7000)
    c('[data-ex="1"]'); g.wait_for_timeout(1500)
    while g.locator('#coach-root [data-next]').count():
        c('[data-next]'); g.wait_for_timeout(200)
        if g.locator('#coach-root [data-rx]').is_visible(): c('[data-rx]')
        g.wait_for_timeout(200)
        if g.locator('#coach-root [data-lv]').count(): break
    c('[data-lv=Moyen]'); g.locator('#coach-root #note').fill('Épaule <b>ok'); g.screenshot(path='/tmp/7.png'); c('[data-send]'); g.wait_for_timeout(9000)
    print('ecritures avant',w0,'apres',g.evaluate('[writes,window.sentLog]'), g.evaluate('localStorage["coach-sent"]'), g.evaluate('__coach.state().V'), er)
    c('[data-rx]'); g.evaluate('__coach.back()'); g.wait_for_timeout(2500); g.screenshot(path='/tmp/8.png')
    c('[data-ex="2"]'); g.wait_for_timeout(1200); c('[data-next]'); g.wait_for_timeout(260); g.screenshot(path='/tmp/9.png'); g.wait_for_timeout(900); c('[data-rx]'); g.wait_for_timeout(200); g.screenshot(path='/tmp/10.png')
    c('[data-rp]'); c('[data-rp]'); c('[data-rm]'); c('[data-rs]'); g.wait_for_timeout(300); print('chrono', g.locator('#coach-root #rest b').inner_text()); c('[data-rx]'); g.screenshot(path='/tmp/14.png')
    c('[data-vid]'); g.evaluate("window.fr=document.querySelector('#coach-root').shadowRoot.querySelector('#vbox iframe')"); c('[data-next]'); g.wait_for_timeout(1000); c('[data-rx]'); print('video conservee', g.evaluate("fr===document.querySelector('#coach-root').shadowRoot.querySelector('#vbox iframe')&&fr.isConnected"))
    c('[data-next]'); g.wait_for_timeout(1000); c('[data-nosend]'); g.wait_for_timeout(1200); g.screenshot(path='/tmp/11.png'); c('[data-tab=home]'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/12.png'); c('nav [data-tab=train]'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/13.png'); print(er)
    b.close()
