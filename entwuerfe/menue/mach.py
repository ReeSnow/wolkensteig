import json,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
rng=np.random.default_rng(4)
def holz(n,c,d):
    H,W=512,512; y=np.arange(H)[:,None]; x=np.arange(W)[None,:]; im=np.zeros((H,W,3)); pl=128
    for k in range(4):
        r=slice(k*pl,(k+1)*pl); yy=y[r]-k*pl; f=rng.uniform(0,6,6); g=sum(np.sin(2*np.pi*x*a/W+f[i])*b for i,(a,b) in enumerate([(1,7),(2,4),(3,2.4)])); v=np.sin((yy+g)*(.34+.05*k)+f[3])*.5+np.sin((yy+g*1.3)*.93+f[4])*.25+rng.normal(0,.09,(pl,W)); t=np.clip(.5+v*.28+rng.uniform(-.13,.13),0,1)[...,None]; im[r]=np.array(d)*(1-t)+np.array(c)*t
        im[k*pl:k*pl+4]*=.5; im[k*pl+4:k*pl+7]*=1.12
    Image.fromarray(np.clip(im,0,255).astype('uint8')).resize((400,400),Image.LANCZOS).save(f'/home/claude/menue/{n}.png')
holz('holz',(166,104,58),(124,72,38)); holz('holz_rot',(196,78,58),(146,46,38)); holz('holz_hell',(240,206,140),(212,166,96))
D=json.load(open('/home/claude/menue/pics.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for t in sys.argv[1:] or ['holz','markt','uhr','glas']:
        pg=b.new_page(viewport={'width':1600,'height':2054}); pg.on('pageerror',lambda e:print('ERR',e)); pg.goto('http://localhost:8130/menue/leer.html'); pg.set_content('<html lang=de><head><meta charset=utf-8><base href="http://localhost:8130/"><link rel=stylesheet href="/menue/base.css"><link rel=stylesheet href="/menue/themen.css"></head><body></body></html>'); pg.add_script_tag(content='const D='+json.dumps(D)+';'+open('icons.js').read()+open('themen.js').read()+f"const T=TH['{t}'];"+open('bau.js').read()); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(700); pg.screenshot(path=f'/home/claude/Menue_{t}.png',full_page=True); pg.close()
    b.close()
