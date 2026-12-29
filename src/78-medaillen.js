// ===== Medaillenkasten (Seite Ausdauer): jeder Monat ist eine geprägte Medaille, Gold liegt beim weitesten des Jahres =====
// Antippen hebt eine Medaille aus dem Samt: sie dreht sich in Echtzeit unter dem Licht der Halle, hinten steht der Monat in Zahlen.
const ME_R = ['gold', 'silber', 'bronze', 'stahl'], ME_N = ['Gold', 'Silber', 'Bronze', 'Stahl'];
let _meO = null;
function meMonate(t, all, j) {
  const km = all.some(s => s.km > 0), M = MON.map((_, i) => {
    const m = `${j}-${pad2(i + 1)}`, l = all.filter(s => s.d.slice(0, 7) === m), k = +sum(l, s => s.km || 0).toFixed(3), min = Math.round(sum(l, s => durMin(s) || 0));
    return { m, i, l, km: k, min, v: km ? k : min || l.length };
  });
  const R = [...new Set(M.map(x => x.v).filter(v => v > 0))].sort((a, b) => b - a);
  for (const x of M) x.r = x.v > 0 ? R.indexOf(x.v) : x.l.length ? 99 : -1;   // Rang im Jahr, -1 = leeres Fach
  return M;
}
const meMetall = x => Math.min(3, x.r);
const meZahl = (t, x) => x.km > 0 ? [distFmt(t, x.km, false), t.unit === 'm' ? 'm' : 'km'] : x.min > 0 ? [`${Math.floor(x.min / 60)}:${pad2(x.min % 60)}`, 'h'] : [String(x.l.length), x.l.length === 1 ? 'Einheit' : 'Einheiten'];
const meBreite = s => [...s].reduce((a, c) => a + (/\d/.test(c) ? .66 : .32), 0);   // Breite in Geviert, Archivo fett und breit
// Rückseite: Wert und Bezeichnung je Zeile
function meZeilen(t, x) {
  const n = x.l.length, tt = x.l.filter(s => s.sec > 0 && s.km > 0), Z = [[String(n), n === 1 ? 'Einheit' : 'Einheiten']];
  if (n > 1 && x.km > 0) Z.push([distFmt(t, Math.max(...x.l.map(s => s.km || 0))), 'Bestweite']);
  if (tt.length) { const p = paceFmt(t, paceVal(t, { km: sum(tt, s => s.km), sec: sum(tt, s => s.sec) })).split(' '); Z.push([p[0], p.slice(1).join(' ') + ' im Schnitt']); }
  if (x.min > 0) Z.push(x.min >= 60 ? [`${Math.floor(x.min / 60)}:${pad2(x.min % 60)}`, 'Stunden'] : [String(x.min), 'Minuten']);
  return Z;
}
const mePlatz = (o, x) => { const j = o.j, lz = x.m === today().slice(0, 7); return (x.r === 0 ? (x.km > 0 ? 'Weitester Monat ' : 'Längster Monat ') + j : x.r < 99 ? `Platz ${x.r + 1} in ${j}` : String(j)) + (lz ? ', läuft noch' : ''); };

function medaillenKarte(t, all) {
  if (!all.length) return '';
  const J0 = +all[0].d.slice(0, 4), J1 = +all[all.length - 1].d.slice(0, 4), j = clamp(S.meJ && S.meT === t.id ? S.meJ : J1, J0, J1), M = meMonate(t, all, j), hm = today().slice(0, 7), km = M.some(x => x.km > 0); _meO = { t, all, j, M };
  const jetzt = M.find(x => x.m === hm && x.r >= 0); let k = 0;
  const fach = x => {
    const j2 = x.m === hm, n = `${MONL[x.i]} ${j}`, sch = `<span class="me-p" aria-hidden="true">${j2 && x.r >= 0 ? '<i></i>' : ''}<span class="l">${MONL[x.i]}</span><span class="k">${MON[x.i]}</span></span>`;
    if (x.r < 0) return `<li class="leer" style="--n:${x.i}">${sch}<span class="vh-only">${n}: ${x.m > hm ? 'noch nicht begonnen' : j2 ? 'noch keine Einheit' : 'keine Einheit'}</span></li>`;
    const [z, e] = meZahl(t, x), q = meMetall(x);
    return `<li style="--n:${x.i}"><button type="button" class="me-b" data-act="me" data-v="${x.m}" aria-label="${n}: ${esc(z + ' ' + e)}, ${ME_N[q]}, ${x.l.length} ${x.l.length === 1 ? 'Einheit' : 'Einheiten'}${j2 ? ', läuft noch' : ''}. Medaille herausnehmen"><span class="me-m" data-r="${ME_R[q]}" style="--w:${Math.max(1.25, meBreite(z)).toFixed(2)};--i:${k++}"><i class="me-s"></i><span class="me-d"><i class="me-e"></i><i class="me-gl"></i><i class="me-li"></i><span class="me-z"><b>${esc(z)}</b><small${e.length > 3 ? ' class="lg2"' : ''}>${esc(e)}</small></span><i class="me-bl"></i></span></span>${sch}</button></li>`;
  };
  return `<section class="me" id="card-mon" data-licht="${Stage.hour()}" style="--tc:var(--${slotKey(t)})" aria-label="Medaillen ${j}"><div class="me-a" data-play="me-an">
<header class="me-h${J1 > J0 ? ' mj' : ''}"><h2>Medaillen <span class="me-jz">${j}</span></h2><p><span><span class="l">Gold liegt beim ${km ? 'weitesten' : 'längsten'} Monat.</span><span class="k">Gold: ${km ? 'weitester' : 'längster'} Monat</span></span>${jetzt ? ` <span class="me-lf"><i></i>${MONL[jetzt.i]} läuft noch</span>` : ''}<b class="me-j2" aria-hidden="true">${j}</b></p>
${J1 > J0 ? `<div class="me-j" role="group" aria-label="Jahr wechseln"><button type="button" data-act="me-j" data-v="${j - 1}" aria-label="Jahr ${j - 1}"${j > J0 ? '' : ' disabled'}>${ic('chev')}</button><b aria-hidden="true">${j}</b><button type="button" data-act="me-j" data-v="${j + 1}" aria-label="Jahr ${j + 1}"${j < J1 ? '' : ' disabled'}>${ic('chev')}</button></div>` : ''}
<button type="button" class="tgl" data-act="tbl" data-v="mon" aria-pressed="false" aria-label="Als Tabelle" title="Tabelle">${ic('table')}</button></header>
<ul class="me-l">${M.map(fach).join('')}</ul></div></section>`;
}
function meJahr(j) {
  const o = _meO, e = $('#card-mon.me'); if (!o || !e) return; const d = j > o.j ? 1 : 0; S.meJ = j; S.meT = o.t.id; Muenze.weg(); e.outerHTML = medaillenKarte(o.t, o.all);
  const n = $('#card-mon.me'), a = $('.me-a', n), K = $$('.me-j button', n); meWach(n); (K[d].disabled ? K[1 - d] : K[d]).focus({ preventScroll: true });
  if (!calm()) { a.classList.add('me-an'); setTimeout(() => a.classList.remove('me-an'), 3200); }
}
function meBuch(m) { const t = _meO && _meO.t; if (!t) return; Muenze.weg(); S.logLimit = 1e5; location.hash = 'art-' + encodeURIComponent(t.id); setTimeout(() => lbSprung(m), 90); }

// Beim Scrollen wandert der Glanz über die Mittelfelder; die Bühne für die drehbare Medaille wird erst gebaut, wenn der Kasten zu sehen ist
let _meIo = null, _meQ = 0, _meNah = false;
function meGlanz() { if (_meQ || !_meNah || calm()) return; _meQ = requestAnimationFrame(() => { _meQ = 0; const l = $('.me-l'); if (l) l.style.setProperty('--gl', (l.getBoundingClientRect().top * .22 % 360).toFixed(1) + 'deg'); }); }
window.addEventListener('scroll', meGlanz, { passive: true });
function meWach(el) {
  if (_meIo) { _meIo.disconnect(); _meIo = null; } _meNah = false; if (!el || !window.IntersectionObserver) return;
  _meIo = new IntersectionObserver(es => { for (const e of es) { _meNah = e.isIntersecting; if (_meNah) { meGlanz(); if (e.intersectionRatio > .12) setTimeout(Muenze.vor, 500); } } }, { threshold: [0, .13] }); _meIo.observe(el);
}
function meAuftritt(root, fresh) {
  const e = $('#card-mon.me', root), m = Muenze.offen; if (e) Muenze.weg(); else Muenze.frei(); meWach(e);
  if (e && m && !fresh) { const b = $(`.me-b[data-v="${m}"]`, e); if (b) Muenze.auf(b, true); }   // neuer Datenstand, während eine Medaille in der Hand liegt
}

// ---------- Die Medaille in der Hand: flacher Zylinder, analytisch getroffen, Relief aus Normalenkarten, Spiegelbild der Halle ----------
const MEG = {
VS: `#version 300 es
uniform vec2 uB,uC;uniform float uS;out vec2 p;
void main(){vec2 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.)*1.62;p=q;vec2 b=(uC+vec2(q.x,-q.y)*uS)/uB;gl_Position=vec4(b.x*2.-1.,1.-b.y*2.,0.,1.);}`,
FS: `#version 300 es
precision highp float;
in vec2 p;out vec4 o;
uniform float uS,uH,uN,uA,uG;uniform mat3 uR;uniform vec3 uK,uP,uE;uniform vec2 uW;
uniform sampler2D uV,uZ,uT;
const float D=6.4,HD=.068;
float sat(float x){return clamp(x,0.,1.);}
float hs(float x){return fract(sin(x*91.7)*4375.5);}
bool treffer(vec2 a,out vec3 q,out float s){
 vec3 ro=vec3(0.,0.,D)*uR,rd=normalize(vec3(a,-D))*uR;s=ro.z>0.?1.:-1.;float t=(s*HD-ro.z)/rd.z;q=ro+rd*t;
 if(t>0.&&dot(q.xy,q.xy)<=1.)return true;
 float A=dot(rd.xy,rd.xy),b=dot(ro.xy,rd.xy),h=b*b-A*(dot(ro.xy,ro.xy)-1.);if(h<0.||A<1e-6)return false;
 q=ro+rd*((-b-sqrt(h))/A);s=0.;return abs(q.z)<=HD;}
float kasten(vec2 a,vec2 h,float w){vec2 q=smoothstep(-w,w,h-abs(a));return q.x*q.y;}
/* Was sich im Metall spiegelt: tags die hohen Fenster der Halle, nachts drei warme Lampen und der Mond */
vec3 env(vec3 d,float w){
 vec2 a=d.xy/(max(d.z,-.9)+1.12);float y=d.y;
 vec3 c;
 if(uN<.5){
  c=mix(vec3(.075,.060,.052),vec3(.56,.59,.64),smoothstep(-.34-w,.62+w,y+.10*d.x));c+=vec3(.52,.31,.16)*exp(-dot(a-vec2(.12,-.60),a-vec2(.12,-.60))*11.);
  vec2 f=a-vec2(-.36,.40);float sp=w<.05?(1.-.75*exp(-f.x*f.x/.00016))*(1.-.75*exp(-pow(abs(fract(f.y*7.+.5)-.5)/.045,2.))):.86;
  c+=vec3(6.6,6.5,6.2)*kasten(f,vec2(.15,.23),.012+w)*sp;f=a-vec2(.04,.47);c+=vec3(4.4,4.35,4.2)*kasten(f,vec2(.12,.20),.012+w)*sp;
  c+=vec3(1.9,2.1,2.4)*kasten(a-vec2(.62,.20),vec2(.08,.26),.02+w);c*=1.-.42*kasten(a-vec2(.03,-.08),vec2(.15,.14),.10+w);
 }else{
  c=mix(vec3(.018,.014,.018),vec3(.30,.215,.125),smoothstep(-.24-w,.78+w,y));c+=vec3(.30,.165,.070)*exp(-dot(a-vec2(0.,-.6),a-vec2(0.,-.6))*11.);
  float r=.082,v=r*r+w*w*.55,g=r*r/v;for(int i=0;i<3;i++){vec2 f=a-(i==0?vec2(-.34,.40):i==1?vec2(.05,.50):vec2(.43,.38));c+=vec3(1.,.79,.52)*(i==1?19.:14.)*g*exp(-dot(f,f)/v)+vec3(.30,.20,.10)*exp(-dot(f,f)*22.);}
  c+=vec3(.80,1.10,1.80)*kasten(a-vec2(-.78,.06),vec2(.07,.28),.02+w);
 }
 return c;}
float lod(float n){return max(0.,log2(n/uS)+.45*log2(1./max(abs(uR[2].z),.12)));}
vec3 rel(sampler2D t,vec2 u,float l){u=clamp(u,.002,.998);return vec3(textureLod(t,vec2(u.x,u.y/3.),l).r,textureLod(t,vec2(u.x,(u.y+1.)/3.),l).r,textureLod(t,vec2(u.x,(u.y+2.)/3.),l).r);}
vec3 seite(vec3 q,float s,vec3 rd){
 vec2 e=vec2(q.x*s,q.y);float r=length(e);vec2 u=e/1.02*vec2(.5,-.5)+.5;vec3 k=s>0.?rel(uV,u,lod(376.)):rel(uZ,u,lod(251.));
 vec2 n=k.xy*2.-1.;float bl=smoothstep(.52,.95,k.z),pa=smoothstep(.04,.50,k.z),FR=s>0.?.612:.868,fe=1.-smoothstep(FR-.006,FR+.006,r);vec3 col=mix(uP,uK,pa);float ao=mix(.42,1.,smoothstep(0.,.5,k.z));
 vec2 z=vec2(.0028,0.);vec2 tu=e/1.02*vec2(.5,-.5)+.5;
float ls=lod(502.);vec2 ka=s>0.?vec2(1.,0.):vec2(0.,1.);
#define TX(w) dot(textureLod(uT,tu+(w),ls).rg,ka)
 float m=TX(vec2(0.));vec2 g=vec2(TX(z.xy)-TX(-z.xy),-(TX(z.yx)-TX(-z.yx)));
 vec3 c=vec3(0.),v=-rd;
 if(fe>.5){
  /* Sonnenschliff: feine Rillen laufen zur Mitte, der Glanz verschmiert quer dazu und wandert beim Drehen als Fächer */
  vec2 t=vec2(-e.y,e.x)/max(r,.002);float a=atan(e.y,e.x),st=1.+.13*(hs(floor(a*96.))-.5)+.09*(hs(floor(a*213.)+7.)-.5);float W=0.;
  for(int i=-6;i<=6;i++){float f=float(i)*.10,w=1./(1.+f*f*26.);vec3 N=normalize(vec3(e*.055+t*f+n*.35*(1.-fe)+g*.9,1.));N=vec3(N.x*s,N.y,N.z*s);c+=w*env(uR*reflect(rd,N),.080);W+=w;}
  c=c/W*uK*1.12;float l=dot(c,vec3(.2126,.7152,.0722)),lf=mix(.255,.218,uN);lf*=lf;c*=sqrt(sqrt(l*l*l*l+lf*lf))/max(l,.002)*st;
 }else{vec3 N=normalize(vec3(n*1.02,sqrt(max(.06,1.-dot(n,n)))));N=vec3(N.x*s,N.y,N.z*s);float F=pow(1.-sat(dot(N,v)),5.),w=mix(.20,.026,bl);c=env(uR*reflect(rd,N),w)*mix(col,vec3(1.),F*.7)*ao;}
 if(s>0.){float em=smoothstep(.630,.637,r)*(1.-smoothstep(.662,.669,r));if(em>0.){float x=(r-.6495)/.022;vec3 N=normalize(vec3(e/r*x*.34,1.));vec3 R=uR*reflect(rd,N);float F=.05+.95*pow(1.-sat(dot(N,v)),5.);vec3 E=uE*(mix(1.25,.72,uN)*(.62+.38*(uR*N).y))+env(R,.02)*F*1.25;c=mix(c,E,em);}}
 /* Gravur: dunkel ausgelegt, die Kanten fangen Licht */
 float mm=smoothstep(.25,.75,m);c=mix(c,vec3(.018,.012,.008)*mix(1.,.6,uN)+env(uR*reflect(rd,vec3(0.,0.,s)),.2)*.012,mm*.955);
 return c;}
vec3 rand(vec3 q,vec3 rd){
 float a=atan(q.y,q.x),fw=1./(uS*.0095);vec2 t=vec2(-q.y,q.x);vec3 N=normalize(vec3(q.xy+t*sin(a*150.)*.75*sat(1.4-fw),q.z*.9));
 return env(uR*reflect(rd,N),.10)*uK*(1.-.5*smoothstep(HD*.72,HD,abs(q.z)));}
void main(){
 vec3 n=uR*vec3(0.,0.,1.);
 /* Schatten auf dem Samt */
 vec2 c=vec2(uW.x,-uW.y)*uH,d=p-c;vec2 e=length(n.xy)>1e-3?normalize(n.xy):vec2(1.,0.);vec2 l=vec2(dot(d,e)/max(abs(n.z)+.09,.12),dot(d,vec2(-e.y,e.x)));float w=.035+.20*uH,sh=(.80/(1.+uH*.9))*(1.-smoothstep(1.-w*1.7,1.+w*1.7,length(l)))*(1.-smoothstep(1.35,1.6,length(p)));
 float k=0.,s=0.;vec3 q,Q;float S0=0.;bool da=false;float h=.5/uS;
 for(int i=0;i<4;i++){vec2 a=p+(i==0?vec2(-.35,.12):i==1?vec2(.12,.35):i==2?vec2(.35,-.12):vec2(-.12,-.35))*2.*h;if(treffer(a,q,s)){k+=.25;if(!da){da=true;Q=q;S0=s;}}}
 vec3 col=vec3(0.);
 if(da){if(treffer(p,q,s)){Q=q;S0=s;}vec3 rd=normalize(Q-vec3(0.,0.,D)*uR);col=S0==0.?rand(Q,rd):seite(Q,S0,rd);col*=uG;col=1.-exp(-col*1.25);col=mix(col*12.92,1.055*pow(max(col,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,col));}
 o=vec4(col*k,k+sh*(1.-k))*uA;
}` };

const Muenze = (() => {
  const FARB = { gold: [1.05, .605, .148, .20, .070, .010], silber: [.93, .925, .895, .055, .055, .062], bronze: [.74, .335, .135, .07, .022, .008], stahl: [.42, .455, .50, .03, .034, .042] };
  let cv = null, gl = null, P = null, U = null, T = {}, dead = false, bilder = 0, seit = 0, C = null, raf = 0, last = 0, q = 1, lahm = 0, mal = 0;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  function start() {
    if (dead) return false; if (gl) return true;
    try {
      cv = document.createElement('canvas'); cv.className = 'me-cv'; cv.setAttribute('aria-hidden', 'true'); seit = performance.now();
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' }); if (!gl) { dead = true; return false; }
      cv.addEventListener('webglcontextlost', e => { if (e.target !== cv) return; U = null; bilder = 0; if (C) weg(); gl = null; cv = null; });
      bau();
    } catch (e) { console.warn('[Medaille]', e); dead = true; gl = null; return false; }
    return true;
  }
  function bau() {
    U = null; bilder = 0; P = gl.createProgram(); P.S = [[gl.VERTEX_SHADER, MEG.VS], [gl.FRAGMENT_SHADER, MEG.FS]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h); return h; });
    P.x = gl.getExtension('KHR_parallel_shader_compile'); gl.linkProgram(P); gl.bindVertexArray(gl.createVertexArray()); const g = gl;
    [['uV', 'b/med-relief.webp'], ['uZ', 'b/med-relief-r.webp']].forEach(([u, src], f) => {
      const t = T[u] = g.createTexture(), i = new Image(); i.onload = () => { if (g !== gl || g.isContextLost()) return; laden(t, f, i); bilder++; }; i.onerror = () => { dead = true; }; i.src = src;
    });
    T.uT = g.createTexture();
  }
  function laden(t, f, bild) {
    gl.activeTexture(gl.TEXTURE0 + f); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  // fertig übersetzt und geladen? Fragt nur nach, ohne zu warten
  function fertig() {
    if (dead || !gl || gl.isContextLost()) return false; if (U) return bilder > 1; if (P.x && !gl.getProgramParameter(P, P.x.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('[Medaille]', P.S.map(h => gl.getShaderInfoLog(h) || '').join(' ') + (gl.getProgramInfoLog(P) || '')); dead = true; return false; }
    const m = {}; for (let i = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(P, i).name; m[a] = gl.getUniformLocation(P, a); }
    U = m; gl.useProgram(P); gl.uniform1i(U.uV, 0); gl.uniform1i(U.uZ, 1); gl.uniform1i(U.uT, 2); return bilder > 1;
  }
  // Gravur: Vorderseite im roten, Rückseite im grünen Kanal
  function gravur(o, x) {
    const N = 1024, K = N / 2.04, c = document.createElement('canvas'), X = c.getContext('2d'); c.width = c.height = N; X.fillStyle = '#000'; X.fillRect(0, 0, N, N); X.translate(N / 2, N / 2); X.scale(K, K); X.globalCompositeOperation = 'lighter'; X.textBaseline = 'alphabetic';
    const F = (w, st, px) => { X.font = `${w} ${st} 100px Archivo, "Arial Black", sans-serif`; return px / 100; }, br = (s, w, st, px) => { const k = F(w, st, px); return X.measureText(s).width * k; };
    const satz = (s, x0, y, w, st, px, an = 'center') => { const k = F(w, st, px); X.save(); X.translate(x0, y); X.scale(k, k); X.textAlign = an; X.fillText(s, 0, 0); X.restore(); };
    const bogen = (s, r, w, st, px, unten) => { const k = F(w, st, px), sp = px * .045, W = [...s].map(z => X.measureText(z).width * k + sp), ges = sum(W, v => v); let a = -ges / 2; [...s].forEach((z, i) => { const m = (a + W[i] / 2) / r; X.save(); X.rotate(unten ? -m : m); X.translate(0, unten ? r + px * .34 : -r + px * .36); X.scale(k, k); X.textAlign = 'center'; X.fillText(z, 0, 0); X.restore(); a += W[i]; }); };
    X.fillStyle = '#f00'; const [z, e] = meZahl(o.t, x), px = Math.min(.50, .50 * 1.02 / Math.max(.1, br(z, 900, 'expanded', .50))); satz(z, 0, .085, 900, 'expanded', px); satz(e, 0, .085 + .275, 760, 'normal', e.length > 3 ? .17 : .235);
    X.fillStyle = '#0f0'; bogen(`${MONL[x.i]} ${o.j}`, .745, 820, 'expanded', .118); bogen(mePlatz(o, x), .745, 680, 'normal', .092, true);
    const Z = meZeilen(o.t, x), dy = Z.length > 3 ? .212 : .26; Z.forEach(([a, b], i) => {
      const y = (i - (Z.length - 1) / 2) * dy - (Z.length > 3 ? .026 : 0), h = Math.sqrt(Math.max(.1, .665 * .665 - (Math.abs(y) + .05) ** 2)) * 2; let p1 = .158, p2 = .096, w1 = br(a, 860, 'expanded', p1), w2 = br(b, 620, 'normal', p2); const f = Math.min(1, h / (w1 + .045 + w2)); p1 *= f; p2 *= f; w1 *= f; w2 *= f; const x0 = -(w1 + .045 + w2) / 2;
      satz(a, x0, y + .056, 860, 'expanded', p1, 'left'); satz(b, x0 + w1 + .045, y + .056, 620, 'normal', p2, 'left'); if (i) { X.globalAlpha = .55; X.fillRect(-h * .40, y - dy / 2 - .0022, h * .80, .0044); X.globalAlpha = 1; }
    });
    laden(T.uT, 2, c);
  }
  const heim = b => { const m = $('.me-m', b).getBoundingClientRect(), k = C.el.getBoundingClientRect(); return { x: m.left + m.width / 2 - k.left, y: m.top + m.height / 2 - k.top, s: m.width / 2 / 1.02 }; };
  function lage() {   // Platz für die große Medaille: Mitte des sichtbaren Teils der Karte
    const k = C.el.getBoundingClientRect(), W = C.el.clientWidth, H = C.el.clientHeight, tb = $('#tabbar'), u = tb && tb.offsetHeight ? tb.getBoundingClientRect().top : innerHeight, s = Math.min(176, W * .405, (H - 92) / 2), o = clamp(-k.top + 12, 0, H), v = clamp(u - k.top - 8, 0, H), y = clamp((o + v) / 2 - 32, s + 14, Math.max(s + 14, H - s - 76));
    C.W = W; C.H = H; C.c1 = { x: W / 2, y, s }; C.el.style.setProperty('--my', (y + s).toFixed(1) + 'px'); C.el.style.setProperty('--mr', s.toFixed(1) + 'px'); C.el.style.setProperty('--mm', y.toFixed(1) + 'px');
    const d = Math.min(2, devicePixelRatio || 1) * (C.ruht ? 1 : q);   // in Ruhe immer gestochen scharf
    if (cv && C.gl) { const w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } } C.d = d;
  }
  function auf(b, still) {
    const o = _meO, x = o && o.M.find(y => y.m === b.dataset.v); if (!x) return; if (C) { const g = C.x.m === x.m; weg(); if (g) return; }
    const el = document.createElement('div'), name = `${MONL[x.i]} ${o.j}`, Z = meZeilen(o.t, x), [z, e] = meZahl(o.t, x); start();
    el.className = 'me-gr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Medaille ${name}: ${ME_N[meMetall(x)]}`);
    el.innerHTML = `<i class="me-ab"></i><ul class="vh-only"><li>${esc(z + ' ' + e)}</li><li>${esc(mePlatz(o, x))}</li>${Z.map(r => `<li>${esc(r.join(' '))}</li>`).join('')}</ul><div class="me-ak"><button type="button" data-act="me-um">${ic('repeat')}Umdrehen</button><button type="button" data-act="me-buch" data-v="${x.m}">${ic('list')}Trainingsbuch</button><button type="button" class="z" data-act="me-zu" aria-label="Medaille zurücklegen" title="Zurücklegen">${ic('close')}</button></div>`;
    b.closest('.me').appendChild(el); C = { el, b, x, o, t: 0, ph: 'auf', ry: 0, v: 0, rx: 0, ziel: Math.PI * 3, zieh: null, gl: false, still, c0: null, wart: performance.now() }; el.addEventListener('pointerdown', ab); el.addEventListener('pointermove', hin); el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    C.c0 = heim(b); lage(); void el.offsetWidth; el.classList.add('da'); b.setAttribute('aria-expanded', 'true');
    if (!E) $('[data-act=me-zu]', el).focus({ preventScroll: true });
    last = 0; if (!raf) raf = requestAnimationFrame(bild);
  }
  // Ersatz ohne Grafikkontext: die gerenderte Rückseite, umgedreht wird mit einer einfachen Blende
  function ersatz() {
    const { x, o } = C, [z, e] = meZahl(o.t, x), f = document.createElement('div'); C.fest = true; f.className = 'me-fb'; f.setAttribute('aria-hidden', 'true'); f.dataset.r = ME_R[meMetall(x)];
    f.innerHTML = `<span class="v"><i class="me-e"></i><b>${esc(z)}</b><small>${esc(e)}</small></span><span class="h"><em>${esc(`${MONL[x.i]} ${o.j}`)}</em>${meZeilen(o.t, x).map(r => `<span><b>${esc(r[0])}</b> ${esc(r[1])}</span>`).join('')}<em>${esc(mePlatz(o, x))}</em></span>`; C.el.insertBefore(f, $('.me-ak', C.el)); C.b.classList.add('weg'); C.fb = f;
  }
  const weich = k => 1 - Math.pow(1 - k, 3), ein = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function bild(t) {
    raf = 0; if (!C || C.fest) return; if (!C.el.isConnected) { weg(); return; }
    if (!C.gl) { if (!fertig()) { if (dead || performance.now() - C.wart > 1500) { ersatz(); return; } raf = requestAnimationFrame(bild); return; } C.gl = true; gravur(C.o, C.x); C.el.insertBefore(cv, $('.me-ak', C.el)); lage(); }
    const roh = last ? (t - last) / 1000 : 0, ruhig = C.ph === 'frei' && !C.zieh && Math.abs(C.v) < .3; if (ruhig && last && roh < .028) { raf = requestAnimationFrame(bild); return; }
    if (ruhig !== !!C.ruht) { C.ruht = ruhig; if (q < 1) lage(); }
    const dt = window.__medt || Math.min(.05, roh || .016); last = t; C.t += dt; if (roh && roh < .3 && !ruhig) { lahm = lahm * .9 + roh * .1; if (++mal > 24 && lahm > .030 && q > .55) { q = Math.max(.55, q * .8); mal = 0; lahm = 0; lage(); } }
    let x, y, s, h; const a = C.c0, z = C.c1, stumm = calm();
    if (C.ph === 'auf') {
      const k = stumm || C.still ? 1 : Math.min(1, C.t / 1.25), e = weich(k), g = Math.min(1, k * 1.25), u = ein(g); x = a.x + (z.x - a.x) * u; y = a.y + (z.y - a.y) * u - Math.sin(Math.PI * g) * 16; s = a.s + (z.s - a.s) * (u + .05 * Math.sin(Math.PI * clamp((k - .55) / .45, 0, 1))); h = .02 + 1.15 * u;
      C.ry = Math.PI * 3 * e; C.rx = -.30 * Math.sin(Math.PI * k); if (k >= 1) { C.ph = 'frei'; C.ry = C.ziel; C.v = 0; C.t = 0; }
    } else if (C.ph === 'zu') {
      const k = Math.min(1, C.t / .62), u = ein(k); x = C.von.x + (a.x - C.von.x) * u; y = C.von.y + (a.y - C.von.y) * u; s = C.von.s + (a.s - C.von.s) * u; h = C.von.h + (.02 - C.von.h) * u; C.ry = C.von.ry + (C.ziel - C.von.ry) * weich(k); C.rx = C.von.rx * (1 - u);
      if (k >= 1) { const b = C.b; weg(); if (b.isConnected && !calm()) { b.classList.add('zur'); setTimeout(() => b.classList.remove('zur'), 900); } return; }
    } else {
      x = z.x; y = z.y; s = z.s; h = 1.17;
      if (!C.zieh) { if (Math.abs(C.v) > 5) C.v *= Math.exp(-1.5 * dt); else { if (C.frei) { C.ziel = Math.round((C.ry + C.v * .32) / Math.PI) * Math.PI; C.frei = false; } for (let i = 0; i < 4; i++) { C.v += ((C.ziel - C.ry) * 42 - C.v * 8.6) * dt / 4; C.ry += C.v * dt / 4; } } if (Math.abs(C.v) > 5) C.ry += C.v * dt; }
      C.rx += ((C.kipp || 0) - C.rx) * Math.min(1, dt * 7);
    }
    C.x0 = x; C.y0 = y; C.s0 = s; C.h0 = h;
    const w = C.ph === 'frei' && !stumm ? Math.min(1, C.t * 1.2) : 0, ry = C.ry + w * .15 * Math.sin(C.t * .95), rx = C.rx + w * .055 * Math.sin(C.t * .7 + 1); zeichne(x, y, s, h, rx, ry);
    if (!C.sicht) { C.sicht = true; C.b.classList.add('weg'); }
    if (C.ph === 'frei' && stumm && !C.zieh && Math.abs(C.v) < .01 && Math.abs(C.ziel - C.ry) < .002) return;   // ruhige Darstellung: nur auf Bedienung neu zeichnen
    raf = requestAnimationFrame(bild);
  }
  function zeichne(x, y, s, h, rx, ry) {
    const d = C.d, F = FARB[ME_R[meMetall(C.x)]], n = isDark(), c = Math.cos(ry), i = Math.sin(ry), a = Math.cos(rx), b = Math.sin(rx), li = { morgen: [.34, .17], tag: [.24, .30], abend: [-.34, .16] }[Stage.hour()] || [.24, .30];
    if (!C.tc) { const g = getComputedStyle(C.el), m = document.createElement('i'); m.style.color = 'var(--tc)'; C.el.appendChild(m); C.tc = (getComputedStyle(m).color.match(/[\d.]+/g) || [180, 30, 30]).slice(0, 3).map(Number); if (/^color\(/.test(getComputedStyle(m).color)) C.tc = C.tc.map(v => v * 255); m.remove(); }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P); gl.disable(gl.BLEND);
    gl.uniform2f(U.uB, cv.width, cv.height); gl.uniform2f(U.uC, x * d, y * d); gl.uniform1f(U.uS, s * d); gl.uniform1f(U.uH, h); gl.uniform1f(U.uN, n ? 1 : 0); gl.uniform1f(U.uA, 1); gl.uniform1f(U.uG, n ? 1.12 : 1.02);
    // Rx · Ry, spaltenweise
    gl.uniformMatrix3fv(U.uR, false, [c, b * i, -a * i, 0, a, b, i, -b * c, a * c]);
    const kalt = n && F[2] > .3 ? [.90, .97, 1.13] : [1, 1, 1]; gl.uniform3f(U.uK, F[0] * kalt[0], F[1] * kalt[1], F[2] * kalt[2]); gl.uniform3f(U.uP, F[3], F[4], F[5]); gl.uniform3f(U.uE, ...C.tc.map(lin)); if (U.uW) gl.uniform2f(U.uW, n ? -.04 : li[0], n ? .34 : li[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const wach = () => { if (C && !C.fest && !raf) { last = 0; raf = requestAnimationFrame(bild); } };
  const ort = e => { const k = C.el.getBoundingClientRect(); return [e.clientX - k.left - C.c1.x, e.clientY - k.top - C.c1.y]; };
  function ab(e) {
    if (!C || e.target.closest('.me-ak') || C.ph !== 'frei' && !C.fest) return; const [x, y] = ort(e), r = Math.hypot(x, y) / C.c1.s; C.zieh = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, weg: 0, r, v: 0 };
    if (r < 1.15 && !C.fest) { try { C.el.setPointerCapture(e.pointerId); } catch (f) { } C.v = 0; wach(); }
  }
  function hin(e) {
    const g = C && C.zieh; if (!g || g.id !== e.pointerId || g.r >= 1.15 || C.fest) return; const dx = e.clientX - g.x, dt = Math.max(1, e.timeStamp - g.t); g.weg = Math.max(g.weg, Math.hypot(e.clientX - g.x0, e.clientY - g.y0)); if (g.weg < 5) return;
    const w = dx / C.c1.s * 1.12; C.ry += w; g.v = g.v * .55 + w / dt * 1000 * .45; C.kipp = e.pointerType === 'mouse' ? clamp((e.clientY - g.y0) / C.c1.s * .5, -.5, .5) : 0; g.x = e.clientX; g.t = e.timeStamp; wach();
  }
  function los(e) {
    const g = C && C.zieh; if (!g || g.id !== e.pointerId) return; C.zieh = null; C.kipp = 0; const tipp = g.weg < 6 && e.type === 'pointerup';
    if (tipp && g.r >= 1.05) { zu(); return; } if (C.fest) { if (tipp) um(); return; } if (tipp) { um(); return; }
    C.v = e.timeStamp - g.t > 90 ? 0 : clamp(g.v, -26, 26); C.frei = true; C.ziel = Math.round(C.ry / Math.PI) * Math.PI; wach();
  }
  function um() { if (!C) return; if (C.fest) { C.fb.classList.toggle('vorn'); return; } if (C.ph !== 'frei') return; C.ziel = Math.round(C.ry / Math.PI) * Math.PI + Math.PI; C.frei = false; if (calm()) { C.ry = C.ziel; C.v = 0; } else C.v = Math.max(C.v, 4.5); wach(); }
  function zu() {
    if (!C || C.ph === 'zu') return; const b = C.b, f = C.el.contains(document.activeElement); C.el.classList.remove('da'); if (f) b.focus({ preventScroll: true });
    if (C.fest || calm() || !C.gl || C.x0 == null) { weg(); return; } C.c0 = heim(b); C.von = { x: C.x0, y: C.y0, s: C.s0, h: C.h0, ry: C.ry, rx: C.rx }; C.ziel = Math.round((C.ry + 1.2) / TAU2) * TAU2; if (C.ziel < C.ry - .6) C.ziel += TAU2; C.ph = 'zu'; C.t = 0; C.zieh = null; wach();
  }
  function weg() { if (!C) return; const c = C; C = null; cancelAnimationFrame(raf); raf = 0; c.b.classList.remove('weg'); c.b.removeAttribute('aria-expanded'); if (cv && cv.parentNode) cv.remove(); c.el.remove(); }
  function frei() { weg(); if (!gl) return; const g = gl; gl = null; cv = null; U = null; T = {}; bilder = 0; const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }   // Seite verlassen: Grafikspeicher zurückgeben
  document.addEventListener('keydown', e => { if (!C || E) return; if (e.key === 'Escape') { e.stopPropagation(); zu(); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && C.el.contains(document.activeElement)) { e.preventDefault(); um(); } });
  window.addEventListener('resize', () => { if (C && C.ph !== 'zu') { C.c0 = heim(C.b); lage(); wach(); } });
  return { auf, um, zu, weg, frei, vor: () => { if (!dead && !gl && _meNah) start(); }, get offen() { return C && C.ph !== 'zu' ? C.x.m : ''; }, get _t() { return { C, q, dead, da: !!U, bilder }; } };
})();
