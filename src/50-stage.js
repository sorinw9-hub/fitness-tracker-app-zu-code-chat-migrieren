/* ============ Bühne: die Halle in Echtzeit, ohne Bibliothek (WebGL2) ============
   Ein Canvas für die ganze App. Views reservieren Platz mit stageSlot(spec); nach jedem render() hängt syncStage() den Canvas in den Slot
   und führt den Zustand mit Federn weiter. Der Raum kommt als vorgerechnete Lichtlagen (b/*.webp, siehe tools/halle), alles Bewegte ist live.
   Szenen: sleeve (Hantel nah), full (ganze Stange von vorn, am Handy nah), track (400-m-Bahn), pool (Becken). */
const Stage=(()=>{
const MM=1/225,TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-Math.pow(1-cl(t,0,1),3),smooth=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
const cv=document.createElement('canvas');cv.className='stage-cv';cv.setAttribute('aria-hidden','true');
const red=window.matchMedia?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false};
let gl=null,dead=false,hdr=0,P={},M={},R={},tex=null,layers=new Map(),lab2d=null;
let slot=null,spec=null,W=0,H=0,dpr=1,q=1,raf=0,last=0,vis=true,T=0,day=0,bg=[0,0,0],clock=null,idleT=0,tick=0;
let items=[],cam={yaw:0,pit:0,vy:0,vp:0},ent=1,shake=0,scr=0,drag=null,slow=0,cnt=0,race=null,held=false,trial=0,trialQ=1,capd=false,objDirty=true,cold=true;
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
/* Lackfarben der Scheiben (Albedo), passend zu den Farbplätzen der Trainingsarten */
const PAINT={c0:hex('#d0141c'),c1:hex('#1150bd'),c2:hex('#e09c06'),c3:hex('#6a42d4'),c4:hex('#0e8a3d'),c5:hex('#0a93b0'),c6:hex('#ea5c10'),c7:hex('#d63f84'),cx:hex('#7d8289'),
 white:hex('#e6e4de'),black:hex('#1d1f22'),steel:hex('#9a9ca0')};
const INK={c2:hex('#17181a'),white:hex('#17181a'),cx:hex('#f4f4f2'),steel:hex('#17181a')};
const X0=685*MM;/* Außenseite des Bundes, Hallenmitte = 0 */

/* ---- Netze: Profile als Drehkörper. Punkt = [Seite, Versatz mm, Radius mm, Fase mm] ---- */
function lathe(cons,segs,Hn){
 const V=[],I=[];
 for(const {p,m} of cons){
  const pt=p.map(([s,o,r,b])=>({x:s*Hn+o,r,s,o,b:b||0})),out=[];
  const nr=(a,b)=>{const dx=b.x-a.x,dr=b.r-a.r,l=Math.hypot(dx,dr)||1;return[dr/l,-dx/l]};
  pt.forEach((p1,i)=>{
   const a=pt[i-1],b=pt[i+1];
   if(!a||!b){const n=a?nr(a,p1):nr(p1,b);out.push([p1.s,p1.o,p1.r,n[0],n[1]]);return}
   const n1=nr(a,p1),n2=nr(p1,b);
   if(!p1.b){out.push([p1.s,p1.o,p1.r,...n1],[p1.s,p1.o,p1.r,...n2]);return}
   const la=Math.hypot(a.x-p1.x,a.r-p1.r),lb=Math.hypot(b.x-p1.x,b.r-p1.r),t1=Math.min(p1.b,la*.49),t2=Math.min(p1.b,lb*.49);
   const S=[(a.x-p1.x)/la*t1,(a.r-p1.r)/la*t1],E=[(b.x-p1.x)/lb*t2,(b.r-p1.r)/lb*t2],K=5;
   for(let k=0;k<=K;k++){const t=k/K,u=1-t,nx=mix(n1[0],n2[0],t),ny=mix(n1[1],n2[1],t),l=Math.hypot(nx,ny)||1;
    out.push([p1.s,p1.o+u*u*S[0]+t*t*E[0],p1.r+u*u*S[1]+t*t*E[1],nx/l,ny/l])}
  });
  const base=V.length/7,n=segs+1;
  for(const o of out)for(let i=0;i<=segs;i++)V.push(o[0],o[1]*MM,o[2]*MM,i/segs*TAU,o[3],o[4],m);
  for(let j=0;j<out.length-1;j++){const A=out[j],B=out[j+1];if(A[0]===B[0]&&Math.abs(A[1]-B[1])+Math.abs(A[2]-B[2])<1e-4)continue;
   for(let i=0;i<segs;i++){const a=base+j*n+i,b=base+(j+1)*n+i;I.push(a,b,a+1,b,b+1,a+1)}}
 }
 return{V:new Float32Array(V),I:new Uint32Array(I)};
}
const both=(face,m)=>{/* Fläche +x und gespiegelt −x */return[{p:face,m},{p:face.map(([s,o,r,b])=>[-s,-o,r,b]).reverse(),m}]};
function meshes(){
 const steel=[[1,-2,25.6,0],[1,-2,37,2],[1,-11,40,2],[1,-11,86,2],[1,-4,89,1.5],[1,-4,95,1]];
 const rub=[[1,-4,95,0],[1,-9,97,2],[1,-12.5,148,3],[1,0,158,4],[1,0,225,9],[-1,0,225,9],[-1,0,158,4],[-1,12.5,148,3],[-1,9,97,2],[-1,4,95,0]];
 const bump=[...both(steel,1),{p:rub,m:0},{p:[[-1,2,25.6,0],[1,-2,25.6,0]].map(a=>a),m:1}];
 const disc=[...both([[1,-3,25.6,0],[1,-3,46,2],[1,-6,50,1]],1),{p:[[1,-6,50,0],[1,-6,150,2],[1,0,162,3],[1,0,225,8],[-1,0,225,8],[-1,0,162,3],[-1,6,150,2],[-1,6,50,0]],m:0}];
 /* Stange: rechte Hälfte, x=0 ist die Außenseite des Bundes */
 const half=[
  {p:[[0,-685,14.2,0],[0,-560,14.2,0]],m:2},{p:[[0,-560,14.2,0],[0,-150,14.2,0]],m:3},{p:[[0,-150,14.2,0],[0,-31,14.2,0]],m:2},
  {p:[[0,-31,14.2,0],[0,-31,33,2],[0,-24,38,2],[0,-17,38,1],[0,-16,36.4,.6],[0,-13,36.4,.6],[0,-12,38,1],[0,0,38,2.5],[0,0,25,0]],m:2},
  {p:[[0,0,25,0],[0,386,25,0]],m:2},{p:[[0,386,25,0],[0,388,23.6,.6],[0,392,23.6,.6],[0,394,25,.6],[0,415,25,3.5],[0,415,17,1],[0,411,16,1],[0,411,0,0]],m:2}];
 /* Mitte der Stange (kompletter Schaft) */
 const mid=[{p:[[0,-655,14.2,0],[0,-560,14.2,0]],m:2},{p:[[0,-560,14.2,0],[0,-70,14.2,0]],m:3},{p:[[0,-70,14.2,0],[0,70,14.2,0]],m:2},{p:[[0,70,14.2,0],[0,560,14.2,0]],m:3},{p:[[0,560,14.2,0],[0,655,14.2,0]],m:2}];
 /* Verschluss */
 const lock=[{p:[[0,0,25.4,0],[0,0,40,2.5],[0,9,42,2],[0,11,39,1],[0,14,39,1],[0,16,42,2],[0,34,42,3],[0,38,37,1.5],[0,52,36,3],[0,52,25.4,0]],m:2}];
 const pin=[{p:[[0,0,0,0],[0,0,7,1.5],[0,60,7,2],[0,60,0,0]],m:4}];
 /* Profile entlang +x laufen sonst mit der Innenseite nach außen */
 const rev=a=>a.map(c=>({p:[...c.p].reverse(),m:c.m}));
 return{bump:lathe(bump,112,30),disc:lathe(disc,88,10),half:lathe(rev(half),56,0),mid:lathe(rev(mid),48,0),lock:lathe(rev(lock),64,0),pin:lathe(rev(pin),18,0)};
}
/* ---- GL-Grundlagen ---- */
/* Programme werden gemeinsam angestoßen und erst beim ersten Zugriff geprüft: so übersetzt der Treiber nebenher und hält die Seite nicht an */
let par=null,live=false,reg=null;
function prg(vs,fs){
 const g=gl,p=g.createProgram(),H=[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]].map(([t,s])=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);g.attachShader(p,h);return h});
 g.linkProgram(p);let u=null;
 const r={p,get busy(){return!u&&!!par&&!g.isContextLost()&&!g.getProgramParameter(p,par.COMPLETION_STATUS_KHR)},
  get u(){if(u)return u;const z=g.isContextLost();if(!z&&!g.getProgramParameter(p,g.LINK_STATUS))throw Error('Shader: '+H.map(h=>g.getShaderInfoLog(h)||'').join(' ')+(g.getProgramInfoLog(p)||''));
   const m={},n=z?0:g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i).name;m[a.replace('[0]','')]=g.getUniformLocation(p,a)}if(!z)u=m;return m}};
 if(reg)reg.push(r);return r;
}
/* fertig übersetzt? Ein Fehler führt zum gezeichneten Ersatzbild */
function warm(){try{for(const k in P)if(P[k].busy)return false;for(const k in P)P[k].u}catch(e){console.warn('[Bühne]',e);aus();return false}return live=true}
/* eigene Szene anlegen; false, solange ihre Programme noch übersetzt werden */
function arm(X){if(X.on&&X.on!==gl)X.on=null;if(!X.on){X.on=gl;const o=reg;reg=X.ps=[];try{X.init&&X.init(G)}finally{reg=o}X.gut=X.bad=false}if(X.ps.some(p=>p.busy))return false;if(!X.gut)try{for(const p of X.ps)p.u;X.gut=true}catch(e){console.warn('[Bühne]',e);X.bad=true;X.gut=true}return true}
const LS=1024,LN=12;
function build(){
 for(const k in EXT)EXT[k].on=null;scf=ty=pv=null;pvT=1;live=false;par=gl.getExtension('KHR_parallel_shader_compile');P={};R={};TX.clear();layers.clear();objDirty=true;
 hdr=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')?1:0;gl.getExtension('OES_texture_float_linear');
 P.obj=prg(GLSL.VS,GLSL.FS);P.room=prg(GLSL.VQ,GLSL.ROOM);P.mix=prg(GLSL.VQ,GLSL.MIXF);P.pt=prg(GLSL.VP,GLSL.FP);P.down=prg(GLSL.VQ,GLSL.DOWN);P.up=prg(GLSL.VQ,GLSL.UPS);P.post=prg(GLSL.VQ,GLSL.POST);
 M={};const src=meshes();for(const k in src){const m=src[k],va=gl.createVertexArray();gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,m.V,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW);M[k]={va,n:m.I.length}}
 M.quad=gl.createVertexArray();
 M.pt=gl.createVertexArray();M.ptb=gl.createBuffer();gl.bindVertexArray(M.pt);gl.bindBuffer(gl.ARRAY_BUFFER,M.ptb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
 tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,11,gl.R8,LS,LS,LN);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameteri(gl.TEXTURE_2D_ARRAY,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 dot1=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dot1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([70,68,66,255]));tpar(gl.LINEAR);
}
let dot1=null;
const tpar=f=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
/* Zielflächen: fmt 0 = 8 Bit mit Deckkraft, 1 = Fließkomma; dep = Tiefe, ms = Kantenglättung */
/* Puffer einer Szene wieder hergeben */
function frei(k){const o=R[k];if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);o.d&&gl.deleteRenderbuffer(o.d);if(o.mf){gl.deleteFramebuffer(o.mf);gl.deleteRenderbuffer(o.mc)}delete R[k]}
function rt(k,w,h,fl,dep,ms,mip){
 w=Math.max(1,w|0);h=Math.max(1,h|0);const o=R[k];if(o&&o.w===w&&o.h===h)return o;if(o)frei(k);
 const r={w,h},F=fl&&hdr,I=F?gl.RGBA16F:gl.RGBA8;r.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,r.t);gl.texStorage2D(gl.TEXTURE_2D,mip?Math.floor(Math.log2(Math.max(w,h)))+1:1,I,w,h);tpar(mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 r.f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,r.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.t,0);
 if(dep){r.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r.d);
  if(ms){const s=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);r.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,r.mf);r.mc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r.mc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,I,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r.mc)}
  else gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r.d)}
 return R[k]=r;
}
function init(){
 if(dead)return false;if(gl)return true;
 try{gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'default',preserveDrawingBuffer:false});
  if(!gl){dead=true;return false}
  build();
 }catch(e){console.warn('[Bühne]',e);dead=true;gl=null;return false}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;setTimeout(lost,3000)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(gl&&gl.isContextLost())setTimeout(lost,3000);else wake()});
 cv.addEventListener('webglcontextrestored',()=>{const was=dead;try{dead=false;build();labels();if(was)onData();else{light(true);kick()}}catch(e){dead=true}});/* war schon das Ersatzbild da, Ansicht neu aufbauen */
 return true;
}
/* ---- Bilder: Lichtlagen und Umgebung. Jede Lage steckt als winzige Miniatur in der Seite (sofort da, auch ohne Netz), das volle Bild kommt als Datei nach ---- */
const TX=new Map(),BL=new Map();let upq=Promise.resolve();
const dec64=b=>new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'image/webp'});
const blob=n=>{let p=BL.get(n);if(!p){p=fetch('b/'+n+'.webp').then(r=>{if(!r.ok)throw Error(n+' '+r.status);return r.blob()});BL.set(n,p);p.catch(()=>setTimeout(()=>BL.delete(n),8000))}return p};
const OPT={premultiplyAlpha:'none',colorSpaceConversion:'none'};
/* kleine Bildschirme bekommen kleinere Texturen (spart Grafikspeicher) */
const pic=(b,big)=>window.createImageBitmap?(big&&Math.min(screen.width,screen.height)<600?createImageBitmap(b,{...OPT,resizeWidth:1536,resizeQuality:'high'}).catch(()=>createImageBitmap(b,OPT)):createImageBitmap(b,OPT)).catch(()=>viaImg(b)):viaImg(b);
const viaImg=b=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(b);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=no;i.src=u});
/* große Bilder einzeln hochladen, damit kein Bild ruckelt */
const inTurn=f=>{const p=upq.then(()=>new Promise(r=>setTimeout(r,12))).then(f);upq=p.catch(()=>{});return p};
function texOf(n){/* o.s Miniatur, o.t bestes Bild; p löst auf, sobald irgendetwas da ist, f sobald das volle Bild da ist (oder ausbleibt) */
 let o=TX.get(n);if(o){TX.delete(n);TX.set(n,o);return o}
 o={t:null,s:null,ok:false,full:false,p:null,f:null};TX.set(n,o);const g=gl,mini=SCN.t[n]||SCN.e64[n];
 const up=b=>{if(g!==gl||gl.isContextLost()||TX.get(n)!==o)return null;const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);tpar(gl.LINEAR);if(b.close)b.close();return t};
 const small=mini?pic(dec64(mini)).then(b=>{const t=up(b);if(t){o.s=t;if(!o.t)o.t=t;o.ok=true}}):Promise.resolve();
 o.f=SCN.e64[n]?small.then(()=>{o.full=true}):blob(n).then(b=>pic(b,/^(heute|kraft|track|pool|feier)-/.test(n)&&!/(luft|geo|dunst)$/.test(n))).then(b=>inTurn(()=>{const t=up(b);if(t){o.t=t;o.ok=o.full=true;o.z=performance.now()}})).catch(e=>console.warn('[Bühne]',e.message));
 o.p=mini?small:o.f;
 /* zwei Szenen bleiben im Grafikspeicher, ältere gehen */
 let big=0;for(const[k,v]of[...TX].reverse())if(!SCN.e64[k]&&++big>15){TX.delete(k);if(v.t)gl.deleteTexture(v.t);if(v.s&&v.s!==v.t)gl.deleteTexture(v.s)}
 return o;
}
const bindT=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t||dot1)};
/* ---- Aufdruck: Text im Kreis auf dem Scheibenrand ---- */
function ring(x,txt,mid,rad,px,bottom,wd=800){
 if(!txt)return;x.font=wd+' expanded '+px+'px Archivo, "Arial Black", sans-serif';x.textAlign='center';x.textBaseline='alphabetic';
 const track=px*.045,ws=[...txt].map(c=>x.measureText(c).width+track),tot=ws.reduce((a,b)=>a+b,0);let sc=1;const max=bottom===2?1.25:2.5;if(tot/rad>max)sc=max*rad/tot;
 const cap=px*.70,rb=bottom?rad+cap/2:rad-cap/2;let a=mid-(tot*sc/rb)/2*(bottom?-1:1);
 [...txt].forEach((c,i)=>{const w=ws[i]*sc/rb,m=a+(bottom?-1:1)*w/2;x.save();x.translate(LS/2+Math.cos(m)*rb,LS/2+Math.sin(m)*rb);x.rotate(m+(bottom?-Math.PI/2:Math.PI/2));x.scale(sc,1);x.fillText(c,0,0);x.restore();a+=(bottom?-1:1)*w});
}
function paint(l){
 if(!lab2d){const c=document.createElement('canvas');c.width=c.height=LS;lab2d=c.getContext('2d')}
 const x=lab2d;x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,LS,LS);x.fillStyle='#fff';x.strokeStyle='#fff';
 const R=LS/2,r=R*.835,up=-Math.PI/2,dn=Math.PI/2;
 if(l.kg){ring(x,l.kg,Math.PI,r,R*.185,0,900);ring(x,l.kg,0,r,R*.185,0,900);
  ring(x,'TRAININGSLOG',up,r,R*.092,0,700);ring(x,'TRAININGSLOG',dn,r,R*.092,0,700)}
 else{ring(x,l.top,up,r,R*.158,0,900);ring(x,l.bot,dn,r,R*.112,1,700);
  x.lineWidth=R*.0085;x.lineCap='round';for(const s of[0,Math.PI])for(const q of[-.026,.026]){x.beginPath();x.arc(R,R,r+q*R,s-.30,s+.30);x.stroke()}}
 return x.canvas;
}
function layer(l){
 if(!l)return-1;const k=JSON.stringify(l);if(layers.has(k)){const v=layers.get(k);layers.delete(k);layers.set(k,v);return v}
 let n=layers.size;if(n>=LN){const old=layers.keys().next().value;n=layers.get(old);layers.delete(old)}
 layers.set(k,n);const c=paint(l);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,n,LS,LS,1,gl.RED,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);return n;
}
function labels(){layers.clear();for(const it of items)it.ly=layer(it.l);objDirty=true}
/* ---- Licht: vier Stimmungen, jede mischt bis zu fünf Lagen; w = Farbe × Stärke, on/up = Zünden beim Auftritt ---- */
const v3=(a,k)=>a.map(v=>v*k),nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const SUN={sun:nrm([.25,.42,-1]),sunM:nrm([.72,.30,-1]),sunA:nrm([-.54,.27,-1])};
const LAMP=[[0,16.24,1.333],[16,16.24,1.333]],WARM=[1,.78,.53];
const MOOD={
 nacht:{f:'nacht',L:[{n:'sky',w:[.40,.42,.46],on:0,up:.5},{n:'sun',w:[1.45,1.45,1.5],on:0,up:.6},{n:'lampA',w:v3([1,1,1],.15),on:.72,z:1},{n:'lampB',w:v3([1,1,1],.25),on:.98,z:1},{n:'lampC',w:[1,1,1],on:1.3,z:1}],
  air:[[1,v3([.30,.52,1],.0036)],[4,v3(WARM,.0145)],[3,v3(WARM,.006)]],key:[{l:1,d:SUN.sun,c:v3([.42,.62,1],.40)},{l:4,p:LAMP[0],c:WARM},{l:4,p:LAMP[1],c:WARM}],ex:1.12,bl:.34,vg:.30,sat:1.08,gr:.018,lift:[.004,.005,.008]},
 tag:{f:'tag',L:[{n:'sky',w:[.93,.93,.92],on:-.7,up:1},{n:'sun',w:[1,1,1],on:.35,up:1.3}],air:[[1,v3([1,.86,.66],.034)]],ch:0,key:[{l:1,d:SUN.sun,c:v3([1,.84,.62],5.4)}],ex:.79,th:2.0,bl:.13,vg:.14,sat:1.05,gr:.014,lift:[0,0,0]},
 morgen:{f:'tag',L:[{n:'sky',w:[.58,.57,.55],on:-.7,up:1},{n:'sunM',w:[1.15,1.15,1.15],on:.35,up:1.3}],air:[[1,v3([1,.74,.48],.045)]],ch:1,key:[{l:1,d:SUN.sunM,c:v3([1,.77,.54],1.75)}],ex:.86,th:2.4,bl:.13,vg:.18,sat:1.05,gr:.014,lift:[0,0,0]},
 abend:{f:'tag',L:[{n:'sky',w:[.46,.45,.45],on:-.7,up:1},{n:'sunA',w:[1.25,1.25,1.25],on:.35,up:1.3}],air:[[1,v3([1,.62,.34],.045)]],ch:2,key:[{l:1,d:SUN.sunA,c:v3([1,.60,.30],6.8)}],ex:.96,th:1.8,bl:.14,vg:.20,sat:1.06,gr:.014,lift:[0,0,0]}
};
let sharp=0,fullOk=false,waitT=0,quick=1;/* scharf gestellt, volle Bilder da, Wartezeit, Tempo des Auftritts */
let since=0;/* Sekunden seit die Ansicht steht */
let lum=0,ada=0,exK=1;/* Auge: Helligkeit, Gewöhnung, Überstrahlung beim Zünden */
let moonK=1,mood='',goal='',li=0,liV=1,env=null,ready=false,lw=[0,0,0,0,0],gust=0;/* li: Sekunden seit Licht an */
const hourMood=()=>{const h=now().getHours()+now().getMinutes()/60;return h>=4.5&&h<10.5?'morgen':h<15.5&&h>=10.5?'tag':'abend'};
let now=()=>new Date();
/* Weitere Szenen (track, pool …) melden sich mit Stage.scene(name,def) an und teilen sich Licht, Lichthof, Glastafeln und Zeit.
   def: {mood:{nacht|tag|morgen|abend:{f,L:[{n,w,on,up,z}],ex,bl,vg,sat,gr,lift}}, init(g), attach(spec,frisch,g), step(dt,g)=>noch in Bewegung, draw(g), drag(dx,dy,g), tap(x,y,g), replay(g)}
   Bilder heißen b/<szene>-<f>-<n>.webp. draw zeichnet linear (HDR) in den gebundenen Puffer in Canvasgröße. */
const EXT={},ext=()=>spec&&EXT[spec.scene]||null;
const G={feuer:(...a)=>feuer(...a),get gl(){return gl},prg:(v,f)=>prg(v,f),rt:(...a)=>rt(...a),bindT:(i,t)=>bindT(i,t),texOf:n=>texOf(n),tpar:f=>tpar(f),get quad(){return M.quad},get W(){return W},get H(){return H},get px(){return dpr*q},get T(){return T},get day(){return day},get hdr(){return hdr},get M(){return M},get tex(){return tex},layer:l=>layer(l),scuff:()=>scuff(),blur:()=>pvT,env:l=>{mixEnv(MOOD.nacht,l);return env},get dpr(){return dpr},get lw(){return lw},get sharp(){return sharp},get kopf(){return headR},get sea(){return season()},get him(){return HIM[mood]||HIM.nacht},get li(){return li},get mood(){return mood},get mo(){return mo()},get ready(){return ready},get cold(){return cold},get ent(){return ent},get spec(){return spec},get slot(){return slot},get dock(){return dockY||H*.93},get head(){return headY},get calm(){return red.matches},get scr(){return scr},wake:()=>wake(),dirty(){objDirty=true},lathe:(...a)=>lathe(...a),label:l=>paint(l)};
let fest=false;/* festes Bild (Plakat): Fensterhöhe egal */
const breit=()=>W>760&&(fest||window.innerHeight>=500);/* Platz für die ganze Stange; am quer gehaltenen Handy nur die Hülse */
const scn=()=>ext()?spec.scene:spec.scene==='full'&&(breit()||spec.wide)?'kraft':'heute';
const moodOf=(s,m)=>EXT[s]?EXT[s].mood[m]:MOOD[m],mo=()=>moodOf(light.s||scn(),mood);
const files=(s,m)=>{const o=moodOf(s,m),l=o.L.map(l=>`${s}-${o.f}-${l.n}`);return EXT[s]?l.concat(EXT[s].files?EXT[s].files(m):[]):l.concat(`${s}-${o.f}-luft`,MOOD[m].L.map(l=>`env-${MOOD[m].f}-${l.n}`))};
function light(now_){/* gewünschte Stimmung einstellen; Wechsel über Dunkel */
 goal=spec.mood||(day?hourMood():'nacht');const k=scn()+goal;if(now_||!mood){mood=goal;light.s=scn();li=0;ready=false;sharp=0;fullOk=false;waitT=0}
 const s=scn(),id=k,fl=files(s,goal);for(const n of fl)texOf(n);
 Promise.all(fl.map(n=>texOf(n).p)).then(()=>{if(spec&&id===scn()+goal){if(!ready&&fl.every(n=>texOf(n).full))sharp=1;ready=true;wake()}});
 Promise.all(fl.map(n=>texOf(n).f)).then(()=>{if(spec&&id===scn()+goal){fullOk=true;wake();preload()}});
}
const glow=t=>t<=0?0:t<.045?.55*t/.045:t<.12?mix(.55,.12,(t-.045)/.075):Math.min(1.0,.12+ (1-Math.exp(-(t-.12)*7.5))*.95);/* Lampe zündet: Blitz, Abriss, Glühen */
function lights(dt){
 let act=false;
 if(goal!==mood||light.s!==scn()){liV=Math.max(0,liV-dt*3.4);act=true;if(liV<=0){mood=goal;light.s=scn();li=0;ready=false;sharp=0;fullOk=false;waitT=0;light()}}
 else{liV=Math.min(1,liV+dt*6);if(liV<1)act=true}
 if(ready){const sp=(cold?1:2.1)*quick;waitT+=dt;/* erst scharf stellen, dann zünden; nach 2,5 s auch ohne volle Bilder */
  if(cold&&!fullOk&&waitT<2.5)li=Math.min(.5,li+dt*sp);else li+=dt*sp;if(li<3.4)act=true;if(red.matches){li=9;if(fullOk)sharp=1}
  if(fullOk&&sharp<1){sharp=Math.min(1,sharp+dt*1.5);act=true}}
 gust=day?.5+.5*Math.sin(T*.19)*Math.sin(T*.083+1.7):0;
 lw=[0,1,2,3,4].map(i=>{const l=mo().L[i];if(!l||!ready)return 0;const k=l.z?glow((li-l.on)*(cold?1:1.4)):smooth((li-l.on)/l.up);return k*liV*(i===1&&day?1-.13*gust:1)*(l.z&&li>3?1+.006*Math.sin(T*23+i*2)*Math.sin(T*3.1+i):1)});
 moonK=day?1:mix((light.s||scn())==='kraft'?1.7:3.4,1,smooth((lw[4]*.6+lw[3]*.4)));
 lum=day?lw[1]:lw[2]*.22+lw[3]*.33+lw[4]*.45;ada+=(lum-ada)*(1-Math.exp(-dt*(cold?2.3:4)));if(Math.abs(lum-ada)<.004)ada=lum;exK=red.matches?1:1+(day?.42:.62)*cl(lum-ada,0,1)+.34*surge;
 return act;
}
/* die andere Hallenansicht schon holen (nur die Dateien, nicht in den Grafikspeicher) */
let scf=null;function scuff(){if(scf&&scf.g===gl)return scf;const o=scf={g:gl,t:null};
 blob('abrieb').then(pic).then(b=>inTurn(()=>{if(o.g!==gl||gl.isContextLost())return;const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);tpar(gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);gl.generateMipmap(gl.TEXTURE_2D);o.t=t;objDirty=true;wake()})).catch(()=>{});return o}
/* in Ruhe die übrigen Ansichten vorbereiten: Bilder holen, Programme übersetzen lassen */
let pre='';const ruh=ms=>new Promise(r=>setTimeout(r,ms));
async function preload(){
 if(pre===goal)return;const m=pre=goal;await ruh(2500);if(!spec||navigator.connection&&navigator.connection.saveData)return;
 const own=Object.keys(EXT).filter(k=>!EXT[k].spaet);
 for(const s of[...(breit()?['kraft','heute']:['heute']),...own])try{for(const n of files(s,m))if(!SCN.e64[n])await blob(n)}catch(e){}
 for(const k of own){for(let i=0;i<40&&(frame.a||held);i++)await ruh(500);await ruh(400);if(dead||!gl||gl.isContextLost()||!live)return;if(!EXT[k].on)try{arm(EXT[k]);objDirty=true}catch(e){}}
}
/* Rundumbilder mischen und Kugelfunktionen addieren */
function mixEnv(m=MOOD[mood],lw_=lw){
 const W3=new Float32Array(15),Mm=new Float32Array(5);env=rt('env',260,264,1);gl.bindFramebuffer(gl.FRAMEBUFFER,env.f);gl.viewport(0,0,260,264);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const u=P.mix.u;gl.useProgram(P.mix.p);const sh=new Float32Array(27);
 for(let i=0;i<5;i++){const l=m.L[i],n=l&&`env-${m.f}-${l.n}`,t=n&&texOf(n);bindT(i,t&&t.t);Mm[i]=n&&SCN.env[n]?SCN.env[n].m:1;if(l){W3.set(l.w.map(v=>v*lw_[i]),i*3);const s=SCN.env[n]&&SCN.env[n].sh;if(s)for(let k=0;k<27;k++)sh[k]+=s[k]*l.w[k%3]*lw_[i]}}
 gl.uniform1iv(u.uL,[0,1,2,3,4]);gl.uniform3fv(u.uW,W3);gl.uniform1fv(u.uM,Mm);gl.bindVertexArray(M.quad);gl.drawArrays(gl.TRIANGLES,0,3);env.sh=sh;
}
/* ---- Aufbau der Szenen ---- */
function layout(){/* Zielpositionen: beide Seiten gleich beladen */
 if(!spec)return;const side=sd=>{let x=0;for(const it of items){if(it.gone||it.sd!==sd)continue;if(it.g)x+=.135;it.tx=x+it.h;x+=it.h*2+.012}return x};spec._w=side(1);side(-1);
}
function setItems(list,fresh,cont){
 const old=new Map(items.map(i=>[i.k,i])),out=[];let n=0;
 for(const sd of[1,-1])list.forEach((p,i)=>{if(p.sd&&p.sd!==sd)return;const k=p.key+'|'+sd,o=fresh?null:old.get(k);
  const it=o||{k,sd,x:0,v:0,sp:Math.random()*TAU*(p.kg?1:0),w:0,al:0,t:0};old.delete(k);
  Object.assign(it,{p,h:p.t*MM/2,R:(p.d||450)/450,c:p.c,g:!!p.ghost,l:p.l||null,m:p.small?'disc':'bump',gone:false});
  if(!o){it.new=true;it.t=-((spec.wait||0)+(fresh||cont?(cold?Math.max(.12,1.55-li):.30)+.13*i:.05+.09*n));if(sd>0)n++}
  out.push(it)});
 if(!fresh)for(const o of old.values()){o.gone=true;o.t0=0;out.push(o)}
 items=out;layout();objDirty=true;
 for(const it of items){it.ly=layer(it.l);if(it.new){it.new=false;it.x=it.tx+(it.g?.10:1.9+.25*Math.random());it.v=0;it.w=it.g?0:-5-3*Math.random();
   if(!it.p.kg)it.sp=0;it.hit=false;
   if(red.matches){it.x=it.tx;it.al=1;it.t=1;it.w=0;it.hit=true}
   else if(!it.g&&!it.p.kg)it.sp=.9}}
}
/* ---- Kamera: feste Standpunkte aus dem Modell; das Bildfeld richtet sich nach dem Platz neben Text und Kacheln ---- */
const REST={heute:{t:[.30+X0,.38,0],yaw:42,d:7,box:[-.90,.74,-.60,.76],ap:.0129,fo:1.5},kraft:{t:[0,.55,0],yaw:90,d:12.6,box:[-.70,.70,-.62,.76],ap:.0234,fo:2.835}};
/* Bildfeld: Scheibe/Stange soll `size` px groß sein und bei (cx, cy) auf dem Boden stehen */
const sideW=()=>window.innerWidth>=1024?104:0;
let fv=null;/* gezeigter Ausschnitt: Maßstab und Mitte, folgt dem Ziel weich */
function glide(dt){const w=field(),k=Math.log(w.k),x=(w.L+w.R)/2,y=(w.B+w.T)/2;if(!fv||dt==null||red.matches||fv.W!==W||fv.H!==H||fv.s!==scn()){fv={k,x,y,W,H,s:scn()};return false}
 const f=1-Math.exp(-dt*4.6),d=Math.abs(k-fv.k)+Math.abs(x-fv.x)+Math.abs(y-fv.y);if(d<2e-4){fv.k=k;fv.x=x;fv.y=y;return false}fv.k+=(k-fv.k)*f;fv.x+=(x-fv.x)*f;fv.y+=(y-fv.y)*f;return true}
const shown=()=>{if(!fv||fv.W!==W||fv.H!==H||fv.s!==scn())glide();const k=Math.exp(fv.k),w=W/k/2,h=H/k/2;return{L:fv.x-w,R:fv.x+w,B:fv.y-h,T:fv.y+h,k}};
function field(){
 const side0=sideW();if(spec.win){const[L,R,B,T_]=spec.win;return{L,R,B,T:T_,k:W/(R-L)}}
 const s=scn(),v=REST[s],a=W/H,f=spec.fit?spec.fit(W,H,s):null;let k,cx,cy,tx,ty;
 const at=(x,y)=>{const q=[x-F0.E[0],y-F0.E[1],-F0.E[2]],w=q[0]*F0.F[0]+q[1]*F0.F[1]+q[2]*F0.F[2];return[(q[0]*F0.R[0]+q[1]*F0.R[1]+q[2]*F0.R[2])/w,(q[0]*F0.U[0]+q[1]*F0.U[1]+q[2]*F0.U[2])/w]};
 if(s==='heute'){const o=Math.max(fw,.35);tx=at(X0+o*.5,0)[0];ty=at(X0+o,-1)[1];const base=dockY||H*.93,D=f&&f.size||cl(Math.min(a>1.15?H*.375:(base-headY)*.80,W*(a>1.15?.36:.52)),130,460);k=D/.2857;cx=f&&f.cx!=null?f.cx:W*(a>1.15?.62:W<600?.60:.575);cy=f&&f.cy!=null?f.cy:base-(a>1.15?H*.022:14)}
 else{tx=0;ty=-.123;const base=dockY||H*.93,D=f&&f.size||Math.min((W-side0)*(a>1.15?.74:.88),H*1.12);k=D/.776;cx=f&&f.cx!=null?f.cx:side0+(W-side0)*.5;cy=f&&f.cy!=null?f.cy:base-H*.055}
 let L=tx-cx/k,B=ty-(H-cy)/k,w=W/k,h=H/k;const b=v.box,m=.012;
 const z=Math.max(w/(b[1]-b[0]-2*m),h/(b[3]-b[2]-2*m+(s==='heute'?.24:.05)),1);if(z>1){k*=z;w/=z;h/=z;L=tx-cx/k;B=ty-(H-cy)/k}
 L=cl(L,b[0]+m,b[1]-m-w);B=cl(B,b[2]+m-(s==='heute'?.24:.05),b[3]-m-h);return{L,R:L+w,B,T:B+h,k};
}
let C={},F0={},fw=.4;/* fw: Breite des Stapels, folgt weich */
function camera(rest){
 const v=REST[scn()];F0=pose(v,v.yaw,0,v.d);const w=rest?field():shown(),e=rest?0:1-ent,i=rest?0:1;
 const br=red.matches||rest?0:1,yw=v.yaw+i*(cam.yaw+e*(scn()==='kraft'?0:7)+br*.35*Math.sin(T*.21)),pt=i*(cam.pit+e*2.2+(red.matches?0:scr*5)+br*.16*Math.sin(T*.17+1));
 C=pose(v,yw,cl(pt,-2.2,16),v.d*(1-(scn()==='kraft'?.20:.16)*e));C.w=w;
 const n=.3,z=140,fx=2/(w.R-w.L),fy=2/(w.T-w.B),sx=-(w.R+w.L)/(w.R-w.L),sy=-(w.T+w.B)/(w.T-w.B),A=(z+n)/(n-z),B=2*z*n/(n-z),VP=new Float32Array(16),{R:r,U,F,E}=C,dt=u=>-(u[0]*E[0]+u[1]*E[1]+u[2]*E[2]),rx=dt(r),uy=dt(U),fw=dt(F);
 for(let i=0;i<3;i++){VP[i*4]=r[i]*fx+F[i]*sx;VP[i*4+1]=U[i]*fy+F[i]*sy;VP[i*4+2]=-F[i]*A;VP[i*4+3]=F[i]}
 VP[12]=rx*fx+fw*sx;VP[13]=uy*fy+fw*sy;VP[14]=-fw*A+B;VP[15]=fw;C.VP=VP;
}
function pose(v,yd,pd,d){const y=yd*Math.PI/180,p=pd*Math.PI/180,t=v.t,E=[t[0]+d*Math.cos(p)*Math.cos(y),t[1]+d*Math.sin(p),t[2]+d*Math.cos(p)*Math.sin(y)],F=nrm([t[0]-E[0],t[1]-E[1],t[2]-E[2]]),R_=nrm([-F[2],0,F[0]]),U=[R_[1]*F[2]-R_[2]*F[1],R_[2]*F[0]-R_[0]*F[2],R_[0]*F[1]-R_[1]*F[0]];return{E,F,R:R_,U,d}}
function project(x,y,z){const m=C.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*H,w]}
/* freier Platz zwischen den innersten Scheiben: [Mitte, Breite] in Pixeln */
let gapK='',gapV=null;
function gap(){
 const k=W+'x'+H+spec.id;if(k===gapK)return gapV;gapK=k;camera(true);let l=-1e9,r=1e9;for(let i=0;i<=16;i++){const p=i/16*Math.PI,y=Math.sin(p),z=Math.cos(p);l=Math.max(l,project(-X0,y,z)[0]);r=Math.min(r,project(X0,y,z)[0])}
 camera();return gapV=[(l+r)/2,r-l];
}
/* ---- Zeichnen ---- */
const mk=(x,y=0,z=0,tilt=0,flip=1)=>{const c=Math.cos(tilt),s=Math.sin(tilt);return new Float32Array([c*flip,s*flip,0,0,-s,c,0,0,0,0,flip,0,x,y,z,1])};
function put(u,m,o,mir){
 gl.uniformMatrix4fv(u.uM,false,o.M);gl.uniform4f(u.uI,o.h||0,o.R||1,o.sp||0,mir?-1:1);gl.uniform1f(u.uSpin,o.sp||0);
 gl.uniform3fv(u.uCol,o.c||PAINT.steel);gl.uniform3fv(u.uInk,o.ink||[.86,.86,.83]);
 gl.uniform2f(u.uN,o.nl??1,o.nr??1);gl.uniform4f(u.uK,o.ly??-1,o.g?1+(o.seed||0):0,o.gl??9,o.gr??9);gl.uniform4f(u.uSh,...(o.sh||[0,0,0,0]));
 gl.uniform4f(u.uF,mir?1:0,o.gw||0,o.al??1,o.hub??1);gl.uniform4f(u.uFx,...(o.fx||[0,0,0,0]));gl.uniform3fv(u.uFc,o.fc||[0,0,0]);
 gl.bindVertexArray(m.va);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);
}
function objects(){/* Liste aller Körper */
 const L=[],tl=shake*Math.sin(T*46)*.012,E=X0+415*MM;
 L.push({m:'mid',M:mk(0,0,0,tl),z:-1},{m:'half',M:mk(X0,tl*X0,0,tl),z:-1,cut:1},{m:'half',M:mk(-X0,-tl*X0,0,tl,-1),z:-1,cut:1});
 const by=[1,-1].map(sd=>items.filter(i=>i.sd===sd&&i.al>.004).sort((a,b)=>a.x-b.x));
 by.forEach((g,j)=>{const sd=j?-1:1;g.forEach((it,i)=>{
  const p=g[i-1],n=g[i+1],solid=o=>o&&!o.g;
  const a=p&&solid(p)?it.x-it.h-p.x-p.h:(i===0?(it.x-it.h)+.02:9),b=n&&solid(n)?n.x-n.h-it.x-it.h:9,X=sd*(X0+it.x),off=-.011,nl=p?p.R:.16,nr=n?n.R:1;
  L.push({m:it.m,M:mk(X,off+tl*X*.35,0,tl),h:it.h,R:it.R,sp:it.sp*sd,c:PAINT[it.c]||PAINT.cx,ink:INK[it.c],ly:it.ly,g:it.g,al:it.al,sh:sd>0?[X+it.h,E,25*MM,0]:[X+it.h,X0,16*MM,0],
   gl:sd>0?a:b,gr:sd>0?b:a,nl:sd>0?nl:nr,nr:sd>0?nr:nl,gw:it.gw||0,fx:it.g?[day,0,0,0]:null,it,z:X,hub:it.m==='bump'?1:0,seed:i*.37})})});
 if(spec.lock||spec.scene==='full'){const la=spec._la??0;if(la>.01)for(const sd of[1,-1]){
  const x=(spec._lx??spec._w??0),X=sd*(X0+x);const au=spec.gold?smooth(cl(la*2-1,0,1)):0,gp=spec._gl??-1;L.push({m:'lock',M:mk(X,tl*X*.35,0,tl,sd),al:Math.min(1,la*3),z:X,hub:0,fx:[0,au,gp,gp>=0?Math.sin(gp*Math.PI)*au:0]});
  const an=spec._ls||0,cy=Math.cos(an),sy=Math.sin(an);
  for(const f of[1,-1]){const mM=new Float32Array([0,cy*f,sy*f,0,1,0,0,0,0,sy*f,-cy*f,0,X+sd*25*MM,38*MM*cy*f+tl*X*.35,38*MM*sy*f,1]);L.push({m:'pin',M:mM,al:Math.min(1,la*3),z:X,hub:0})}}}
 return L;
}
function keys(u,room){/* gerichtetes Licht und Lampen für Körper, Schatten und Staub */
 const m=MOOD[mood],p=new Float32Array(12),c=new Float32Array(9),s=new Float32Array(12),l=[0,0,0],w=[0,0,0];
 m.key.forEach((k,i)=>{const a=lw[k.l]*(m.L[k.l].w[0]);p.set([...(k.d||k.p),k.d?0:1],i*4);c.set(v3(k.c,a),i*3);s.set(k.d?[.014,1,0,0]:[.055,260,.52,0],i*4);l[i]=k.l;w[i]=k.d?.93:.44});
 gl.uniform4fv(u.uKP,p);gl.uniform4fv(u.uKS,s);if(u.uKC)gl.uniform3fv(u.uKC,c);if(room){gl.uniform3iv(u.uKL,l);gl.uniform3fv(u.uKw,w)}
}
/* Bildschirmrahmen der Hantel (px, Ursprung unten links), damit Puffer klein bleiben */
function frameOf(mir){
 const w=cv.width,h=cv.height,k=dpr*q,E=X0+430*MM;let a=1e9,b=-1e9,c=1e9,d=-1e9;const put_=(x,r)=>{for(let i=0;i<12;i++){const t=i/12*TAU,y=Math.cos(t)*r,p=project(x,mir?-2-y:y,Math.sin(t)*r);if(p[2]<=.05)continue;const X=p[0]*k,Y=h-p[1]*k;a=Math.min(a,X);b=Math.max(b,X);c=Math.min(c,Y);d=Math.max(d,Y)}};
 put_(E,.16);put_(-E,.16);for(const it of items)if(it.al>.004){const x=it.sd*(X0+it.x);put_(x-it.h,it.R+.02);put_(x+it.h,it.R+.02)}
 const m=(mir?26:14)*dpr,r=v=>Math.ceil(v/64)*64;a=Math.floor(cl(a-m,0,w));c=Math.floor(cl(c-m,0,h));return[a,c,Math.min(r(cl(b+m,0,w)-a)||64,w),Math.min(r(cl(d+m,0,h)-c)||64,h)];
}
let fo=[0,0,1,1],fr=[0,0,1,1];
function drawObjects(){
 const w=cv.width,h=cv.height,L=objects(),dir=Math.sign(C.E[0]-X0*.5)||1,u=P.obj.u;mixEnv();
 fo=frameOf(false);fr=frameOf(true);const ref=rt('ref',fr[2]*.5,fr[3]*.5,0,1,0,1),ob=rt('obj',fo[2],fo[3],0,1,1);
 gl.useProgram(P.obj.p);gl.uniformMatrix4fv(u.uVP,false,C.VP);gl.uniform3fv(u.uEye,C.E);gl.uniform1f(u.uHD,hdr);gl.uniform3fv(u.uSH,env.sh);keys(u);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.uniform1i(u.uLab,0);bindT(1,env.t);gl.uniform1i(u.uEnv,1);const sf=scuff();bindT(2,sf.t);gl.uniform1i(u.uScf,2);gl.uniform1f(u.uWear,sf.t?1:0);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 const sol=L.filter(o=>!o.g).sort((a,b)=>(b.z-a.z)*dir),gh=L.filter(o=>o.g).sort((a,b)=>(a.z-b.z)*dir);
 const pass=(f,F,z,mir)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(Math.round(-F[0]*z),Math.round(-F[1]*z),Math.round(w*z),Math.round(h*z));gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(mir?gl.CW:gl.CCW);for(const o of sol)put(u,M[o.m],o,mir);gl.depthMask(false);for(const o of gh)put(u,M[o.m],o,mir);gl.depthMask(true)};

 pass(ref.f,fr,.5,true);pass(ob.mf||ob.f,fo,1,false);bindT(2,ref.t);gl.generateMipmap(gl.TEXTURE_2D);
 if(ob.mf){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ob.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,ob.f);gl.blitFramebuffer(0,0,ob.w,ob.h,0,0,ob.w,ob.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);if(gl.invalidateFramebuffer)gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
 gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
}
/* ---- Jahreszeit vor den Fenstern: Schnee im Winter, Laub im Herbst, Blüten im Frühling ---- */
let sea=null,seaD='';
function season(){const d=now(),k=`${d.getMonth()}-${d.getDate()}${mood}`;if(k===seaD)return sea;seaD=k;
 const m=d.getMonth()+1,t=d.getDate(),h=(m*31+t*17)%10,n=!day;sea={s:[0,0,0,0],c:[0,0,0],v:0,g:1,w:0};
 if(m===12||m<=2||m===3&&t<10){const fall=m===12&&t>=23||m===1&&t===1||h<7;sea={s:[1,0,0,fall?.62:0],c:n?[.20,.24,.33]:mood==='tag'?[1.9,1.95,2.05]:mood==='morgen'?[1.7,1.55,1.4]:[1.5,1.2,.95],v:1.5,g:1,w:.32}}
 else if(m===9&&t>=20||m===10||m===11)sea={s:[0,1,0,.10],c:n?[.10,.05,.015]:[1.15,.46,.08],v:1.1,g:1.25,w:.75};
 else if(m===3&&t>=20||m===4||m===5&&t<16)sea={s:[0,0,1,.13],c:n?[.16,.12,.15]:[2.2,1.65,1.75],v:.55,g:.9,w:.5};
 return sea}
/* Feuerwerk zu Silvester und Neujahr, nur in der Nachtstimmung: fünf Startrampen mit eigenem Takt. Liefert Uniform-Felder und den Lichtschein */
const silv=()=>{const d=now(),m=d.getMonth(),t=d.getDate();return !day&&!red.matches&&(m===11&&t===31||m===0&&t===1)};
const FWP=[3.6,3.9,4.7,5.6,6.8],FWF=[[1,.27,.16],[1,.66,.22],[.30,.68,1],[.38,1,.48],[1,.36,.80],[.86,.92,1]],FW={p:new Float32Array(20),q:new Float32Array(20),n:0,l:[0,0,0]};
function feuer(x0,x1,y0,y1,r){const h=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};FW.n=0;FW.l=[0,0,0];if(!silv()||!ready)return FW;
 for(let i=0;i<5;i++){const P=FWP[i],t=T+i*1.9,c=Math.floor(t/P),s=c*7+i*131,a=t-c*P-.9;if(h(s)<.10||a>2.7)continue;const k=FW.n++*4,f=FWF[Math.floor(h(s+1)*6)%6],R=r*(.62+.62*h(s+2));
  FW.p.set([x0.length?x0[Math.floor(h(s+3)*x0.length)]+(h(s+6)-.5)*2*x1:x0+(x1-x0)*h(s+3),y0+(y1-y0)*h(s+4),R,a],k);FW.q.set([f[0],f[1],f[2],h(s+5)],k);if(a>0){const e=(.7*Math.exp(-a*3.4)+.42*Math.exp(-a*1.15))*R/r;for(let j=0;j<3;j++)FW.l[j]+=f[j]*e}}
 return FW}
/* Himmel je Stimmung: Zenit, Horizont, Wolkenfarbe, Wolkenmenge, Richtung der Sonne, Schein. Gestirn (Radius, Licht) */
const HIM={
 morgen:{z:[.36,.62,1.24],h:[1.95,1.12,.70],w:[2.0,1.36,1.10],c:.46,s:[.52,.10],g:.45},
 tag:{z:[.20,.55,1.38],h:[.86,1.26,1.72],w:[2.15,2.2,2.25],c:.50,s:[.25,.42],g:.15},
 abend:{z:[.34,.38,.80],h:[2.35,.98,.30],w:[2.1,.92,.50],c:.48,s:[-.555,.292],g:.60,m:-.013,l:9},
 nacht:{z:[.010,.022,.072],h:[.030,.055,.125],w:[.040,.055,.090],c:.40,g:0,m:.020,l:1.2}
};
/* Alter des Mondes als Bruchteil des Umlaufs (0 Neumond, .5 Vollmond); um Neumond bleibt eine schmale Sichel */
const mond=d=>cl(((d/864e5+2440587.5-2451550.1)/29.530588853%1+1)%1,.11,.89);
/* Feuerwerk hinter den Hallenfenstern: Mitten in Blickrichtung, je Bombe ein Fensterbogen; freie Fenster kommen häufiger dran als die hinter der Überschrift */
function fensterfeuer(){
 if(!silv())return FW.n=0,FW;const w=C.w,D=C.E[2]+37.78,dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],y=h=>(h-C.E[1])/D,X=[],Z=[];
 for(let c=32;c>=-64;c-=16){const d=[(c-C.E[0])/D,y(16.5),-1],z=dt(d,C.F),px=(dt(d,C.R)/z-w.L)*w.k,py=(w.T-dt(d,C.U)/z)*w.k;if(z>0&&px>W*.03&&px<W*.97)(headR&&px<headR[2]&&py<headR[3]||glass.some(g=>px>g.x&&px<g.x+g.w&&py>g.y&&py<g.y+g.h)?Z:X).push(d[0])}
 return feuer(X.length?[...X,...X,...Z]:Z.length?Z:[9],1.6/D,y(14.2),y(19.4),5.4/D)}
/* Platz für den Mond: ein Fenster, in dem er frei steht, nicht hinter Überschrift oder Bedienfeldern; sonst bleibt er weg. Wechselt der Platz, blendet er um */
let mpl=null;
function mondort(s){
 const w=field(),E=F0.E,D=E[2]+37.78,dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],r=.02*w.k+6,im=(x,y,a,b,c,d)=>x>a-r&&x<c+r&&y>b-r&&y<d+r;
 const frei=(h,c)=>{const d=[(c-1.3-E[0])/D,(h-E[1])/D,-1],z=dt(d,F0.F),x=(dt(d,F0.R)/z-w.L)*w.k,y=(w.T-dt(d,F0.U)/z)*w.k;
  return x<r+4||x>W-r-4||y<r+30||y>(dockY||H)*.9||im(x,y,W-66,0,W,66)||headR&&im(x,y,...headR)||glass.some(g=>im(x,y,g.x,g.y,g.x+g.w,g.y+g.h))?null:[d[0],d[1]]};
 const m=mpl&&mpl.s===s&&mpl.W===W&&mpl.H===H?mpl:null;let q=m&&m.q&&!spec.back?frei(m.h,m.c):null,h=q?m.h:0,c=q?m.c:0;
 if(!q&&!spec.back)for(const b of s==='kraft'?[16,0,-16]:[-16,-32,-48]){for(let k=19.2;k>12.9&&!q;k-=.4)if(q=frei(k,b)){h=k;c=b}if(q)break}
 if(!m)mpl={s,W,H,q,h,c,a:1,t:T};
 else{const d=cl(T-m.t,0,.1);m.t=T;if(h===m.h&&c===m.c)m.a=Math.min(1,m.a+d*2.5);else if(red.matches||!m.q||(m.a-=d*2.5)<=0){m.q=q;m.h=h;m.c=c;m.a=red.matches?1:0}}
 return mpl.q?[mpl.q[0],mpl.q[1],mpl.a]:[9,9,0]}
function drawRoom(){
 const m=MOOD[mood],w=cv.width,h=cv.height,s=light.s||scn(),v=REST[scn()],u=P.room.u,sc=rt('sc',w,h,1,0,0,1);gl.bindFramebuffer(gl.FRAMEBUFFER,sc.f);gl.viewport(0,0,w,h);gl.useProgram(P.room.p);
 const FE=fensterfeuer(),W3=new Float32Array(15),Mm=new Float32Array(5);for(let i=0;i<5;i++){const l=m.L[i],n=l&&`${s}-${m.f}-${l.n}`,t=n&&texOf(n);bindT(i,sharp>0?t&&t.t:null);if(sharp<1)bindT(8+i,t&&(t.s||t.t));Mm[i]=n&&SCN.img[n]||1;if(l&&t.ok)W3.set(l.w.map((q,j)=>q*lw[i]*(i===1&&!day?moonK:1)*(FE.n&&i<2?1+FE.l[j]*(i?1.5:4.6):1)),i*3)}
 gl.uniform1i(u.uFn,FE.n);if(FE.n){gl.uniform4fv(u.uFp,FE.p);gl.uniform4fv(u.uFq,FE.q);gl.uniform1f(u.uFk,10*(lw[0]||0)/.4)}
 const an=`${s}-${m.f}-luft`,at=texOf(an),am=SCN.air[an]||[0,0,0],A=new Float32Array(9);m.air.forEach(([l,c],i)=>{const ch=m.ch??i;A.set(v3(c,am[ch]*lw[l]*(l===1&&!day?mix(1,3.2,(moonK-1)/1.6):1)*(day&&s==='kraft'?.42:1)),ch*3)});
 bindT(5,at.t);bindT(6,R.obj.t);bindT(7,R.ref.t);gl.uniform1iv(u.uL,sharp>0?[0,1,2,3,4]:[8,9,10,11,12]);gl.uniform1iv(u.uS,sharp<1?[8,9,10,11,12]:[0,1,2,3,4]);gl.uniform1f(u.uShp,smooth(sharp));gl.uniform1i(u.uAir,5);gl.uniform1i(u.uObj,6);gl.uniform1i(u.uRef,7);gl.uniform3fv(u.uW,W3);gl.uniform1fv(u.uM,Mm);gl.uniformMatrix3fv(u.uAirC,false,A);
 gl.uniform3fv(u.uEye,C.E);gl.uniform3fv(u.uFw,C.F);gl.uniform3fv(u.uRt,C.R);gl.uniform3fv(u.uUp,C.U);gl.uniform3fv(u.uE0,F0.E);gl.uniform3fv(u.uF0,F0.F);gl.uniform3fv(u.uR0,F0.R);gl.uniform4f(u.uWin,C.w.L,C.w.R,C.w.B,C.w.T);gl.uniform4f(u.uBox,...v.box);gl.uniform1f(u.uPl,scn()==='kraft'?1:0);
 const bl=[[0,0,1,0],[0,0,1,0]];[1,-1].forEach((sd,j)=>{const g=items.filter(i=>i.sd===sd&&!i.g&&i.al>.02);if(!g.length)return;let a=1e9,b=-1e9,r=0,al=0;for(const i of g){a=Math.min(a,i.x-i.h);b=Math.max(b,i.x+i.h);r=Math.max(r,i.R);al=Math.max(al,i.al)}bl[j]=sd>0?[X0+a,X0+b,r,al]:[-X0-b,-X0-a,r,al]});
 gl.uniform4fv(u.uBlk,new Float32Array(bl.flat()));gl.uniform3f(u.uBar,X0+415*MM,20*MM,.85);keys(u,1);
 gl.uniform1f(u.uTime,T);gl.uniform1f(u.uHD,hdr);const d=now(),ms=clock?0:d.getMilliseconds()/1000,sec=d.getSeconds()+(ms<.12?ease(ms/.12)-1:0);gl.uniform3f(u.uClk,((d.getHours()%12)+d.getMinutes()/60)/12*TAU,(d.getMinutes()+d.getSeconds()/60)/60*TAU,sec/60*TAU);
 /* Unschärfe: Linse wie im Modell, Schärfe auf der nahen Seite */
 const co=x=>{const p=project(x,0,0),S=p[2]/4.4444;return[p[0]/W,.5*v.ap*Math.abs(S-v.fo)/(S*v.fo)*C.w.k*dpr*q]},a=co(-X0),b=co(X0);let c0=0,c1=0;if(scn()==='heute'){const g=(b[1]-a[1])/((b[0]-a[0])||1);c0=a[1]-g*a[0];c1=c0+g}
 gl.uniform4f(u.uCoc,c0,c1,1/R.obj.w,1/R.obj.h);gl.uniform4f(u.uMir,fo[0],fo[1],1/R.obj.w,1/R.obj.h);gl.uniform4f(u.uMi2,fr[0],fr[1],.5/R.ref.w,.5/R.ref.h);
 {const e=season(),o=texOf(s+'-aus');bindT(13,o.ok?o.t:null);gl.uniform1i(u.uOut,13);gl.uniform4fv(u.uSea,o.ok?e.s:[0,0,0,0]);gl.uniform4f(u.uFl,...e.c.map(v=>v*Math.min(1,(lw[0]||0)/(day?.5:.4)+.15)),red.matches?0:e.v);gl.uniform2f(u.uFs,e.g,red.matches?0:e.w);
  const m=HIM[mood]||HIM.nacht,f=lw[0]||0,k=e.s[3]>0&&e.s[0]?1:0,mi=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)*f),p=m.s||mondort(s);
  gl.uniform4f(u.uSkA,...mi(m.z,m.w,k*.40),!o.ok?0:red.matches?1:Math.max(.001,smooth((performance.now()-(o.z||0))/700)));gl.uniform4f(u.uSkB,...mi(m.h,m.w,k*.25),(m.l||0)*(m.m>0?f*(1-.35*k)*p[2]:1-.75*k));gl.uniform4f(u.uSkC,...mi(m.w,m.w,0),m.c+k*.22);gl.uniform4f(u.uSkS,p[0],p[1],m.g,m.m||0);gl.uniform1f(u.uPh,mond(now()))}
 typ(u);gl.bindVertexArray(M.quad);gl.drawArrays(gl.TRIANGLES,0,3);points();
 finish(sc);
}
/* Schrift, die in der Halle hinter der Hantel steht: spec.back={k:Schlüssel, base:Grundlinie 0..1 von unten, a:Deckkraft, draw(x,w,h)} malt weiß auf schwarz */
let ty=null;
function typ(u){
 const b=spec.back;gl.uniform1i(u.uTyp,14);if(!b){bindT(14,null);gl.uniform4f(u.uTy,0,0,0,0);return}const k=b.k+cv.width+'x'+cv.height;
 if(!ty||ty.g!==gl||ty.k!==k){if(ty&&ty.g===gl)gl.deleteTexture(ty.t);const f=Math.min(1,2048/Math.max(cv.width,cv.height)),c=document.createElement('canvas');c.width=Math.round(cv.width*f);c.height=Math.round(cv.height*f);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle=x.strokeStyle='#fff';b.draw(x,c.width,c.height);
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,c);tpar(gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);ty={g:gl,k,t}}
 const l=day?.62*lw[0]+.55*lw[1]:.012+.035*lw[0]+.16*lw[2]+.30*lw[3]+.38*lw[4];bindT(14,ty.t);gl.uniform4f(u.uTy,l*1.0,l*(day?.985:.93),l*(day?.95:.82),b.a??1);gl.uniform1f(u.uTyB,b.base??-1);
}
/* Übergang: letztes Bild der alten Ansicht festhalten und langsam ausblenden */
let pv=null,pvT=1;
function snap(){if(!gl||!ready||red.matches||!W||!cv.width||cov||gl.isContextLost())return;pvT=1;pv=rt('pv',cv.width*.5,cv.height*.5,0);finish.to=pv;try{draw()}catch(e){}finish.to=null;pvT=0}
/* Lichthof, Filmkurve, Glastafeln */
function finish(sc){
 const m=mo(),w=cv.width,h=cv.height,B=[],xk=ext()&&ext().ex?ext().ex(G):exK;let W_=w,H_=h,t=sc.t;const du=P.down.u;gl.useProgram(P.down.p);gl.uniform1i(du.uT,0);
 for(let i=0;i<6&&(!i||Math.min(W_,H_)>12);i++){const e=[1/W_,1/H_];W_=W_>>1||1;H_=H_>>1||1;const r=rt('b'+i,W_,H_,1);gl.bindFramebuffer(gl.FRAMEBUFFER,r.f);gl.viewport(0,0,r.w,r.h);bindT(0,t);gl.uniform4f(du.uP,e[0],e[1],i?0:(m.th||.85)/m.ex,hdr);gl.drawArrays(gl.TRIANGLES,0,3);B.push(r);t=r.t}
 const uu=P.up.u;gl.useProgram(P.up.p);gl.uniform1i(uu.uT,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=B.length-1;i>0;i--){const r=B[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,r.f);gl.viewport(0,0,r.w,r.h);bindT(0,B[i].t);gl.uniform4f(uu.uP,.5/B[i].w,.5/B[i].h,.92,0);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 const ca=finish.to?0:smooth(cl((scr-.06)/.62,0,1));if(glass.length||ca>0){bindT(0,sc.t);gl.generateMipmap(gl.TEXTURE_2D)}
 /* Bild */
 const pu=P.post.u;gl.useProgram(P.post.p);const to=finish.to;gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:w,to?to.h:h);bindT(2,pvT<1&&pv&&!to?pv.t:null);gl.uniform1i(pu.uPv,2);gl.uniform1f(pu.uPm,to?1:pvT);bindT(0,sc.t);bindT(1,B[0].t);gl.uniform1i(pu.uT,0);gl.uniform1i(pu.uB,1);
 gl.uniform4f(pu.uG,m.ex*xk*(day&&!ext()&&(light.s||scn())==='kraft'?.90:1),m.bl*(1+(xk-1)*1.6),m.vg,m.gr);gl.uniform3fv(pu.uBg,bg);{const r=m.ruh||(day?[.955,.944,.918]:[.062,.054,.050]);gl.uniform4f(pu.uCalm,r[0],r[1],r[2],ca)}gl.uniform3fv(pu.uLift,m.lift);gl.uniform1f(pu.uHl,m.hl||0);gl.uniform4f(pu.uFade,spec.fade??.0001,spec.fade?1:0,1,.0001);{const k=dpr*q,n=Math.min(8,glass.length),A=new Float32Array(32),B=new Float32Array(32);for(let i=0;i<n;i++){const g=glass[i];A.set([g.x*k,(H-g.y-g.h)*k,(g.x+g.w)*k,(H-g.y)*k],i*4);B.set([g.r*k,g.o*(1-smooth(cl(scr*2.6,0,1))),g.t??1,0],i*4)}gl.uniform1f(pu.uCut,finish.to?0:cut*k);gl.uniform4fv(pu.uGR,A);gl.uniform4fv(pu.uGP,B);gl.uniform1i(pu.uGN,n);gl.uniform1f(pu.uPx,k);gl.uniform4f(pu.uTint,...(day?[1,.992,.972,.56]:[.075,.070,.066,.54]));gl.uniform3f(pu.uKey,day?.62:.42,day?.5:.25,day?.20:.42)}{const k=dpr*q,h=headR||[0,0,1,1];gl.uniform4f(pu.uScr,h[0]*k,(H-h[3])*k,h[2]*k,(H-h[1])*k);gl.uniform2f(pu.uScK,headR?(day?.30:.34):0,day);const e=numR&&!finish.to?numR:[1,0,0,0];gl.uniform4f(pu.uSn,e[0]*k,(H-e[3])*k,e[2]*k,(H-e[1])*k)}gl.uniform1f(pu.uHD,hdr);gl.uniform1f(pu.uTime,T%64);gl.uniform1f(pu.uSat,m.sat);if(pu.uRes)gl.uniform2f(pu.uRes,w,h);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
/* ---- Staub: schwebt im Licht, glimmt nur in den Strahlen; Magnesia, wenn eine Scheibe anschlägt ---- */
let dust=[];const mote=Array.from({length:120},(_,i)=>{const r=n=>{const x=Math.sin(i*127.1+n*311.7)*43758.5453;return x-Math.floor(x)};return{x:-7+15*r(1),y:-.9+6.4*r(2),z:-1.2-9.5*r(3),s:.005+.009*r(4)*r(4),a:.35+.65*r(5),p:TAU*r(6),q:TAU*r(7),v:.4+.8*r(8)}});
function puff(it){
 if(red.matches)return;const x=it.sd*(X0+it.tx-it.h),n=Math.round((it.p.small?10:26)*(spec.chalk??1)*Math.min(1,4/Math.max(1,items.length/2-1))),da=day?.62:1;
 for(let i=0;i<n;i++){const a=Math.random()*TAU,r=it.R*(.80+.2*Math.random()),v=.35+1.25*Math.random();dust.push({x:x+(Math.random()-.5)*.06,y:Math.cos(a)*r,z:Math.sin(a)*r,vx:it.sd*(Math.random()-.35)*.9,vy:Math.cos(a)*v+.3,vz:Math.sin(a)*v,t:0,l:1.1+1.5*Math.random(),s:.10+.24*Math.random(),a:(.05+.10*Math.random())*da,k:Math.random()})}
 if(dust.length>220)dust.splice(0,dust.length-220);
}
/* Goldfunken und kurzes Aufleuchten, wenn der goldene Verschluss einrastet */
let funk=[],surge=0;
function gold(n){const x=X0+(spec._w||0)+30*MM;for(let i=0;i<n;i++){const sd=i%3?1:-1,a=Math.random()*TAU,v=.7+4.2*Math.random()*Math.random();funk.push({x:sd*x,y:Math.cos(a)*.16,z:Math.sin(a)*.16,vx:sd*(.2+2*Math.random()),vy:Math.cos(a)*v+1.7,vz:Math.sin(a)*v*.8,t:0,l:.8+1.5*Math.random(),s:.010+.016*Math.random()})}}
function dustStep(dt){
 surge*=Math.exp(-dt*2.2);if(surge<.004)surge=0;
 for(let i=funk.length;i--;){const p=funk[i];p.t+=dt;if(p.t>p.l){funk.splice(i,1);continue}const k=Math.exp(-dt*.9);p.vx*=k;p.vz*=k;p.vy=p.vy*k-dt*7;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<-.985&&p.vy<0){p.y=-.985;p.vy*=-.38;p.vx*=.6;p.vz*=.6}}
 for(let i=dust.length;i--;){const p=dust[i];p.t+=dt;if(p.t>p.l){dust.splice(i,1);continue}const k=Math.exp(-dt*3.1);p.vx*=k;p.vy=p.vy*k-dt*.12;p.vz*=k;p.x+=p.vx*dt;p.y=Math.max(-.98,p.y+p.vy*dt);p.z+=p.vz*dt}
 return dust.length+funk.length>0||surge>0;
}
function points(){
 const v=REST[scn()],u=P.pt.u,D=[];for(const p of mote){const t=T*p.v*.16;D.push(p.x+Math.sin(t+p.p)*.9+Math.sin(t*.37+p.q)*.7,Math.max(-.95,p.y+Math.sin(t*.8+p.q)*.5),p.z+Math.cos(t*.7+p.p)*.8,p.s,p.a,p.p,0,0)}
 const n0=mote.length;for(const p of dust){const k=p.t/p.l;D.push(p.x,p.y,p.z,p.s*(1+2.4*Math.sqrt(k)),p.a*Math.min(1,k*14)*(1-k)*(1-k),p.k,0,0)}
 for(const p of funk){const k=p.t/p.l;D.push(p.x,p.y,p.z,p.s,Math.min(1,k*20)*(1-k*k)*(.65+.35*Math.sin(p.t*41+p.l*90)),0,0,0)}
 gl.useProgram(P.pt.p);gl.uniformMatrix4fv(u.uVP,false,C.VP);if(u.uEye)gl.uniform3fv(u.uEye,C.E);keys(u);gl.uniform1f(u.uHD,hdr);const k=C.w.k*dpr*q;gl.uniform4f(u.uSc,2*k,v.d,v.ap*4.444*k*1.0,60*dpr);const a=env.sh;gl.uniform3f(u.uSky,a[0]*.09,a[1]*.09,a[2]*.09);
 gl.bindVertexArray(M.pt);gl.bindBuffer(gl.ARRAY_BUFFER,M.ptb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.DYNAMIC_DRAW);gl.enable(gl.BLEND);
 if(!red.matches||1){gl.uniform1f(u.uMode,0);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,n0)}
 if(dust.length){gl.uniform1f(u.uMode,1);gl.uniform4f(u.uSc,2*k,v.d,0,320*dpr);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.POINTS,n0,dust.length)}
 if(funk.length){gl.uniform1f(u.uMode,2);gl.uniform4f(u.uSc,2*k,v.d,0,60*dpr);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,n0+dust.length,funk.length)}
 gl.disable(gl.BLEND);gl.bindVertexArray(M.quad);
}
/* ---- Glastafeln: Elemente mit data-glass in der Bühne, gezeichnet im Nachbild mit echter Lichtbrechung ---- */
let glass=[],keep=null,glz=false,dockY=0,headY=0,headR=null,numR=null;
function measure(){
 if(!slot)return;const root=slot.parentElement,b=slot.getBoundingClientRect(),old=new Map(glass.map(g=>[g.el,g]));glass=[...root.querySelectorAll('[data-glass]')].map((el,i)=>{const r=el.getBoundingClientRect(),o=old.get(el);return{el,x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height,r:parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,o:o?o.o:keep?keep[i]??0:0,t:el.dataset.glass?+el.dataset.glass:1,i}}).filter(g=>g.w>4);keep=null;
 const d=root.querySelector('[data-dock]'),hd=root.querySelector('[data-head]');dockY=d?d.getBoundingClientRect().top-b.top:spec&&spec.boot?H*(W>H*1.15?.725:W>760?.70:.72):0;headY=0;headR=null;numR=null;{const nb=breit()&&root.querySelector('[data-onbar]');if(nb){let l=1e9,t=1e9,r=0,u=0;for(const c of nb.children){const g=document.createRange();g.selectNodeContents(c);const q=g.getBoundingClientRect();l=Math.min(l,q.left);t=Math.min(t,q.top);r=Math.max(r,q.right);u=Math.max(u,q.bottom)}if(r>l)numR=[l-b.left-70,t-b.top-34,r-b.left+70,u-b.top+22]}}if(hd){const r=hd.getBoundingClientRect();headY=r.bottom-b.top;const nb_=W<=760&&root.querySelector('[data-onbar]');if(nb_)headY=nb_.getBoundingClientRect().bottom-b.top;let w=0;for(const c of hd.children){const g=document.createRange();g.selectNodeContents(c);w=Math.max(w,g.getBoundingClientRect().right-r.left)}headR=[r.left-b.left-60,r.top-b.top-50,r.left-b.left+w+60,headY+36]}gapK='';objDirty=true;
}
/* ---- Zeit ---- */
function step(dt){
 T+=dt;let act=lights(dt);if(pvT<1&&ready){pvT=Math.min(1,pvT+dt*1.7);act=true}if(ready)since+=dt;for(const g of glass){const go=red.matches||(!cold||li>1.05)&&since>.10+g.i*.09?1:0;if(g.o!==go){g.o=red.matches?go:cl(g.o+dt*(go?2.2:-4),0,1);act=true}}
 if(glass.length&&ready!==glz){glz=ready;slot.parentElement.classList.toggle('glz',ready);if(!ready)for(const g of glass)g.el.style.opacity=''}
 if(ready)for(const g of glass){const v=smooth(g.o).toFixed(3);if(g.v!==v){g.v=v;g.el.style.opacity=v}}if(act)objDirty=true;const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;
 if(!ext()&&spec&&W&&F0.E&&glide(dt))act=true;
 if(ent<1){if(ready||red.matches)ent=red.matches?1:Math.min(1,ent+dt/(cold?2.9:1.5));act=true}
 let mv=false;const X=ext();if(X){if(X.step&&X.step(dt,G))act=true;return act}
 for(let i=items.length;i--;){const it=items[i];if(!it.gone&&it.t<0&&!ready&&!red.matches){act=true;continue}it.t+=dt;
  if(it.gone){it.t0+=dt;it.x+=dt*(1.2+it.t0*9);it.al=Math.max(0,it.al-dt*2.6);mv=true;if(it.al<=0||it.g&&it.t0>.2)items.splice(i,1);continue}
  if(it.t<0){act=true;continue}
  it.al=Math.min(1,it.al+dt*(it.g?1.6:7));if(it.al<1)mv=true;
  for(let k=0;k<n;k++){const ax=(it.tx-it.x)*(it.g?60:190)-it.v*(it.g?16:19.5);it.v+=ax*h;it.x+=it.v*h;
   if(!it.p.kg){it.w+=(-it.sp*70-it.w*9)*h;it.sp+=it.w*h}else{it.w*=Math.exp(-h*(Math.abs(it.x-it.tx)<.05?7:1.2));it.sp+=it.w*h}}
  if(!it.hit&&!it.g&&it.x<=it.tx+.004){it.hit=true;shake=Math.min(1,shake+.55);it.gw=.12;puff(it)}
  if(it.gw>0){it.gw=Math.max(0,it.gw-dt*.5);mv=true}
  if(Math.abs(it.v)+Math.abs(it.x-it.tx)*4+Math.abs(it.w)*.08>.004)mv=true;else{it.x=it.tx;it.v=0;it.w=0;if(!it.p.kg)it.sp=0}}
 if(dust.length&&dustStep(dt))act=true;
 if(Math.abs(fw-(spec._w||0))>.002){fw=red.matches?spec._w:mix(spec._w||0,fw,Math.exp(-dt*4.2));act=true}
 if(shake>0){shake=shake<.01?0:shake*Math.exp(-dt*7);mv=true}
 {/* Verschluss folgt dem Stapel */
  const g=items.filter(i=>!i.gone&&!i.g),set=g.every(i=>i.t>.45),want=(spec.lock||spec.scene==='full')&&set&&(ready||red.matches)?1:0;let la=spec._la??0,lx=spec._lx??(spec._w+1.2);
  if(red.matches){la=want;lx=spec._w}
  la=cl(la+dt*(want?1.7:-4),0,1);const tx=mix(spec._w+1.3,spec._w,ease(la));spec._ls=(1-ease(la))*7+.5;if(Math.abs(la-(spec._la??-1))>1e-4||Math.abs(lx-tx)>1e-3)mv=true;spec._la=la;spec._lx=tx;if(la>=1&&spec.gold&&!spec._gf){spec._gf=1;if(!red.matches){gold(spec._jub?110:20);if(spec._jub){surge=1;shake=Math.min(1,shake+.4)}}}if(spec.gold&&la>=1&&!red.matches&&!clock){const p=((T-(spec._t1??=T-.2))%9)/1.5,g=p<1?p:-1;if(g!==spec._gl){spec._gl=g;objDirty=true}}
 }
 /* Ziehen und Nachschwingen: die Kamera wandert um die Hantel */
 if(drag&&drag.on)act=true;
 else if(cam.yaw||cam.pit||cam.vy||cam.vp){for(let k=0;k<n;k++){cam.vy+=(-cam.yaw*26-cam.vy*7.4)*h;cam.yaw+=cam.vy*h;cam.vp+=(-cam.pit*26-cam.vp*7.4)*h;cam.pit+=cam.vp*h}
  if(Math.abs(cam.vy)+Math.abs(cam.vp)+Math.abs(cam.yaw)+Math.abs(cam.pit)<.03)cam.yaw=cam.pit=cam.vy=cam.vp=0;act=true}
 if(mv||act)objDirty=true;return act||mv;
}
/* kommt der Grafikkontext nicht zurück, steht das gezeichnete Ersatzbild da */
function ersatz(){const s=slot,a=spec&&spec.alt;detach();if(s){s.classList.add('no-gl');if(a)s.innerHTML=a()}}
function aus(){dead=true;ersatz()}
function lost(){if(!dead&&gl&&gl.isContextLost()&&!document.hidden)aus()}
function size(){
 if(!slot)return;const r=slot.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(w<24||h<24)return;
 dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4.3e6/(w*h)));const d=dpr*q,cw=Math.round(w*d),ch=Math.round(h*d);if(W!==w||H!==h){W=w;H=h;objDirty=true}
 if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;objDirty=true}
}
const rm=window.ResizeObserver?new ResizeObserver(()=>{measure();wake()}):null;
function watch(){if(!rm)return;rm.disconnect();if(slot)for(const el of slot.parentElement.querySelectorAll('[data-glass],[data-dock],[data-head]'))rm.observe(el)}
function draw(){
 if(!gl||!spec||!W||gl.isContextLost())return;const X=ext();
 if(X){arm(X);if(X.bad)return;const sc=rt('sc',cv.width,cv.height,1,0,0,1);gl.bindFramebuffer(gl.FRAMEBUFFER,sc.f);gl.viewport(0,0,sc.w,sc.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(M.quad);X.draw(G,sc);gl.bindVertexArray(M.quad);gl.disable(gl.BLEND);finish(sc);seen();return}
 camera();
 if(objDirty||T-(draw.o||0)>.05&&!red.matches){drawObjects();objDirty=false;draw.o=T}
 drawRoom();seen();
 if(spec.onShaft){const p=project(0,14*MM,0);spec.onShaft(p[0],p[1],...gap(),1)}
}
const seen=()=>{if(ready&&!finish.to&&!cv.on){cv.on=1;cv.classList.add('on')}};
function frame(t){
 raf=0;if(!slot||!vis||held)return;if(clock)t=clock();
 if(!live&&!warm()||ext()&&!arm(ext())){last=0;raf=requestAnimationFrame(frame);return}
 if(ext()&&ext().bad){ersatz();return}
 const raw=last?(t-last)/1000:.016,dt=cl(raw,.001,.05);
 /* im Ruhezustand halbe Bildrate, nach einer Minute nur noch der Sekundenzeiger */
 if(!frame.a&&!clock&&last&&raw<.030){raf=requestAnimationFrame(frame);return}
 last=t;const act=step(dt);frame.a=act;size();/* ein misslungenes Bild hält die Bühne nicht an; misslingen viele hintereinander, übernimmt die Ersatzgrafik */try{draw();frame.n=0}catch(e){if(!frame.n)console.warn('[Bühne]',e);if((frame.n=(frame.n||0)+1)>20){frame.n=0;ersatz();return}}if(act)idleT=T;
 if(cov&&!act&&ready&&!clock){last=0;return}
 if(red.matches&&!act&&ready){last=0;tick=setTimeout(kick,1000);return}
 if(act&&!clock&&raw<.25){/* zu langsam? Auflösung senken statt ruckeln */
  slow=slow*.9+raw*.1;if(++cnt>24){
   if(trial){if(slow>trial*.93){q=trialQ;capd=true}trial=0;cnt=0}/* half nicht: dann bremst nicht die Grafik, etwa der Stromsparmodus mit 30 Bildern */
   else if(!capd&&slow>.0215&&q>.55){trial=slow;trialQ=q;q=Math.max(.5,q*.78);cnt=0}}}
 if(!act&&T-idleT>60){last=0;tick=setTimeout(kick,T-idleT>(silv()?900:180)?1000:60);return}
 raf=requestAnimationFrame(frame);
}
function kick(){clearTimeout(tick);if(!raf&&slot&&vis&&gl&&!held&&!document.hidden)raf=requestAnimationFrame(frame)}
function wake(){idleT=T;frame.a=true;last=0;kick()}
/* anhalten, solange etwas die Bühne verdeckt: neue Scheiben gleiten erst danach auf */
function hold(v){held=!!v;if(!held)wake()}
function theme(){
 const cs=getComputedStyle(document.body).backgroundColor,m=cs.match(/[\d.]+/g)||[0,0,0],k=/color\(/.test(cs)?1:255;bg=m.slice(0,3).map(v=>+v/k);const d=spec&&spec.mood?+(spec.mood!=='nacht'):bg[0]*.3+bg[1]*.59+bg[2]*.11>.5?1:0;if(d!==day||!mood){day=d;if(gl&&spec&&W)light();}wake();
}
/* ---- Bedienung: ziehen bewegt die Kamera und dreht die Scheiben, antippen wählt eine ---- */
cv.addEventListener('pointerdown',e=>{if(!spec||e.button)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),on:false};});
cv.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.on){if(Math.abs(e.clientX-drag.x0)<6)return;drag.on=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.classList.add('grab')}
 drag.x=e.clientX;drag.y=e.clientY;if(ext()){if(ext().drag)ext().drag(dx,dy,G);idleT=T;kick();return}const k=34/Math.max(W,320),rub=1-Math.min(.94,Math.abs(cam.yaw)/13);cam.yaw=cl(cam.yaw+dx*k*(Math.sign(dx)===Math.sign(cam.yaw)?rub:1),-13,13);cam.pit=cl(cam.pit+dy*k*.5,-2,9);cam.vy=cam.vp=0;for(const it of items)if(!it.g)it.w+=dx*.05;idleT=T;objDirty=true;kick()});
const end=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;cv.classList.remove('grab');
 if(!d.on&&e.type==='pointerup'&&performance.now()-d.t<500&&Math.abs(e.clientY-d.y0)<8){if(ext()){const r=cv.getBoundingClientRect();if(ext().tap)ext().tap(e.clientX-r.left,e.clientY-r.top,G);else if(spec.onTap)spec.onTap(null);wake();return}const it=hit(e.clientX,e.clientY);if(spec.onTap)spec.onTap(it?it.p:null)}wake()};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
function hit(cx,cy){
 if(!C.E)return null;const r=cv.getBoundingClientRect(),a=mix(C.w.L,C.w.R,(cx-r.left)/r.width),b=mix(C.w.T,C.w.B,(cy-r.top)/r.height),D=[0,1,2].map(i=>C.F[i]+C.R[i]*a+C.U[i]*b),E=C.E;let best=null,bt=1e9;
 for(const it of items){if(it.gone)continue;const x=it.sd*(X0+it.x);
  for(const s of[1,-1]){const t=(x+s*it.h-E[0])/D[0];if(t>0&&t<bt&&Math.hypot(E[1]+D[1]*t,E[2]+D[2]*t)<it.R){bt=t;best=it}}
  const A=D[1]*D[1]+D[2]*D[2],B=E[1]*D[1]+E[2]*D[2],Q=E[1]*E[1]+E[2]*E[2]-it.R*it.R,di=B*B-A*Q;if(di>0){const t=(-B-Math.sqrt(di))/A;if(t>0&&t<bt&&Math.abs(E[0]+D[0]*t-x)<it.h){bt=t;best=it}}}
 return best;
}
const ro=window.ResizeObserver?new ResizeObserver(()=>{size();wake()}):null;
const io=window.IntersectionObserver?new IntersectionObserver(es=>{vis=es[es.length-1].isIntersecting;if(vis)wake();else{cancelAnimationFrame(raf);clearTimeout(tick);raf=0;last=0}}):null;
/* ---- Öffentliche Schnittstelle ---- */
function attach(el,s,fresh){
 if(!init()){el.classList.add('no-gl');return false}
 const cont=!!spec&&!!spec.boot&&!s.boot&&!!slot0&&(EXT[s.scene]?s.scene:'h')===(EXT[spec.scene]?spec.scene:'h')&&(!breit()||spec.scene===s.scene);/* nach dem Laden läuft der Auftritt weiter */
 const same=cont||!!spec&&spec.id===s.id&&!fresh;if(same){s._la=spec._la;s._lx=spec._lx;s._ls=spec._ls;if(spec.gold&&spec.lock===s.lock||spec.scene==='full'){s._gf=spec._gf;s._t1=spec._t1;s._gl=spec._gl}s._jub=!cont&&s.gold&&s.lock&&!spec.lock?1:spec._jub}
 if(slot&&slot!==el){ro&&ro.unobserve(slot);io&&io.unobserve(slot)}
 if(cv.parentNode!==el)el.prepend(cv);slot0=1;
 if(slot!==el){slot=el;ro&&ro.observe(el);io&&io.observe(el);vis=true}
 const was=spec;if(!same&&was&&!s.hart)snap();if(s.hart){pvT=1;if(was&&!ext())park={id:was.id,items,lock:was.lock,la:was._la,lx:was._lx,ls:was._ls}}const back=!same&&park&&park.id===s.id?park:null;if(!s.hart)park=null;if(back){s._la=back.la;s._lx=back.lx;s._ls=back.ls;if(s.gold&&!back.lock)s._jub=1}spec=s;const sib=!!was&&!was.boot&&was.id.split('-')[0]===s.id.split('-')[0];keep=sib?glass.map(g=>g.o):null;/* gleiche Ansicht, anderer Inhalt: Glastafeln bleiben stehen */if(!same){ent=red.matches?1:0;glass=[]}glz=false;size();measure();watch();theme();
 since=sib?1:0;if(!same){cold=!was||!!was.boot&&li<1.4||!!s.fire;cam.yaw=cam.pit=cam.vy=cam.vp=0;items=back?back.items:[];dust=[];funk=[];surge=0;race=null;last=0;held=false;fv=null;q=Math.max(q,.8);cnt=trial=0;liV=1;light(true);if(!cold)li=9;gapK=''}else light();
 if(ext()){items=[];ext().attach&&ext().attach(s,!same||cont,G)}else if(s.items){if(cont)for(const i of items)i.k='b'+i.k;setItems(s.items,!same&&!back,cont)}if(!same)fw=spec._w||0;for(const k in EXT)if(k!==s.scene&&EXT[k].rts)EXT[k].rts.forEach(frei);wake();return true;
}
/* Plakat: ein fertiges Standbild in fester Größe als 2D-Canvas; die laufende Bühne zeigt danach dasselbe Bild wie vorher */
async function poster(s,pw,ph){
 if(!init())return null;const m=s.mood||'nacht',X=EXT[s.scene],sc=X?s.scene:s.scene==='full'&&pw>760?'kraft':'heute';
 await Promise.all(files(sc,m).map(n=>texOf(n).f.catch(()=>{})));if(!gl||gl.isContextLost())return null;
 const o=[spec,W,H,dpr,q,items,dust,cam,ent,li,liV,mood,goal,light.s,ready,cold,fw,glass,headR,headY,dockY,day,scr,cut,sharp,fullOk,exK,ada,lum,fv,R,env,shake,pvT,C,F0,lw,moonK,fo,fr],out=document.createElement('canvas');out.width=pw;out.height=ph;
 try{
  fest=true;spec=s;W=pw;H=ph;dpr=q=1;items=[];dust=[];cam={yaw:0,pit:0,vy:0,vp:0};ent=liV=1;li=9;mood=goal=m;light.s=sc;ready=fullOk=true;cold=false;glass=[];headR=null;headY=s.head||0;dockY=s.dock||0;day=+(m!=='nacht');scr=cut=shake=0;sharp=pvT=1;fv=null;R={};gapK='';cv.width=pw;cv.height=ph;
  if(!X){setItems(s.items||[],true);for(const i of items){i.x=i.tx;i.al=1;i.t=1;i.v=i.w=0;i.hit=true;i.sp=i.p.kg?.35:0}s._la=s.lock||s.scene==='full'?1:0;s._lx=s._w;s._ls=.5;fw=s._w||0}
  lights(0);ada=lum;exK=1;objDirty=true;const cb=s.onShaft;s.onShaft=null;draw();s.onShaft=cb;out.getContext('2d').drawImage(cv,0,0);
 }catch(e){console.warn('[Bühne] Plakat',e)}
 for(const k in R){const r=R[k];gl.deleteTexture(r.t);gl.deleteFramebuffer(r.f);r.d&&gl.deleteRenderbuffer(r.d);r.mf&&(gl.deleteFramebuffer(r.mf),gl.deleteRenderbuffer(r.mc))}
 [spec,W,H,dpr,q,items,dust,cam,ent,li,liV,mood,goal,light.s,ready,cold,fw,glass,headR,headY,dockY,day,scr,cut,sharp,fullOk,exK,ada,lum,fv,R,env,shake,pvT,C,F0,lw,moonK,fo,fr]=o;fest=false;gapK='';objDirty=true;if(slot&&spec){size();if(items.length)labels();draw()}wake();
 return out;
}
function detach(){slot0=0;glass=[];rm&&rm.disconnect();if(slot){ro&&ro.unobserve(slot);io&&io.unobserve(slot)}cv.remove();slot=null;cancelAnimationFrame(raf);clearTimeout(tick);raf=0;last=0}
function replay(){const X=ext();if(X&&X.replay){X.replay(G);wake()}}
function scene(n,d){EXT[n]=d;Object.assign(SCN.t,d.t);Object.assign(SCN.img,d.m)}/* d.t Miniaturen (base64), d.m Maßstäbe */
let cov=false,slot0=0,cut=0,park=null;
/* Szene in Ruhe vorbereiten: Bilder holen, Programme übersetzen lassen */
async function vor(n){const X=EXT[n];if(!X||dead||!init())return;try{for(const f of files(n,'nacht'))if(!SCN.e64[f])await blob(f);if(!X.on&&live&&!gl.isContextLost()){arm(X);objDirty=true;kick()}}catch(e){}}
/* v: 0..1 weggescrollt (Schärfenzug), c: so viele px deckt das Blatt unten schon ab */
function scroll(v,c){if(!slot)return;const s=cl(v,0,1),k=cl(c||0,0,4000);cov=v>.97;if(Math.abs(s-scr)>.004||Math.abs(k-cut)>.5||s!==scr&&(s===0||s===1)){scr=s;cut=k;idleT=T;frame.a=true;kick()}}
function fonts(){if(gl&&items.length){labels();kick()}}
return{attach,detach,poster,replay,scene,vor,sea:()=>season(),now:()=>now(),hour:()=>hourMood(),has:n=>!!EXT[n],hold,theme,scroll,fonts,kick,cv,get ok(){return !dead&&(gl||init())},get slot(){return slot},paint:PAINT,
 _t:{get full(){return fullOk&&sharp>=1},set clock(f){clock=f},set now(f){now=f;mood='';},set q(v){q=v},cam,get mo(){return mo()},get items(){return items},get info(){return{cold,T,sharp,fullOk,hdr,mood,goal,ready,li,ent,q,dpr,W,H,lw,w:C.w}},get ready(){return ready},settle(n=400){fv=null;ent=1;li=9;cold=false;sharp=fullOk?1:sharp;pvT=1;for(let i=0;i<n;i++)step(.02);size();objDirty=true;draw()},step,draw(){size();objDirty=true;draw()}}};
})();
