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
// Einzelteile: je Bauwerk und Teil steht hier 0 (wie das Bauwerk), 1 (ausgeblendet) oder eine eigene Zeile der Gestaltungs-Textur
export const partD = new Uint8Array(256 * OBJ * 2), partT = new THREE.DataTexture(partD, 256, OBJ, THREE.RGFormat, THREE.UnsignedByteType); partT.needsUpdate = true;
export const setPartRow = (obj, p, row) => { const i = (obj * 256 + p) * 2; partD[i] = row & 255; partD[i + 1] = row >> 8; partT.needsUpdate = true; };
export const copyRow = (from, to) => ovD.copyWithin(to * 64, from * 64, from * 64 + 64);
export const leafD = new Uint8Array(128 * 128), leafGone = new THREE.DataTexture(leafD, 128, 128, THREE.RedFormat, THREE.UnsignedByteType); leafGone.needsUpdate = true;   // gelöschte Ranken und Blumenkästen
const ROW = `float sl=floor(mt.z/256.);int row=int(mt.w+.5);bool gone=false;if(mt.w>.5&&color.a>.001){vec2 q=texelFetch(ptT,ivec2(int(color.a*255.+.5),row),0).rg;int r=int(q.x*255.+.5)+int(q.y*255.+.5)*256;if(r==1)gone=true;else if(r>1)row=r;}vec4 ovr=vec4(0.);if(mt.w>.5&&sl>.5)ovr=texelFetch(ovT,ivec2(int(sl+.5),row),0);if(ovr.a>.995)gone=true;if(gone)transformed=vec3(0.,-900.,0.);`;
export function surfaceDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.ovT = { value: ovT }; s.uniforms.ptT = { value: partT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mt;attribute vec4 color;uniform highp sampler2D ovT,ptT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + ROW); }; return m; }   // Gelöschtes wirft keinen Schatten
// Jahreszeit (Anteile Frühling, Sommer, Herbst, Winter), Schneedecke, Nässe und Nacht: gelten für alle Oberflächen
export const saison = { value: new THREE.Vector4(1, 0, 0, 0) }, schnee = { value: 0 }, nass = { value: 0 }, nacht = { value: 0 };
// Gewächshauskuppeln: unter Glas ist immer Sommer, es bleibt trocken und schneefrei; ebenso in der Schmiede (9), im Zirkuszelt (10) und in den Innenräumen (11). kup: Mitte am Boden und Radius
export const kuppelU = { value: Array.from({ length: 12 }, (_, i) => i < 11 ? new THREE.Vector4(0, -999, 0, 0) : new THREE.Vector4(0, -400, 0, 40)) };
export const KIN = 'uniform vec4 kup[12];float kIn(vec3 w){float q=0.;for(int i=0;i<12;i++){vec3 d=w-kup[i].xyz;float r=kup[i].w,h=max(0.,d.y-1.1);if(d.y>-.7&&dot(d.xz,d.xz)+h*h<r*r)q=1.;}return q;}';
const SU = 'uniform vec4 ses;uniform float sno,wet;' + KIN.replace('d.y>-.7', '(i<10||i>10||d.y<3.)&&d.y>-.7'), suni = s => { s.uniforms.ses = saison; s.uniforms.sno = schnee; s.uniforms.wet = nass; s.uniforms.kup = kuppelU; };
const drin = (src, ku) => { const i = src.indexOf('void main() {') + 13; return src.slice(0, i) + `\nfloat kI=${ku};vec4 S4=mix(ses,vec4(0.,1.,0.,0.),kI);float sN=sno*(1.-kI),wT=wet*(1.-kI);\n` + src.slice(i).replace(/\bses\b/g, 'S4').replace(/\bsno\b/g, 'sN').replace(/\bwet\b/g, 'wT'); };
export const selU = { value: -1 }, timeU = { value: 0 };
export function surface(o = {}, trocken) {                             // trocken: nimmt weder Schnee noch Nässe an (Figuren)
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => { s.uniforms.ovT = { value: ovT }; s.uniforms.ptT = { value: partT }; s.uniforms.sel = selU; s.uniforms.tm = timeU; s.uniforms.nac = nacht; suni(s); if (trocken) { s.uniforms.sno = { value: 0 }; s.uniforms.wet = { value: 0 }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mt;uniform highp sampler2D ovT,ptT;varying vec3 vMt;varying vec3 vWp;varying vec4 vOv;varying float vOb;varying float vPt;varying float vIn;').replace('#include <begin_vertex>', `#include <begin_vertex>
vPt=floor(color.a*255.+.5);
${ROW}vMt=vec3(mt.xy/256.,mt.z-sl*256.);vOb=mt.w;vOv=ovr;vIn=step(abs(sl-11.),.5);vWp=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMt;varying vec3 vWp;varying vec4 vOv;varying float vOb;varying float vPt;varying float vIn;uniform float sel,tm,nac;float gEm=1.;' + SU + NOISE)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=gEm;if(vMt.z>33.5&&vMt.z<34.5)totalEmissiveRadiance=diffuseColor.rgb*(.2+.95*nac);if(vMt.z>34.5&&vMt.z<35.5)totalEmissiveRadiance=diffuseColor.rgb*(.75+.6*nac);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.52)*vIn*(.3+.5*nac);if(sel>.5&&abs(vOb-sel)<.5)totalEmissiveRadiance+=vec3(.5,.32,.05)*(.55+.35*sin(tm*4.));')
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
else if(id==13){ // runde Feldsteine
 vec3 ce=cells(u*vec2(1.5,1.75)+(vec2(vn(u*1.3),vn(u*1.3+5.))-.5)*.35);float m1=smoothstep(.05,.16+aa,ce.x);vec3 st=c*mix(vec3(.82,.7,.55),vec3(1.12,1.02,.85),ce.y)*(1.12-.34*ce.z)*(.9+.2*g);c=mix(c*.8,mix(vec3(.24,.14,.08),st,m1),k);bh=m1*.05*(1.-ce.z)*k;}
else if(id==14||id==17){ // bunter Bruchstein mit dunkler Fuge
 vec2 q=u*vec2(1.35,2.2);q+=(vec2(vn(u*1.5),vn(u*1.5+9.))-.5)*.5;float row=floor(q.y);q.x+=h21(vec2(row,3.));vec2 ce=vec2(floor(q.x),row),f=fract(q);float r=h21(ce),e=min(min(f.x,1.-f.x)*.74,min(f.y,1.-f.y)*.455);float m1=smoothstep(.035,.085+aa,e);vec3 st=c*mix(.8,1.18,r);if(id==14)st=mix(st,mix(vec3(.58,.13,.05),vec3(.6,.33,.17),h21(ce+2.)),step(.83,h21(ce+6.)));st*=.86+.3*fbm(u*3.);c=mix(c*.84,mix(id==14?vec3(.07,.12,.15):vec3(.07,.08,.12),st,m1),k);bh=m1*.03*k;}
else if(id==15){ // unregelmässige Quader
 float y=u.y*1.55,row=floor(y),hf=step(.55,h21(vec2(row,8.)));float sub=hf*floor(fract(y)*2.);float fy=hf>.5?fract(fract(y)*2.):fract(y);float x=u.x*(.75+.45*h21(vec2(row,sub+1.)))+h21(vec2(row,sub+4.))*3.;vec2 ce=vec2(floor(x),row*2.+sub);float e=min(min(fract(x),1.-fract(x))*1.05,min(fy,1.-fy)*(hf>.5?.32:.64));float m1=smoothstep(.012,.045+aa,e);vec3 st=c*mix(.82,1.14,h21(ce));st=mix(st,vec3(.45,.45,.15),step(.86,h21(ce+3.))*.7);st=mix(st,st*vec3(1.12,1.,.82),h21(ce+5.));st*=.88+.26*g;c=mix(c*.9,mix(c*.32,st,m1),k);bh=m1*.02*k;}
else if(id==16){ // helle Sandziegel
 vec2 q=u*vec2(1.45,3.7);float row=floor(q.y);q.x+=mod(row,2.)*.5+h21(vec2(row,1.))*.12;vec2 ce=vec2(floor(q.x),row),f=fract(q);float d=min(min(f.x,1.-f.x)*.69,min(f.y,1.-f.y)*.27),m1=smoothstep(.003,.014+aa,d);vec3 bk=c*mix(1.,.8,step(.84,h21(ce)))*(.92+.14*h21(ce+3.));bk=mix(bk,bk*vec3(1.,.95,.82),h21(ce+7.));c=mix(c*.96,mix(c*.72,bk,m1),k)*(.88+.22*n);}
else if(id==18){ // Zierschindeln, rund
 vec2 q=u*vec2(3.4,3.6);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 ce=vec2(floor(q.x),row),f=fract(q);float ed=.62-sqrt(max(0.,.3-pow(f.x-.5,2.)))*1.1;float lip=smoothstep(ed-.05-aa*2.,ed+.05+aa*2.,f.y);vec3 t=c*mix(.82,1.18,h21(ce))*(.84+.3*(1.-f.y));c=mix(c*(.9+.2*n),t*mix(.5,1.,lip),k);bh=lip*.02*k;}
else if(id==19){ // Holz mit abgeblätterter Farbe
 float b=floor(u.x*3.4),gr=vn(vec2(u.x*30.,u.y*1.4+b*7.)),gap=smoothstep(0.,.045,min(fract(u.x*3.4),1.-fract(u.x*3.4)));float pe=smoothstep(.6,.66,vn(vec2(u.x*9.,u.y*3.+b*5.))*.6+vn(vec2(u.x*31.,u.y*7.))*.4+(n-.5)*.35);vec3 raw=mix(vec3(.5,.33,.17),vec3(.78,.66,.46),gr);c=mix(c*(.86+.2*gr),raw,pe*mix(.4,1.,k))*mix(.5,1.,mix(1.,gap,k*.8));}
else if(id==33){ // Fels: helle Oberseite, dunkle Flanken, Risse
 vec3 fn=normalize(cross(dFdx(vWp),dFdy(vWp)));float up=fn.y;vec2 q=u*1.1+(vec2(vn(u*2.),vn(u*2.+7.))-.5)*.5;vec3 ce=cells(q);float cr=1.-smoothstep(.0,.035+aa,ce.x);vec3 hi=c*vec3(1.16,1.12,1.03),lo=c*vec3(.5,.5,.56);c=mix(lo,hi,smoothstep(-.15,.75,up))*(.86+.16*ce.y+.14*g);c=mix(c,c*.38,cr*(.45+.4*vn(u*3.))*k);c*=.92+.14*step(.5,vn(u*38.))*k;}
else if(id==34){c*=1.;} // Licht
else if(id==35){ // Sternennebel im Glas
 vec2 q=u*1.4;float f1=fbm(q*1.6+vec2(tm*.05,-tm*.03)),f2=fbm(q*3.1-vec2(tm*.04,tm*.06)+5.);vec3 s0=mix(vec3(.015,.03,.12),c*.55,smoothstep(.35,.7,f1));s0=mix(s0,mix(c,vec3(.6,1.,.95),.4),smoothstep(.55,.78,f2)*smoothstep(.4,.7,f1));vec2 sc=floor(u*17.);float st=step(.93,h21(sc))*(1.-smoothstep(.05,.3,length(fract(u*17.)-.5)));c=s0+st*vec3(1.)*(.6+.4*sin(tm*2.+h21(sc)*30.));}
else if(id==30){ // Moos- und Blumendach
 float m0=vn(u*9.)*.5+vn(u*21.)*.5;c=mix(vec3(.16,.27,.05),vec3(.42,.52,.13),clamp(m0*.8+n*.5-.1,0.,1.));vec3 ce=cells(u*3.1);float fl=step(.72,ce.y)*(1.-smoothstep(.1,.14+aa,ce.z));vec3 fc=ce.y>.93?vec3(.95,.75,.2):ce.y>.84?vec3(.93,.45,.62):vec3(.95,.92,.85);c=mix(c,fc,fl*k);bh=m0*.03*k;}
else if(id==31){ // Fliegenpilz: helle Tupfen
 vec3 ce=cells(u*1.15+2.);float rr=.17+.16*ce.y;c*=.84+.26*n;c=mix(c,vec3(.93,.88,.76)*(.92+.12*g),1.-smoothstep(rr-.03,rr+aa,ce.z));}
else if(id==32){ // bemalter Putz: Blumenranken
 vec2 q=u*.8;float row=floor(q.x);float wv=sin(u.y*2.6+row*2.)*.16;float x=fract(q.x)-.5-wv;vec3 leafc=c*vec3(.55,.68,.42);float st=1.-smoothstep(.012,.024+aa,abs(x));float sg=floor(u.y*2.6),s1=mod(sg,2.)*2.-1.;vec2 lp=vec2(x-s1*.12,(fract(u.y*2.6)-.5)*.32);float lf=1.-smoothstep(.055,.07+aa,length(lp*vec2(.62,1.5)+vec2(0.,lp.x*s1*.6)));float h=h21(vec2(row,sg));vec2 bp=vec2(x+s1*.13,(fract(u.y*2.6)-.5)*.38);float an=atan(bp.y,bp.x),pr=length(bp);float bl=step(.5,h)*(1.-smoothstep(.07,.085+aa,pr/(.75+.25*cos(an*5.))));vec3 bc=h>.8?vec3(.62,.2,.26):h>.65?vec3(.3,.36,.6):vec3(.75,.46,.2);c*=.9+.16*n;c=mix(c,leafc,max(st,lf)*.85*k);c=mix(c,bc,bl*k);c=mix(c,vec3(.93,.8,.4),step(.5,h)*(1.-smoothstep(.02,.03+aa,pr))*k);}
else if(id>=20&&id<30){ // Fenster
 vec2 w=vec2(mod(u.x+2.,4.)-2.,u.y-60.);vec3 gl=c*(.75+.5*smoothstep(-.7,.7,w.y+w.x*.4));float b=0.;
 if(id==20){vec2 q=abs(fract(w/vec2(.31,.4)+.5)-.5)*vec2(.31,.4);b=1.-smoothstep(.014,.024+aa,min(q.x,q.y));b=max(b,1.-smoothstep(.03,.042+aa,abs(w.x)));}
 else if(id==21){vec2 q=vec2(w.x*1.5+w.y,w.x*1.5-w.y)/.26;vec2 f=abs(fract(q)-.5);b=1.-smoothstep(.03,.07+aa*4.,min(.5-f.x,.5-f.y));gl*=.85+.3*h21(floor(q));}
 else if(id==22){vec3 ce=cells(w*4.2+9.);b=1.-smoothstep(.03,.09+aa*4.,ce.x);vec3 h=.5+.5*cos(6.283*(ce.y+vec3(0.,.36,.7)));gl=mix(gl,h*vec3(.95,.7,.8),.72);}
 else if(id==24){vec2 q=abs(vec2(w.x,fract(w.y/.5+.5)*.5-.25));b=1.-smoothstep(.016,.028+aa,min(q.x,q.y));float cu=smoothstep(.1,.13+aa,abs(w.x)-.1*sin(w.y*1.6+.6)-.06);float fo=.82+.18*sin(w.x*46.+sin(w.y*3.));gl=mix(gl,vec3(.86,.8,.68)*fo,cu*.92);}
 else if(id==25){vec2 q=abs(fract(w/vec2(.17,.2)+.5)-.5)*vec2(.17,.2);b=1.-smoothstep(.009,.017+aa,min(q.x,q.y));}
 else if(id==26){vec2 q=vec2(w.x/.44,w.y/.5);float f1=fract(q.x)*2.-1.,f2=fract(q.x+.5)*2.-1.;float yy=q.y;float a1=abs(fract(yy+.5*sqrt(max(0.,1.-f1*f1)))-.5),a2=abs(fract(yy+.5+.5*sqrt(max(0.,1.-f2*f2)))-.5);b=1.-smoothstep(.03,.06+aa*2.,min(a1,a2));}
 else if(id==27){vec2 q=vec2(w.x/.36,w.y/.36);q.x+=mod(floor(q.y),2.)*.5;float r1=length(fract(q)-.5);b=smoothstep(.4,.44+aa*2.,r1);gl*=.8+.35*h21(floor(q))+.25*(1.-smoothstep(0.,.2,r1));}
 else if(id==29){b=0.;}
 else{b=1.-smoothstep(.035,.05+aa,min(abs(w.x),abs(w.y-.12)));}
 gEm=mix(1.,.06,b)*(vOv.a>.0||id==22?1.2:1.);if(id==22)gEm*=lum(gl)*1.6;gEm*=mix(1.,step(.27,fract(vPt*.6180339+vOb*.371)),nac*.92);c=mix(gl,id==21||id==22||id==27?vec3(.13,.12,.13):vec3(.82,.72,.55),b);}
else c*=.93+.14*g;
bh*=.5*kb;diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP + `{float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),nn=vn(vWp.xz*1.7)*.6+vn(vWp.xz*6.)*.4;float sn=sno*smoothstep(.22,.5,up+(nn-.5)*.3);diffuseColor.rgb*=1.-.3*wet*smoothstep(-.2,.6,up);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.95)*(.93+.1*nn),sn*.96);normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,sn*.35));}`);
    s.fragmentShader = drin(s.fragmentShader, 'sno+wet>0.?max(step(.5,vIn),kIn(vWp)):0.');
  };
  m.customProgramCacheKey = () => 'surface'; return m;
}
export const GRASS = `vec3 grassCol(vec2 p){float a=fbm(p*.045),b=fbm(p*.21+4.),v=vn(p*.9);vec3 c=mix(vec3(.17,.31,.045),vec3(.36,.47,.075),smoothstep(.3,.7,a));c=mix(c,vec3(.56,.5,.12),smoothstep(.52,.78,b)*.55);vec3 f=mix(vec3(.2,.38,.05),vec3(.4,.56,.09),smoothstep(.25,.75,a)),h=mix(vec3(.34,.31,.06),vec3(.55,.38,.09),smoothstep(.3,.7,b)),w=vec3(.3,.31,.16);c=(f*ses.x+c*ses.y+h*ses.z+w*ses.w)/max(.001,ses.x+ses.y+ses.z+ses.w);return c*(.86+.28*v);}`;
// Bodenfarbe: 1 m je Bildpunkt. Ein Bild hält die Nummer des Belags, das zweite die Deckkraft.
export const PN = 1024, PZ = 430, gidD = new Uint8Array(PN * PN), gwD = new Uint8Array(PN * PN), tex8 = (d, f) => { const t = new THREE.DataTexture(d, PN, PN, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = f; t.needsUpdate = true; return t; }, gidT = tex8(gidD, THREE.NearestFilter), gwT = tex8(gwD, THREE.LinearFilter);
export function paint(x, z, r, id) { const R = Math.ceil(r) + 1, cx = x + PN / 2, cz = z + PZ; for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) { if (i < 0 || j < 0 || i >= PN || j >= PN) continue; const w = Math.min(1, Math.max(0, r + .5 - Math.hypot(i + .5 - cx, j + .5 - cz))); if (!w) continue; const k = j * PN + i; if (!id) gwD[k] *= 1 - w; else { if (w > .45 || gwD[k] < 40) gidD[k] = id; gwD[k] = Math.max(gwD[k], w * 255); } } gidT.needsUpdate = gwT.needsUpdate = true; }
export function clearPaint() { gidD.fill(0); gwD.fill(0); gidT.needsUpdate = gwT.needsUpdate = true; }
export function groundMat() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => { s.uniforms.gI = { value: gidT }; s.uniforms.gW = { value: gwT }; suni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pathM;varying float vP;varying float vR;varying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pathM;vWp=position;vWn=normal;vR=-1.;\n#ifdef USE_INSTANCING\nvWp=(instanceMatrix*vec4(position,1.)).xyz;vWn=normalize(mat3(instanceMatrix)*normal);vR=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);\n#endif\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;varying float vR;varying vec3 vWp;varying vec3 vWn;uniform sampler2D gI,gW;' + SU + NOISE + GRASS)
      .replace('#include <color_fragment>', `float bh=0.;{vec2 p=vWp.xz;vec3 N=normalize(vWn);float px=length(fwidth(vWp)),k=1.-smoothstep(.08,.45,px),n=fbm(p*.5),g=fbm(p*3.);
vec3 gc=grassCol(p)*(.8+.4*g);{float nr=1.-smoothstep(.12,.5,px);vec3 fc=cells(p*1.9);float fl=ses.x*step(.6,fc.y)*(1.-smoothstep(.1,.16+px,fc.z))*smoothstep(.35,.6,fbm(p*.13+2.));vec3 bc=fc.y>.92?vec3(.62,.36,.78):fc.y>.82?vec3(.9,.42,.58):fc.y>.72?vec3(.93,.74,.2):vec3(.94,.92,.86);gc=mix(gc,bc,fl*nr);vec3 lc=cells(p*2.6+7.);float lf=ses.z*step(.42,lc.y)*(1.-smoothstep(.16,.24+px,lc.z))*smoothstep(.3,.6,fbm(p*.16+9.));gc=mix(gc,lc.y>.8?vec3(.62,.16,.04):lc.y>.6?vec3(.78,.36,.05):vec3(.85,.56,.1),lf*mix(.35,.9,nr));}
vec2 w=vec2(vWp.x+.75*vWp.z,vWp.y);float R=vR<0.?vn(p*.23):vR;vec2 q=w*vec2(.34,.085)+vec2(vn(w*vec2(.3,.12)),vn(w*.2+4.))*.38;vec3 cr=cells(q),c2=cells(w*vec2(.8,.3)+3.);float up=smoothstep(.35,.85,N.y);
vec3 rc=mix(vec3(.285,.262,.26),vec3(.5,.45,.385),clamp(cr.y*.45+R*.45+fbm(w*.4)*.35,0.,1.));rc=mix(rc,vec3(.68,.61,.49)*(.82+.3*n),up);
rc*=mix(1.,vR<0.?.74:.6,(1.-smoothstep(.006,.045+px*.6,cr.x))*(1.-up*.6)*(1.-smoothstep(.25,.9,px)));rc*=1.-.22*(1.-smoothstep(.0,.06+px,c2.x))*k*(1.-up);rc*=.82+.34*fbm(w*vec2(1.6,.8));rc=mix(rc,vec3(.36,.42,.13),smoothstep(.56,.76,fbm(w*.21+7.))*.45);
float gy=vR<0.?smoothstep(.6,.76,N.y+(n-.5)*.2):smoothstep(.8,.9,N.y)*smoothstep(.36,.48,fbm(p*.5)+(vR-.5)*.3);vec3 c=mix(rc,gc,gy);float kb=1.-smoothstep(.01,.09,px);bh=(1.-gy)*(smoothstep(.0,.12,cr.x)*.12+smoothstep(0.,.1,c2.x)*.03+vn(w*1.4)*.07+g*.05)*kb;
float sn=smoothstep(128.,150.,vWp.y-60.*(1.-smoothstep(150.,240.,length(p)))+(fbm(p*.09)-.5)*34.)*smoothstep(.42,.62,N.y+(n-.5)*.2);c=mix(c,vec3(.86,.89,.93)*(.92+.1*n),sn);bh*=1.-sn;
float pm=smoothstep(.42,.6,vP+(fbm(p*1.1)-.5)*.42)*step(.7,N.y);vec3 cb=cells(p*1.95);float mo=smoothstep(.02,.2+px*2.,cb.x);vec3 pc=mix(vec3(.5,.4,.28),vec3(.74,.62,.45),cb.y)*(.8+.35*g);vec3 pv=mix(mix(vec3(.28,.31,.1),vec3(.42,.33,.2),n),pc,mo);pv=mix(vec3(.56,.47,.33),pv,k);c=mix(c,pv,pm);bh=mix(bh,0.,pm);
if(vR<0.&&abs(p.x)<510.&&p.y>-428.&&p.y<592.){float pw=smoothstep(.3,.62,texture2D(gW,(p+vec2(512.,430.))/1024.).r+(fbm(p*1.3)-.5)*.35)*smoothstep(.55,.72,N.y);if(pw>.001){
vec2 jp=p+(vec2(vn(p*1.7),vn(p*1.7+31.))-.5)*.9;int gt=int(texture2D(gI,(jp+vec2(512.,430.))/1024.).r*255.+.5);if(gt==0)gt=int(texture2D(gI,(p+vec2(512.,430.))/1024.).r*255.+.5);vec3 z=c;
if(gt==1)z=gc;else if(gt==2)z=pv;
else if(gt==3)z=mix(vec3(.55,.45,.31),vec3(.72,.62,.46),fbm(p*7.))*(.85+.25*n);
else if(gt==4){vec2 sq=p*.62;sq.x+=mod(floor(sq.y),2.)*.5;vec2 sf=min(fract(sq),1.-fract(sq));z=vec3(.66,.6,.5)*(.84+.3*h21(floor(sq)))*(.9+.16*g)*mix(.7,1.,smoothstep(.01,.045+px,min(sf.x,sf.y)));}
else if(gt==5){float b=floor(p.y*3.1),o=h21(vec2(b,2.))*4.,e=floor((p.x+o)/2.6);float fy=fract(p.y*3.1),fx=fract((p.x+o)/2.6);float gp=smoothstep(.0,.05+px*2.,min(fy,1.-fy))*smoothstep(0.,.008+px*.5,min(fx,1.-fx));z=mix(vec3(.44,.27,.13),vec3(.66,.45,.25),h21(vec2(b,e)))*(.78+.36*vn(vec2(p.x*1.4+b*7.,p.y*26.)))*mix(.42,1.,mix(.9,gp,k));}
else if(gt==6){vec2 q=p*2.6;q=vec2(q.x+q.y,q.y-q.x)*.7071;vec2 ce=floor(q);float m0=mod(ce.x+ce.y+400.,4.);vec2 f=fract(q);vec2 lo=vec2(m0<1.||m0>=3.?f.x:1.,f.x);float hz=step(m0,1.5);vec2 bid=hz>.5?vec2(ce.x-(m0<.5?0.:1.),ce.y):vec2(ce.x,ce.y-(m0<2.5?0.:1.))+57.;float ex=hz>.5?(m0<.5?f.x:1.-f.x):min(f.x,1.-f.x),ey=hz>.5?min(f.y,1.-f.y):(m0<2.5?f.y:1.-f.y);float e=min(ex,ey);z=mix(vec3(.5,.22,.13),vec3(.72,.38,.24),h21(bid))*(.85+.25*g);z=mix(z,mix(vec3(.6,.5,.38),z,smoothstep(.04,.09+px*2.,e)),k);}
else if(gt==7){vec3 q=cells(p*1.15);float m1=smoothstep(.04,.16+px*2.,q.x);z=mix(vec3(.55,.37,.18),vec3(.84,.66,.4),q.y)*(1.1-.35*q.z)*(.88+.24*g);z=mix(vec3(.5,.36,.2),mix(vec3(.22,.13,.07),z,m1),k);}
else if(gt==8)z=mix(vec3(.26,.16,.09),vec3(.42,.28,.16),fbm(p*3.))*(.8+.35*g);
else if(gt==9){vec3 q=cells(p*1.5);float m1=smoothstep(.14,.24+px*2.,q.x+(g-.5)*.08);z=mix(vec3(.46,.43,.36),vec3(.66,.61,.5),q.y)*(.85+.3*g);z=mix(gc*.95,z,m1);}
else if(gt==10)z=mix(vec3(.74,.6,.39),vec3(.88,.76,.54),fbm(p*vec2(.9,2.4)+n))*(.93+.1*vn(p*24.));
else if(gt==11){vec2 q=p*vec2(1.3,1.9)+(vec2(vn(p*1.2),vn(p*1.2+9.))-.5)*.5;float ro=floor(q.y);q.x+=h21(vec2(ro,3.));vec2 ce=vec2(floor(q.x),ro),f=min(fract(q),1.-fract(q));float m1=smoothstep(.04,.1+px*2.,min(f.x*.77,f.y*.53));z=mix(vec3(.4,.5,.52),vec3(.62,.7,.68),h21(ce));z=mix(z,mix(vec3(.6,.17,.07),vec3(.66,.4,.22),h21(ce+2.)),step(.82,h21(ce+6.)))*(.85+.3*g);z=mix(z,mix(vec3(.13,.19,.22),z,m1),k);}
else if(gt==12){vec3 q=cells(p*1.7);float fl=step(.55,q.y)*(1.-smoothstep(.1,.15+px,q.z));vec3 fc=q.y>.92?vec3(.72,.42,.8):q.y>.8?vec3(.93,.45,.6):q.y>.68?vec3(.95,.78,.25):vec3(.95,.93,.88);z=mix(gc,fc,fl*(1.-smoothstep(.1,.4,px)));}
c=mix(c,z,pw);bh*=1.-pw;}}
c*=1.-.3*wet*smoothstep(.3,.7,N.y);float s2=(1.-kIn(vWp))*sno*smoothstep(.42,.72,N.y+(n-.5)*.3);float tr=pm*(.35+.5*smoothstep(.35,.65,fbm(p*.9)));c=mix(c,vec3(.8,.86,.95)*(.92+.12*g),s2*(1.-tr*.75));bh*=1.-s2*.8;
diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP);
  }; return m;
}
// Laub: weiche Normalen, damit Baumkronen wie eine einzige Form beleuchtet werden
const windU = { value: 0 };
function leafTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 45, l = 11 + r() * 8, v = 165 + r() * 90 | 0; x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(a + (r() - .5) * 1.6); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .75, l, 0); x.quadraticCurveTo(0, l * .75, -l, 0); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; } export const wind = windU; export { windU };
// art: 0 Laubbaum, 1 immergrün, 2 Busch, 3 Ranke, 4 feste Farbe, 5 Blütenbaum, 6 Blume, 7 Wiesenblume (nur ein Teil je Jahreszeit)
export function leafMat(art = 0) {
  const tex = leafTex(), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.t = windU; s.uniforms.lgT = { value: leafGone }; s.uniforms.kd = { value: art }; suni(s); s.uniforms.lt = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t,kd;varying vec3 vK;' + SU + 'attribute float sway;attribute float lg;uniform sampler2D lgT;attribute vec2 luv;varying vec2 vL;').replace('#include <begin_vertex>', `#include <begin_vertex>
vL=luv;vec3 wq=transformed;\n#ifdef USE_INSTANCING\nwq=(instanceMatrix*vec4(transformed,1.)).xyz;\n#endif\nfloat ih=0.;vec3 nw=normal;\n#ifdef USE_INSTANCING\nih=fract(sin(dot(floor(instanceMatrix[3].xz*4.+.5),vec2(12.9898,78.233)))*43758.5453);nw=mat3(instanceMatrix)*normal;\n#endif\nvK=vec3(ih,normalize(nw).y,sway);if(kd>6.5&&ih>ses.x+ses.y*.6+ses.z*.18)transformed*=0.;{float sg=smoothstep(.12,.92,sno);if(sway<-.5){if(sno<.1)transformed=vec3(0.,-900.,0.);else transformed-=normal*.2*(1.-sg);}}transformed.xz+=max(sway,0.)*.05*vec2(sin(t*1.7+wq.x*.5+wq.y),cos(t*1.3+wq.z*.6));if(lg>.5&&texelFetch(lgT,ivec2(int(mod(lg+.5,128.)),int((lg+.5)/128.)),0).r>.5)transformed=vec3(0.,-900.,0.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lt;uniform float kd;varying vec2 vL;varying vec3 vK;' + SU + `float rh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat fw=length(fwidth(vL)),hB=0.,bA=0.;if(vL.x>=0.){vec4 q=texture2D(lt,vL);if(q.a<.45-min(.3,fw*1.6))discard;diffuseColor.rgb*=mix(q.r/max(q.a,.3),.85,min(1.,fw*4.));}if(vL.x<-1.5){float q=-vL.x-2.,k=floor(q/2.),u=(q-2.*k)*6.2832,R=.04+.05*k;vec3 P=vec3(cos(u)*R,sin(u)*R,vL.y)+vK.x*7.;float nah=1.-smoothstep(.01,.045,length(fwidth(P)));vec3 c=diffuseColor.rgb;float W=rn(P*vec3(5.,5.,1.6));if(c.g>.55){float b=smoothstep(.6,.76,rn(P*vec3(4.,4.,19.)))*smoothstep(.36,.62,rn(P*vec3(7.,7.,5.)+4.)),g=rn(P*vec3(3.,3.,2.)+9.);c=mix(c*mix(vec3(1.),vec3(.82,.76,.7),g),vec3(.13,.105,.1),b*.85);c=mix(c,vec3(.09,.075,.065),smoothstep(.55,.0,vL.y)*smoothstep(.3,.6,W)*.9);hB=-b*.5;bA=nah*.006;}else{float f=mix(20.,9.5,smoothstep(.06,.35,R));vec3 p=P*vec3(f,f,f*.1)+vec3(W*.7,0.,W*.35);float s1=rn(p),s2=rn(p*vec3(2.3,2.3,2.)+11.),a=abs(rn(p*vec3(.85,.85,1.15)+31.)*2.-1.);float st=smoothstep(.22,.42,s1)*.5+smoothstep(.52,.7,s1)*.5,ri=(1.-smoothstep(.0,.13,a))*smoothstep(.38,.62,rn(P*vec3(4.,4.,2.2)+17.));c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.16,1.,.82),.42)*1.62;vec3 du=c*vec3(.56,.5,.53),he=c*vec3(1.24,1.17,1.03);c=mix(du,he,clamp(st*.78+.12+.42*(s2-.5),0.,1.));c=mix(c,du*.62,ri*.62*mix(.35,1.,nah));c*=.95+.1*rn(P*vec3(2.,2.,1.3)+3.);float hy=vL.y,fu=smoothstep(.8,.0,hy),zu=.02+.62*rn(vec3(P.xy*8.,3.))*rn(vec3(P.xy*3.,8.))+.22*rn(P*vec3(12.,12.,5.)),mo=smoothstep(.16,-.1,hy-zu)*step(hy,2.9)+.6*smoothstep(.66,.8,rn(P*vec3(5.,5.,1.8)+2.));c=mix(c,c*vec3(.72,.76,.62),fu*.55);c=mix(c,vec3(.2,.29,.07)*(.75+.5*st),clamp(mo,0.,1.)*.6*(1.-.6*ses.w));hB=st*.8+s2*.3-ri*.3;bA=nah*.012*smoothstep(.02,.12,R);}diffuseColor.rgb=c;}{vec3 c=diffuseColor.rgb;float L=dot(c,vec3(.3,.6,.1)),h=vK.x,tr=step(.001,vK.z);vec3 au=(h<.4?vec3(.86,.5,.045):h<.75?vec3(.84,.3,.03):vec3(.6,.11,.03))*(.3+L*2.7);vec3 wi=vec3(.15,.205,.165)*(.55+L*1.9);if(tr>.5){if(kd<.5||(kd>4.5&&kd<5.5)){vec3 gr=kd>4.5?vec3(.21,.36,.055)*(.25+L*2.):c;vec3 bl=(h<.3?vec3(.9,.42,.6):h<.52?vec3(.93,.8,.8):vec3(.62,.4,.82))*(.42+L*2.);vec3 sp=kd>4.5?c:h<.62?bl:c*vec3(1.05,1.25,.8);c=sp*ses.x+gr*ses.y+au*ses.z+wi*ses.w;}else if(kd>1.5&&kd<3.5){float gn=step(max(c.r,c.b)*1.04,c.g);vec3 al=kd>2.5?mix(vec3(.55,.09,.04),vec3(.78,.34,.05),fract(h+vL.x*.0+c.r*7.))*(.35+L*2.4):mix(c,au,.75);vec3 x=mix(c,al,gn),f=mix(c,c*vec3(.85,.55,.35),.6);c=c*(ses.x+ses.y)+mix(f,x,gn)*ses.z+mix(wi,c*.55,.5)*ses.w;}else if(kd>5.5)c=mix(c,vec3(.42,.36,.2)*(.4+L*1.5),ses.w*.72);else if(kd>3.5)c=mix(c,c*vec3(.72,.62,.6)+.02,ses.w);else c=mix(c,c*vec3(.7,.8,.74),ses.w);}c*=1.-.18*wet;c=mix(c,vec3(.82,.88,.97),sno*smoothstep(-.25,.55,vK.y+(fract(L*37.)-.5)*.5)*mix(.3,.2,tr));if(vK.z<-.5)c=vec3(.83,.885,.97);diffuseColor.rgb=c;}').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;if(bA>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hB)*r1+dFdy(hB)*r2);normal=normalize(abs(dt)*normal-gr*bA);}');
    s.vertexShader = drin(s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vKI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKI=kI;'), '0.;{vec3 kw=position;\n#ifdef USE_INSTANCING\nkw=instanceMatrix[3].xyz+vec3(0.,.1,0.);\n#endif\nkI=kIn((modelMatrix*vec4(kw,1.)).xyz);}float kI2=0.');
    s.fragmentShader = drin(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKI;'), 'step(.5,vKI)'); };
  return m;
}
export function grass(tex, N0, count, area) {
  const g = new THREE.InstancedBufferGeometry(), v = [], tip = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7, r = .07 + i * .03, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a + 1) * .028, s = Math.sin(a + 1) * .028, l = .13 + i * .03; v.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.cos(a) * l, .3 + (i % 3) * .09, z + Math.sin(a) * l); tip.push(0, 0, 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([Math.random() * area, Math.random() * area, Math.random() * 6.28, .7 + Math.random() * .75], i * 4);
  g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const u = { hm: { value: tex }, N0: { value: new THREE.Vector3(...N0) }, gI: { value: gidT }, gW: { value: gwT }, ctr: { value: new THREE.Vector2() }, area: { value: area }, t: windU, me: { value: new THREE.Vector3() } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); suni(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 off;attribute float tip;uniform highp sampler2D hm;uniform sampler2D gI,gW;uniform vec3 N0;uniform vec2 ctr;uniform float area,t;uniform vec3 me;varying vec3 vG;${SU}${NOISE}${GRASS}
vec2 hAt(vec2 p){vec2 f=(p-N0.xy)/N0.z;ivec2 i=ivec2(floor(f));vec2 q=fract(f);vec2 a=texelFetch(hm,i,0).xy,b=texelFetch(hm,i+ivec2(1,0),0).xy,c=texelFetch(hm,i+ivec2(0,1),0).xy,d=texelFetch(hm,i+ivec2(1,1),0).xy;float mk=mix(mix(a.y,b.y,q.x),mix(c.y,d.y,q.x),q.y);float h=q.x+q.y<1.?a.x+(b.x-a.x)*q.x+(c.x-a.x)*q.y:d.x+(c.x-d.x)*(1.-q.x)+(b.x-d.x)*(1.-q.y);return vec2(h,mk);}`)
      .replace('#include <begin_vertex>', `vec2 gp=mod(off.xy-ctr,area)-area*.5+ctr;vec2 hh=hAt(gp);if(abs(gp.x)<510.&&gp.y>-428.&&gp.y<592.){vec2 gu=(gp+vec2(512.,430.))/1024.;float pw=texture2D(gW,gu).r;int gt=int(texture2D(gI,gu).r*255.+.5);hh.y=mix(hh.y,gt==1||gt==12?1.:0.,smoothstep(.2,.6,pw));}float far=1.-smoothstep(area*.32,area*.49,length(gp-ctr));float sc=off.w*far*smoothstep(.35,.75,hh.y+(vn(gp*.6)-.5)*.5)*(.75+.7*vn(gp*.13));float stw=step(.56,vn(gp*.55+3.))*step(.35,h21(off.xy+1.3));sc*=1.-sno*mix(.62,-.12,stw);float ca=cos(off.z),sa=sin(off.z);
vec3 transformed=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca)*sc*1.05;transformed.xz+=tip*.1*sc*vec2(sin(t*1.8+gp.x*.35+gp.y*.2),cos(t*1.4+gp.y*.4));vec3 dm=vec3(gp.x,hh.x,gp.y)-me;float pr=(1.-smoothstep(.2,1.,length(dm.xz)))*step(abs(dm.y),1.);transformed.xz+=normalize(dm.xz+.001)*pr*tip*.35;transformed.y*=1.-pr*.6;transformed+=vec3(gp.x,hh.x-.03,gp.y);if(sc<.05)transformed=vec3(0.,-50.,0.);vG=grassCol(gp)*mix(.72,1.75,tip)*(.88+.24*h21(off.xy));{float fh=h21(off.xy+3.7);if(fh>.86&&tip>.5)vG=mix(vG,fh>.97?vec3(.7,.42,.9):fh>.94?vec3(.95,.45,.62):fh>.9?vec3(.96,.8,.25):vec3(.97,.95,.9),ses.x);vG=mix(vG,mix(vec3(.82,.88,.97)*mix(.7,1.,tip),vec3(.5,.41,.21)*mix(.6,1.25,tip),stw),sno*.92);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.u = u; return mesh;
}
