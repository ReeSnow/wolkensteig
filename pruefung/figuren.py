# Bilder von Figuren: python3 pruefung/figuren.py mi|bart|br|ganz|mix -> /tmp/c_<name>.png. mi = Gesichtsausdrücke, bart = Bärte, br = Brillen
import sys
from playwright.sync_api import sync_playwright
M=['froh','ueberrascht','verliebt','traurig','wuetend','unzufrieden','gelangweilt']; B=['stoppel','kurz','schnurr','breit','uhr','voll','zwerg']
W=dict(g='w',kleid='kleid',stoff='#4f8560',haar='#c8703c',frisur='dutts',haut='#f3c9a8'); N=dict(g='m',kleid='weste',stoff='#5a7ea0',akzent='#fbf2e0',haar='#6b4630',frisur='scheitel',haut='#e9b48f',iris='#4a86c0')
t=sys.argv[1]; L=[]
if t=='mi': L=[dict(f=[{**W,'miene':m}],ry=.12) for m in M]+[dict(f=[{**N,'miene':m}],ry=-.2) for m in M]
if t=='bart': L=[dict(f=[{**N,'bart':m}],ry=.12) for m in B]+[dict(f=[{**N,'bart':m,'haar':h}],ry=.95) for m,h in zip(B,['#332a36','#c8703c','#96929c','#e8bd6a','#332a36','#d9d6de','#a8522c'])]
if t=='br': L=[dict(f=[{**A,'zub':[z],**x}],ry=r) for A,x in ((W,{}),(N,{'bart':'uhr'})) for z in ('brillerund','brilleeck','monokel') for r in (.1,.9)]
if t=='ganz': L=[dict(f=[{**N,'bart':b,'haar':h,'zub':z,'hut':u}],ry=r) for b,h,z,u,r in (('zwerg','#a8522c',[],'ohne',.0),('zwerg','#d9d6de',['brillerund'],'ohne',.7),('zwerg','#332a36',['schal'],'ohne',1.5),('voll','#6b4630',['schal'],'melone',.3),('breit','#96929c',['monokel'],'zylinder',.2),('uhr','#332a36',['brilleeck'],'stroh',.4),('stoppel','#332a36',['brille','brillerund'],'melone',.1))]
if t=='mix': L=[dict(f=[{**N,'bart':b,'miene':m,'zub':z}],ry=.2) for b,m,z in (('voll','wuetend',[]),('zwerg','froh',['brillerund']),('zwerg','ueberrascht',[]),('breit','traurig',['monokel']),('uhr','verliebt',[]),('stoppel','wuetend',['brilleeck']),('stoppel','gelangweilt',[]))]
c=7 if t!='br' else 6
for q in L: q.update(d=4.6) if t=='ganz' else q.update(kopf=1,d=2.5 if t in('mi','br') else 3.0)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':2700,'height':1200}); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500])); pg.on('console',lambda x:'THREE' in x.text and print('ERR',x.text[:900])); pg.goto('http://localhost:8123/pruefung/figuren.html'); pg.wait_for_function('window.ok',timeout=30000); pg.evaluate("([L,c])=>zeig(L,c,280,320)",[L,c]); pg.locator('#c').screenshot(path='/tmp/c_%s.png'%t); b.close()
