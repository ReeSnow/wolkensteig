import re
from playwright.sync_api import sync_playwright
base=open('stile.py').read(); css0=base.split("css='''")[1].split("'''")[0]; css0=css0[:css0.index('.A .k{')]
G='drop-shadow(0 -1.200px 0 #fff6cc) drop-shadow(0 1.800px 0 #7a4410)'
css=css0+'''
.k{width:92px;height:92px}.r{grid-template-columns:repeat(14,1fr)}
.S1 .k{background:radial-gradient(circle at 38% 25%,#fff1cc,#ecc98c 60%,#cf9c58);border-radius:14px 14px 46px 46px;box-shadow:0 0 0 4px #e9b148,0 0 0 6px #3a2014,inset 0 0 12px #9a642e}
.S1{--li:#5a2c12;--a:#fff6dc66;--b:#8a4a2266;--c:#d99a2c;--h:#fff6dc66;--lw:2.4}.S1 svg{filter:drop-shadow(0 1px 0 #fff6dc) drop-shadow(0 0 2px #a8622c88)}
.S2 .k{border-radius:50%;background:radial-gradient(circle at 38% 30%,#fff1cc,#ecc98c 60%,#cf9c58);box-shadow:0 0 0 4px #7a4a24,0 0 0 6px #3a2014,inset 0 0 12px #9a642e}
.S2{--li:#5a2c12;--a:#ffdf80;--b:#b3342e;--c:#e0a032;--h:#ffdf80;--lw:2.2}.S2 svg{filter:drop-shadow(0 1.500px 0 #7a4410) drop-shadow(0 3px 2px #5a2c1266)}
.S3 .k{border-radius:50%;background:radial-gradient(circle at 40% 30%,#c0423a,#7a2024 75%);box-shadow:0 0 0 4px #ecc98c,0 0 0 7px #7a4a24,0 0 0 9px #3a2014,inset 0 4px 8px #0007}
.S3{--li:#5a2c12;--a:#ffe49a;--b:#e9ad42;--c:#c9812a;--h:#ffe49a;--lw:1.5}.S3 svg{filter:'''+G+''' drop-shadow(0 4px 3px #0008)}
.S4 .k{border-radius:14px 14px 46px 46px;background:linear-gradient(160deg,#b23a34cc,#6f1d22cc),url(/menue/holz_rot.png);box-shadow:0 0 0 4px #e9b148,0 0 0 6px #3a2014,inset 0 4px 8px #0007}
.S4{--li:#ffd873;--a:#4a121866;--b:#ffd87333;--c:#ffd87377;--h:#4a121866;--lw:2.4}.S4 svg{filter:drop-shadow(0 -1px 0 #3a0a10) drop-shadow(0 1px 0 #fff0b055)}.S4 svg .d{fill:#ffd873}
.S5 .k{border-radius:14px 14px 46px 46px;background:linear-gradient(160deg,#7a4a28,#4a2814);box-shadow:0 0 0 4px #ecc98c,0 0 0 6px #3a2014,inset 0 4px 8px #0008}
.S5{--li:#4a2410;--a:#fbe6b8;--b:#d9a765;--c:#f0b63c;--h:#fbe6b8;--lw:1.7}.S5 svg{filter:drop-shadow(0 -1px 0 #fffae6) drop-shadow(0 2px 0 #8a5a2a) drop-shadow(0 4px 3px #0008)}
section{display:grid;grid-template-columns:1fr 300px;column-gap:26px}section header{grid-column:1/-1}.r{grid-template-columns:repeat(8,1fr);row-gap:14px}
.klein{align-self:center;justify-self:center;background:url(/menue/holz.png);border-radius:12px;padding:16px 18px;box-shadow:inset 0 0 0 3px #5a3218,0 5px 0 #4a2a16;display:grid;grid-template-columns:repeat(3,62px);gap:10px;background-position:0 -60px}.klein u{grid-column:1/-1;text-decoration:none;text-align:center;font-size:15px}.klein i{width:62px;height:62px;border-radius:11px;background:url(/menue/holz.png);box-shadow:inset 0 0 0 3px #5a3218,0 4px 0 #4a2a16;display:grid;place-items:center}.klein .k{zoom:.42}'''
js='''const N=[['menue','Menü'],['ansicht','Ansicht'],['werkzeuge','Werkzeuge'],['karte','Karte'],['bewohner','Bewohner'],['freiflug','Freiflug'],['zeit','Tageszeit'],['auswahl','Auswahl'],['besen','Entfernen'],['zurueck','Zurück'],['truhe','Inventar'],['notiz','Notiz'],['portal','Portal'],['rad','Einstellungen']];
const ii=n=>`<div class="k"><svg viewBox="0 0 48 48">${I[n]}</svg></div>`,S=[['1','Brennzeichnung auf dem Wappen','helles Holz und Brandlinien von C, Schildform und Goldrand von D'],['2','Goldeinlage im hellen Holz','Holzscheibe von C, darin goldene und rote Einlagen wie bei D'],['3','Goldrelief im Holzring','Schnitzwerk von D auf Rot, runde Form und Holzring von C'],['4','Goldbrand auf Rot','eingebrannte Linien von C, vergoldet auf dem roten Schild von D'],['5','Geschnitztes helles Holz','Relief und Schildform von D, aber aus hellem Holz wie C mit etwas Gold']];
document.body.innerHTML='<h1>Mischungen aus C und D</h1>'+S.map(([k,n,t])=>`<section class="S${k}"><header><b>${k}</b><strong>${n}</strong><span>${t}</span></header><div class="r">${N.map(([i,l])=>`<div class="z">${ii(i)}${l}</div>`).join('')}</div><div class="klein"><u>So klein im Spiel</u>${N.slice(0,6).map(([i])=>`<i>${ii(i)}</i>`).join('')}</div></section>`).join('')'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=b.new_page(viewport={'width':1500,'height':1300}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto('http://localhost:8130/menue/leer.html'); pg.set_content('<!doctype html><html lang=de><head><meta charset=utf-8><base href="http://localhost:8130/"><style>'+css.replace('width:1760px','width:1500px')+'</style></head><body></body></html>'); pg.add_script_tag(content=open('icons.js').read()+js); pg.wait_for_timeout(800); pg.screenshot(path='/home/claude/Icons_Mischung_C_und_D.png',full_page=True); b.close()
