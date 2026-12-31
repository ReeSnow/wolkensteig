import os; H=os.path.dirname(os.path.abspath(__file__))
import json
from playwright.sync_api import sync_playwright
U=json.load(open(H+'/stand.json'))
U['rollen']={'raum:taschenladen:Filippa Beutelfein':{'h':{'frage':'','arm':'','waren':[],'abt':{'boerse':{'an':True,'p':30,'st':{'boerse:4':45}}}}}}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_context(viewport={'width':1400,'height':850}).new_page(); pg.set_default_timeout(20000); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700]))
    pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1')){localStorage.setItem('sindaril-werkstatt-1',%s);localStorage.setItem('sindaril-spiel-1',JSON.stringify({a:{konto:0,begonnen:true,gestaltet:true}}))}"%json.dumps(json.dumps(U))); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); J=pg.evaluate; J("window.up=n=>{for(let i=0;i<n;i++)wolkensteig.update(1/30)}"); pg.click('#gok'); J("up(8)")
    n=[0]
    def shot(): pg.wait_for_timeout(400); pg.screenshot(path=f'/tmp/z_g5_{n[0]}.png'); n[0]+=1
    btn=lambda t:J("t=>[...document.querySelectorAll('#figur button')].find(b=>b.textContent===t).click()",t)
    T="()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',bubbles:true}));up(4)}"; zu="()=>document.querySelector('#rzu').click()"
    rt=lambda:J("()=>document.querySelector('#rede').hidden?'zu':document.querySelector('#rtext').textContent+' || '+[...document.querySelectorAll('#rwahl button')].map(b=>b.textContent).join(' | ')")
    w=lambda t:J("t=>{const b=[...document.querySelectorAll('#rwahl button')].find(b=>b.textContent.includes(t));if(!b)return 'fehlt '+t;b.click()}",t)
    hin="n=>{const f=wolkensteig.folk.find(f=>f.name===n),p=f.g.position;wolkensteig.goto({x:p.x+1.2,y:p.y+.4,z:p.z+1.4,dir:3.9});up(6)}"
    J("()=>{const t=wolkensteig.innen.tueren().find(t=>t.n==='Taschenladen');console.log(t);wolkensteig.goto({x:t.x+Math.sin(t.r)*8,y:t.y+.5,z:t.z+Math.cos(t.r)*8,dir:t.r+Math.PI});up(20);wolkensteig.view(t.r+.25,.05,4);up(3);wolkensteig.render()}"); shot()
    # Bedingung: Lina hat ein Thema, das Aralias Himbeer-Antwort voraussetzt
    pg.click('#bbtn'); J("()=>{const l=[...document.querySelectorAll('#fkarten li')].find(l=>l.textContent.includes('Lina'));l.querySelectorAll('.chip')[1].click()}")
    pg.fill('.rmitte textarea','Hallo!'); btn('Neues Thema'); pg.fill('.rkarte:nth-child(1) input','Ich weiss etwas über Aralias Stab.'); pg.fill('.rkarte:nth-child(1) textarea','Erzähl!'); btn('Bedingung'); J("()=>{const s=document.querySelectorAll('.rkarte .rbz select');s[0].value='figur:bmya0ztz8es';s[0].onchange()}"); J("()=>{const s=document.querySelectorAll('.rkarte .rbz select');s[1].value='stab';s[1].onchange()}"); btn('Andere Begrüssung mit Bedingung'); pg.fill('.ralt textarea','Du kennst Berta schon!'); J("()=>{const s=document.querySelectorAll('.ralt .rbz select');s[0].value='markt:Berta';s[0].onchange()}"); J("()=>{const s=document.querySelectorAll('.ralt .rbz select');s[1].value='start';s[1].onchange()}"); shot(); btn('Übernehmen'); pg.click('#fzu')
    J(hin,'Lina'); J(T); print('vorher:',rt()); J(zu)
    J(hin,'Berta'); J(T); J(zu); J(hin,'Aralia Azalea'); J(T); w('suchst du etwas'); print(rt()); J(zu); J(hin,'Lina'); J(T); print('nachher:',rt()); J(zu)
    # Abenteuer: Börse kaufen
    J("()=>document.querySelector('#mbtn').click()"); pg.wait_for_timeout(300); J("()=>document.querySelector('#go').click()"); pg.wait_for_timeout(700); J("up(20)"); J(hin,'Lina'); J(T); print('Abenteuer:',rt()); J(zu)
    J("async()=>{const w=wolkensteig,I=w.innen,t=I.tueren().find(t=>t.n==='Taschenladen');I.betreten(t);while(!I.drin||document.querySelector('#lade.on'))await new Promise(f=>setTimeout(f,50));I.q.x=-.35;I.q.z=-.3;up(20)}"); J(T); J("up(25)"); print(rt()); w('neue Geldbörse'); J("wolkensteig.render()"); shot(); print(rt()); w('Kätzchen'); print(rt()); w('doch eine andere'); print(rt()); w('Erdbeere'); print(rt()); J("up(60);wolkensteig.render()"); shot(); print(J("()=>[document.querySelector('#boerse').innerText,document.querySelector('#boerse img').src,JSON.stringify(wolkensteig.modus.spiel.boersen)]"))
    b.close()
