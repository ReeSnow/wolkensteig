import os; H=os.path.dirname(os.path.abspath(__file__))
import json
from playwright.sync_api import sync_playwright
U=json.load(open(H+'/stand.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_context(viewport={'width':1400,'height':850}).new_page(); pg.set_default_timeout(20000); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700]))
    pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1')){localStorage.setItem('sindaril-werkstatt-1',%s);localStorage.setItem('sindaril-spiel-1',JSON.stringify({a:{begonnen:true,gestaltet:true}}))}"%json.dumps(json.dumps(U))); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); J=pg.evaluate; J("window.up=n=>{for(let i=0;i<n;i++)wolkensteig.update(1/30)}"); J("()=>document.querySelector('#go').click()"); pg.wait_for_timeout(500); J("up(8)")
    T="()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',bubbles:true}));up(4)}"
    rt=lambda:J("()=>document.querySelector('#rede').hidden?'zu':document.querySelector('#rtext').textContent.slice(0,70)+' || '+[...document.querySelectorAll('#rwahl button')].map(b=>b.textContent).join(' | ')")
    w=lambda t:J("t=>{const b=[...document.querySelectorAll('#rwahl button')].find(b=>b.textContent.includes(t));if(!b)return 'fehlt '+t;b.click()}",t)
    def ar(*k):
        J("()=>{const f=wolkensteig.folk.find(f=>f.name==='Aralia Azalea'),p=f.g.position;wolkensteig.goto({x:p.x+1.2,y:p.y+.4,z:p.z+1.4,dir:3.9});up(6)}"); J(T); print('A',rt()); [ (print(w(t) or t),print('   ',rt())) for t in k]; J("()=>document.querySelector('#rzu').click()")
    def er(*k):
        J("async()=>{const w=wolkensteig,I=w.innen,t=I.tueren().find(t=>t.raum==='rmyann9coa2'||t.id==='rmyann9coa2');I.betreten(t);while(!I.drin||document.querySelector('#lade.on'))await new Promise(f=>setTimeout(f,50));I.q.x=.4;I.q.z=.9;up(8)}"); J(T); print('E',rt()); [ (print(w(t) or t),print('   ',rt())) for t in k]
        J("async()=>{document.querySelector('#rzu').click();const I=wolkensteig.innen;I.verlassen();while(I.drin||document.querySelector('#lade.on'))await new Promise(f=>setTimeout(f,50))}")
    ar(); er('verwandt','sicher'); ar('Ich weiss, was','umgerührt','böse'); er('nicht böse','Törtchen schuldest','bringe'); ar('von Eriette','selbst gemacht'); ar(); er('liebt ihren')
    J("()=>document.querySelector('#mbtn').click()"); pg.wait_for_timeout(300); J("()=>document.querySelector('#gok').click()"); J("up(5)"); J("()=>document.querySelector('#bbtn').click()"); J("()=>{const l=[...document.querySelectorAll('#fkarten li')].find(l=>l.textContent.includes('Aralia'));l.querySelectorAll('.chip')[1].click()}"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/g6.png'); print(J("()=>{const {editor}=wolkensteig;return Object.keys(editor.state().rollen).length}"))
    b.close()
