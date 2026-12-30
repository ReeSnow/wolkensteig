import json,base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(); pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400])); pg.on('console',lambda m:m.type=='error' and print(m.text[:300])); pg.goto('http://localhost:8130/menue/modelle.html'); pg.wait_for_function('window.ok',timeout=20000); o=pg.evaluate('mach()'); b.close()
json.dump(o,open('/home/claude/menue/modelle.json','w')); I=Image.new('RGB',(7*320,640),'#8a5630')
for i,(k,v) in enumerate(o.items()):
    q=Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA'); I.paste(q,((i%7)*320,i//7*320),q)
I.save('/home/claude/chk.png')
