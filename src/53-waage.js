
/* ============ Waage (Körper) ============
   Säulenwaage in der Halle. Vorgerechnet sind die Halle (…h.webp) und die freigestellte Waage je Lichtgruppe (tools/halle/waage.py),
   live sind Aufdruck, Zeiger mit Schatten, Zielfähnchen, Bleistiftmarken, Glas und Kamera.
   spec: {scene:'waage', kg, goal, dots:[kg …], onPick(kg, fertig), boot}. Eine Umdrehung = 10 kg, die Zahlen legen sich um den Messwert.
   Blattsystem in Metern: rechts, oben, heraus. Bildebene in tan-Einheiten der Kamera aus dem Modell. */
const Waage=(()=>{
const K=WAAGE.cam,RE=.2275,TAU=Math.PI*2,D=Math.PI/180,HN=.0105;
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=cl(t,0,1);return t*t*(3-2*t)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const cb=Math.cos(K.beta*D),sb=Math.sin(K.beta*D),cg=Math.cos(K.gam*D),sg=Math.sin(K.gam*D);
const N=[cb,sb,0],R=[-sb,cb,0],F=[-cg,-sg,0],Q=[F[1],-F[0],0],E0=[K.dist*cg,K.dist*sg,K.dz],CY=-K.dz/K.dist;/* Q: Bildrechte */
const loc=v=>[dot(v,R),v[2],dot(v,N)];/* Welt -> Blatt */
const SUN={tag:nrm([.25,1,.42]),morgen:nrm([.72,1,.30]),abend:nrm([-.54,1,.27]),nacht:nrm([.25,1,.42])};
const LP=K.lp.map((v,i)=>v-K.P[i]),LL=loc(LP);

/* ---- Licht: w = Waage, b = Halle dahinter ---- */
const M=(f,L,o)=>({f,L:L.map(([n,w,b,on,up])=>({n,w,b,on,...(up?{up}:{z:1})})),...o});
const c1=v=>[v,v,v];
const mood={
 nacht:M('nacht',[['sky',[.62,.68,.80],[.55,.60,.72],0,.9],['sun',[.88,.98,1.20],[1.2,1.2,1.3],.1,1],['L2',c1(.42),[.36,.295,.215],.55],['L1',[.40,.385,.36],c1(1),1.25]],{ex:1.10,bl:.085,vg:.32,sat:1.08,gr:.018,lift:[.004,.005,.008],sk:[.10,.17,.42],am:[.055,.045,.036],lb:[.62,.95],li:[1,.80,.55],gl:[.55,.95,2.3]}),
 tag:M('tag',[['sky',c1(.55),[.68,.70,.73],0,.8],['sun',c1(.215),c1(.95),.35,1.3]],{ex:.80,bl:.045,vg:.14,sat:1.06,gr:.014,lift:[0,0,0],sk:[4.6,5.4,6.4],am:[.30,.29,.27],lb:[.46,1],li:[.25,.25,.24],gl:[4.6,5.4,6.4]}),
 morgen:M('tag',[['sky',[.46,.45,.43],[.60,.575,.54],0,.8],['sunM',c1(.215),c1(1.05),.35,1.3]],{ex:.90,bl:.05,vg:.16,sat:1.07,gr:.014,lift:[0,0,0],sk:[4.4,4.6,4.6],am:[.28,.25,.22],lb:[.50,.95],li:[.2,.19,.17],gl:[4.6,4.7,4.6]}),
 abend:M('tag',[['sky',[.42,.40,.39],[.56,.475,.40],0,.8],['sunA',c1(.50),c1(1.15),.35,1.3]],{ex:.96,bl:.055,vg:.18,sat:1.07,gr:.014,lift:[0,0,0],sk:[4.0,3.7,3.4],am:[.25,.21,.17],lb:[.60,.9],li:[.2,.18,.15],gl:[4.4,3.9,3.4]})
};

const f=v=>(+v).toFixed(6).replace(/0+$/,'').replace(/\.$/,'.'),v3=a=>`vec3(${a.map(f).join(',')})`,v4=a=>`vec4(${a.map(f).join(',')})`;
const FS=()=>GLSL.HEAD+GLSL.COM+`
in vec2 vQ;out vec4 o;
uniform vec4 uSea;/* Winter, Herbst, Frühling */uniform vec4 uHz;uniform vec3 uHh,uHw;/* Himmel: Zenit und Wolken, Horizont, Wolkenfarbe */uniform sampler2D uF[4],uG[4],uH[4],uP;uniform vec3 uW[4],uV[4];uniform float uM[4],uMh[4];
uniform vec4 uWin,uS;/* Schärfe, Meter je Pixel, HDR, Zoom der Halle */uniform vec3 uE;
uniform vec4 uN;/* Zeigerwinkel, Tempo, Mitte der Zahlen, Zahl oben */uniform vec4 uGo;/* Ziel: Winkel, Deckkraft; Zahlen: Deckkraft; Ruck */uniform vec4 uD[14];uniform int uDn;uniform float uA[10];
uniform vec4 uLb;/* Laub: Zeit, Stärke, Maßstab */uniform vec3 uSd,uSky,uAmb,uLi,uK,uGl;/* uK: Sonne an, Lampe an, Glas */
const vec3 N=${v3(N)},R=${v3(R)},F=${v3(F)},Q=${v3(Q)},E0=${v3(E0)},PP=${v3(K.P)},LL=${v3(LL)},E0L=${v3(loc(E0))};
const vec4 NAH=${v4(K.nah)},BOX=${v4(K.fern)};const float RE=${f(RE)},CY=${f(CY)},HN=${f(HN)};
vec3 wd(vec3 v){return R*v.x+vec3(0,0,v.y)+N*v.z;}
/* Umgebung aus Sicht des Blatts: Fensterwand, Lampenschirm, Raum */
vec3 umg(vec3 p,vec3 d,float so,vec3 himmel){vec3 w=wd(d),q=PP+wd(p);
 vec3 c=uAmb*mix(.45,1.1,smoothstep(-.6,.15,w.z));
 if(w.y>.03){float k=(8.5-q.y)/w.y;vec3 h=q+w*k;float wi=win(vec3(q.x,q.z,-q.y)/.225-vec3(0,1,0),vec3(w.x,w.z,-w.y),so);
  c*=mix(.42,1.,smoothstep(1.2,1.36,h.z));float b=smoothstep(-.1,.9,h.z-2.05-.55*n2(vec2(h.x*2.1,3.7)));c=mix(c,himmel*mix(vec3(.16,.19,.10),vec3(1),b),wi);}
 if(w.z>.03){float k=(LL.y-p.y)/w.z;vec2 h=(q+w*k-PP-wd(LL)).xy;float r=length(h),s=.012+so*k;c+=uLi*(smoothstep(.235+s,.235-s,r)*(1.1-2.*r)+22.*exp(-r*r/(.0026+s*s)));}
 return c;}
float rot_s,rot_c;vec2 nf(vec2 u){return vec2(u.x*rot_c-u.y*rot_s,u.x*rot_s+u.y*rot_c);}
/* Zeiger in Blattradien: x quer, y längs */
float nadel(vec2 p){float s=p.y,t=abs(p.x),w=s>.24?mix(.0275,.0042,(s-.24)/.69):mix(.0095,.0275,smoothstep(-.06,.24,s));
 float d=max(t-w,max(s-.932,-s-.215));d=min(d,abs(length(p-vec2(0,-.262))-.046)-.0125);return min(d,length(p)-.066);}
float fahne(vec2 u){float a=uGo.x;vec2 p=vec2(u.x*cos(a)-u.y*sin(a),u.x*sin(a)+u.y*cos(a));vec2 b=abs(p-vec2(0,.990))-vec2(.042,.040);
 float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.005;float t=max(abs(p.x)*.80+(.878-p.y)*.56,p.y-.96);return min(d,t);}
float lin(float x,float hw,float pw){return clamp((hw-abs(x))/pw+.5,0.,1.);}
vec2 treff(vec3 d,float h){vec3 y=uE+d*((h-dot(uE,N))/dot(d,N));return vec2(dot(y,R),y.z);}
float ziffer(float z,vec2 l,float lod){/* l: em-Einheiten um die Ziffernmitte */if(abs(l.x)>.5||abs(l.y)>.5)return 0.;
 float c=mod(z,5.),r=floor(z/5.);vec2 uv=vec2(1024.+102.4+c*204.8+l.x*200.,130.+r*260.-l.y*200.)/vec2(2048,1024);return textureLod(uP,uv,lod).r;}
/* Schatten der Bäume vor dem Fenster: weiche Flecken, die sich langsam wiegen */
float laub(vec2 p){float t=uLb.x;vec2 w=vec2(sin(t*.37)+.45*sin(t*.83+1.),.5*cos(t*.29)+.4*sin(t*.67))*.020;p=p*uLb.z+vec2(p.y*.35,0.);
 vec2 m=mat2(.8,.6,-.6,.8)*p;float a=n2((p+w)*8.+2.),b=n2((m+w*1.6)*17.+7.),c=n2((p+w*2.4)*37.+3.);return smoothstep(.40,.61,a*.54+b*.34+c*.12);}
/* Abplatzer am Rand. x: Eisen mit Rost, y: Grundemaille, z: Hof */
vec3 platz(vec2 u,float a,float r0,float g,float pw){vec2 p=u-r0*vec2(sin(a),cos(a));if(dot(p,p)>.02)return vec3(0);
 float d=length(p*vec2(1.,1.2))-.0125*g+(n2(u*24.+a*9.)-.5)*.015+(n2(u*66.)-.5)*.0035;
 return vec3(smoothstep(pw+.001,-pw-.001,d+.0062),smoothstep(pw,-pw,d),smoothstep(.024,0.,d)*n2(u*30.+3.));}
float druck(vec2 u,float pw,out float blei){
 float r=length(u),an=atan(u.x,u.y),kp=mod(an/TAU*10.+uN.w+10.,10.);float am=r*TAU/10.,ink=0.;blei=0.;
 float dk=mod(kp-uN.z+5.,10.)-5.,se=1.-.80*uGo.z*smoothstep(4.30,4.95,abs(dk));
 if(r>.80){
  float t1=abs(fract(kp*10.+.5)-.5)*.1*am,t5=abs(fract(kp*2.+.5)-.5)*.5*am,tk=abs(fract(kp+.5)-.5)*am;
  float a=clamp((.9555-r)/pw+.5,0.,1.);
  ink=max(lin(t1,.0043,pw)*clamp((r-.9185)/pw+.5,0.,1.),max(lin(t5,.0064,pw)*clamp((r-.8985)/pw+.5,0.,1.),lin(tk,.0125,pw)*clamp((r-.8735)/pw+.5,0.,1.)))*a*se;
  ink=max(ink,lin(r-.9590,.0034,pw));
  for(int i=0;i<uDn;i++){float x=mod(kp-uD[i].x+5.,10.)-5.;if(abs(x)>.14)continue;float s=x*am+.0016*sin(r*170.+uD[i].z*9.)+(r-.85)*.10*(uD[i].z-.5);
   blei=max(blei,smoothstep(.0052+pw*.5,.0018,abs(s))*smoothstep(.822,.832,r)*smoothstep(.868,.858,r)*uD[i].y*(.62+.38*n2(u*330.+uD[i].z*7.)));}
 }
 if(r>.60&&r<.90){/* Zahlen aufrecht */
  float j=floor(kp+.5),x=mod(j-uN.z+5.,10.)-5.,n=floor(uN.z+x+.5),ta=(j-uN.w)/10.*TAU,sz=n>99.5?.134:.156;vec2 l=(u-(.756-.034*abs(sin(ta)))*vec2(sin(ta),cos(ta)))/sz;
  float lod=log2(200.*pw/sz)-.55,on=1.-smoothstep(4.80,4.98,abs(x));
  if(n>=0.&&on>0.){float h=floor(n/100.),z=mod(floor(n/10.),10.),e=mod(n,10.),wh=h>0.?uA[int(h)]:0.,wz=n>9.5?uA[int(z)]:0.,we=uA[int(e)],x0=-.5*(wh+wz+we);
   float g=0.;if(h>0.)g=ziffer(h,l-vec2(x0+.5*wh,0),lod);if(n>9.5)g=max(g,ziffer(z,l-vec2(x0+wh+.5*wz,0),lod));g=max(g,ziffer(e,l-vec2(x0+wh+wz+.5*we,0),lod));ink=max(ink,g*on*uGo.z);}
 }
 if(r<.66){vec2 uv=vec2(.5+u.x/1.36,.5-u.y/1.36);ink=max(ink,texture(uP,uv*vec2(.5,1.),-.6).r);}
 return ink;}
void main(){
 vec2 w=mix(uWin.xz,uWin.yw,vQ*.5+.5);vec3 d=F+Q*w.x+vec3(0,0,w.y);
 /* Halle: weit weg, eigener Versatz */
 vec3 X=uE+d*8.-E0;vec2 b=vec2(dot(X,Q),X.z)/dot(X,F);b=vec2(b.x,b.y-CY)*uS.w;vec2 uh=(b-BOX.xz)/(BOX.yw-BOX.xz);uh.y=1.-uh.y;
 vec3 h0=dec(texture(uH[0],uh).rgb,uMh[0])*uV[0];
 if(uHz.w>0.){float k=clamp((min(h0.r,min(h0.g,h0.b))/uV[0].b-.34)*1.12,0.,1.)*smoothstep(.72,.70,uh.y);if(k>0.){float y=smoothstep(.70,.41,uh.y);vec2 q=vec2(uh.x*9.+uLb.x*.012,uh.y*15.);
  h0=mix(h0,mix(mix(uHh,uHz.rgb,y),uHw,smoothstep(.44,.74,fbm(q+fbm(q*.6)))*uHz.w)*uV[0].b*1.35,k);}}
 vec3 col=h0+dec(texture(uH[1],uh).rgb,uMh[1])*uV[1];
 if(uMh[2]>0.)col+=dec(texture(uH[2],uh).rgb,uMh[2])*uV[2]+dec(texture(uH[3],uh).rgb,uMh[3])*uV[3];
 /* Büsche vor den Fenstern: verschneit, golden oder in Blüte */
 {float j=dot(uSea.xyz,vec3(1)),m=smoothstep(.590,.625,uh.y)*smoothstep(.740,.690,uh.y)*smoothstep(.47,.43,uh.x)*j;
  if(m>0.){float g=max(col.g,1e-4),k=smoothstep(.02,.34,(g-col.b)/g-1.6*max(0.,(col.r-g)/g));col=mix(col,dot(col,vec3(.25,.60,.15))*(uSea.x*vec3(1.36,1.41,1.52)+uSea.y*vec3(1.22,.57,.14)+uSea.z*vec3(1.60,1.10,1.16)),k*m);}}
 /* Waage: als Tafel in der Blattebene */
 vec2 q=treff(d,0.);vec3 S=R*q.x+vec3(0,0,q.y)-E0;vec2 a=vec2(dot(S,Q),S.z)/dot(S,F)-vec2(0,CY),uf=(a-NAH.xz)/(NAH.yw-NAH.xz);uf.y=min(1.-uf.y,.9985);
 if(uf.x>0.&&uf.x<1.&&uf.y>0.){
  vec4 l0=texture(uF[0],uf);vec3 l1=texture(uF[1],uf).rgb,l2=vec3(0),l3=vec3(0);bool na=uMh[2]>0.;if(na){l2=texture(uF[2],uf).rgb;l3=texture(uF[3],uf).rgb;}
  if(uS.x<1.){l0=mix(texture(uG[0],uf),l0,uS.x);l1=mix(texture(uG[1],uf).rgb,l1,uS.x);if(na){l2=mix(texture(uG[2],uf).rgb,l2,uS.x);l3=mix(texture(uG[3],uf).rgb,l3,uS.x);}}
  vec3 A=dec(l0.rgb,uM[0])*uW[0],B=dec(l1,uM[1])*uW[1]*mix(1.+uLb.y*.22,1.-uLb.y,1.-laub(q)),C=na?dec(l2,uM[2])*uW[2]:vec3(0),G=na?dec(l3,uM[3])*uW[3]*mix(.40,1.18,smoothstep(-.40,.25,q.y)):vec3(0),roh=A+B+C+G,fg=roh;
  float pw=uS.y/RE*1.02,al=l0.a;vec2 u=q/RE;float r=length(u);
  vec2 qr=q+(E0L.xy-q)*(.0225/E0L.z);float rand=clamp((.2360-length(qr))/uS.y+.5,0.,1.),in_=clamp((1.-r)/pw+.5,0.,1.)*rand;
  rot_s=sin(uN.x);rot_c=cos(uN.x);vec3 vd=normalize(vec3(dot(d,R),d.z,dot(d,N)));
  if(r<1.08){
   /* Schatten von Zeiger und Fähnchen, je Lichtquelle */
   float ss=1.,sl=1.,sk=1.,go=uGo.y;vec2 hs=uSd.xy/max(uSd.z,.05)*HN/RE;float ws=.004+pw;
   ss-=.94*smoothstep(ws,-ws,nadel(nf(u+hs)));if(go>.01)ss*=1.-.9*go*smoothstep(ws,-ws,fahne(u+hs*1.3));
   if(na){vec3 L=LL-vec3(q,0);vec2 hl=L.xy/L.z*HN/RE;float wl=.0085+pw;sl-=.90*smoothstep(wl,-wl,nadel(nf(u+hl)));if(go>.01)sl*=1.-.9*go*smoothstep(wl,-wl,fahne(u+hl*1.3));}
   {vec2 ha=vec2(.10,.35)*HN/RE;sk-=.42*smoothstep(.050,-.034,nadel(nf(u+ha)));if(go>.01)sk*=1.-.4*go*smoothstep(.05,-.03,fahne(u+ha));}
   float bl,ink=druck(u,pw,bl);vec3 fc=A*sk+B*ss+C*sk+G*sl;
   fc*=mix(vec3(1),vec3(.026,.025,.027),ink*(.965+.035*n2(u*420.)));fc*=mix(vec3(1),vec3(.30,.31,.34),bl);
   fc*=mix(vec3(1),vec3(.965,.925,.845),.10+.62*smoothstep(.50,1.03,r)*(.35+.65*n2(u*2.6+5.)));
   vec3 pz=max(platz(u,2.17,.996,1.9,pw),platz(u,5.02,.997,1.15,pw)),li=roh/.84;fc*=mix(vec3(1),vec3(.84,.68,.50),pz.z*.45);fc=mix(fc,li*vec3(.215,.222,.235)*(.8+.4*n2(u*90.)),pz.y);fc=mix(fc,li*mix(vec3(.050,.038,.032),vec3(.175,.078,.032),n2(u*58.)),pz.x);
   fg=mix(fg,fc,in_);
  }
  else if(q.y<-.30){/* Schild am Schaft */
   vec2 p=q+(E0L.xy-q)*(-.0130/E0L.z)-vec2(0,-.317);p/=vec2(.074,.0190);if(abs(p.x)<.99&&abs(p.y)<.96){vec2 uv=vec2(1024.+512.+p.x*512.,776.-p.y*141.8)/vec2(2048,1024);fg*=mix(vec3(1),vec3(.10,.085,.07),texture(uP,uv,-.5).r);}
  }
  col=col*(1.-al)+fg;
  if(r<1.10){
   vec2 un=treff(d,HN)/RE;
   /* Zielfähnchen: rote Emaille mit hellem Rand */
   if(uGo.y>.01){vec2 ug=treff(d,HN*1.3)/RE;float s=fahne(ug),c=clamp(.5-s/pw,0.,1.)*uGo.y*rand;if(c>0.){float g=smoothstep(-.006-pw,-.006,s);
     vec2 e=vec2(sin(uGo.x),cos(uGo.x));vec3 n=normalize(vec3(e*.16+normalize(ug+1e-4)*-.10*g,1.)),rf=reflect(vd,n);
     vec3 k=roh/.84*mix(vec3(.66,.012,.020),vec3(.86,.82,.74),g*.85)+umg(vec3(ug*RE,HN),rf,.04,uSky)*.05;col=mix(col,k,c);}}
   /* Zeiger aus gebläutem Stahl, zwei Facetten; bei Tempo verwischt */
   {vec2 p=nf(un);float s=nadel(p),bw=pw*.5+abs(uN.y)*max(p.y,.05)*.0075,c=smoothstep(bw,-bw,s)*rand*mix(1.,.55,clamp(bw/(pw*10.),0.,1.));if(c>0.002){
     float h=length(p),rg=length(p-vec2(0,-.262));vec2 ea=vec2(rot_c,-rot_s),el=vec2(rot_s,rot_c);vec2 t=ea*clamp(p.x/max(.0035,pw*1.4),-1.,1.)*.42;
     if(p.y<-.20){vec2 g=(p-vec2(0,-.262))/max(rg,1e-3)*clamp((rg-.046)/.0125,-1.,1.);t=(ea*g.x+el*g.y)*.75;}
     vec3 n=normalize(vec3(t,1.));vec3 F0=vec3(.030,.064,.225),alb=vec3(.006,.010,.028);
     if(h<.066){float z=clamp(h/.066,0.,1.);n=normalize(vec3((ea*p.x+el*p.y)/.066*mix(.12,.9,smoothstep(.80,1.,z)),1.));}
     if(h<.046){float z=h/.046;n=normalize(vec3((ea*p.x+el*p.y)/.046*.92,sqrt(max(0.,1.-z*z*.72))));F0=vec3(.86,.62,.29);alb=vec3(.05,.034,.012);float sl=lin(p.x*.8+p.y*.6,.0042,pw)*step(z,.70);F0*=1.-.85*sl;}
     vec3 rf=reflect(vd,n);vec3 k=roh/.84*alb+umg(vec3(un*RE,HN),rf,.11,uSky)*(F0+(1.-F0)*pow(1.-max(dot(-vd,n),0.),5.));
     float sp=max(dot(rf,uSd),0.);k+=(B/.84)*F0*pow(sp,60.)*16.;if(na){vec3 L=normalize(LL-vec3(un*RE,HN));k+=(G/.84)*F0*pow(max(dot(rf,L),0.),90.)*14.;}
     k*=1.-.35*smoothstep(-.0035-pw,0.,s);col=mix(col,k,c);}}
   /* Glas: gewölbt, spiegelt Fensterwand und Lampe */
   vec2 qg=treff(d,.0285);float rg=length(qg)/.2366;if(rg<1.02){float gm=clamp((1.-rg)*.2366/uS.y+.5,0.,1.);vec3 n=normalize(vec3(qg/1.10+vec2(.3,1.)*uGo.w,1.)),rf=reflect(vd,n);float nv=max(dot(-vd,n),0.),fr=.040+.96*pow(1.-nv,5.);
    vec3 g=umg(vec3(qg,.03),rf,.030,uGl)*fr*mix(.16,1.,smoothstep(.50,1.,rg));float sp=max(dot(rf,uSd),0.);g+=B*pow(sp,5200.)*15.*uK.x;
    {vec2 w=qg/.2366;float wi=n2(vec2(w.x*3.+w.y*5.,w.y*2.-w.x*1.2)*2.2),st=n2(vec2(w.x*34.+w.y*20.,w.y*5.-w.x*8.));g*=.86+.28*wi;g+=(roh*.011+uGl*.0012)*smoothstep(.45,.85,wi)*st+roh*.05*step(.9965,fract(sin(dot(floor(w*420.),vec2(127.1,311.7)))*43758.5453))*.35;}g+=roh*.10*smoothstep(.955,1.,rg);col=mix(col,col*.985+g*uK.z,gm);}
  }
 }
 o=vec4(uS.z>.5?col:col/(1.+col),1.);}`;

/* Staub: glimmt nur im Lichtbündel */
const VM=()=>GLSL.HEAD+GLSL.COM+`
uniform vec4 uWin,uT;/* Zeit, Pixel je tan, Obergrenze, Nacht */uniform vec3 uE,uSs;uniform vec2 uSz;out vec2 vA;
const vec3 F=${v3(F)},Q=${v3(Q)},PP=${v3(K.P)},LA=${v3(K.lp)};
float hh(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
void main(){float i=float(gl_VertexID),t=uT.x*(.05+.06*hh(i+.3));float z=mix(.55,5.2,pow(hh(i+.1),1.4));
 vec2 a=vec2(mix(uWin.x-.05,uWin.y+.05,fract(hh(i+.5)+t*.11+.03*sin(t*2.1+i))),mix(uWin.z-.05,uWin.w+.05,fract(hh(i+.7)-t*.07+.04*sin(t*1.7+i*2.))));
 vec3 p=PP+uE+(F+Q*a.x+vec3(0,0,a.y))*z;float s=.0011+.0022*hh(i+.9)*hh(i+.2),bk=.020*abs(1./z-1./1.95)*uT.y,px=2.*s/z*uT.y+bk;
 float l;if(uT.w>.5){vec3 v=p-LA;float r=length(v),c=-v.z/r;l=smoothstep(.45,.80,c)/(.35+r*r)*1.6;}
 else l=win(vec3(p.x,p.z,-p.y)/.225-vec3(0,1,0),vec3(uSs.x,uSs.z,-uSs.y),.08);
 float g=2.*s/z*uT.y;vA=vec2(l*(.35+.65*hh(i+.4))*min(1.,g*g/(px*px)*2.2+.02)*(.6+.4*sin(uT.x*(.5+hh(i))+i)),bk/px);
 gl_PointSize=clamp(px+1.5,1.5,uT.z);gl_Position=vec4((a-uWin.xz)/(uWin.yw-uWin.xz)*2.-1.,0.,1.);if(l<.01)gl_Position=vec4(2);}`;
const FM=()=>GLSL.HEAD+`in vec2 vA;out vec4 o;uniform vec3 uC;uniform float uHD;void main(){float r=length(gl_PointCoord-.5)*2.,a=mix(exp(-r*r*3.5),smoothstep(1.,.80,r)*(.7+.3*r),clamp(vA.y*1.3-.3,0.,1.));vec3 c=uC*vA.x*a;o=vec4(uHD>.5?c:c*.6,0.);}`;

/* ---- Druck: Mitte des Blatts, Ziffern, Schild in einem Bild ---- */
let P=null,PM=null,tex=null,adv=null,ctx=null,drawnFont='';
function print(g){
 const gl=g.gl;if(!ctx){const c=document.createElement('canvas');c.width=2048;c.height=1024;ctx=c.getContext('2d',{willReadFrequently:false})}
 const x=ctx,fam='Archivo, "Helvetica Neue", Arial, sans-serif';x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,2048,1024);x.fillStyle='#fff';x.strokeStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';
 const U=1024/1.36,set=(t,cx,cy,px,wd,st,tr)=>{x.font=`${wd} ${st} ${px}px ${fam}`;const ws=[...t].map(c=>x.measureText(c).width+px*tr),tot=ws.reduce((a,b)=>a+b,0)-px*tr;let p=cx-tot/2;[...t].forEach((c,i)=>{x.fillText(c,p+(ws[i]-px*tr)/2,cy);p+=ws[i]});return tot};
 const Y=v=>512-v*U;
 const tw=set('TRAININGSLOG',512,Y(.335),.074*U,700,'expanded',.15);
 x.fillRect(512-tw*.09,Y(.292),tw*.18,.0050*U);
 set('kg',512,Y(-.455),.170*U,600,'expanded',-.01);
 /* Ziffern: 5 × 2 Felder zu 204,8 × 260, 1 em = 200 px, Mitte der Ziffer in Feldmitte */
 x.font=`720 expanded 200px ${fam}`;const m=x.measureText('0'),cap=(m.actualBoundingBoxAscent||138);adv=[];
 for(let i=0;i<10;i++){const w=x.measureText(String(i)).width,cx=1024+102.4+(i%5)*204.8,cy=130+Math.floor(i/5)*260;adv.push(w/200*.965);x.save();x.beginPath();x.rect(cx-101,cy-128,202,256);x.clip();x.fillText(String(i),cx,cy+cap/2);x.restore()}
 /* Schild 1024 × 283 bei y 634…918 */
 set('HÖCHSTLAST 200 KG',1536,764,82,680,'normal',.045);set('TEILUNG 0,1 KG',1536,872,62,560,'normal',.06);
 if(!tex)tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,x.canvas);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.generateMipmap(gl.TEXTURE_2D);g.tpar(gl.LINEAR_MIPMAP_LINEAR);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
}
function init(g){P=g.prg(GLSL.VQ,FS());PM=g.prg(VM(),FM());tex=null;print(g);
 if(document.fonts&&document.fonts.load)Promise.all(['720 expanded 40px Archivo','520 40px Archivo'].map(s=>document.fonts.load(s).catch(()=>{}))).then(()=>{if(P&&g.gl===G0&&!drawnFont){drawnFont='ok';print(g);g.wake()}});G0=g.gl;if(document.fonts&&document.fonts.check&&document.fonts.check('720 expanded 40px Archivo'))drawnFont='ok';else drawnFont=''}
let G0=null;

/* ---- Zustand: Zeiger als gedämpfte Feder ---- */
let sp=null,x=80,v=0,to=80,mid=80,wait=0,za=1,fs=null,snap=true,ru=0,rv=0,goal=0,goalA=0,dots=[],pick=null,drag=null,fd=null,E=E0,lean=0;
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function attach(s,fresh,g){
 const had=sp;sp=s;const kg=s.kg!=null?s.kg:80;pick=null;drag=null;if(fresh||!had||Math.abs(kg-top)>3.2)top=Math.round(kg/5)*5;
 if(!had||fresh&&!had.boot)snap=true;za=s.boot?0:had&&had.boot?za:1;
 if(s.boot){x=to=mid=kg;v=0;wait=0}
 else if(fresh||!had){const b=had&&had.boot;/* nach dem Laden schwingt der Zeiger aus der Ruhelage los */x=still()?kg:b?top:kg-3.4;v=b&&!still()?(kg<top?17:15):0;to=mid=kg;wait=b?0:g.cold?1.5:.42}
 else{const n=(s.dots||[]).length;if(Math.abs(kg-to)>.001||had.n!=null&&n!==had.n||s.last!==had.last)if(!still()){v+=9;rv=-1.5}to=kg;wait=0}
 s.n=(s.dots||[]).length;
 const near=a=>Math.abs(a-to)<4.7;goalA=s.goal&&near(s.goal)?s.goal:null;if(fresh)goal=0;
 dots=(s.dots||[]).filter(near).slice(-14).map((k,i,a)=>({k,a:(.34+.66*(i+1)/a.length)*(i===a.length-1?1:.8),s:(i*.618+.13)%1}));
 grip(g);
}
function step(dt,g){
 let act=false;const calm=g.calm,ft=field(g),zt=sp.boot?0:1;
 if(!fs||snap||calm){fs=ft;snap=false}else{const k=1-Math.exp(-dt*4.6);let far=0;for(const p of['k','cx','cy','d','zb']){const d=ft[p]-fs[p];far=Math.max(far,Math.abs(d)/(p==='zb'?.004:.4));fs[p]+=d*k}if(far<1)fs=ft;else act=true}
 if(Math.abs(za-zt)>.004&&!calm){za+=(zt-za)*(1-Math.exp(-dt*3.2));act=true}else za=zt;
 if(wait>0&&(g.ready||calm)){wait-=dt;act=true;if(wait>0&&!calm)return true}
 if(calm){x=pick!=null?pick:to;v=0;mid=x;goal=goalA!=null?1:0;return false}
 const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n,T=pick!=null?pick:to,k=drag&&drag.on?900:46,c=drag&&drag.on?54:2.35;
 for(let i=0;i<n;i++){v+=((T-x)*k-v*c-Math.sign(v)*Math.min(.10,Math.abs(v)*4))*h;x+=v*h}
 if(Math.abs(T-x)>.004||Math.abs(v)>.02)act=true;else{x=T;v=0}
 const m0=mid;mid+=(T-mid)*(1-Math.exp(-dt*7));if(Math.abs(T-mid)<.002)mid=T;if(m0!==mid)act=true;
 if(ru||rv){for(let i=0;i<n;i++){rv+=(-ru*210-rv*8.5)*h;ru+=rv*h}if(Math.abs(ru)<.0004&&Math.abs(rv)<.004)ru=rv=0;act=true}
 const gt=goalA!=null&&g.li>1.2?1:0;if(Math.abs(goal-gt)>.002){goal+=(gt-goal)*(1-Math.exp(-dt*5));act=true}else goal=gt;
 const le=drag&&drag.on?1:0;if(Math.abs(lean-le)>.002){lean+=(le-lean)*(1-Math.exp(-dt*6));act=true}
 return act;
}
let top=0;const ang=kg=>((((kg-top)%10)+10)%10)/10*TAU;

/* ---- Bildfeld: Blatt groß neben oder unter der Überschrift, über den Tafeln ---- */
const BD=.5400/K.dist;/* Durchmesser der Lünette in tan */
function field(g){
 const W=g.W,H=g.H,a=W/H,s0=window.innerWidth>=1024?104:0,dk=g.dock||H*.86,hd=g.head||H*.3;let d,cx,cy;
 if(a>1.15){d=Math.min((dk-88)*.845,(W-s0)*.49,780);cx=s0+(W-s0)*(W>1500?.70:.695);cy=88+d*.51+Math.max(0,(dk-88-d*1.30)*.4);}
 else if(W>600){const r=dk-hd;d=cl(r*.97,300,Math.min(W*.72,680));cx=W*.565;cy=hd+r*.485}
 else{const r=dk-hd;d=cl(r*.93,200,Math.min(W*.80,330));cx=W*.53;cy=hd+r*.49}
 const k=d/BD,b=K.fern,m=.012,kb=Math.max(k,cx/(-b[0]-m),(W-cx)/(b[1]-m),cy/(b[3]-m),(H-cy)/(-b[2]-m));
 return{k,cx,cy,d,zb:k/kb};
}
function kamera(g){
 const T=g.T,e=1-(t=>1-Math.pow(1-cl(t,0,1),3))(g.ent),b=g.calm?0:1,an=ang(x),sc=g.scr;
 const ox=b*(.011*Math.sin(T*.23)+.004*Math.sin(T*.61))+e*-.34+lean*Math.sin(an)*.016,oy=b*.007*Math.sin(T*.17+1)-ru*.24+e*-.10+sc*.16+lean*Math.cos(an)*.012,oz=e*.42+b*.008*Math.sin(T*.13)-sc*.10;
 E=E0.map((v,i)=>v+Q[i]*ox+(i===2?oy:0)+F[i]*oz);fd={...(fs||field(g))};const z=-dot(E,F);fd.a=-dot(E,Q)/z;fd.b=-E[2]/z;return fd;
}
/* Blatt (rechts, oben, heraus) -> Pixel und zurück */
const zuBild=(r,u,h=0)=>{const s=[0,1,2].map(i=>R[i]*r+N[i]*h+(i===2?u:0)-E[i]),z=dot(s,F);return[fd.cx+(dot(s,Q)/z-fd.a)*fd.k,fd.cy-(s[2]/z-fd.b)*fd.k]};
const zuBlatt=(px,py)=>{const a=fd.a+(px-fd.cx)/fd.k,b=fd.b-(py-fd.cy)/fd.k,d=[0,1,2].map(i=>F[i]+Q[i]*a+(i===2?b:0)),t=-dot(E,N)/dot(d,N),y=E.map((v,i)=>v+d[i]*t);return[dot(y,R),y[2]]};

function draw(g){
 const gl=g.gl,m=g.mo,L=m.L,u=P.u,nm=g.mood,fi=kamera(g),W=g.W,H=g.H,sh=g.sharp??1;
 const wF=new Float32Array(12),wH=new Float32Array(12),mF=new Float32Array(4),mH=new Float32Array(4);
 gl.useProgram(P.p);
 L.forEach((l,i)=>{const n=`waage-${m.f}-${l.n}`,a=g.texOf(n),h=g.texOf(n+'h'),k=g.lw[i];g.bindT(i,a.t);g.bindT(4+i,a.s||a.t);g.bindT(8+i,h.t);mF[i]=WAAGE.m[n]||1;mH[i]=WAAGE.m[n+'h']||1;if(a.t)wF.set(l.w.map(v=>v*k),i*3);if(h.t)wH.set(l.b.map(v=>v*k),i*3)});
 for(let i=L.length;i<4;i++){g.bindT(i,null);g.bindT(4+i,null);g.bindT(8+i,null)}
 g.bindT(12,tex);gl.uniform1iv(u.uF,[0,1,2,3]);gl.uniform1iv(u.uG,[4,5,6,7]);gl.uniform1iv(u.uH,[8,9,10,11]);gl.uniform1i(u.uP,12);
 gl.uniform3fv(u.uW,wF);gl.uniform3fv(u.uV,wH);gl.uniform1fv(u.uM,mF);gl.uniform1fv(u.uMh,mH);gl.uniform4fv(u.uSea,g.sea.s);{const h=g.him,k=g.sea.s[3]>0&&g.sea.s[0]?.35:0;gl.uniform4f(u.uHz,...h.z.map((v,i)=>mix(v,h.w[i],k)),g.day?Math.min(1,h.c*1.5+k):0);gl.uniform3f(u.uHh,...h.h);gl.uniform3f(u.uHw,...h.w)}
 const wn=[fi.a-fi.cx/fi.k,fi.a+(W-fi.cx)/fi.k,fi.b-(H-fi.cy)/fi.k,fi.b+fi.cy/fi.k];gl.uniform4f(u.uWin,...wn);gl.uniform4f(u.uS,sh,K.dist/(fi.k*g.px),g.hdr,fi.zb);gl.uniform3f(u.uE,...E);
 gl.uniform4f(u.uN,ang(x),v/10*TAU,mid,top);gl.uniform4f(u.uGo,goalA!=null?ang(goalA):0,goal,smooth(za),ru*.9);
 const dd=new Float32Array(56);dots.forEach((q,i)=>dd.set([((q.k%10)+10)%10,q.a,q.s,0],i*4));gl.uniform4fv(u.uD,dd);gl.uniform1i(u.uDn,dots.length);gl.uniform1fv(u.uA,adv);
 const sl=loc(SUN[nm]||SUN.tag),l1=g.lw[1],l3=L.length>3?g.lw[3]:g.lw[0]*.5,sk=L.length>3?.35+.65*l1:g.lw[0];
 gl.uniform3f(u.uSd,...sl);gl.uniform3f(u.uSky,...m.sk.map(v=>v*sk));gl.uniform3f(u.uGl,...m.gl.map(v=>v*sk));gl.uniform3f(u.uAmb,...m.am.map(v=>v*(L.length>3?.15+.85*Math.max(g.lw[2],l3):g.lw[0])));gl.uniform3f(u.uLi,...m.li.map(v=>v*(L.length>3?l3*3.4:1)));gl.uniform4f(u.uLb,g.calm?7:g.T,m.lb[0],m.lb[1],0);gl.uniform3f(u.uK,L.length>3?.5*l1:l1,l3,.80);
 gl.bindVertexArray(g.quad);gl.drawArrays(gl.TRIANGLES,0,3);
 if(!g.calm&&PM){const w=PM.u,na=L.length>3,c=na?[1,.80,.55]:nm==='tag'?[1,.90,.72]:nm==='morgen'?[1,.78,.52]:[1,.66,.38],s=na?l3*.55:l1*2.6;gl.useProgram(PM.p);gl.uniform4f(w.uWin,...wn);gl.uniform4f(w.uT,g.T,fi.k*g.px,64*g.px,na?1:0);gl.uniform3f(w.uE,...E);const sn=SUN[nm]||SUN.tag;if(w.uSs)gl.uniform3f(w.uSs,...sn);gl.uniform3f(w.uC,...c.map(v=>v*s));gl.uniform1f(w.uHD,g.hdr);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,90);gl.disable(gl.BLEND)}
 place(g);
}

/* ---- Bedienung: unsichtbare Scheibe über dem Blatt, Griff an der Zeigerspitze ----
   Auf dem Blatt darf senkrecht weiter geblättert werden (pan-y), am Griff geht jede Richtung. */
let ov=null,tip=null,tag=null,key='';
const de=n=>n.toFixed(1).replace('.',',');
function grip(g){
 if(!ov){ov=document.createElement('div');ov.className='wz';ov.innerHTML='<div class="wz-tip" role="slider" tabindex="0" aria-label="Gewicht am Zeiger einstellen" aria-valuemin="20" aria-valuemax="300"></div><output class="wz-tag" aria-hidden="true"></output>';tip=ov.firstChild;tag=ov.lastChild;
  ov.addEventListener('pointerdown',down);ov.addEventListener('pointermove',move);ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
  tip.addEventListener('keydown',e=>{const d={ArrowRight:.1,ArrowUp:.1,ArrowLeft:-.1,ArrowDown:-.1,PageUp:1,PageDown:-1}[e.key];if(e.key==='Home'||e.key==='Escape'){e.preventDefault();pick=null;sp.onPick&&sp.onPick(to,true);say(to);gg.wake();return}if(!d)return;e.preventDefault();nimm((pick!=null?pick:to)+d,true);gg.wake()})}
 gg=g;ov.hidden=!!sp.boot||!sp.onPick;if(g.slot&&ov.parentNode!==g.slot)g.slot.append(ov);ov.classList.remove('on');say(to);key='';
}
let gg=null;
const say=kg=>{const t=de(kg);tip.setAttribute('aria-valuenow',kg.toFixed(1));tip.setAttribute('aria-valuetext',t+' Kilogramm');tag.innerHTML=t+'<small>kg</small>'};
function nimm(kg,end){kg=cl(kg,20,300);const r=Math.round(kg*10)/10;pick=end?r:kg;say(r);if(sp.onPick)sp.onPick(r,end)}
const wo=e=>{const b=ov.parentNode.getBoundingClientRect(),q=zuBlatt(e.clientX-b.left,e.clientY-b.top);return{r:Math.hypot(...q)/RE,a:Math.atan2(q[0],q[1])}};
function down(e){if(e.button||!fd||!sp.onPick)return;const p=wo(e);drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),a:p.a,r:p.r,kg:pick!=null?pick:to,acc:0,on:false,tip:e.target===tip}}
function move(e){
 if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.on){if(drag.tip?Math.hypot(dx,dy)<4:Math.abs(dx)<6)return;drag.on=true;try{ov.setPointerCapture(e.pointerId)}catch(_){}ov.classList.add('on');const p=wo(e);drag.a=p.a}
 const p=wo(e);let d=p.a-drag.a;d-=TAU*Math.round(d/TAU);drag.a=p.a;if(p.r<.30)d*=p.r/.30;drag.acc+=d/TAU*10;nimm(drag.kg+drag.acc,false);gg.wake()}
function up(e){
 if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;ov.classList.remove('on');
 if(d.on){nimm(d.kg+d.acc,true);gg.wake();return}
 if(e.type==='pointerup'&&!d.tip&&performance.now()-d.t<450&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8&&d.r>.55&&d.r<1.02){/* antippen: Zeiger schwingt dorthin */
  let t=d.a/TAU*10+top-d.kg;t-=10*Math.round(t/10);nimm(d.kg+t,true);gg.wake()}
}
function place(g){
 if(!ov||ov.hidden||!fd)return;const c=zuBild(0,0),r=RE*fd.k/K.dist*1.02,an=ang(x),t=zuBild(Math.sin(an)*RE*.84,Math.cos(an)*RE*.84,HN),s=zuBild(Math.sin(an)*RE*.40,Math.cos(an)*RE*.40,HN);
 const k=[c[0]-r,c[1]-r,r*2].map(q=>q.toFixed(1)).join();if(k!==key&&(!key||drag||Math.abs(c[0]-pc[0])+Math.abs(c[1]-pc[1])>.8)){key=k;pc=c;ov.style.cssText=`left:${(c[0]-r).toFixed(1)}px;top:${(c[1]-r).toFixed(1)}px;width:${(2*r).toFixed(1)}px;height:${(2*r).toFixed(1)}px`}
 const o=[pc[0]-r,pc[1]-r];tip.style.transform=`translate(${(t[0]-o[0]).toFixed(1)}px,${(t[1]-o[1]).toFixed(1)}px)`;
 tag.style.transform=`translate(${(r*1.0+(s[0]-c[0])*-.62).toFixed(1)}px,${(r*1.0+(s[1]-c[1])*-.62).toFixed(1)}px)`;
}
let pc=[0,0];
const files=m=>mood[m].L.map(l=>`waage-${mood[m].f}-${l.n}h`);
Stage.scene('waage',{mood,files,init,attach,step,draw,replay(g){if(!still()){x-=2.6;v=0}},t:WAAGE.t,m:WAAGE.m});
return{get _(){return{x,v,to,pick,mid,fd,goal}},zuBild,zuBlatt,nimm};
})();
