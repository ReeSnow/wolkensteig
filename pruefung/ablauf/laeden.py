import os; H=os.path.dirname(os.path.abspath(__file__))
import json,time
from playwright.sync_api import sync_playwright
U=json.load(open(H+'/stand.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_context(viewport={'width':900,'height':600}).new_page(); pg.set_default_timeout(60000); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:700]))
    pg.add_init_script("window.__stop=1;if(!localStorage.getItem('sindaril-werkstatt-1'))localStorage.setItem('sindaril-werkstatt-1',%s)"%json.dumps(json.dumps(U))); pg.goto('http://localhost:8123/index.html'); pg.wait_for_function("window.wolkensteig",timeout=100000); J=pg.evaluate; pg.click('#gok'); J("()=>{for(let i=0;i<3;i++)wolkensteig.update(1/30)}")
    print(J("()=>wolkensteig.innen.tueren().map(t=>[t.n,t.raum||'',t.zu||0,t.id,+t.x.toFixed(1),+t.y.toFixed(1),+t.z.toFixed(1)].join(' | ')).join('\\n')"))
    print(J("""async()=>{const w=wolkensteig,I=w.innen,Z=await import('./src/zimmer.js'),{EIGEN}=await import('./src/raeume.js'),{handel}=await import('./src/haendler.js');const out=[];
      for(const id of new Set(Object.values(Z.NACHNAME))){const R=EIGEN[id];for(const p of R.leute){const fr=(p.fragen||[]),G=handel({gruss:p.gruss,waren:p.waren,mehr:fr},()=>{}),K=p.knoten({tu(){},rede:{},ort(){}});Object.assign(G,K);const ziel=new Set(['start']);for(const k in G){let t=G[k].t;t=typeof t==='function'?t():t;if(!t)out.push('leer '+p.name+k);const A=typeof G[k].a==='function'?G[k].a():G[k].a;if(!A.length)out.push('sackgasse '+k);for(const[,z]of A){if(typeof z==='string'){ziel.add(z);if(!G[z])out.push('fehlt '+p.name+' '+z)}}}for(const k in G)if(!ziel.has(k)&&!(k==='waren'&&!p.waren))out.push('unerreichbar '+p.name+' '+k)}}
      return out}"""))
    for id in ['rmyam1e2muc','rmyamfcs4el','rmyamhl6478','rmyan1tmzh4','rmyana6a6tz','rmyann9coa2','rmyanq7peiu','rmyaoc5c99t','rmyaouo9qff']:
        print(J("""async id=>{const w=wolkensteig,I=w.innen,t=I.tueren().find(t=>t.id===id);I.betreten(t);while(!I.drin||document.querySelector('#lade.on'))await new Promise(f=>setTimeout(f,50));const {R}=I.drin,g=.2,r=.28,frei=(x,z)=>Math.abs(x)<R.W/2-r&&Math.abs(z)<R.D/2-r&&(!R.radius||Math.hypot(x,z)<R.radius-r)&&!R.fest.some(([a,b,c,d])=>Math.abs(x-a)<c+r&&Math.abs(z-b)<d+r)&&!R.leute.some(p=>Math.hypot(x-p.wo[0],z-p.wo[1])<r+.25);
          const S=new Set(),q=[[0,Math.round((R.D/2-.75)/g)]],k=(a,b)=>a+','+b;S.add(k(...q[0]));while(q.length){const[a,b]=q.pop();for(const[c,d]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=[a+c,b+d];if(!S.has(k(...n))&&frei(n[0]*g,n[1]*g)){S.add(k(...n));q.push(n)}}}
          const P=[...S].map(s=>s.split(',').map(v=>v*g)),nah=(x,z)=>Math.min(...P.map(([a,b])=>Math.hypot(a-x,b-z))).toFixed(2),o=[t.n,'Start frei',frei(0,R.D/2-.75),'Fläche',(S.size*g*g).toFixed(0)];for(const p of R.leute)o.push(p.name+':'+nah(p.wo[0],p.wo[1]));for(const a of R.aktion||[])o.push(a.t+':'+nah(a.x,a.z));
          const txt=[];for(const a of (R.aktion||[])){I.q.x=a.x;I.q.z=a.z;I.q.sp=0;for(let i=0;i<4;i++)w.update(1/30);txt.push(document.querySelector('.prompt,#taste,#prompt')?.textContent||'')}
          return o.join(' | ')}""",id)); 
        # reden
        print('  ',J("""async()=>{const w=wolkensteig,I=w.innen,o=[];for(const f of I.drin.leute){const p=f.p.wo;let best=null;for(let d=0;d<360;d+=10){}I.q.x=p[0];I.q.z=p[1]+1.3;for(let i=0;i<3;i++)w.update(1/30);}window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',bubbles:true}));for(let i=0;i<4;i++)w.update(1/30);await new Promise(f=>setTimeout(f,60));o.push(w.rede.offen?.wer.name||'kein Gespräch');w.rede.ende?.();w.rede.zu?.();I.verlassen();while(I.drin||document.querySelector('#lade.on'))await new Promise(f=>setTimeout(f,50));return o}"""))
    # geschlossen
    for n in ['Tee und Kräuter','Laternenmacher']:
        pos=J("n=>{const w=wolkensteig,t=w.innen.tueren().find(t=>t.zu===1&&(t.n||'').includes(n));if(!t)return null;w.goto({x:t.x+Math.sin(t.r)*1.7,y:t.y+.3,z:t.z+Math.cos(t.r)*1.7,dir:t.r+Math.PI});return [t.x,t.y,t.z,t.r]}",n); print(n,pos)
        if pos:
            J("()=>{for(let i=0;i<40;i++)wolkensteig.update(1/30);wolkensteig.render()}"); pg.screenshot(path=f'/tmp/zu_{n[:3]}.png'); print(pg.evaluate("document.body.innerText").replace('\n',' ')[:300])
    J("()=>{const f=wolkensteig.folk.find(f=>/^Aralia/.test(f.name));const p=f.g.position;wolkensteig.goto({x:p.x+1.5,y:p.y+.4,z:p.z+1.5,dir:3.9});for(let i=0;i<20;i++)wolkensteig.update(1/30);window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',bubbles:true}));for(let i=0;i<10;i++)wolkensteig.update(1/30);wolkensteig.render()}"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/aralia.png')
    b.close()
