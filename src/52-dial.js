/* ============ Waagenscheibe (Körper) ============
   Gravierte Stahlscheibe hinter einem Fenster, fester Zeiger oben. Sie dreht sich federnd auf das Trendgewicht;
   waagerecht ziehen dreht sie von Hand und ruft onPick(kg) auf. Gezeichnet wird einmal, gedreht nur per CSS-Transform. */
const Dial=(()=>{
const STEP=.1,DEG=1.15;/* Grad je 0,1 kg */
let el=null,face=null,opt=null,ang=0,vel=0,to=0,raf=0,last=0,drag=null,base=0,val=0,R=0,tick=0;
const still=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Oberkante der Scheibe = Spitze des Zeigers, der im CSS sitzt */
const topOf=b=>{const n=el.parentNode&&el.parentNode.querySelector('.dial-n');return n?n.getBoundingClientRect().bottom-b.top+1:54};
const a4=kg=>-(kg-base)/STEP*DEG;
function paint(){/* Teilstrich-Ring als Bitmap: +-60 Grad um base decken alle Ziehwege ab, der Rest wird mitgedreht nachgezeichnet */
 const c=face,box=el.getBoundingClientRect(),w=box.width,h=box.height;if(!w)return;
 R=Math.max(w*.86,h*1.55);const d=Math.min(devicePixelRatio||1,2),S=Math.round(R*2),D=Math.min(d,4096/S);
 c.width=c.height=Math.round(S*D);c.style.width=c.style.height=S+'px';c.style.left=(w-S)/2+'px';c.style.top=topOf(box)+'px';
 const x=c.getContext('2d'),cs=getComputedStyle(el),col=n=>cs.getPropertyValue(n).trim()||'#888';
 const probe=n=>{const s=document.createElement('i');s.style.cssText='position:absolute;visibility:hidden;color:var('+n+')';el.appendChild(s);const v=getComputedStyle(s).color;s.remove();return v};
 const ink=probe('--dial-ink'),ink2=probe('--dial-ink2'),acc=probe('--dial-acc');
 x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,S,S);x.translate(R,R);
 const kegel=(a,b,stops)=>{const g=x.createConicGradient?x.createConicGradient(-Math.PI/2,0,0):null;if(!g){return a}stops.forEach(([t,c])=>g.addColorStop(t,c));return g};
 /* Rand, Scheibe, gebürstetes Zentrum */
 const m1=probe('--dial-m1'),m2=probe('--dial-m2'),m3=probe('--dial-m3');
 x.fillStyle=kegel(m2,0,[[0,m1],[.045,m2],[.11,m3],[.2,m2],[.3,m3],[.42,m2],[.5,m1],[.58,m2],[.7,m3],[.8,m2],[.89,m3],[.955,m2],[1,m1]]);
 x.beginPath();x.arc(0,0,R-1,0,7);x.arc(0,0,R*.62,0,7,true);x.fill('evenodd');
 x.lineWidth=1;x.strokeStyle=ink2;x.globalAlpha=.35;x.beginPath();x.arc(0,0,R-1.5,0,7);x.stroke();x.beginPath();x.arc(0,0,R*.62,0,7);x.stroke();
 x.globalAlpha=.05;x.strokeStyle=ink;for(let r=R*.62;r<R-2;r+=2.2){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
 x.globalAlpha=1;
 /* Teilstriche: nur der Bereich, der je sichtbar wird */
 const span=Math.ceil(150/DEG),k0=Math.round(base/STEP);
 const big=Math.max(17,Math.min(30,w*.030));
 for(let i=-span;i<=span;i++){const k=k0+i,a=i*DEG*Math.PI/180,five=k%5===0,ten=k%10===0;if(k<0)continue;
  x.save();x.rotate(a);x.fillStyle=ten?ink:five?ink:ink2;x.globalAlpha=ten?1:five?.85:.7;const l=ten?30:five?21:12,wd=ten?3:five?2:1.4;x.fillRect(-wd/2,-R+10,wd,l);
  if(ten){x.globalAlpha=1;x.fillStyle=ink;x.font='800 '+big+'px Archivo, "Arial Black", sans-serif';x.textAlign='center';x.textBaseline='top';x.fillText(String(k/10),0,-R+48)}
  x.restore()}
 if(opt.goal){const a=-a4(opt.goal)*Math.PI/180;if(Math.abs(a)<2.6){x.save();x.rotate(a);x.fillStyle=acc;x.beginPath();x.moveTo(-9,-R+2);x.lineTo(9,-R+2);x.lineTo(0,-R+17);x.fill();x.font='700 14px Archivo, sans-serif';x.textAlign='center';x.fillText('Ziel',0,-R+48+big+18);x.restore()}}
 /* Messungen als Kreidepunkte */
 (opt.dots||[]).forEach(kg=>{const a=-a4(kg)*Math.PI/180;if(Math.abs(a)>2.6)return;x.save();x.rotate(a);x.fillStyle=acc;x.globalAlpha=.55;x.beginPath();x.arc(0,-R+48+big+13,3.2,0,7);x.fill();x.restore()});
}
function place(){face.style.transform='rotate('+ang.toFixed(3)+'deg)'}
function frame(t){raf=0;if(!el||!el.isConnected)return;const dt=Math.min(.034,last?(t-last)/1000:.016);last=t;
 if(!drag){const n=4,h=dt/n;for(let i=0;i<n;i++){vel+=((to-ang)*opt.k-vel*opt.c)*h;ang+=vel*h}}
 place();if(drag||Math.abs(vel)>.02||Math.abs(to-ang)>.01)raf=requestAnimationFrame(frame);else{ang=to;place();last=0}}
const go=()=>{if(!raf)raf=requestAnimationFrame(frame)};
function mount(host,o,fresh){
 const was=el&&!fresh?kgAt():null;el=host;opt=Object.assign({k:46,c:6.4},o);base=Math.round(o.kg);val=o.kg;
 face=document.createElement('canvas');face.className='dial-face';face.setAttribute('aria-hidden','true');host.prepend(face);
 to=a4(o.kg);ang=still()?to:fresh?to+46:was!=null&&Math.abs(was-o.kg)<14?a4(was):to;vel=0;paint();place();last=0;go();
 host.onpointerdown=e=>{if(e.button)return;drag={id:e.pointerId,x:e.clientX,a:ang,on:false,lx:e.clientX,lt:e.timeStamp,v:0}};
 host.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(!drag.on){if(Math.abs(dx)<6)return;drag.on=true;drag.x=e.clientX;drag.a=ang;try{host.setPointerCapture(e.pointerId)}catch(_){}host.classList.add('grab');go();return}
  const ro=R*.92;ang=drag.a+(e.clientX-drag.x)/ro*180/Math.PI;const lim=(150/DEG)*.36*DEG;ang=Math.max(to-lim*3,Math.min(to+lim*3,ang));vel=0;pick(false)};
 const up=e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;host.classList.remove('grab');if(!d.on)return;const k=Math.round(kgAt()/STEP)*STEP;to=a4(k);vel=0;pick(true);last=0;go()};
 host.onpointerup=up;host.onpointercancel=up;
}
const kgAt=()=>base-ang/DEG*STEP;
function pick(end){const k=Math.round(kgAt()*10)/10;if(k!==val||end){val=k;if(opt.onPick)opt.onPick(k,end)}}
function set(kg){if(!el)return;to=a4(kg);val=kg;last=0;go()}
function resize(){if(el&&el.isConnected){paint();place()}}
return{mount,set,resize,get val(){return val}};
})();
