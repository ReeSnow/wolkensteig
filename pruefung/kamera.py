# Kamera frei stellen: python3 pruefung/spiel.py pruefung/kamera.py. Punkte unten anpassen. PO/P(Winkel, Abstand, Höhe), v(Kamera, Blickpunkt)
J("()=>{document.querySelectorAll('body>*:not(canvas)').forEach(e=>e.style.visibility='hidden');window.V=(p,q)=>{const c=wolkensteig.cam;c.position.set(...p);c.lookAt(...q);c.updateMatrixWorld()};window.PO=(t,r)=>[Math.sin(t)*r,Math.cos(t)*r]}")
def v(a,b): J("([a,b])=>{up(1);V(a,b);wolkensteig.render()}",[a,b]); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/z_rb_{n[0]}.png'); n[0]+=1
import math
P=lambda t,r,y:[math.sin(t)*r,y,math.cos(t)*r]
v(P(0,420,120),P(0,0,70)); v(P(1.2,300,90),P(1.2,60,60))
