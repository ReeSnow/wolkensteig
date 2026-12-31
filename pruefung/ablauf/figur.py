import os; H=os.path.dirname(os.path.abspath(__file__))
import json,time
from playwright.sync_api import sync_playwright
U=json.load(open(H+'/stand.json')); P='/tmp/n_'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_context(viewport={'width':1280,'height':760}).new_page(); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700])); pg.on('console',lambda m:('THREE' in m.text or m.type=='error') and 'google' not in m.text and print('K',m.text[:300]))
    pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1'))localStorage.setItem('sindaril-werkstatt-1',%s)"%json.dumps(json.dumps(U))); t=time.time(); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); print('laden',round(time.time()-t,1)); J=pg.evaluate

    st="(n)=>{for(let i=0;i<n;i++)wolkensteig.update(1/30);wolkensteig.render()}"
    pg.click('#gok'); J("wolkensteig.mood('tag')"); J(st,20)
    pg.keyboard.press('n'); pg.click('text=Zufällige Figur'); pg.fill('#fname','Nora')
    pg.click('[data-teil=haare]'); pg.wait_for_timeout(5000); pg.locator('#fopt .fk:has-text("Haarreif und lange Wellen")').click(); pg.click('[aria-label="Farbverlauf zu den Spitzen: Rosa"]'); pg.click('[aria-label="Farbige Strähnen: Himmelblau"]'); pg.click('text="Viele"'); pg.wait_for_timeout(1500); pg.screenshot(path=P+'0.png'); J("document.querySelector('#fopt').scrollTop=9999"); pg.wait_for_timeout(300); pg.screenshot(path=P+'1.png')
    pg.click('[data-teil=kleidung]'); pg.wait_for_timeout(5000); pg.locator('#fopt .fk:has-text("Rosengirlanden")').click(); pg.wait_for_timeout(3000); pg.screenshot(path=P+'2.png')
    pg.click('[data-teil=mantel]'); pg.wait_for_timeout(4000); pg.locator('#fopt .fk:has-text("Reisemantel")').click(); pg.wait_for_timeout(2500); pg.screenshot(path=P+'3.png')
    pg.click('[data-teil=extras]'); pg.wait_for_timeout(5000); pg.locator('#fopt .fk:has-text("Wappenschild")').click(); pg.click('text="Alchemistenbeutel"'); pg.click('text="Schwert"'); pg.wait_for_timeout(4000); pg.locator('#fopt .fk:has-text("Haus der Rose")').click(); pg.wait_for_timeout(2500); J("document.querySelector('#fopt').scrollTop=930"); pg.mouse.move(300,400); pg.mouse.down(); pg.mouse.move(540,400); pg.mouse.up(); pg.wait_for_timeout(2500); pg.screenshot(path=P+'4.png')
    pg.click('#fende .haupt'); pg.wait_for_timeout(500); pg.keyboard.press('Escape'); print({k:v for k,v in J("wolkensteig.editor.state().leute.at(-1)").items() if k in('frisur','haar2','verlauf','straehne','strart','kleid','mantel','zub','wappen')})
    J("()=>{const w=wolkensteig,f=w.folk[8].g.position;w.goto({x:f.x+4,y:f.y+.3,z:f.z+4,dir:3.9})}"); J(st,60); print(J("JSON.stringify(wolkensteig.info())")); pg.screenshot(path=P+'5.png')
    pg.reload(); pg.wait_for_function("window.wolkensteig",timeout=100000); q=J("wolkensteig.editor.state().leute.at(-1)"); print('neu geladen',q['wappen'],q['mantel'],q['zub'],q.get('haar2'),q['strart']); b.close()
