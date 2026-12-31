import os; H=os.path.dirname(os.path.abspath(__file__))
import json
from playwright.sync_api import sync_playwright
U=json.load(open(H+'/stand.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(); pg.set_default_timeout(60000); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]))
    pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1'))localStorage.setItem('sindaril-werkstatt-1',%s)"%json.dumps(json.dumps(U))); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); J=pg.evaluate; pg.click('#gok')
    print(J("""async()=>{const {uebernimm,baue}=await import('./src/gespraech.js'),w=wolkensteig,{handel,haendler,rolle}=await import('./src/haendler.js');const L=[...w.innen.personen(),...w.editor.state().leute.map(d=>({name:d.name,bau:c=>rolle(d,{stuecke:()=>[],frei:()=>null,...c})?.rede})).filter(p=>/Danz|Ginni|Aral/.test(p.name))],o=[];
     for(const p of L){const q=uebernimm(p.bau),S=q.d.schritte,ziel=new Set(['start']);for(const k in S)for(const a of S[k].a){if(a.z[0]!=='@'&&!S[a.z])o.push(p.name+' tot '+a.z);ziel.add(a.z)}for(const k in S)if(!ziel.has(k))o.push(p.name+' lose '+k);o.push(p.name+': '+Object.keys(S).length+' Schritte, '+q.h.waren.map(w=>w.n+'='+w.b+'/'+w.art).join(', ')+' '+Object.keys(q.h.abt))}return o.join('\\n')}"""))
    # zurückholen
    J("()=>{wolkensteig.update(1/30);document.querySelector('#bbtn').click()}"); f="n=>{const l=[...document.querySelectorAll('#fkarten li')].find(l=>l.textContent.includes(n));[...l.querySelectorAll('.chip')].find(b=>b.textContent==='Handel').click()}"; k="t=>[...document.querySelectorAll('#figur button')].find(b=>b.textContent.startsWith(t)).click()"
    J(f,'Ginni'); pg.fill('.rware input[type=number]','9'); J(k,'Übernehmen'); print(J("()=>Object.keys(wolkensteig.editor.state().rollen)")); J(f,'Ginni'); J(k,'Ursprüngliches'); print(J("()=>Object.keys(wolkensteig.editor.state().rollen)")); pg.fill('#fstart','80'); J("()=>document.querySelector('#fstart').blur()"); print(J("()=>wolkensteig.editor.state().startgeld"))
    J(f,'Berta'); pg.fill('.rware input[type=number]','9'); pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); print('warnt:',J("()=>document.querySelector('#fmeld').textContent")); pg.keyboard.press('Escape'); print(J("()=>document.querySelector('#ftitel').textContent"))
    b.close()
