/* ============ Bühne: Shader ============
   Welt: Einheit = Scheibenradius 225 mm, Hantelachse = x durch die Hallenmitte, Boden der Plattform y=-1, Kamera schaut nach -z.
   Der Raum ist mit einem Pfadverfolger vorgerechnet (Lichtlagen in b/*.webp), Hantel, Schatten, Spiegelung, Staub und Uhr sind live. */
const GLSL=(()=>{
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
`;
/* Helligkeiten liegen logarithmisch in 8 Bit: v = log2(1+24x)/m */
const COM=`
const float PI=3.14159265,TAU=6.2831853;
vec3 dec(vec3 v,float m){return (exp2(v*m)-1.)/24.;}
/* Miniaturen kubisch vergrößern: beim Laden unscharf statt klötzig */
vec3 kub(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),p=u*s-.5,f=fract(p);p=floor(p);vec2 g=1.-f,w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,a=(p-.5+w1/g0)/s,b=(p+1.5+w3/g1)/s;
 return g0.y*(g0.x*textureLod(t,a,0.).rgb+g1.x*textureLod(t,vec2(b.x,a.y),0.).rgb)+g1.y*(g0.x*textureLod(t,vec2(a.x,b.y),0.).rgb+g1.x*textureLod(t,b,0.).rgb);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.55+n2(p*2.03+7.1)*.28+n2(p*4.1+3.3)*.17;}
/* Fenster der Rückwand: fällt gerichtetes Licht (Richtung zur Quelle s) durch eine Öffnung auf p? */
const float WZ=-37.78,WP=16.,WR=5.111,SILL=6.778,SPR=19.222;
float win(vec3 p,vec3 s,float so){float k=(WZ-p.z)/s.z;if(s.z>-.01||k<0.)return 0.;float r=1.;
 for(int i=0;i<2;i++){vec3 q=p+s*(k+float(i)*1.9/max(-s.z,.05));float c=floor(q.x/WP+.5)*WP,dx=abs(q.x-c);if(abs(c)>48.5)return 0.;float w=.10+so*k;
  float top=SPR+sqrt(max(0.,WR*WR-dx*dx));r=min(r,smoothstep(w,-w,dx-WR)*smoothstep(w,-w,q.y-top)*smoothstep(-w,w,q.y-SILL));
  if(i==0){float gx=abs(abs(dx-WR*.5)-0.),gy=abs(fract((q.y-SILL)/2.489+.5)-.5)*2.489;float g=max(smoothstep(.09+w,.09-w,dx),max(smoothstep(.055+w,.055-w,gx),smoothstep(.05+w,.05-w,gy)));r*=1.-g*min(1.,.09/w*1.4);}}
 return r;}
/* weicher Schatten eines Zylinders um die x-Achse (a..b, Radius R) für Lichtrichtung l, Lichtgröße an */
float cyl(vec3 p,vec3 l,float a,float b,float R,float an){float m=dot(l.yz,l.yz),t=-dot(p.yz,l.yz)/max(m,1e-5);if(t<=0.)return 0.;
 vec2 c=p.yz+l.yz*t;float h=length(c),w=an*t+.006,s=smoothstep(-w,w,R-h);if(s<=0.)return 0.;
 float dt=sqrt(max(R*R-h*h,0.)/m),x0=p.x+l.x*(t-dt),x1=p.x+l.x*(t+dt),ov=min(max(x0,x1)-a,b-min(x0,x1));return s*smoothstep(-w,w,ov);}
`;
/* ---- Umgebung: vorgefilterte Rundumbilder, je Lichtgruppe gewichtet in einen Atlas gemischt ---- */
const VQ=HEAD+`out vec2 vQ;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vQ=p*2.-1.;gl_Position=vec4(vQ,0.,1.);}`;
const MIXF=HEAD+COM+`in vec2 vQ;out vec4 o;uniform sampler2D uL[5];uniform vec3 uW[5];uniform float uM[5];
void main(){vec2 u=vQ*.5+.5;vec3 c=vec3(0);c+=dec(texture(uL[0],u).rgb,uM[0])*uW[0];c+=dec(texture(uL[1],u).rgb,uM[1])*uW[1];c+=dec(texture(uL[2],u).rgb,uM[2])*uW[2];c+=dec(texture(uL[3],u).rgb,uM[3])*uW[3];c+=dec(texture(uL[4],u).rgb,uM[4])*uW[4];o=vec4(c,1.);}`;
/* Umgebung, Kugelfunktionen, Glanz: brauchen uEnv und uSH */
const ENVF=`vec3 envL(vec3 d,int i){vec4 r=i==0?vec4(2,2,256,128):i==1?vec4(2,134,128,64):i==2?vec4(134,134,64,32):i==3?vec4(202,134,32,16):vec4(238,134,16,8);
 vec2 u=vec2(atan(d.x,-d.z)/TAU+.5,acos(clamp(d.y,-1.,1.))/PI);return texture(uEnv,(r.xy+u*r.zw)/vec2(260,264)).rgb;}
vec3 env(vec3 d,float ro){float l=ro<.22?(ro-.10)/.12:ro<.38?1.+(ro-.22)/.16:ro<.56?2.+(ro-.38)/.18:3.+(ro-.56)/.24;l=clamp(l,0.,3.999);int a=int(l);return mix(envL(d,a),envL(d,a+1),fract(l));}
vec3 sh(vec3 n){return max(uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y),0.);}
vec3 brdf(vec3 F0,float ro,float nv){vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*a+r.zw;return F0*ab.x+ab.y;}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(PI*d*d);}
vec4 outc(vec3 c,float a){return vec4(sqrt(c/(1.+c))*a,a);}
`;
/* ---- Drehkörper ---- */
const VS=HEAD+`
layout(location=0) in vec4 aP;layout(location=1) in vec3 aN;
uniform mat4 uVP,uM;uniform vec4 uI;/* halbe Dicke, Radius, Drehung, Spiegelung */
out vec3 vW,vN;out vec4 vL;flat out float vM;
void main(){float a=aP.w,c=cos(a),s=sin(a),r=aP.z*uI.y,x=aP.x*uI.x+aP.y;
 float a2=a+uI.z,c2=cos(a2),s2=sin(a2);
 vec4 w=uM*vec4(x,r*c2,r*s2,1.);vW=w.xyz;
 vN=mat3(uM)*vec3(aN.x,aN.y*c2,aN.y*s2);
 vL=vec4(x,aP.z*c,aP.z*s,aP.x);vM=aN.z;
 vec4 q=w;if(uI.w<0.)q.y=-2.-q.y;
 gl_Position=uVP*q;}`;
const FS=(HEAD+COM+`
in vec3 vW,vN;in vec4 vL;flat in float vM;out vec4 o;
uniform vec3 uEye,uCol,uInk;uniform vec4 uK;/* Schriftebene, Geist, Lücke links, rechts */
uniform vec2 uN;/* Radius der Nachbarn */uniform vec4 uF;/* Spiegelbild, Glühen, Deckkraft, Nabe */
uniform vec4 uSh;/* Hülse/Schaft vor der Fläche: x0,x1,Radius, - */
uniform sampler2DArray uLab;uniform sampler2D uEnv;uniform vec3 uSH[9];
uniform vec4 uKP[3];uniform vec3 uKC[3];uniform vec4 uKS[3];/* Lichter: Ort/Richtung + Art (0 Richtung mit Fenster, 1 Lampe), Farbe, Größe */
uniform float uHD;
`+ENVF+`void main(){
 vec3 N=normalize(vN),G=N;bool mir=uF.x>0.;vec3 E=uEye;if(mir)E.y=-2.-E.y;
 vec3 V=normalize(E-vW);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
 float r=length(vL.yz),mm=r*225.;int m=int(vM+.5);vec2 rad=vL.yz/max(r,1e-4);float face=smoothstep(.8,.97,abs(G.x));
 vec2 uv=vec2(.5-.5*vL.z*sign(G.x),.5-.5*vL.y);bool lab=uK.x>=0.&&m==0;
 float ink=lab?texture(uLab,vec3(uv,uK.x)).r*face:0.;
 float NV=max(dot(N,V),.001);
 if(uK.y>.5){/* freier Platz: Ring aus klarem Acryl, die Kante trägt das Licht */
  if(m!=0||r<.84)discard;
  float fw=fwidth(r),ln=smoothstep(.0065+fw*1.3,.0015,abs(r-.985))*face,in_=pow(smoothstep(.84,1.,r),2.)*face,ed=1.-face;
  float F=.04+.96*pow(1.-NV,5.);vec3 rf=env(reflect(-V,N),.10),am=max(sh(vec3(0,1,0)),sh(vec3(.3,.2,.92)));
  float al=clamp(ln*.95+in_*.22+ed*(.12+.5*F)+F*.35*face*in_,0.,1.);
  vec3 c=am*(ln*2.3+in_*.40+ed*.26)+rf*F*(ed+in_*.6);c=mix(c,vec3(.012,.011,.010)*al+rf*F*(ed+in_)*.8,uFx.x*(1.-.55*ed));
  if(mir)al*=.5,c*=.5;o=outc(c/max(al,.02),al*uF.z);return;}
 vec3 alb=uCol,F0=vec3(.045);float ro=.42,metal=0.,ani=0.,ao=1.;
 if(m==0){
  if(lab&&face>.5&&!mir){/* Schrift erhaben: Kante kippt die Normale */
   vec2 e=vec2(1.6/1024.,0.);float a=texture(uLab,vec3(uv+e.xy,uK.x)).r-texture(uLab,vec3(uv-e.xy,uK.x)).r,b=texture(uLab,vec3(uv+e.yx,uK.x)).r-texture(uLab,vec3(uv-e.yx,uK.x)).r;
   vec3 Ty=vec3(0,cos(uI_),sin(uI_)),Tz=vec3(0,-sin(uI_),cos(uI_));N=normalize(N+(Tz*a*sign(G.x)+Ty*b)*.38);}
  float g=n2(vL.yz*46.+vL.x*17.),g2=n2(vL.yz*170.+vL.x*90.);
  alb=mix(alb,uInk,ink);ro=mix(.40+.10*g+.05*g2,.46,ink);
  /* Magnesia, Kratzer und Abplatzer aus dem Abriebbild, je Scheibe anders gedreht */
  if(uWear>0.){float rt=uK.x*2.399+1.3,an=abs(atan(vL.z,vL.y))/PI;vec2 q=mat2(cos(rt),sin(rt),-sin(rt),cos(rt))*vL.yz*.985*.5+.5;
   vec2 sc=mix(texture(uScf,vec2(an*1.15+uK.x*.17,vL.x*1.3+.30+uK.x*.21)).rg*vec2(.8,.5),texture(uScf,q).rg,face)*uWear;
   float ck=sc.r*(.95+.5*(g2-.5))*(1.-.35*ink);alb=mix(alb,vec3(.60,.585,.56),clamp(ck*.80,0.,.8));alb=mix(alb,alb*1.45+vec3(.045),sc.g*.62);ro=clamp(ro+ck*.34+sc.g*.12,0.,.9);
   N=normalize(N+vec3(0.,dFdx(sc.g),dFdy(sc.g))*.05);}
  N=normalize(N+vec3(g2-.5,n2(vL.zy*170.+5.)-.5,n2(vL.yz*150.+9.)-.5)*.045);
  ao*=1.-.42*exp(-abs(mm-153.)*.14)*step(mm,154.)*face;
 }else if(m==1){metal=1.;F0=vec3(.62,.61,.59);ro=.24;ani=face;
  float a=atan(rad.y,rad.x),k=1.25663706;a=mod(a+k*.5,k)-k*.5;vec2 q=mm*vec2(cos(a),sin(a))-vec2(63.,0.);float bd=length(q);
  if(uF.w>.5&&face>.5&&bd<11.){float dome=smoothstep(8.2,7.2,bd);ao*=mix(1.-.8*smoothstep(11.,8.4,bd),1.,dome);
   float an=atan(rad.y,rad.x)-a;vec2 qq=mat2(cos(an),sin(an),-sin(an),cos(an))*q;N=normalize(N+vec3(0,qq/8.)*.55*dome);ro=.16;ani*=1.-dome;F0*=.92;
   float hx=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y));ao*=mix(.25,1.,smoothstep(2.7,3.5,hx));}
  ao*=1.-.7*exp(-max(mm-25.,0.)*.11)*face;ao*=1.-.5*exp(-abs(mm-87.)*.22)*step(mm,88.)*face*uF.w;
 }else if(m==2){metal=1.;F0=mix(vec3(.77,.76,.74),vec3(1.,.69,.27),uFx.y);ro=.11+.05*n2(vec2(vL.x*9.,atan(vL.z,vL.y)*2.));
 }else if(m==3){metal=1.;F0=vec3(.56,.55,.53);ro=.30;
  float x=vW.x*225.,an=atan(rad.y,rad.x)*14.,fw=fwidth(x)*.9,a=abs(fract((x+an)*.55)-.5),b=abs(fract((x-an)*.55)-.5),kk=smoothstep(1.6,.35,fw);
  ao*=mix(.74,mix(.40,1.10,smoothstep(.30,.5,1.-max(a,b))),kk);N=normalize(N+vec3((a-b)*.9*kk,0,0));
 }else{alb=vec3(.016,.017,.019);ro=.46;}
 float gL=exp(-max(uK.z,0.)*9.)*smoothstep(uN.x+.10,uN.x-.03,r),gR=exp(-max(uK.w,0.)*9.)*smoothstep(uN.y+.10,uN.y-.03,r);
 ao*=1.-.94*smoothstep(.02,.75,max(G.x*gR,-G.x*gL));
 vec3 R=reflect(-V,N),spec;
 if(ani>.01){vec3 T=vec3(0.,normalize(vW.yz+1e-4));spec=vec3(0);float W=0.;for(int i=-3;i<=3;i++){float t=float(i)/3.,w=exp(-t*t*1.4);spec+=w*env(reflect(-V,normalize(N+T*t*.55)),.20);W+=w;}spec/=W;spec*=.86+.28*n2(vec2(mm*2.1,1.));}
 else spec=env(R,ro);
 vec3 F=brdf(F0,ro,NV),di=sh(N),sp=spec*F;
 float gr=smoothstep(-1.02,-.35,vW.y);di*=mix(.50,1.,gr);sp*=mix(.55,1.,smoothstep(-1.1,-.6,vW.y+R.y*.4));
 for(int i=0;i<3;i++){if(dot(uKC[i],vec3(1))<=0.)continue;vec3 L;float at=1.;
  if(uKP[i].w<.5){L=uKP[i].xyz;at=win(vW,L,.010);}else{vec3 q=uKP[i].xyz-vW;float d2=dot(q,q);L=q/sqrt(d2);at=uKS[i].y/d2*smoothstep(uKS[i].z-.18,uKS[i].z+.18,L.y);}
  float nl=dot(N,L);if(nl<=0.||at<=.0001)continue;
  at*=1.-cyl(vW+G*.012,L,uSh.x,uSh.y,uSh.z,uKS[i].x);
  di+=uKC[i]*at*nl;
  if(uKP[i].w<.5){vec3 H=normalize(L+V);float a=max(ro*ro,.02);float D=min(ggx(max(dot(N,H),0.),a),60.);sp+=uKC[i]*at*nl*D*.25*PI*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.)*(m==0?.30:1.))/max(NV*.7+.3,.1);}}
 vec3 c=alb*di*(1.-metal)*ao+sp*mix(ao,1.,.12);if(m==0){float hl=max(c.r,max(c.g,c.b)),lu=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(lu),c,1.+.34*smoothstep(.20,.9,hl)*(1.-ink)),0.);}c+=uCol*uF.y*(.35+.65*pow(1.-NV,2.));if(m==2&&uFx.w>.001){float an=atan(rad.y,rad.x)/6.2832+.5,d=abs(fract(an-uFx.z+.5)-.5);c+=vec3(3.2,2.15,.85)*uFx.w*exp(-d*d*220.)*mix(ao,1.,.5);}
 o=outc(min(c,vec3(24.)),uF.z);}`).replace('uniform float uHD;','uniform float uHD,uSpin,uWear;uniform sampler2D uScf;uniform vec4 uFx;uniform vec3 uFc;').replace(/uI_/g,'uSpin');
/* ---- Feuerwerk (31.12. und 1.1., nachts): bis zu fünf Bomben, gesteigt, zerlegt und verglüht aus einer Formel. uFp: Mitte, Radius, Alter; uFq: Farbe, Zufall ---- */
const FEUER=`uniform vec4 uFp[5],uFq[5];uniform int uFn;
vec3 feuer(vec2 p,float px,float T0){vec3 s=vec3(0);for(int i=0;i<5;i++){if(i>=uFn)break;vec4 a=uFp[i],b=uFq[i];float T=a.w;vec2 q=p-a.xy;if(abs(q.x)>a.z*1.5||q.y>a.z*1.5||q.y<-a.z*2.6)continue;
 if(T<0.){float k=T/.9,h=a.y-a.z*2.2*k*k;vec2 d=vec2(p.x-a.x-a.z*.05*k*sin(b.w*40.)-a.z*.006*sin(p.y*300.+b.w*9.),p.y-h);s+=vec3(1.,.72,.38)*.55*exp(-abs(d.x)/max(px*.55,a.z*.006))*pow(smoothstep(-a.z*.62*(-k+.15),0.,d.y),2.)*smoothstep(px*1.5,0.,d.y)*(.7+.6*h21(vec2(floor(p.y/px*.4),floor(T0*24.))));continue;}
 float e=1.-exp(-T*2.7),f=exp(-T*1.05)*smoothstep(2.7,1.9,T),g=T*T*a.z*.17;q.y+=g;float an=atan(q.y,q.x)/6.2831853,w=max(px*.95,a.z*.013),gold=step(.72,fract(b.w*7.7));
 for(int j=0;j<4;j++){float fj=float(j),K=17.+fj*7.,o=fract(b.w*3.1+fj*.37),n=floor((an-o)*K+.5),r=h21(vec2(mod(n+K*2.,K)+fj*31.,b.w*57.)),t=((n+(r-.5)*.55)/K+o)*6.2831853,ro=sqrt(mix(.06+.10*fj,.40+.20*fj,r));vec2 d=vec2(cos(t),sin(t)),v=d*a.z*ro*e;
  vec2 v0=v*(1.-mix(.16,.55,gold)*exp(-T*.8)-.04);v0.y+=g*.35*gold;vec2 z=v-v0;float m=clamp(dot(q-v0,z)/max(dot(z,z),1e-9),0.,1.),l=length(q-v0-z*m);
  float fu=T>1.1?.35+.95*step(.45,h21(vec2(n,fj)+floor(T0*18.))):1.;s+=mix(b.rgb,vec3(1.,.93,.80),exp(-T*5.)*.9)*exp(-l*l/(w*w))*(.12+.88*m*m)*f*fu;}
 s+=b.rgb*exp(-T*7.)*exp(-dot(q,q)/(a.z*a.z*.12))*1.6;}return s;}
`;
/* ---- Raum: Lichtlagen auf Boden und Wände zurückprojiziert (stimmt auch bei bewegter Kamera), dazu Schatten, Spiegelung, Luft, Uhr ---- */
const ROOM=HEAD+COM+FEUER+`
in vec2 vQ;out vec4 o;
uniform vec3 uEye,uFw,uRt,uUp,uE0,uF0,uR0;uniform vec4 uWin,uBox;/* Bildausschnitt und Ausschnitt der Lagen in tan-Einheiten: links, rechts, unten, oben */uniform float uFk;uniform float uPl;/* 1: Plattform läuft nach vorn weiter */
uniform sampler2D uL[5],uS[5];uniform float uShp;/* 0 = Miniatur, 1 = volles Bild */uniform vec3 uW[5];uniform float uM[5];uniform sampler2D uAir,uObj,uRef;uniform mat3 uAirC;/* Farbe je Luftkanal */
uniform vec4 uBlk[2];uniform vec3 uBar;/* Stange: halbe Länge, Radius, Stärke */
uniform vec4 uKP[3];uniform vec4 uKS[3];uniform ivec3 uKL;/* Lage zu jedem Licht */uniform vec3 uKw;/* Anteil des Lichts an seiner Lage */
uniform float uTime,uHD,uBack,uGloss;uniform sampler2D uTyp;uniform vec4 uTy;uniform float uTyB;/* Schrift: Farbe × Licht, Deckkraft, Grundlinie */uniform vec3 uClk;/* Stunden-, Minuten-, Sekundenwinkel */uniform vec4 uCoc;/* Unschärfe links, rechts (px), Texelgröße */
uniform vec4 uMir;/* Koerperpuffer: Ursprung (px), 1/Groesse */uniform vec4 uMi2;/* Spiegelpuffer: Ursprung (px), Massstab/Groesse */
uniform sampler2D uOut;uniform vec4 uSea,uFl;uniform vec2 uFs;/* Außenwelt: Maske (Himmel, Bäume); Winter, Herbst, Frühling, Dichte; Farbe und Sinkgeschwindigkeit des Treibens; Größe, Wind */
uniform vec4 uSkA,uSkB,uSkC,uSkS;uniform float uPh;/* Himmel: Zenit + Stärke, Horizont + Licht des Gestirns, Wolken + Menge, Ort (Richtung) + Schein + Radius (positiv Mond, negativ Sonne) */
/* Himmel hinter den Fenstern, unendlich fern: Verlauf, ziehende Wolken, abends die Sonne, nachts Mond und Sterne */
vec3 himmel(vec3 d,float fw){
 vec2 q=d.xy/max(-d.z,.2);float y=clamp((q.y-.10)*2.5,0.,1.);
 vec3 M=normalize(vec3(uSkS.xy,-1.)),D=normalize(d),X=normalize(vec3(-M.z,0.,M.x)),Y=cross(X,M),e=D-M;vec2 m=vec2(dot(e,X),dot(e,Y));float l=length(m),R=max(abs(uSkS.w),1e-4),r=l/R,di=smoothstep(R*1.13+fw,R*.87-fw,l)*step(1e-3,abs(uSkS.w));
 vec3 h=mix(uSkB.rgb,uSkA.rgb,pow(y,.70));h+=uSkB.rgb*uSkS.z*(exp(-l*l*14.)+.8*exp(-l*l*90.));
 vec2 w=q*vec2(3.1,8.4);float f1=fbm(w+vec2(uTime*.012,0.)),f2=fbm(w*2.6+vec2(uTime*.023,4.)+f1*1.7),f=f1*.66+f2*.34,cv=smoothstep(.86-uSkC.w*.62,1.14-uSkC.w*.62,f+.16*(1.-y));
 if(uSkS.w>0.){
  vec2 a=q*64.,ci=floor(a),b=fract(a)-.5;float s=h21(ci);if(s>.78){vec2 o=vec2(h21(ci+7.7),h21(ci+3.1))*.7-.35;h+=vec3(.75,.88,1.2)*uSkB.w*.55*smoothstep(fw*64.*1.5,0.,length(b-o))*(s-.76)*3.*(.75+.25*sin(uTime*(1.+s*2.)+s*90.))*(1.-di);}
  /* echte Mondphase: Schattengrenze aus dem Alter des Mondes, dunkle Seite im Erdschein */
  vec2 n=m/R,u=mat2(.80,.60,-.60,.80)*n;u+=(vec2(n2(u*1.9+1.7),n2(u*1.9+8.3))-.5)*.9;float mr=smoothstep(.36,.68,n2(u*1.15+vec2(3.9,1.3))*.66+n2(u*2.7+1.2)*.34),wx=uPh<.5?1.:-1.,li=smoothstep(-.16,.16,n.x*wx-cos(uPh*TAU)*sqrt(max(0.,1.-n.y*n.y)));
  h=mix(h,vec3(1.,.95,.83)*uSkB.w*(1.28-.58*mr)*(1.-.28*r*r),di*li);h+=vec3(.55,.62,.75)*uSkB.w*.022*di*(1.-li);h+=vec3(.42,.55,.85)*uSkB.w*(.35+.65*sin(uPh*PI))*(.20*exp(-max(r-1.,0.)*.85)+.055*exp(-max(r-1.,0.)*.20))*(1.-di);
  return mix(h,uSkC.rgb*(.55+.9*f2)+vec3(.46,.55,.75)*uSkB.w*.20*exp(-r*.30),cv*.84);}
 h=mix(h,uSkC.rgb*mix(.62,1.12,smoothstep(.25,.70,f2))+uSkB.rgb*uSkS.z*.55*exp(-l*l*30.),cv*.88);
 return h+uSkB.rgb*uSkB.w*di*(1.-.55*cv);}
/* Schnee, Laub oder Blüten vor den Fenstern: drei Ebenen im Raum der Hallenwand */
float treib(vec2 q){float a=0.;for(int i=0;i<3;i++){float f=float(i),s=mix(.42,1.55,f*.5)/uFs.x;vec2 g=q*s+vec2(f*7.3+uTime*uFs.y*(1.-.22*f)*s+sin(uTime*.23+f*2.1)*.45,uTime*uFl.w*(1.-.20*f)*s),c=floor(g),e=fract(g)-.5;
 float h=h21(c+f*31.7),k=h21(c*1.37+f*11.3+4.1);if(h>uSea.w)continue;vec2 o=vec2(k-.5,fract(k*17.31)-.5)*.62+vec2(sin(uTime*(.9+k)+h*40.),cos(uTime*(.7+k)+k*30.)*.5)*.09;float r=.085+.10*fract(h*37.7);a+=smoothstep(r,r*.08,length(e-o))*mix(.95,.42,f*.5)*(.35+.65*fract(k*51.7));}return min(a,1.);}
float shad(vec3 p,vec3 l,float an){float s=0.;for(int i=0;i<2;i++)if(uBlk[i].w>0.)s=max(s,cyl(p,l,uBlk[i].x,uBlk[i].y,uBlk[i].z,an)*uBlk[i].w);return max(s,cyl(p,l,-uBar.x,uBar.x,uBar.y,an)*uBar.z);}
float amb(vec3 p){float s=0.;for(int i=0;i<2;i++){vec4 b=uBlk[i];if(b.w<=0.)continue;float z=abs(p.z)/b.z,k=(atan((b.y-p.x)/(abs(p.z)+.05))+atan((p.x-b.x)/(abs(p.z)+.05)))/PI;s+=max(k,0.)/(1.+z*z*1.3)*b.w;}return clamp(s,0.,1.);}
vec4 un(vec4 t){if(t.a<=0.)return vec4(0);vec3 c=min(t.rgb/t.a,vec3(.99));c*=c;return vec4(c/(1.-c)*t.a,t.a);}
void main(){
 vec2 tn=mix(uWin.xz,uWin.yw,vQ*.5+.5);vec3 d=uFw+uRt*tn.x+uUp*tn.y;float fq=max(length(fwidth(d.xy/max(-d.z,.2))),1e-5);
 /* Treffer: Plattform, Hallenboden, linke Wand, Rückwand, Dach */
 float t=1e5;int k=3;
 if(d.y<0.){t=(-1.-uEye.y)/d.y;vec3 q=uEye+d*t;k=0;if(abs(q.x)>6.98||q.z<-6.22||q.z>6.22+uPl*90.){t=(-1.311-uEye.y)/d.y;k=1;}}
 float tw=d.z<0.?(WZ-uEye.z)/d.z:1e5;if(tw<t){t=tw;k=2;}tw=d.x<0.?(-62.2-uEye.x)/d.x:1e5;if(tw<t){t=tw;k=3;}
 if(d.y>0.){tw=(30.1+(uEye.z+37.8)*.2514-uEye.y)/(d.y-d.z*.2514);if(tw>0.&&tw<t){t=tw;k=4;}}
 vec3 p=uEye+d*t,q=p-uE0;if(uPl>.5&&k==0&&p.z>6.)q.z=12.-p.z-uE0.z;float w=max(dot(q,uF0),.01);vec2 uv=(vec2(dot(q,uR0),q.y)/w-uBox.xz)/(uBox.yw-uBox.xz);
 float ov=max(max(-uv.x,uv.x-1.),max(-uv.y*.32,uv.y-1.));uv=abs(uv);uv=clamp(1.-abs(1.-uv),.002,.998);uv.y=1.-uv.y;
 vec3 s=vec3(1),S[5];for(int i=0;i<5;i++)S[i]=vec3(1);
 vec2 sc=(gl_FragCoord.xy-uMir.xy)*uMir.zw,s2=(gl_FragCoord.xy-uMi2.xy)*uMi2.zw;
 if(k<=1){float a=amb(p);for(int i=0;i<5;i++)S[i]*=1.-a*.82;
  for(int i=0;i<3;i++){if(uKw[i]<=0.)continue;vec3 L=uKP[i].w<.5?uKP[i].xyz:normalize(uKP[i].xyz-p);float h=1.-uKw[i]*shad(p,L,uKS[i].x);
   if(uKL[i]==0)S[0]*=h;else if(uKL[i]==1)S[1]*=h;else if(uKL[i]==2)S[2]*=h;else if(uKL[i]==3)S[3]*=h;else S[4]*=h;}}
 vec3 c=vec3(0);
 if(uShp>0.){
#define LY(i) if(uW[i].x>0.)c+=dec(textureLod(uL[i],uv,0.).rgb,uM[i])*uW[i]*S[i];
 LY(0)LY(1)LY(2)LY(3)LY(4)}
 if(uShp<1.){vec3 e=vec3(0);
#define LS(i) if(uW[i].x>0.)e+=dec(kub(uS[i],uv),uM[i])*uW[i]*S[i];
 LS(0)LS(1)LS(2)LS(3)LS(4)c=mix(e,c,uShp);}
 if(k>=2&&ov<=0.&&uSkA.w>0.){vec2 m=texture(uOut,uv).rg;float s=m.x*m.x;vec3 gl=vec3(0);
  if(k==2&&uSkS.w<=0.){/* Sprossen, Seile, Ringe: dünn vor hellem Himmel, also dunkel */
   float cx=floor(p.x/WP+.5)*WP,dx=abs(p.x-cx);if(dx<WR&&p.y>SILL&&p.y<SPR+WR){vec2 a=vec2(.42)/w/(uBox.yw-uBox.xz);vec4 n=vec4(texture(uOut,uv+vec2(a.x,0.)).r,texture(uOut,uv-vec2(a.x,0.)).r,texture(uOut,uv+vec2(0.,a.y)).r,texture(uOut,uv-vec2(0.,a.y)).r);
    c*=mix(1.,.30,smoothstep(.45,.95,max(max(n.x,n.y),max(n.z,n.w)))*(1.-min(1.,m.x+m.y)));}}
  if(uSkS.w<0.){vec3 e=normalize(d)-normalize(vec3(uSkS.xy,-1.));float l=dot(e,e);gl=uSkB.rgb*uSkB.w*(.085*exp(-l*900.)+.030*exp(-l*150.)+.012*exp(-sqrt(l)*7.));}
  if(s>.003){vec3 h=himmel(d,fq);if(uFn>0)h+=feuer(d.xy/max(-d.z,.2),fq,uTime)*uFk;c=min(c,mix(vec3(30.),h*1.06,smoothstep(.0,.22,s)*uSkA.w));c=mix(c,h,s*uSkA.w);}c+=gl;}
 if(k>=2&&ov<=0.&&dot(uSea,vec4(1.))>0.){vec2 m=texture(uOut,uv).rg;m*=m;if(m.x+m.y>.004){vec2 q=p.xy;float l=dot(c,vec3(.3,.55,.15)),n=n2(q*.55+3.7)*.65+n2(q*1.9)*.35;
  /* Laub: verschneit, golden oder in Blüte */
  {float b=dot(uFl.rgb,vec3(.33))*.62;c=mix(c,vec3(.93,.98,1.08)*b*pow(l/b+.02,.42)*mix(.62,1.12,n),m.y*uSea.x);}
  c=mix(c,l*mix(vec3(2.9,1.55,.30),vec3(2.5,.72,.20),smoothstep(.30,.68,n))*1.15,m.y*uSea.y);
  c=mix(c,mix(c*vec3(1.35,1.4,.95),l*vec3(3.0,2.35,2.5),smoothstep(.50,.66,n)*.75),m.y*uSea.z);
  if(uSea.w>0.)c=mix(c,uFl.rgb,treib(q)*(m.x+m.y));}}
 if(k==0){/* Spiegelbild auf lackiertem Holz, kaum auf Gummi */
  float wd=smoothstep(2.80,2.74,abs(p.x)),nv=-d.y/length(d),F=.04+.96*pow(1.-nv,5.);F*=mix(.05,.95,wd);
  float dc=clamp(abs(p.z)*.55,0.,1.)+.10,lo=mix(4.2,.6+dc*3.4,wd);vec4 a=vec4(0);
  if(all(greaterThan(s2,vec2(-.08)))&&all(lessThan(s2,vec2(1.08)))){vec2 e=uMi2.zw*exp2(lo)*.62;for(int i=0;i<4;i++){vec2 j=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);a+=un(textureLod(uRef,s2+j*e*vec2(.55,1.),lo));}a*=.25;}
  c=c*(1.-a.a*F*.92)+a.rgb*F;
  /* Gummigranulat bleibt auch nah scharf */
  if(wd<.5){float fw=max(fwidth(p.x),fwidth(p.z)),vis=smoothstep(.05,.008,fw);if(vis>0.){float g=n2(p.xz*vec2(38.,38.)),g2=n2(p.xz*121.);c*=1.+vis*((g-.5)*.24+(g2-.5)*.30);}}}
 if(k==2){/* Wanduhr mit der echten Zeit */
  vec2 q2=(p.xy-vec2(-24.,14.18))/1.70;float l=length(q2);if(l<1.){float hd=0.;
   for(int i=0;i<2;i++){float a=i==0?uClk.x:uClk.y;vec2 u=vec2(sin(a),cos(a));float y=dot(q2,u),x=abs(dot(q2,vec2(u.y,-u.x))),ln=i==0?.52:.80,wd=i==0?.052:.036;hd=max(hd,smoothstep(wd+.035,wd-.035,x)*smoothstep(-.16,-.10,y)*smoothstep(ln+.03,ln-.03,y));}
   vec2 u=vec2(sin(uClk.z),cos(uClk.z));float y=dot(q2,u),x=abs(dot(q2,vec2(u.y,-u.x))),sh_=smoothstep(.045,.0,x)*smoothstep(-.24,-.2,y)*smoothstep(.80,.74,y);
   c*=1.-hd*.93;c=mix(c,c*vec3(1.1,.09,.07),sh_*.85*(1.-hd));c*=1.-.9*smoothstep(.09,.05,l);}}
 /* Luft: Lichtschächte mit ziehendem Dunst */
 vec3 ai=texture(uAir,uv).rgb;ai*=ai;float f1=fbm(tn*vec2(2.6,3.2)+vec2(uTime*.021,-uTime*.013)),f2=fbm(tn*vec2(6.1,7.3)+vec2(-uTime*.027,uTime*.018)+f1);
 c+=uAirC*ai*(.50+.70*f1+.40*f2);
 c*=1.-.85*smoothstep(0.,.16,ov);
 /* Schrift hinter der Hantel, spiegelt sich im Holz */
 if(uTy.w>0.){vec2 tu=vQ*.5+.5;float ta=texture(uTyp,vec2(tu.x,1.-tu.y)).r*uTy.w;if(k==0&&uTyB>0.&&tu.y<uTyB){float dd=(uTyB-tu.y);ta=0.;c+=uTy.rgb*textureLod(uTyp,vec2(tu.x,1.-(uTyB+dd*1.15)),2.+dd*22.).r*uTy.w*.34*exp(-dd*7.)*smoothstep(2.80,2.74,abs(p.x));}c=mix(c,uTy.rgb*(.94+.10*n2(gl_FragCoord.xy*.35)),ta);}
 /* Körper mit Tiefenunschärfe zum fernen Ende hin */
 float cr=mix(uCoc.x,uCoc.y,clamp(vQ.x*.5+.5,0.,1.));cr=max(cr,0.);vec4 b;
 if(any(lessThan(sc,vec2(-.03)))||any(greaterThan(sc,vec2(1.03))))b=vec4(0);else if(cr<.6)b=un(texture(uObj,sc));else{b=vec4(0);float ja=h21(gl_FragCoord.xy)*TAU;for(int i=0;i<14;i++){float a=float(i)*2.39996+ja,rr=sqrt((float(i)+.5)/14.)*cr;b+=un(texture(uObj,sc+vec2(cos(a),sin(a))*rr*uCoc.zw));}b/=14.;}
 c=c*(1.-b.a)+b.rgb;
 if(uHD<.5)c=c/(1.+c);o=vec4(c,1.);}`;
/* ---- Staub im Licht und Magnesiawolken ---- */
const VP=HEAD+COM+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aA;uniform mat4 uVP;uniform vec3 uEye;uniform vec4 uKP[3];uniform vec4 uKS[3];uniform vec3 uKC[3];uniform vec3 uSky;uniform vec4 uSc;/* px je Einheit, Schärfeebene, Unschärfe, Maximalgröße */
out vec4 vC;out vec2 vS;
void main(){vec3 p=aP.xyz;gl_Position=uVP*vec4(p,1.);float w=gl_Position.w,co=abs(1./w-1./uSc.y)*uSc.z,s=aP.w*uSc.x/w,z=min(s+co,uSc.w);
 vec3 l=uSky;for(int i=0;i<3;i++){if(dot(uKC[i],vec3(1))<=0.)continue;if(uKP[i].w<.5)l+=uKC[i]*win(p,uKP[i].xyz,.012)*.5;else{vec3 q=uKP[i].xyz-p;float d2=dot(q,q);l+=uKC[i]*uKS[i].y/d2*smoothstep(uKS[i].z-.18,uKS[i].z+.18,q.y/sqrt(d2))*.5;}}
 gl_PointSize=max(z,1.);vC=vec4(l,aA.x*min(1.,(s*s+1.)/(z*z)));vS=vec2(aA.y,clamp(co/max(z,1.),0.,1.));}`;
const FP=HEAD+COM+`in vec4 vC;in vec2 vS;out vec4 o;uniform float uHD,uMode;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a;if(uMode<.5){a=mix(exp(-r*r*3.5),smoothstep(1.,.86,r)*(.7+.3*r),vS.y);a*=smoothstep(1.,.94,r);}
 else{float n=fbm(q*1.7+vS.x*9.)*1.3;a=smoothstep(1.,.0,r)*smoothstep(.15,.85,n+.25*(1.-r));}
 if(uMode>1.5){vec3 g=mix(vec3(9.,5.2,1.5),vec3(14.,12.,8.),exp(-r*r*14.))*vC.a*exp(-r*r*4.5)*smoothstep(1.,.8,r);if(uHD<.5)g=g/(1.+g);o=vec4(g,0.);return;}a*=vC.a;vec3 c=vC.rgb;if(uMode<.5){c*=a;if(uHD<.5)c=c/(1.+c);o=vec4(c*.55,0.);}else{if(uHD<.5)c=c/(1.+c);o=vec4(c*a,a);}}`;
/* ---- Nachbearbeitung: Lichthof, Filmkurve, Korn ---- */
const DOWN=HEAD+`in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec4 uP;/* Texel, Schwelle, HDR */
vec3 g(vec2 u){vec3 c=textureLod(uT,u,0.).rgb;/* Stufe 0: die kleineren stammen noch vom vorigen Bild */if(uP.w<.5)c=c/max(1.-c,.02);return c;}
void main(){vec2 u=vQ*.5+.5,e=uP.xy;vec3 c=g(u)*4.+g(u+e*vec2(1,1))+g(u+e*vec2(-1,1))+g(u+e*vec2(1,-1))+g(u+e*vec2(-1,-1));c/=8.;if(uP.z>0.){float l=max(c.r,max(c.g,c.b));float k=clamp(l-uP.z*.55,0.,uP.z*.9);k=k*k/(uP.z*1.8);c*=max(k,l-uP.z)/max(l,1e-4);c=min(c,vec3(22.));}o=vec4(uP.w<.5?c/(1.+c):c,1.);}`;
const UPS=HEAD+`in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform vec4 uP;
void main(){vec2 u=vQ*.5+.5,e=uP.xy;vec3 c=(texture(uT,u+e*vec2(-1,0)*2.).rgb+texture(uT,u+e*vec2(1,0)*2.).rgb+texture(uT,u+e*vec2(0,1)*2.).rgb+texture(uT,u+e*vec2(0,-1)*2.).rgb+2.*(texture(uT,u+e).rgb+texture(uT,u-e).rgb+texture(uT,u+e*vec2(-1,1)).rgb+texture(uT,u+e*vec2(1,-1)).rgb))/12.;o=vec4(c*uP.z,1.);}`;
const POST=HEAD+COM+`
#define TAU_ 6.2831853
in vec2 vQ;out vec4 o;uniform sampler2D uT,uB;uniform vec4 uG;/* Belichtung, Lichthof, Randabdunklung, Korn */uniform vec3 uBg,uLift;uniform vec4 uFade;/* unten: Breite, Staerke; oben: Schleier, Hoehe */uniform float uHD,uTime,uSat,uPx;uniform float uHl;/* Glanz: 0 = Lichter weich auslaufen lassen, 1 = hart */uniform vec2 uRes;
uniform sampler2D uPv;uniform float uPm;uniform vec4 uCalm;uniform float uCut;/* Farbe des Blatts, Anteil 0..1 *//* voriges Bild, Fortschritt 0..1 */uniform vec4 uGR[8],uGP[8];uniform int uGN;uniform vec4 uTint,uScr,uSn;uniform vec2 uScK;uniform vec3 uKey;/* Glastafeln: Rechteck (px, unten links/oben rechts); Radius, Deckkraft, Toenung */
vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 grade(vec3 c,vec2 v){c*=uG.x;{float x=max(c.r,max(c.g,c.b));if(x>.9)c=mix(c*mix((.9+1.25*(1.-exp((.9-x)*.42)))/x,1.,uHl),vec3(x),.92*smoothstep(4.5,11.,x));}c*=1.-uG.z*smoothstep(.35,1.65,dot(v,v));float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSat),0.);c=tm(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.10);return c+uLift*(1.-c);}
vec3 hd(vec3 c){return uHD<.5?c/max(1.-c,.02):c;}
vec3 soft(vec2 u,float lo){vec2 e=exp2(lo)/uRes;vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*2.39996+.4,r=sqrt((float(i)+.5)/8.)*1.9;c+=hd(textureLod(uT,u+vec2(cos(a),sin(a))*r*e,lo).rgb);}return c/8.;}
vec3 bokeh(vec2 u,float R){float a=TAU_*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),lo=max(log2(R*.42),0.);vec3 c=vec3(0);for(int i=0;i<16;i++){float t=a+float(i)*2.39996,r=sqrt((float(i)+.5)/16.)*R;c+=hd(textureLod(uT,clamp(u+vec2(cos(t),sin(t))*r/uRes,.002,.998),lo).rgb);}return c/16.;}
float sdb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){vec2 u=vQ*.5+.5,v=vQ*vec2(.92,.98),f=gl_FragCoord.xy;
 vec3 c=hd(textureLod(uT,u,0.).rgb)+hd(texture(uB,u).rgb)*uG.y;c=grade(c,v);if(uCalm.a>.002){float k=uCalm.a;vec3 b=grade(bokeh(u,mix(1.5,64.,k)*uPx),v*(1.-k));float l=dot(b,vec3(.3,.59,.11));b=mix(vec3(l),b,1.+.35*k);b=mix(b,uCalm.rgb,.34*k);c=mix(c,b,smoothstep(0.,.16,k));}{vec2 h=(uScr.zw-uScr.xy)*.5,q=(f-(uScr.xy+uScr.zw)*.5)/max(h,vec2(1.));float k=exp(-pow(dot(q*q,vec2(.62,.62)),1.35));if(uScK.y<.5){float L=max(c.r,max(c.g,c.b));c*=mix(1.,.34/max(L,.34),min(k*1.5,1.));}c=mix(c,uScK.y>.5?1.-(1.-c)*(1.-uScK.x):c*(1.-uScK.x),k);}if(uSn.x<uSn.z){vec2 h=(uSn.zw-uSn.xy)*.5,q=(f-(uSn.xy+uSn.zw)*.5)/max(h,vec2(1.));float k=exp(-pow(dot(q*q,vec2(.80,.95)),1.4));c=mix(c,uScK.y>.5?1.-(1.-c)*.50:c*.62,k);}
 float g=h21(f*.731+fract(uTime*7.13)*41.)+h21(f*.517+fract(uTime*3.7)*17.)-1.,gr=1.;
 if(f.y>uCut)for(int i=0;i<uGN;i++){vec4 R=uGR[i],P=uGP[i];vec2 h=(R.zw-R.xy)*.5,q=f-(R.xy+R.zw)*.5;float rr=min(P.x,min(h.x,h.y)),d=sdb(q,h,rr);if(d>70.*uPx||P.y<=0.)continue;
  /* Schlagschatten */
  float ds=sdb(q+vec2(0.,14.*uPx),h-4.*uPx,rr);c*=1.-P.y*uKey.z*exp(-max(ds,0.)/(17.*uPx))*smoothstep(-1.,1.,d);
  if(d<1.){vec2 k=abs(q)-h+rr,n=k.x>0.&&k.y>0.?normalize(k)*sign(q):k.x>k.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y));
   float bv=min(rr*.72,20.*uPx),t=clamp(-d/bv,0.,1.),sl=(1.-t)/max(sqrt(1.-(1.-t)*(1.-t)),.16);
   vec2 w=u-n*min(sl,3.2)*bv*.62/uRes;float lo=mix(2.2,4.7,smoothstep(.0,.9,t))+log2(uPx*.5+.5);
   vec3 b=soft(clamp(w,.002,.998),lo);b=grade(b*1.04,v);float l=dot(b,vec3(.3,.59,.11));b=mix(vec3(l),b,1.32);
   b=mix(b,uTint.rgb,uTint.a*P.z);
   /* Kantenlicht: oben hell, gegenueber schwach; feine zweite Linie innen */
   float e1=smoothstep(1.7*uPx,.2*uPx,abs(d+.9*uPx)),e2=smoothstep(5.5*uPx,0.,abs(d+4.*uPx)),hl=pow(max(dot(n,normalize(vec2(-.45,1.))),0.),1.6),h2=pow(max(dot(n,normalize(vec2(.55,-1.))),0.),2.2);
   b+=uKey.x*(e1*(.10+.62*hl+.26*h2)+e2*(.09*hl+.05*h2))+uKey.y*smoothstep(0.,1.,(q.y+h.y)/(2.*h.y))*.05;
   float m=smoothstep(.7,-.7,d)*P.y;c=mix(c,clamp(b,0.,1.),m);gr=1.-m*.65;}}
 c=mix(c,uBg,uFade.y*smoothstep(uFade.x,0.,u.y));c=mix(c,c*uFade.z,smoothstep(1.-uFade.w,1.,u.y));
 c+=g*uG.w*gr*(1.-.55*c);
 if(uPm<1.){float k=uPm*uPm*(3.-2.*uPm);vec2 w=(u-.5)/(1.+.10*uPm)+.5;c=mix(texture(uPv,w).rgb,c,k);}
 o=vec4(c+(h21(f+.5)-.5)/255.,1.);}`;
return {FEUER,HEAD,COM,ENVF,VQ,MIXF,VS,FS,ROOM,VP,FP,DOWN,UPS,POST};
})();
