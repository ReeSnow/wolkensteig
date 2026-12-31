import os; H=os.path.dirname(os.path.abspath(__file__))
import json
from PIL import Image
from playwright.sync_api import sync_playwright
g=json.load(open(H+'/stand.json')); g['notes']=[]; g['zeit']=1
want=[l.split(' ',1) for l in open(H+'/../stadt.txt').read().strip().split('\n')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700]))
    pg.add_init_script("window.__stop=1;localStorage.setItem('sindaril-werkstatt-1',JSON.stringify(%s))"%json.dumps(g)); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); pg.click('#gok'); pg.evaluate("document.body.classList.add('touch')")
    print('fehlt:',pg.evaluate("L=>L.filter(([k,n])=>!wolkensteig.OBJS.some(o=>o&&o.key===k&&o.name===n))",want))
    S=[]; up=lambda n=12:pg.evaluate("n=>{for(let k=0;k<n;k++)wolkensteig.update(1/30);wolkensteig.render()}",n)
    def shot(): pg.wait_for_timeout(300); pg.screenshot(path='/tmp/s.png'); S.append(Image.open('/tmp/s.png').resize((390,780)))
    pg.evaluate("wolkensteig.goto({x:46.75,z:76.6,y:91,dir:Math.PI})"); up(); shot(); pg.tap('#tun'); pg.wait_for_timeout(1300); up(); pg.evaluate("()=>{const q=wolkensteig.innen.q;q.x=1.2;q.z=-2}"); up(); shot(); pg.tap('#tun'); up(); shot(); pg.tap('#rzu'); pg.evaluate("()=>{const q=wolkensteig.innen.q;q.x=0;q.z=3.2}"); up(4); pg.tap('#tun'); pg.wait_for_timeout(1300); up(); pg.tap('#tbtn'); up(3); pg.tap('[data-tab=raum]'); up(3); shot(); print(pg.evaluate("[document.documentElement.scrollWidth,document.querySelector('#tools header').scrollWidth,document.querySelector('#tools header').clientWidth]"))
    O=Image.new('RGB',(1560,780)); [O.paste(s,(i*390,0)) for i,s in enumerate(S)]; O.save('/tmp/mob.png'); b.close()
