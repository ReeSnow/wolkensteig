// Gemalte Oberflächen: Stein, Putz, Dachziegel, Holz und Boden entstehen direkt im Shader.
import * as THREE from 'three';
export const MAT = { plain: 0, stone: 1, plaster: 2, roof: 3, wood: 4, trim: 5, metal: 6, brick: 7, slate: 8, thatch: 9, sheet: 10, smooth: 11, ashlar: 12 };
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*17.3+3.1));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.3+7.)*.28+vn(p*5.1+3.)*.17;}
vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g)*.7+.15;float d=length(g+o-f);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec3(b-a,h21(id),a);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}`;
const BUMP = `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 gr=sign(det)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(det)*normal-gr);}`;
// Gestaltung: eine kleine Textur hält je Bauwerk (Zeile) und Bauteil (Spalte) Farbe und Material. Leere Felder = Original.
export const OBJ = 4096, ovD = new Uint8Array(16 * OBJ * 4), ovT = new THREE.DataTexture(ovD, 16, OBJ, THREE.RGBAFormat, THREE.UnsignedByteType); ovT.needsUpdate = true;
const oc = new THREE.Color(); export function setOverride(obj, slot, color, mat) { const i = (obj * 16 + slot) * 4; if (color == null && mat == null) ovD.fill(0, i, i + 4); else { if (color) { oc.set(color); ovD[i] = oc.r * 255; ovD[i + 1] = oc.g * 255; ovD[i + 2] = oc.b * 255; } else ovD[i] = ovD[i + 1] = ovD[i + 2] = 0; ovD[i + 3] = (mat ?? 0) + 1; } ovT.needsUpdate = true; }
export const selU = { value: -1 }, timeU = { value: 0 };
export function surface(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => { s.uniforms.ovT = { value: ovT }; s.uniforms.sel = selU; s.uniforms.tm = timeU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mt;uniform highp sampler2D ovT;varying vec3 vMt;varying vec3 vWp;varying vec4 vOv;varying float vOb;').replace('#include <begin_vertex>', `#include <begin_vertex>
float sl=floor(mt.z/256.);vMt=vec3(mt.xy/256.,mt.z-sl*256.);vOb=mt.w;vOv=vec4(0.);if(mt.w>.5&&sl>.5)vOv=texelFetch(ovT,ivec2(int(sl+.5),int(mt.w+.5)),0);if(vOv.a>.995)transformed=vec3(0.,-900.,0.);vWp=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMt;varying vec3 vWp;varying vec4 vOv;varying float vOb;uniform float sel,tm;float gEm=1.;' + NOISE)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=gEm;if(sel>.5&&abs(vOb-sel)<.5)totalEmissiveRadiance+=vec3(.5,.32,.05)*(.55+.35*sin(tm*4.));')
      .replace('#include <color_fragment>', `#include <color_fragment>
if(vOv.a>.001&&vOv.r+vOv.g+vOv.b>.001)diffuseColor.rgb=vOv.rgb;
float bh=0.;{vec2 u=vMt.xy;int id=int(vMt.z+.5);int om=int(vOv.a*255.+.5)-1;if(om>0)id=om;float px=length(fwidth(u)),k=1.-smoothstep(.06,.3,px),kb=1.-smoothstep(.004,.045,px),aa=px*.9;vec3 c=diffuseColor.rgb;float n=fbm(u*1.3),g=fbm(u*6.);
if(id==1){ // Bruchstein
 vec2 q=u*vec2(1.25,2.15);q+=(vec2(vn(u*1.7),vn(u*1.7+9.))-.5)*.35;float row=floor(q.y);q.x+=h21(vec2(row,3.))*1.0;float w=.75+h21(vec2(row,floor(q.x*.5)))*.0;vec2 ce=vec2(floor(q.x),row),f=fract(q);float r=h21(ce);vec2 e=min(f,1.-f)*vec2(.8,.465);float d=min(e.x,e.y),m1=smoothstep(.006,.055+aa,d);
 vec3 st=c*mix(.8,1.16,r);st=mix(st,st*vec3(1.05,.98,.88),h21(ce+4.));st*=.9+.2*g;c=mix(c*.98,mix(c*.68,st,m1),k);bh=(m1*.028+g*.008)*k;c*=.88+.24*n;}
else if(id==2){ // Kalkputz, stellenweise abgeblättert
 float pn=vn(u*.42+vWp.y*.02)*.72+vn(u*1.5+5.)*.28;float p=smoothstep(.79,.805+aa,pn);vec2 q=u*vec2(2.1,4.6);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);float d=min(min(f.x,1.-f.x)*.47,min(f.y,1.-f.y)*.22),m1=smoothstep(.008,.03,d);vec3 br=mix(vec3(.4,.35,.29),vec3(.46,.35,.27)*(.8+.4*h21(floor(q))),m1);
 vec3 pl=c*(.86+.2*n+.1*g);pl=mix(pl,pl*vec3(.86,.83,.76),smoothstep(.45,.8,vn(u*vec2(2.2,.35)+5.))*.55);c=mix(pl,mix(c*.75,br,.9),p*mix(.6,1.,k));bh=((1.-p)*.045+p*m1*.02+g*.018)*k;}
else if(id==3){ // Schindeln
 vec2 q=u*vec2(2.3,2.7);float row=floor(q.y);q.x+=mod(row,2.)*.5+h21(vec2(row,1.))*.2;vec2 ce=vec2(floor(q.x),row),f=fract(q);float r=h21(ce);float cut=.1+.1*r+.1*pow(abs(f.x-.5)*2.,2.);float gap=smoothstep(.0,.07+aa*2.,min(f.x,1.-f.x));float lip=smoothstep(cut-.05-aa*2.,cut+.05+aa*2.,f.y);
 vec3 t=c*mix(.74,1.22,r);t=mix(t,t*vec3(1.14,.96,.8),h21(ce+8.)*.6);t*=(.78+.34*(1.-f.y))*(.9+.2*g);t*=mix(.5,1.,lip*gap);t=mix(t,vec3(.42,.47,.16),smoothstep(.56,.76,n)*.5);c=mix(c*.95*(.9+.2*n),t,k);bh=lip*gap*.028*smoothstep(1.,.86,f.y)*k;}
else if(id==4){ // Holz
 vec2 q=vec2(u.x*3.2,u.y);float b=floor(q.x);float gr=vn(vec2(u.x*26.,u.y*1.3+b*7.));float gap=smoothstep(.0,.05,min(fract(q.x),1.-fract(q.x)));c*=(.78+.3*h21(vec2(b,2.)))*(.8+.35*gr)*mix(.55,1.,mix(1.,gap,k*.8));bh=0.;}
else if(id==5){c*=(.86+.2*n)*(.94+.12*g);c=mix(c,c*vec3(.84,.82,.74),smoothstep(.5,.8,vn(u*vec2(3.,.6)))*.4);bh=g*.015*k;}
else if(id==6){c*=.72+.5*n;c=mix(c,vec3(.33,.5,.43),smoothstep(.62,.8,fbm(u*2.6+2.))*.45);bh=g*.006*k;}
else if(id==7){ // Ziegelstein
 vec2 q=u*vec2(2.4,6.2);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 ce=vec2(floor(q.x),row),f=fract(q);float d=min(min(f.x,1.-f.x)*.42,min(f.y,1.-f.y)*.16),m1=smoothstep(.004,.022+aa,d);vec3 bk=c*vec3(.95,.8,.72)*(.78+.42*h21(ce));c=mix(c*vec3(.88,.8,.74),mix(c*1.12,bk,m1),k)*(.86+.26*n);}
else if(id==8){ // Schieferschuppen
 vec2 q=u*vec2(3.1,3.4);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 ce=vec2(floor(q.x),row),f=fract(q);float ed=.05+.5*pow(abs(f.x-.5)*2.,3.);float lip=smoothstep(ed-.06-aa*2.,ed+.04+aa*2.,f.y);vec3 t=c*mix(.8,1.2,h21(ce))*(.8+.32*(1.-f.y))*mix(.55,1.,lip);c=mix(c*(.9+.2*n),t,k);bh=lip*.02*smoothstep(1.,.86,f.y)*k;}
else if(id==9){ // Stroh
 float s1=vn(vec2(u.x*34.,u.y*2.2)),s2=vn(vec2(u.x*11.+3.,u.y*.8));float ly=fract(u.y*.75+vn(u*1.6)*.25);c=mix(c,vec3(.72,.55,.27),.35)*(.62+.42*s1+.24*s2)*mix(.72,1.05,smoothstep(0.,.22,ly));c=mix(c,vec3(.45,.5,.18),smoothstep(.62,.82,n)*.35);}
else if(id==10){ // Kupferblech
 float sx1=abs(fract(u.x*1.6)-.5)*2.,sm=smoothstep(1.-.09-aa*3.,1.,sx1);c*=(.86+.24*n)*mix(1.,1.32,sm*k)*mix(1.,.86,smoothstep(.985,1.,fract(u.y*.5))*k);c=mix(c,vec3(.36,.62,.52),smoothstep(.55,.8,fbm(u*vec2(1.2,.4)+4.))*.45);}
else if(id==11){c*=(.93+.1*n)*(.97+.05*g);}
else if(id==12){ // Quader und Platten
 vec2 q=u*vec2(.92,1.7);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 ce=vec2(floor(q.x),row),f=fract(q);float d=min(min(f.x,1.-f.x)*1.08,min(f.y,1.-f.y)*.59),m1=smoothstep(.006,.03+aa,d);c*=(.9+.2*h21(ce))*(.88+.2*n+.05*g);c=mix(c,c*mix(.68,1.,m1),k);bh=m1*.014*k;}
else if(id>=20){ // Fenster
 vec2 w=vec2(mod(u.x+2.,4.)-2.,u.y-60.);vec3 gl=c*(.75+.5*smoothstep(-.7,.7,w.y+w.x*.4));float b=0.;
 if(id==20){vec2 q=abs(fract(w/vec2(.31,.4)+.5)-.5)*vec2(.31,.4);b=1.-smoothstep(.014,.024+aa,min(q.x,q.y));b=max(b,1.-smoothstep(.03,.042+aa,abs(w.x)));}
 else if(id==21){vec2 q=vec2(w.x*1.5+w.y,w.x*1.5-w.y)/.26;vec2 f=abs(fract(q)-.5);b=1.-smoothstep(.03,.07+aa*4.,min(.5-f.x,.5-f.y));gl*=.85+.3*h21(floor(q));}
 else if(id==22){vec3 ce=cells(w*4.2+9.);b=1.-smoothstep(.03,.09+aa*4.,ce.x);vec3 h=.5+.5*cos(6.283*(ce.y+vec3(0.,.36,.7)));gl=mix(gl,h*vec3(.95,.7,.8),.72);}
 else{b=1.-smoothstep(.035,.05+aa,min(abs(w.x),abs(w.y-.12)));}
 gEm=mix(1.,.06,b)*(vOv.a>.0||id==22?1.2:1.);if(id==22)gEm*=lum(gl)*1.6;c=mix(gl,id==21||id==22?vec3(.13,.12,.13):vec3(.82,.72,.55),b);}
else c*=.93+.14*g;
bh*=.5*kb;diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP);
  };
  m.customProgramCacheKey = () => 'surface'; return m;
}
export const GRASS = `vec3 grassCol(vec2 p){float a=fbm(p*.045),b=fbm(p*.21+4.);vec3 c=mix(vec3(.17,.31,.045),vec3(.36,.47,.075),smoothstep(.3,.7,a));c=mix(c,vec3(.56,.5,.12),smoothstep(.52,.78,b)*.55);return c*(.86+.28*vn(p*.9));}`;
export const PN = 1024, paintD = new Uint8Array(PN * PN * 4), paintT = new THREE.DataTexture(paintD, PN, PN, THREE.RGBAFormat, THREE.UnsignedByteType); paintT.minFilter = paintT.magFilter = THREE.LinearFilter; paintT.needsUpdate = true;   // 1 m je Bildpunkt
export function paint(x, z, r, type) { const R = Math.ceil(r) + 1, cx = x + PN / 2, cz = z + PN / 2; for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) { if (i < 0 || j < 0 || i >= PN || j >= PN) continue; const w = Math.min(1, Math.max(0, r + .5 - Math.hypot(i + .5 - cx, j + .5 - cz))); if (!w) continue; const k = (j * PN + i) * 4; for (let q = 0; q < 4; q++) paintD[k + q] = paintD[k + q] * (1 - w) + (q === type ? 255 * w : 0); } paintT.needsUpdate = true; }
export function groundMat() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => { s.uniforms.pt = { value: paintT };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pathM;varying float vP;varying float vR;varying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pathM;vWp=position;vWn=normal;vR=-1.;\n#ifdef USE_INSTANCING\nvWp=(instanceMatrix*vec4(position,1.)).xyz;vWn=normalize(mat3(instanceMatrix)*normal);vR=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);\n#endif\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;varying float vR;varying vec3 vWp;varying vec3 vWn;uniform sampler2D pt;' + NOISE + GRASS)
      .replace('#include <color_fragment>', `float bh=0.;{vec2 p=vWp.xz;vec3 N=normalize(vWn);float px=length(fwidth(vWp)),k=1.-smoothstep(.08,.45,px),n=fbm(p*.5),g=fbm(p*3.);
vec3 gc=grassCol(p)*(.8+.4*g);
vec2 w=vec2(vWp.x+.75*vWp.z,vWp.y);float R=vR<0.?vn(p*.23):vR;vec2 q=w*vec2(.34,.085)+vec2(vn(w*vec2(.3,.12)),vn(w*.2+4.))*.38;vec3 cr=cells(q),c2=cells(w*vec2(.8,.3)+3.);float up=smoothstep(.35,.85,N.y);
vec3 rc=mix(vec3(.285,.262,.26),vec3(.5,.45,.385),clamp(cr.y*.45+R*.45+fbm(w*.4)*.35,0.,1.));rc=mix(rc,vec3(.68,.61,.49)*(.82+.3*n),up);
rc*=mix(1.,vR<0.?.74:.6,(1.-smoothstep(.006,.045+px*.6,cr.x))*(1.-up*.6)*(1.-smoothstep(.25,.9,px)));rc*=1.-.22*(1.-smoothstep(.0,.06+px,c2.x))*k*(1.-up);rc*=.82+.34*fbm(w*vec2(1.6,.8));rc=mix(rc,vec3(.36,.42,.13),smoothstep(.56,.76,fbm(w*.21+7.))*.45);
float gy=vR<0.?smoothstep(.6,.76,N.y+(n-.5)*.2):smoothstep(.8,.9,N.y)*smoothstep(.36,.48,fbm(p*.5)+(vR-.5)*.3);vec3 c=mix(rc,gc,gy);float kb=1.-smoothstep(.01,.09,px);bh=(1.-gy)*(smoothstep(.0,.12,cr.x)*.12+smoothstep(0.,.1,c2.x)*.03+vn(w*1.4)*.07+g*.05)*kb;
float sn=smoothstep(128.,150.,vWp.y-60.*(1.-smoothstep(150.,240.,length(p)))+(fbm(p*.09)-.5)*34.)*smoothstep(.42,.62,N.y+(n-.5)*.2);c=mix(c,vec3(.86,.89,.93)*(.92+.1*n),sn);bh*=1.-sn;
float pm=smoothstep(.42,.6,vP+(fbm(p*1.1)-.5)*.42)*step(.7,N.y);vec3 cb=cells(p*1.95);float mo=smoothstep(.02,.2+px*2.,cb.x);vec3 pc=mix(vec3(.5,.4,.28),vec3(.74,.62,.45),cb.y)*(.8+.35*g);vec3 pv=mix(mix(vec3(.28,.31,.1),vec3(.42,.33,.2),n),pc,mo);pv=mix(vec3(.56,.47,.33),pv,k);c=mix(c,pv,pm);bh=mix(bh,0.,pm);
if(vR<0.&&abs(p.x)<510.&&abs(p.y)<510.){vec4 w4=texture2D(pt,(p+512.)/1024.);w4=smoothstep(.3,.62,w4+(fbm(p*1.3)-.5)*.35);c=mix(c,pv,w4.r);vec3 kc=mix(vec3(.55,.45,.31),vec3(.72,.62,.46),fbm(p*7.))*(.85+.25*n);c=mix(c,kc,w4.g);c=mix(c,gc,w4.b);vec2 sq=p*.62;sq.x+=mod(floor(sq.y),2.)*.5;vec2 sf=min(fract(sq),1.-fract(sq));vec3 sc=vec3(.66,.6,.5)*(.84+.3*h21(floor(sq)))*(.9+.16*g)*mix(.7,1.,smoothstep(.01,.045+px,min(sf.x,sf.y)));c=mix(c,sc,w4.a);bh*=1.-max(max(w4.r,w4.g),max(w4.b,w4.a));}

diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP);
  }; return m;
}
// Laub: weiche Normalen, damit Baumkronen wie eine einzige Form beleuchtet werden
const windU = { value: 0 };
function leafTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 45, l = 11 + r() * 8, v = 165 + r() * 90 | 0; x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.6); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .75, l, 0); x.quadraticCurveTo(0, l * .75, -l, 0); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; } export const wind = windU;
export function leafMat() {
  const tex = leafTex(), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.t = windU; s.uniforms.lt = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;attribute float sway;attribute vec2 luv;varying vec2 vL;').replace('#include <begin_vertex>', `#include <begin_vertex>
vL=luv;vec3 wq=transformed;\n#ifdef USE_INSTANCING\nwq=(instanceMatrix*vec4(transformed,1.)).xyz;\n#endif\ntransformed.xz+=sway*.05*vec2(sin(t*1.7+wq.x*.5+wq.y),cos(t*1.3+wq.z*.6));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lt;varying vec2 vL;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat fw=length(fwidth(vL));if(vL.x>=0.){vec4 q=texture2D(lt,vL);if(q.a<.45-min(.3,fw*1.6))discard;diffuseColor.rgb*=mix(q.r/max(q.a,.3),.85,min(1.,fw*4.));}').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  return m;
}
export function grass(tex, N0, count, area) {
  const g = new THREE.InstancedBufferGeometry(), v = [], tip = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7, r = .07 + i * .03, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a + 1) * .028, s = Math.sin(a + 1) * .028, l = .13 + i * .03; v.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.cos(a) * l, .3 + (i % 3) * .09, z + Math.sin(a) * l); tip.push(0, 0, 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([Math.random() * area, Math.random() * area, Math.random() * 6.28, .7 + Math.random() * .75], i * 4);
  g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const u = { hm: { value: tex }, N0: { value: new THREE.Vector3(...N0) }, pt: { value: paintT }, ctr: { value: new THREE.Vector2() }, area: { value: area }, t: windU, me: { value: new THREE.Vector3() } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 off;attribute float tip;uniform highp sampler2D hm;uniform sampler2D pt;uniform vec3 N0;uniform vec2 ctr;uniform float area,t;uniform vec3 me;varying vec3 vG;${NOISE}${GRASS}
vec2 hAt(vec2 p){vec2 f=(p-N0.xy)/N0.z;ivec2 i=ivec2(floor(f));vec2 q=fract(f);vec2 a=texelFetch(hm,i,0).xy,b=texelFetch(hm,i+ivec2(1,0),0).xy,c=texelFetch(hm,i+ivec2(0,1),0).xy,d=texelFetch(hm,i+ivec2(1,1),0).xy;float mk=mix(mix(a.y,b.y,q.x),mix(c.y,d.y,q.x),q.y);float h=q.x+q.y<1.?a.x+(b.x-a.x)*q.x+(c.x-a.x)*q.y:d.x+(c.x-d.x)*(1.-q.x)+(b.x-d.x)*(1.-q.y);return vec2(h,mk);}`)
      .replace('#include <begin_vertex>', `vec2 gp=mod(off.xy-ctr,area)-area*.5+ctr;vec2 hh=hAt(gp);if(abs(gp.x)<510.&&abs(gp.y)<510.){vec4 pw=texture2D(pt,(gp+512.)/1024.);hh.y=mix(hh.y*(1.-max(pw.r,max(pw.g,pw.a))),1.,pw.b);}float far=1.-smoothstep(area*.32,area*.49,length(gp-ctr));float sc=off.w*far*smoothstep(.35,.75,hh.y+(vn(gp*.6)-.5)*.5)*(.75+.7*vn(gp*.13));float ca=cos(off.z),sa=sin(off.z);
vec3 transformed=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca)*sc*1.05;transformed.xz+=tip*.1*sc*vec2(sin(t*1.8+gp.x*.35+gp.y*.2),cos(t*1.4+gp.y*.4));vec3 dm=vec3(gp.x,hh.x,gp.y)-me;float pr=(1.-smoothstep(.2,1.,length(dm.xz)))*step(abs(dm.y),1.);transformed.xz+=normalize(dm.xz+.001)*pr*tip*.35;transformed.y*=1.-pr*.6;transformed+=vec3(gp.x,hh.x-.03,gp.y);if(sc<.05)transformed=vec3(0.,-50.,0.);vG=grassCol(gp)*mix(.72,1.75,tip)*(.88+.24*h21(off.xy));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.u = u; return mesh;
}
