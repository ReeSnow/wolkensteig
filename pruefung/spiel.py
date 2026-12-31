import json,sys
from playwright.sync_api import sync_playwright
# Aufruf: python3 pruefung/spiel.py skript.py [stand.json]. Ohne Stand gilt die Gestaltung aus src/gestaltung.js.
# Das Skript läuft im offenen Spiel und kennt: pg (Playwright-Seite), J(js), up(n) im Browser (n Bilder weiterrechnen), start('#gok' Kreativ | '#go' Abenteuer), rein('Türname'), shot() -> /tmp/z_rb_0.png, 1, …
U=json.load(open(sys.argv[2])) if len(sys.argv)>2 else None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_context(viewport={'width':1400,'height':850}).new_page(); pg.set_default_timeout(20000); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700])); pg.on('console',lambda m:m.type in('error','warning') and 'GPU' not in m.text and 'GL' not in m.text and print('CON',m.text[:200]))
    pg.add_init_script("window.__stop=1") if not U else pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1')){localStorage.setItem('sindaril-werkstatt-1',%s)}"%json.dumps(json.dumps(U)))
    J=pg.evaluate
    def start(m='#gok'):
        pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); J("window.up=n=>{for(let i=0;i<n;i++)wolkensteig.update(1/30)}"); pg.click(m); J("up(8)")
    n=[0]
    def shot(): J("()=>{up(2);wolkensteig.render()}"); pg.wait_for_timeout(500); J("()=>wolkensteig.render()"); pg.screenshot(path=f'/tmp/z_rb_{n[0]}.png'); n[0]+=1
    def rein(i):
        r=J("async i=>{const t=wolkensteig.innen.tueren().find(t=>t.id===i||t.n===i);wolkensteig.goto({x:t.x+Math.sin(t.r)*1.6,y:t.y+.4,z:t.z+Math.cos(t.r)*1.6,dir:t.r+Math.PI});up(5);wolkensteig.innen.betreten(t);for(let k=0;k<120&&!wolkensteig.innen.drin;k++){up(3);await new Promise(r=>setTimeout(r,50))}for(let k=0;k<20;k++){up(3);await new Promise(r=>setTimeout(r,30))}return [t.id,t.n,wolkensteig.innen.raum]}",i); print('rein',r)
    st="()=>JSON.parse(localStorage.getItem('sindaril-werkstatt-1'))"
    btn=lambda t:J("t=>{const b=[...document.querySelectorAll('#raumw button')].find(b=>b.textContent===t||b.title===t);if(!b)return 'fehlt '+t;b.click()}",t)
    tab=lambda t:pg.click(f'[data-rw={t}]')
    kat=lambda k:pg.select_option('#rwleib select',k)
    def setz(name,x,y): 
        print(btn(name) or '',end=''); pg.wait_for_timeout(60); pg.mouse.move(x,y); pg.wait_for_timeout(60); pg.mouse.move(x+1,y); pg.mouse.click(x+1,y)
    start()
    exec(open(sys.argv[1]).read())
    b.close()
