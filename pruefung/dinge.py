# Zeichnet bilder/dinge.webp, bilder/boerse-1..6.webp und bilder/muenze.webp neu. Vorher: python3 -m http.server 8123
import base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(); pg.set_default_timeout(120000)
    pg.on('pageerror', lambda e: print('Fehler', e, (e.stack or '')[:600]))
    pg.goto('http://localhost:8123/pruefung/dinge.html'); pg.wait_for_function('window.fertig', timeout=120000); f = pg.evaluate('window.fertig'); print('ohne Modell:', f['fehlt'])
    s = lambda n, u: open('bilder/' + n + '.webp', 'wb').write(base64.b64decode(u.split(',')[1]))
    s('dinge', f['dinge']); s('muenze', f['muenze']); s('moebel', f['moebel']); [s(f'boerse-{i+1}', u) for i, u in enumerate(f['boersen'])]
    b.close()
