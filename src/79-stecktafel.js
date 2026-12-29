// ---------- Stecktafel: der Trainingskalender als echtes Brett aus Birkensperrholz, in Echtzeit gerechnet ----------
// Alles analytisch in einem Shader: Brett mit Schichtkante, Buchenstifte, Emaillescheiben als Drehkörper, Fensterlicht nach Uhrzeit, nachts eine Lampe.
// Maße in CSS-Pixeln, y nach unten, z zum Betrachter. Das Auge steht vor der Fenstermitte: beim Scrollen wandert die Perspektive.
const STG = {
VS: `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`,
FS: `#version 300 es
precision highp float;precision highp int;precision highp usampler2D;
uniform vec2 uB,uH;uniform float uPx,uR,uK,uZ,uRad,uFa,uNl;uniform vec3 uE,uS,uSc,uAc,uWc,uLp,uLc,uMc;uniform vec4 uG,uF,uF2,uQ;uniform vec2 uBd;
uniform sampler2D uW,uI,uL;uniform usampler2D uD;uniform vec4 uP[14];uniform float uPl[14];uniform int uN;uniform vec3 uC[9];
out vec4 o;
#define D uE.z
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ka(float d,float w){return smoothstep(-w,w,d);}
/* Sonne durch drei Bogenfenster mit Sprossen, auf dem Brett leicht schräg */
float fenster(vec2 q){
 float x=q.x-uF.x,y=q.y-uF.y-uF2.x*x,w=uF2.y,v=0.,B=uF.z*3.,A=B+uF2.z;
 float k=floor(x/A+.5);if(abs(k)>1.5)return 0.;float u=x-k*A+B*.5,c=u-B*.5;
 float dach=-sqrt(max(B*B*.25-c*c,0.));v=ka(u,w)*ka(B-u,w)*ka(y-dach,w)*ka(uF.w*4.-y,w);
 float a=abs(fract(u/uF.z+.5)-.5)*uF.z,b=abs(fract(y/uF.w+.5)-.5)*uF.w,g=w*w*.9+2.;
 return v*(1.-.60*exp(-a*a/g))*(1.-.60*exp(-b*b/g));}
vec2 sl(vec2 q){return mix(uS.xy,(uLp.xy-q)/uLp.z,uK);}
vec3 direkt(vec2 q,float z){vec2 s=sl(q);return mix(uSc*fenster(q+uS.xy*z),uLc/(1.+dot(s,s)),uK);}
float amb(vec3 n){return .58+.42*dot(n,vec3(-.32,-.60,.733));}
/* was sich im Lack spiegelt: tags die Hallenfenster, nachts die Lampenreihe */
vec3 env(vec3 r){vec2 q=r.xy/max(r.z+.42,.10);vec3 c=uAc*(.24+.30*sat(-r.y)+.08*sat(r.z));
 float w=0.;for(int i=0;i<3;i++){vec2 d=q-vec2(-1.30+float(i)*.62,-.86);w+=smoothstep(.27,.20,abs(d.x))*smoothstep(.46,.36,abs(d.y))*(1.-.45*exp(-d.x*d.x/.0012))*(1.-.45*exp(-pow(abs(fract(d.y*4.6+.5)-.5)/.13,2.)));}
 vec3 tag=uWc*w;float l=0.;for(int i=0;i<3;i++){vec2 d=q-vec2(-.95+float(i)*.95,-.80);l+=exp(-dot(d,d)*70.)+.10*exp(-dot(d,d)*6.);}
 return c+mix(tag,uWc*l,uK);}
uvec4 zelle(ivec2 i){return texelFetch(uD,i,0);}
vec4 bew(ivec2 i){return texelFetch(uL,i,0);}
/* lange Zeiträume stehen in mehreren Reihen untereinander: uBd = Wochen je Reihe, Reihenabstand */
ivec2 zi(vec2 q){vec2 g=(q-uG.xy)/uG.z;float b=floor((q.y-uG.y)/uBd.y),c=floor(g.x),r=floor((q.y-uG.y-b*uBd.y)/uG.z);return b<0.||c<0.||c>=uBd.x||r>6.?ivec2(-9):ivec2(int(c+b*uBd.x),int(r));}
bool drin(ivec2 i){return i.x>=0&&i.y>=0&&i.x<int(uG.w)&&i.y<7;}
vec2 mitte(ivec2 i){float b=floor((float(i.x)+.5)/uBd.x);return uG.xy+vec2((float(i.x)-b*uBd.x+.5)*uG.z,b*uBd.y+(float(i.y)+.5)*uG.z);}
float hub(vec4 b){return uZ*(2.2+12.*b.r+44.*b.g);}
vec2 auf(vec2 P,float z){return P+(uE.xy-P)*z/D;}
vec2 bild(vec2 c,float z){return c+(c-uE.xy)*z/(D-z);}
float schb(vec2 q,vec2 c,float r,float w){return 1.-smoothstep(r-w,r+w,length(q-c));}
/* Schlagschatten der Stifte und Scheiben auf das Brett */
float wurf(vec2 q,vec2 s){
 float v=0.;ivec2 alt=ivec2(-9);float ss=max(dot(s,s),1e-4);
 for(int i=0;i<4;i++){float h=uZ*(i==0?3.:i==1?11.:i==2?20.:42.);ivec2 j=zi(q+s*h);if(j==alt||!drin(j))continue;alt=j;uvec4 t=zelle(j);if((t.a&1u)==0u)continue;
  vec2 c=mitte(j);vec4 b=bew(j);float L=uZ*20.,m=clamp(dot(c-q,s)/ss,0.,L),w=.45+m*.045;v=max(v,1.-smoothstep(uZ*4.4-w,uZ*4.4+w,length(q+s*m-c)));
  if(t.r>0u&&b.b>.02){float z=hub(b);w=.5+(z+4.*uZ)*.06;float a=max(schb(q+s*(z+1.2*uZ),c,uR,w),schb(q+s*(z+5.4*uZ),c,uR*.98,w));
   if(t.g>0u)a=max(a,schb(q+s*(z+10.4*uZ),c,uR*(t.b>0u?.74:.68),w));if(t.b>0u)a=max(a,schb(q+s*(z+14.6*uZ),c,uR*.50,w));v=max(v,a*b.b);}}
 return 1.-v;}
/* weicher Schatten des Himmelslichts und Berührungsschatten */
float hof(vec2 q){
 float a=1.;
 for(int i=0;i<4;i++){ivec2 j=zi(q+vec2((i&1)==1?.5:-.5,i>1?.5:-.5)*uG.z);if(!drin(j))continue;uvec4 t=zelle(j);if((t.a&1u)==0u)continue;vec2 c=mitte(j);
  float d=length(q-c-vec2(1.2,3.2)*uZ)/(uZ*7.5);a*=1.-.40*exp(-d*d);
  if(t.r>0u){vec4 b=bew(j);if(b.b<.02)continue;float z=hub(b),e=uZ*3.+z*.55;a*=1.-(.66/(1.+z/(uZ*30.)))*(1.-smoothstep(uR-e,uR+e*1.35,length(q-vec2(.30,.66)*z*1.3-c)))*b.b;}}
 return a;}
/* Profil einer Scheibe mit Radius 1: Wulst außen, vertiefter Spiegel. x Höhe, y Steigung */
vec2 prof(float u){float x=(u-.850)/.150;if(x>-1.){float q=sqrt(max(1.-x*x,.075));return vec2(.40+.60*q,-.60*x/(q*.150));}return vec2(.40,0.);}
vec3 lack(vec3 al,vec3 n,vec3 v,vec3 A,vec3 E,vec3 L,float so,float rau){
 float F=.045+.955*pow(1.-sat(dot(n,v)),5.);vec3 r=reflect(-v,n);float g=pow(sat(dot(r,L)),mix(900.,90.,rau))*mix(7.,1.1,rau);
 return al*(A+E*sat(dot(n,L)))*(1.-F)+env(r)*F*so*1.5+E*g*.22;}
vec3 blech(vec3 al,vec3 n,vec3 v,vec3 A,vec3 E,vec3 L){vec3 r=reflect(-v,n);return al*(env(r)*1.15+A*.42+E*(.16*sat(dot(n,L))+.9*pow(sat(dot(r,L)),60.)));}
vec3 farbe(uint i){return uC[int(min(i,8u))];}
/* Buchenstift über c von Höhe a bis L */
vec4 stift(vec2 P,vec2 c,float z0,float L,float r,float so){
 vec2 a=bild(c,z0),b=bild(c,L),ab=b-a;float rb=r*D/(D-L),l2=dot(ab,ab),t=l2>1e-3?clamp(dot(P-a,ab)/l2,0.,1.):1.,k=sat(.5-(length(P-a-ab*t)-mix(r,rb,t))*uPx);if(k<=0.)return vec4(0);
 vec2 e=(P-b)/rb;float m=length(e),kp=sat(.5-(m-1.)*rb*uPx),z=mix(z0,L,t);vec2 s=sl(c);vec3 Ld=normalize(vec3(s,1.)),v=normalize(vec3(uE.xy-c,D));
 vec2 u=l2>1e-3?ab/sqrt(l2):vec2(1,0),w=vec2(-u.y,u.x);float q=clamp(dot(P-a,w)/r,-1.,1.);
 vec3 n=normalize(mix(normalize(vec3(-u*sqrt(1.-q*q)+w*q,.10)),normalize(vec3(e*(.16+1.5*smoothstep(.52,1.,m)),1.)),kp));
 float jr=sin(length(e+vec2(.35,.2))*13.+h21(c)*6.)*.5+.5;vec3 al=mix(vec3(.47,.255,.115),vec3(.60,.375,.20)*(1.-.20*jr*jr),kp);
 vec3 A=uAc*amb(n)*mix(.42,1.,sat((z-z0)/(L-z0+.01)+kp))*so,E=direkt(c,z);return vec4(lack(al,n,v,A,E,Ld,.35,.85),k);}
/* Emaillescheibe, auch zwei oder drei übereinander */
vec4 platte(vec2 P,vec2 c,uvec4 t,vec4 b){
 int n=t.b>0u?3:t.g>0u?2:1;float z0=hub(b),R2=n==2?.68:.74,R3=.50,z=z0+6.*uZ,r=0.,zk=0.,tk=1.,Rk=1.;vec2 Q=P,h=vec2(0);int lv=0;
 for(int i=0;i<3;i++){Q=auf(P,z);r=length(Q-c)/uR;lv=n>2&&r<R3?2:n>1&&r<R2?1:0;Rk=lv==0?1.:lv==1?R2:R3;zk=lv==0?0.:lv==1?5.0*uZ:9.4*uZ;tk=uZ*(lv==0?6.2:lv==1?5.0:4.6);h=prof(r/Rk);z=z0+zk+tk*h.x;}
 float px=uPx*(1.+z/D),k=sat((1.-r)*uR*px+.5)*b.b;if(k<=0.)return vec4(0);
 vec2 di=(Q-c)/max(r*uR,.001);float hr=n==1?.415:.335;vec2 s=sl(Q);vec3 L=normalize(vec3(s,1.)),v=normalize(vec3(uE.xy-Q,D-z));
 vec3 al=farbe((lv==0?t.r:lv==1?t.g:t.b)-1u);al=mix(al,vec3(dot(al,vec3(.3,.5,.2)))*.55+.02,b.a*.72);
 vec3 nn=normalize(vec3(-di*h.y*tk/(Rk*uR),1.));
 /* Stahlnabe */
 float top=z0+(n==1?6.4:n==2?10.6:14.6)*uZ,hb=sat((hr-r)*uR*px+.5);float sh=1.,so=1.;
 vec2 q2=Q+s*max(z0+zk+tk-z,0.);if(r/Rk<.72)sh*=1.-smoothstep(.70*Rk*uR-.5,.70*Rk*uR+1.4*uZ,length(q2-c))*.92; /* Wulst wirft Schatten in den Spiegel */
 float inn=1.-smoothstep(.0,.13,.715-r/Rk);if(r/Rk<.72)so=1.-.42*inn;
 if(lv<n-1){float Ru=lv==0?R2:R3,zu=z0+(lv==0?9.2:13.4)*uZ,d=length(Q+s*(zu-z)-c);sh*=smoothstep(Ru*uR-.6,Ru*uR+1.1,d);so*=.45+.55*smoothstep(Ru,Ru+.20,r);}
 float d=length(Q+s*(top-z)-c);sh*=mix(1.,smoothstep(hr*uR-.6,hr*uR+.8,d),step(z,top-.3*uZ));if(r<hr+.12&&r>hr)so*=.62+.38*(r-hr)/.12;
 vec3 A=uAc*amb(nn)*so*.96,E=direkt(Q,z)*sh;vec3 col=lack(al,nn,v,A,E,L,so,.06);
 if(hb>0.){vec2 H=auf(P,top);float rh=length(H-c)/uR;vec2 dh=(H-c)/max(rh*uR,.001);float f=smoothstep(hr-.055,hr,rh)*1.1-smoothstep(.29,.262,rh)*smoothstep(.235,.255,rh)*1.3+.16*sin(rh*150.)*smoothstep(.2,.1,abs(rh-.33));
  vec3 nh=normalize(vec3(dh*f,1.));float lb=1.+.10*(h21(floor((H-c)*uPx*vec2(.35,1.4))+c)-.5);vec3 st=blech(vec3(.70,.69,.66)*lb,nh,v,uAc*amb(nh),direkt(H,top),L);
  st*=mix(1.,.10,sat((.247-rh)*uR*px+.5));col=mix(col,st,hb);}
 return vec4(col,k);}
/* Scheibe der Legende: glatter Spiegel, Zeichen als weiße Einlage */
vec4 knopf(vec2 P,vec4 p,float li){
 float R=p.z,q=R/21.4,z0=q*(1.6+8.*li),z=z0+5.*q,r=0.;vec2 Q=P,h=vec2(0);for(int i=0;i<3;i++){Q=auf(P,z);r=length(Q-p.xy)/R;h=prof(r);z=z0+6.2*q*h.x;}
 float px=uPx*(1.+z/D),k=sat((1.-r)*R*px+.5);if(k<=0.)return vec4(0);vec2 di=(Q-p.xy)/max(r*R,.001),s=sl(Q);vec3 L=normalize(vec3(s,1.)),v=normalize(vec3(uE.xy-Q,D-z)),n=normalize(vec3(-di*h.y*6.2/21.4,1.));
 int id=int(p.w+.5),ci=id&15,ic=id>>4;vec3 al=uC[ci];vec2 uv=(Q-p.xy)/(R*1.34)+.5;float sh=1.,so=1.;
 if(r<.72){sh=1.-smoothstep(.70*R-.5,.70*R+1.4*q,length(Q+s*max(z0+6.2*q-z,0.)-p.xy))*.92;so=1.-.40*(1.-smoothstep(0.,.13,.715-r));}
 if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.&&r<.76){vec2 a=(vec2(float(ic%4),float(ic/4))+uv)*.25;float m=texture(uI,a).r,mx=texture(uI,a+vec2(.0045,0)).r-texture(uI,a-vec2(.0045,0)).r,my=texture(uI,a+vec2(0,.0045)).r-texture(uI,a-vec2(0,.0045)).r;
  n=normalize(vec3(n.xy-vec2(mx,my)*.55,n.z));al=mix(al,ci==2?vec3(.012,.010,.004):vec3(.86,.85,.82),smoothstep(.30,.70,m));}
 return vec4(lack(al,n,v,uAc*amb(n)*so*.96,direkt(Q,z)*sh,L,so,.06),k);}
void main(){
 vec2 P=vec2(gl_FragCoord.x,uB.y*uPx-gl_FragCoord.y)/uPx,s=sl(P);vec3 v=normalize(vec3(uE.xy-P,D)),L=normalize(vec3(s,1.)),n=vec3(0,0,1);
 /* Furnier */
 vec2 uv=P/vec2(1024.,682.7)+uF2.w;vec3 al=pow(texture(uW,uv).rgb,vec3(2.2));float f1=texture(uW,uv*vec2(2.3,4.7)+.31).g,f2=texture(uW,uv*vec2(2.3,4.7)+.31+vec2(0,.0022)).g;al*=1.+(f1-.788)*1.5;n=normalize(vec3(0.,(f2-f1)*1.3,1.));
 float glz=.0,fig=vn(P*vec2(.021,.0085)+3.7)*.62+vn(P*vec2(.06,.012)+9.1)*.38;float metall=0.;vec3 zus=vec3(0);
 float vis=wurf(P,s),ao=hof(P);
 for(int i=0;i<uN;i++){vec2 e=P-uP[i].xy;float R=uP[i].z;if(max(abs(e.x),abs(e.y))>R*2.4)continue;float q=R/21.4,z=q*(1.6+8.*uPl[i]),w=.5+z*.06+.2;vis*=1.-max(schb(P+s*(z+1.2*q),uP[i].xy,R,w),schb(P+s*(z+5.4*q),uP[i].xy,R*.98,w));
  float g=q*3.+z*.55;ao*=1.-(.66/(1.+z/(q*30.)))*(1.-smoothstep(R-g,R+g*1.35,length(e-vec2(.30,.66)*z*1.3)));}
 /* gefräste Fugen zwischen den Monaten */
 ivec2 ci=zi(P);
 if(drin(ci)){vec2 fr=(P-mitte(ci))/uG.z+.5;int bw=int(uBd.x);uint me=zelle(ci).a>>2&3u;ivec2 nx=ci+ivec2(fr.x<.5?-1:1,0),ny=ci+ivec2(0,fr.y<.5?-1:1);vec2 e=min(fr,1.-fr)*uG.z;float W=mix(1.05,1.7,sat(uZ));
  if(me>0u){if(drin(nx)&&nx.x/bw==ci.x/bw){uint m2=zelle(nx).a>>2&3u;if(m2>0u&&m2!=me&&e.x<W+1.){float t=sat((W-e.x)*uPx+.5);n=normalize(vec3(n.x+(fr.x<.5?1.:-1.)*-.95*t,n.y,1.));al*=1.-.42*t;ao*=1.-.30*t*sat(1.-e.x/W);}}
   if(drin(ny)){uint m2=zelle(ny).a>>2&3u;if(m2>0u&&m2!=me&&e.y<W+1.){float t=sat((W-e.y)*uPx+.5);n=normalize(vec3(n.x,n.y+(fr.y<.5?1.:-1.)*-.95*t,1.));al*=1.-.42*t;ao*=1.-.30*t*sat(1.-e.y/W);}}}
  uvec4 t=zelle(ci);if((t.a&2u)>0u){vec2 c=mitte(ci),d=P-c;float r=length(d),rh=uZ*3.5,k=sat((rh-r)*uPx+.5),fz=sat((rh+uZ*1.3-r)*uPx+.5)*(1.-k);n=normalize(vec3(n.xy-d/max(r,.01)*.8*fz,1.));al*=1.-.15*fz;
   float wd=smoothstep(.15,1.,dot(d/max(rh,.01),-normalize(s+1e-4)))*smoothstep(.25,1.,r/rh);al=mix(al,vec3(.30,.17,.075)*(.10+.75*wd),k);ao*=1.-.45*k;}}
 /* heute: gedrehte Messingrosette, bündig eingelassen; hängt eine Scheibe davor, bleibt ihr Rand als Ring sichtbar */
 vec2 he=P-uH;float hr=length(he)/uG.z,ho=.4905,hi=.318,ha=min(ho-hr,hr-hi)*uG.z,kr=sat(ha*uPx+.5),kd=sat((ha+max(.9,1.1*uZ))*uPx+.5)-kr;al*=1.-.80*kd;ao*=1.-.35*kd;
 /* Schichtkante mit 45°-Fase */
 vec2 hb=uB*.5,q=abs(P-hb)-hb+uRad;float dR=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad,ti=-dR;
 if(ti<uFa+1.){vec2 gn=(q.x>0.&&q.y>0.?normalize(q):q.x>q.y?vec2(1,0):vec2(0,1))*sign(P-hb);float t=uFa-ti,la=t/1.42,li=floor(la),fr=fract(la),stirn=mod(li+(abs(gn.x)>.7?1.:0.),2.);vec2 lg=vec2(dot(P,vec2(-gn.y,gn.x)),t);
  vec3 a1=vec3(.71,.50,.29),a2=vec3(.36,.195,.085);float fa=vn(vec2(lg.x*(stirn>.5?1.9:.10),li*7.+t*(stirn>.5?.4:2.)));vec3 kc=mix(a1,a2,stirn*.88)*(.80+.40*fa);kc*=1.-.42*smoothstep(.20,.0,min(fr,1.-fr));if(li<1.)kc=al*1.02;
  float k=sat((uFa-ti)*uPx+.5);al=mix(al,kc,k);n=normalize(mix(n,normalize(vec3(gn*1.,1.)),k));ao*=mix(1.,.94,k);glz=k;}
 vec3 A=uAc*amb(n)*ao*(1.06-.22*length((P-hb*vec2(.86,.70))/uB)),E=direkt(P,0.)*vis;
 vec3 c=al*(A+E*sat(dot(n,L))/L.z*.92);
 /* seidiger Schimmer quer zur Faser: wandert mit dem Blick */
 vec3 H=normalize(L+v);float th=dot(normalize(vec3(1.,.0,(fig-.5)*.62)),H),sc=pow(sqrt(max(1.-th*th,0.)),90.);c+=(E*.085*sc+uAc*.035*pow(sqrt(max(1.-pow(dot(normalize(vec3(1.,0.,(fig-.5)*.62)),normalize(vec3(-.36,-.64,.68)+v)),2.),0.)),60.))*(1.-glz);
 c+=al*uMc*fenster(P*vec2(1.,.96)+vec2(-40.,10.))*ao;
 if(kr>0.){vec2 e=he/max(length(he),.01);float ra=(hr-hi)/(ho-hi),fa=smoothstep(.16,.0,ra)-smoothstep(.80,1.,ra),ri=sin(hr*uG.z*uPx*1.9)*.5+.5;vec3 nr=normalize(vec3(-e*fa*.75,1.));
  float gl1=pow(abs(dot(e,normalize(s+vec2(1e-4)))),7.),gl2=pow(abs(dot(e,normalize(vec2(-.47,-.88)))),9.);vec3 me=blech(vec3(.95,.66,.25),nr,v,uAc*amb(nr)*ao,E,L)*(.80+.10*ri)+vec3(.95,.66,.25)*(E*gl1*.62+uAc*ao*(gl2*.55+.12));c=mix(c,me*(.62+.38*ao),kr);}
 /* Stifte und Scheiben, von hinten nach vorn */
 float Lp=uZ*20.;ivec2 a=zi(P),b=zi(auf(P,Lp*.8));
 for(int i=0;i<2;i++){ivec2 j=i==0?a:b;if(i==1&&b==a)break;if(!drin(j))continue;uvec4 t=zelle(j);if((t.a&1u)==0u)continue;vec4 w=bew(j);if(t.r>0u&&w.b>.98)continue;vec4 k=stift(P,mitte(j),0.,Lp,uZ*4.4,1.);c=mix(c,k.rgb,k.a);}
 ivec2 p1=zi(auf(P,uZ*8.)),p2=zi(auf(P,uZ*46.));
 for(int i=0;i<2;i++){ivec2 j=i==0?p1:p2;if(i==1&&p2==p1)break;if(!drin(j))continue;uvec4 t=zelle(j);if(t.r==0u)continue;vec4 w=bew(j);if(w.b<.01)continue;vec2 m=mitte(j);vec4 k=platte(P,m,t,w);c=mix(c,k.rgb,k.a);
  float zt=hub(w)+uZ*(t.b>0u?14.6:t.g>0u?10.6:6.4)-uZ*1.5,Lz=max(Lp,zt+uZ*3.4)*step(w.g,.12)+uZ*(t.g>0u?1.5:0.);if(Lz>zt){vec4 e=stift(P,m,zt,Lz,uZ*4.4*(t.b>0u?.92:1.),.9);c=mix(c,e.rgb,e.a*w.b);}}
 for(int i=0;i<uN;i++){vec2 e=P-uP[i].xy;if(max(abs(e.x),abs(e.y))>uP[i].z*1.6)continue;vec4 k=knopf(P,uP[i],uPl[i]);c=mix(c,k.rgb,k.a);}
 /* vier Messingschrauben mit Rosette */
 vec2 sp=hb-abs(P-hb)-uQ.x;float sr=length(sp),S=uQ.y;
 if(sr<S*2.6){vec2 e=P-(hb+sign(P-hb)*(hb-uQ.x));float r=length(e);vec2 dd=e/max(r,.01);float w=uQ.z+dot(sign(P-hb),vec2(1.7,.9));
  float bs=max(schb(P+s*2.2,P-e,S*1.02,.8),0.)*(1.-sat((S-r)*uPx+.5));c*=1.-.62*bs*sat(dot(E,vec3(1))/max(dot(E+A,vec3(1)),.01)+.25);c*=1.-.30*exp(-pow(max(r-S,0.)/3.,2.));
  float k=sat((S-r)*uPx+.5);if(k>0.){float ro=smoothstep(S*.70,S*.76,r);vec3 nr=normalize(vec3(dd*mix(.55*r/S,1.25*(r/S-.84)*4.,ro),1.));vec2 sv=vec2(cos(w),sin(w));float sd=abs(dot(e,vec2(-sv.y,sv.x))),nu=sat((S*.12-sd)*uPx+.5)*(1.-ro);nr=normalize(mix(nr,vec3(vec2(-sv.y,sv.x)*sign(dot(e,vec2(-sv.y,sv.x)))*-.9,1.),nu));
   vec3 m2=blech(vec3(.90,.64,.28),nr,v,uAc*amb(nr),direkt(P,2.),L);m2*=1.-.72*nu;m2*=1.-.55*exp(-pow((r-S*.735)/(S*.045),2.));c=mix(c,m2,k);}}
 c*=uNl;c=1.-exp(-c*1.32);c=max(mix(vec3(dot(c,vec3(.26,.62,.12))),c,1.15),0.);c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);
}`
};

const Steck = (() => {
  let cv = null, gl = null, U = null, T = {}, dead = false, C = null, raf = 0, lastT = 0, io = null, nah = null, ro = null, vis = false, erst = false, seit = 0, q = 1, slow = 0, cnt = 0, iconsKey = '', holz = 0, auftritt = null, nachtK = 0, blende = 1, hebt = null, rollt = 0;
  const FARB = ['#d0141c', '#1150bd', '#e8a80c', '#6a42d4', '#0e8a3d', '#0a93b0', '#ea5c10', '#d63f84', '#868b92'].map(h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)));
  const mix = (a, b, t) => a + (b - a) * t, m3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  function start() {
    if (dead) return false; if (gl) return true;
    try {
      seit = performance.now(); gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default', preserveDrawingBuffer: false });
      if (!gl) { dead = true; return false; }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; U = null; setTimeout(() => { if (gl && gl.isContextLost()) { dead = true; if (C) weg(); } }, 3000); });
      cv.addEventListener('webglcontextrestored', () => { try { bau(); dead = false; if (C) { C.neu = true; wach(); } } catch (e) { dead = true; } });
      bau();
    } catch (e) { console.warn('[Stecktafel]', e); dead = true; gl = null; return false; }
    return true;
  }
  let P = null;
  function bau() {
    U = null; T = {}; iconsKey = ''; holz = 0; if (C) C.neu = true;
    P = gl.createProgram(); const S = [[gl.VERTEX_SHADER, STG.VS], [gl.FRAGMENT_SHADER, STG.FS]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h); return h; }); P.S = S;
    P.x = gl.getExtension('KHR_parallel_shader_compile'); gl.linkProgram(P); gl.bindVertexArray(gl.createVertexArray());
    const t2 = (u, f) => { const t = T[u] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + f); gl.bindTexture(gl.TEXTURE_2D, t); return t; }, par = (a, b) => gl.texParameteri(gl.TEXTURE_2D, a, b);
    t2('uW', 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([227, 201, 162, 255]));
    t2('uI', 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    t2('uD', 2); par(gl.TEXTURE_MIN_FILTER, gl.NEAREST); par(gl.TEXTURE_MAG_FILTER, gl.NEAREST); t2('uL', 3); par(gl.TEXTURE_MIN_FILTER, gl.NEAREST); par(gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const i = new Image(), g = gl; i.onload = () => { if (g !== gl || gl.isContextLost()) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.uW); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); par(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); par(gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); par(gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); holz = 1; wach(); };
    i.onerror = () => { holz = 2; wach(); }; i.src = 'b/birke.webp';
  }
  function fertig() {
    if (!gl || gl.isContextLost()) return false; if (U) return holz > 0 || performance.now() - seit > 2500; if (P.x && !gl.getProgramParameter(P, P.x.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('[Stecktafel]', P.S.map(h => gl.getShaderInfoLog(h) || '').join(' ') + (gl.getProgramInfoLog(P) || '')); dead = true; setTimeout(weg, 0); return false; }
    const m = {}, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P, i).name; m[a.replace('[0]', '')] = gl.getUniformLocation(P, a); }
    U = m; if (C) zeichen(C.legend); gl.useProgram(P); gl.uniform1i(U.uW, 0); gl.uniform1i(U.uI, 1); gl.uniform1i(U.uD, 2); gl.uniform1i(U.uL, 3); gl.uniform3fv(U.uC, new Float32Array(FARB.flat())); return holz > 0 || performance.now() - seit > 2500;
  }
  // Zeichen der Trainingsarten als Atlas, 4 × 4 Felder
  function zeichen(L) {
    if (!gl || !T.uI) return; const key = L.map(x => x.icon).join('|'); if (key === iconsKey) return; iconsKey = key; const g = gl, N = 1024, z = N / 4;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 96 96" fill="none" stroke="#fff" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"><rect width="96" height="96" fill="#000" stroke="none"/>${L.slice(0, 14).map((x, i) => `<g transform="translate(${i % 4 * 24 + 2.6},${(i >> 2) * 24 + 2.6}) scale(.783)">${ICONS[x.icon] || ICONS.spark}</g>`).join('')}</svg>`;
    const i = new Image(); i.onload = () => { if (g !== gl || !gl || gl.isContextLost() || iconsKey !== key) return; const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(i, 0, 0, N, N); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.uI); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); wach(); };
    i.src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  // ----- Licht: Sonnenstand nach der Uhr, nachts Lampe von oben -----
  const stunde = () => { const d = Stage.now(); return d.getHours() + d.getMinutes() / 60; };
  function sonne(h) {
    const mo = Stage.now().getMonth(), lang = .5 - .5 * Math.cos((mo + .6) / 12 * TAU2), auf = mix(8.1, 5.1, lang), unter = mix(16.6, 21.3, lang), f = clamp((h - auf) / (unter - auf), .035, .965), w = Math.abs(f - .5) * 2, sx = mix(-1.72, 1.72, f), sy = -(.62 + .62 * Math.sin(Math.PI * f));
    const warm = w ** 2.6, c = f < .5 ? m3([1, .94, .83], [1, .74, .48], warm) : m3([1, .94, .83], [1, .57, .29], warm);
    return { s: [sx, sy], c: c.map(v => v * mix(.98, 1.16, warm)), a: m3([.985, .905, .80], f < .5 ? [.915, .80, .69] : [.90, .73, .60], warm), w: m3([5.4, 5.7, 6.0], f < .5 ? [5.2, 4.2, 3.3] : [5.4, 3.3, 1.9], warm) };
  }
  const heb = (x, m, a, b) => { x.v += ((m - x.x) * 250 - x.v * 21) * a; x.x += x.v * a; };
  function mount(card, o) {
    if (dead) return false; if (!cv) { cv = document.createElement('canvas'); cv.className = 'st-cv'; cv.setAttribute('aria-hidden', 'true'); }
    const alt = C, neu = !alt || alt.key !== o.key, n = o.cols * 7; C = { ...o, card, neu: true, wahl: null, z: alt && alt.z, lz: alt && alt.lz };
    card.classList.add('holz'); if (cv.parentNode !== card) card.prepend(cv);
    if (neu || !C.z || C.z.length !== n || !C.lz) { C.z = Array.from({ length: n }, () => ({ x: 0, v: 0, d: 0 })); C.lz = Array.from({ length: 14 }, () => ({ x: 0, v: 0 })); }
    // Neu eingetragene Trainings bleiben erst in der Hand und fliegen auf ihren Stift, sobald das Brett zu sehen ist
    else if (!o.frisch && !calm()) { const w = C.z.filter((z, i) => o.zellen[i] && alt.zellen[i] && o.zellen[i].f.length > alt.zellen[i].f.length && (z.neu = -.55)); if (w.length > 4) for (const z of w) z.neu = null; }
    messen(); if (window.ResizeObserver) { if (!ro) ro = new ResizeObserver(() => { if (C) { messen(); wach(); } }); ro.disconnect(); ro.observe(card); } zeichen(C.legend);
    if (!io && window.IntersectionObserver) {
      io = new IntersectionObserver(es => { for (const e of es) if (C && e.target === C.card) { vis = e.isIntersecting; if (vis) wach(); if (vis && C.ein && (e.intersectionRatio > .3 || e.intersectionRect.height > innerHeight * .34)) los(); } }, { threshold: [0, .06, .12, .31, .6] });
      nah = new IntersectionObserver(es => { for (const e of es) if (C && e.target === C.card && e.isIntersecting && (!gl || erst)) { erst = true; wach(); } }, { rootMargin: '700px 0px' });
    }
    if (io) { io.disconnect(); io.observe(card); nah.disconnect(); nah.observe(card); } else vis = true;
    if (o.frisch) { C.ein = !calm() && !!io; auftritt = C.ein ? { t: -1 } : null; } else C.ein = !!(auftritt && auftritt.t < 0); if (C.ein) setTimeout(() => { if (C && C.ein && vis) los(); }, 2600);
    if (!alt) nachtK = isDark() ? 1 : 0; if (alt && vis && U && !raf) bildlauf(performance.now()); wach(); return true;
  }
  function messen() { C.mess(C); C.legend = C.legend.slice(0, 14); const cs = getComputedStyle(C.card), kl = C.card.offsetWidth < 560; C.rad = parseFloat(cs.borderTopLeftRadius) || 0; C.fase = kl ? 7 : 9; C.sr = kl ? 15 : 19; C.sg = kl ? 5 : 6.4; }
  function los() { if (!C || !C.ein) return; C.ein = false; auftritt = { t: 0 }; wach(); }
  function weg() { const c = C; C = null; vis = erst = false; cancelAnimationFrame(raf); raf = 0; if (io) { io.disconnect(); nah.disconnect(); } if (ro) ro.disconnect(); if (cv) { cv.remove(); cv.classList.remove('da'); cv.width = cv.height = 1; } if (c && c.card.isConnected) { c.card.classList.remove('holz'); c.ersatz && c.ersatz(); } }
  function wach() { if (!raf && C && (vis || erst)) raf = requestAnimationFrame(bildlauf); }
  const setz = (k, i, v) => gl[`uniform${k}f`](U[i], ...v);
  let _d8 = null;
  function bildlauf(t) {
    raf = 0; if (!C || !(vis || erst) || !C.card.isConnected) return; if (!gl && !start()) { weg(); return; } if (!fertig()) { if (!dead) raf = requestAnimationFrame(bildlauf); return; }
    const dt = lastT ? Math.min(.1, (t - lastT) / 1000) : .016; const roh = lastT ? t - lastT : 0; lastT = t; let lauf = false;
    // Auftritt: die Sonne zieht vom Morgen bis jetzt, die Scheiben werden Spalte für Spalte gesteckt
    let sf = 1, zf = null; if (auftritt) { if (auftritt.t < 0) { sf = 0; zf = -1; } else { auftritt.t += dt; zf = auftritt.t; sf = clamp(auftritt.t / 1.9, 0, 1); sf = 1 - (1 - sf) ** 3; lauf = true; if (auftritt.t > 2.6) auftritt = null; } }
    const ziel = isDark() ? 1 : 0; if (ziel !== nachtK) { blende = Math.max(0, blende - dt * 5); if (blende <= 0) nachtK = ziel; lauf = true; } else if (blende < 1) { blende = Math.min(1, blende + dt * 3.2); lauf = true; }
    // Heben: Federn zu Finger, Auswahl und Trainingsart
    const N = C.cols * 7, Dn = new Uint8Array(N * 4), f = hebt; let ruhig = true, warten = false; const st = calm() ? 0 : 1, frei = vis && !E && !$('.fei, .rk');
    for (let r = 0; r < 7; r++) for (let c = 0; c < C.cols; c++) {
      const i = c * 7 + r, z = C.z[i], zl = C.zellen[i], k = (r * C.cols + c) * 4; if (!zl) continue; let m = 0, dim = 0;
      if (f && f.p) { if (Math.floor(f.p[0] / C.je) === Math.floor(c / C.je)) { const d = Math.hypot(f.p[0] - c, f.p[1] - r); m = d < .5 ? 1 : Math.exp(-d * d * 1.15); } }
      if (C.wahl === i) m = Math.max(m, 1); if (f && f.c != null) { const an = zl.f.includes(f.c); m = an ? .8 : 0; dim = an ? 0 : 1; }
      if (st) { const h = Math.min(dt, .033); heb(z, m, h * .5); heb(z, m, h * .5); z.d += (dim - z.d) * Math.min(1, dt * 11); } else { z.x = m; z.v = 0; z.d = dim; }
      if (Math.abs(z.x - m) > .003 || Math.abs(z.v) > .02 || Math.abs(z.d - dim) > .01) ruhig = false; else { z.x = m; z.v = 0; z.d = dim; }
      let hoch = 0, da = zl.f.length ? 1 : 0, u = null; if (zf != null) u = zf - (.25 + c / Math.max(1, C.cols - 1) * .95 + r * .028);
      else if (z.neu != null) { if (z.neu >= 0 || frei) { z.neu += dt; lauf = true; } else warten = true; u = z.neu * .8; if (z.neu > .9) z.neu = null; }
      if (u != null && da) { if (u <= 0) { hoch = 1; da = 0; } else { const y = Math.min(1, u / .34); hoch = y < 1 ? 1 - y * y : u < .60 ? .085 * Math.sin((u - .34) / .26 * Math.PI) : 0; da = Math.min(1, u / .10); } }
      Dn[k] = clamp(z.x, 0, 1) * 255; Dn[k + 1] = hoch * 255; Dn[k + 2] = da * 255; Dn[k + 3] = z.d * 255;
    }
    const pl = C.legend.map((x, i) => { const z = C.lz[i], m = f && f.c === x.c && f.l === i ? 1 : 0; if (st) { heb(z, m, Math.min(dt, .033)); } else z.x = m; if (Math.abs(z.x - m) > .003 || Math.abs(z.v) > .02) ruhig = false; else { z.x = m; z.v = 0; } return clamp(z.x, 0, 1.3); });
    if (!ruhig || t < rollt) lauf = true;
    const b = C.card.getBoundingClientRect(), W = C.card.offsetWidth, H = C.card.offsetHeight, dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H)));
    // in Bewegung notfalls gröber rechnen, in Ruhe immer scharf
    if (lauf && roh > 0 && roh < 200) { cnt++; slow += roh; if (cnt >= 14) { const a = slow / cnt; if (a > 27 && q > .5) q = Math.max(.5, q * .8); else if (a < 15 && q < 1) q = Math.min(1, q * 1.12); cnt = slow = 0; } }
    const px = dpr * (lauf ? q : 1), cw = Math.round(W * px), ch = Math.round(H * px); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.viewport(0, 0, cw, ch); gl.useProgram(P);
    if (C.neu) { C.neu = false; const S = new Uint8Array(N * 4); for (let r = 0; r < 7; r++) for (let c = 0; c < C.cols; c++) { const zl = C.zellen[c * 7 + r], k = (r * C.cols + c) * 4; if (!zl) continue; for (let j = 0; j < 3; j++) S[k + j] = zl.f[j] != null ? zl.f[j] + 1 : 0; S[k + 3] = zl.a; } gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.uD); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, C.cols, 7, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, S); }
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T.uL); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, C.cols, 7, 0, gl.RGBA, gl.UNSIGNED_BYTE, Dn);
    const h1 = stunde(), so = sonne(nachtK ? 10 : mix(Math.min(h1, 7), h1, sf)), sx = so.s[0], D = 1250, vw = document.documentElement.clientWidth, vh = window.innerHeight, ruhe = calm();
    setz(2, 'uB', [W, H]); setz(1, 'uPx', [ch / H]); setz(1, 'uR', [C.R]); setz(1, 'uZ', [C.p / 48]); setz(1, 'uRad', [C.rad]); setz(1, 'uFa', [C.fase]); setz(1, 'uK', [nachtK]);
    setz(3, 'uE', ruhe ? [W / 2, H * .42, D] : [vw / 2 - b.left, vh / 2 - b.top, D]); setz(4, 'uG', [C.x0, C.y0, C.p, C.cols]); setz(2, 'uBd', [C.je, C.bh]); setz(2, 'uH', C.heute || [-999, -999]); setz(4, 'uQ', [C.sr, C.sg, .6, 0]);
    setz(3, 'uS', nachtK ? [.86, -.92, 0] : [...so.s, 0]); setz(3, 'uSc', so.c); setz(3, 'uMc', nachtK ? [.018, .030, .062] : [0, 0, 0]);
    let an = 1; if (nachtK && zf != null) an = zf < 0 ? .0 : glimm(zf * 1.5); setz(3, 'uAc', nachtK ? [.30 * mix(.45, 1, an), .245 * mix(.5, 1, an), .19 * mix(.62, 1, an)] : so.a); setz(3, 'uWc', nachtK ? [9 * an, 5.8 * an, 3 * an] : so.w);
    setz(3, 'uLp', [W * .40, -96, 372]); setz(3, 'uLc', [1.62 * an, 1.02 * an, .535 * an]); setz(1, 'uNl', [mix(.0, 1, blende)]);
    const sp = clamp(W / 1000, .55, 1.15), pw = 66 * sp + 10, ph = 74 * sp + 8; setz(4, 'uF', nachtK ? [W * .82, H * .30, pw, ph] : [W * (.50 - .20 * sx), H * .33 + 26 * Math.abs(sx), pw, ph]); setz(4, 'uF2', nachtK ? [-.34, 9, 92 * sp, .13] : [.20 * sx, 5.5 + 2 * Math.abs(sx), 92 * sp, .13]);
    gl.uniform1i(U.uN, C.legend.length); if (C.legend.length) { gl.uniform4fv(U.uP, new Float32Array(C.legend.flatMap((x, i) => [x.x, x.y, x.r, x.c + i * 16]))); gl.uniform1fv(U.uPl, new Float32Array(pl)); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('da'); erst = false;
    if (lauf) raf = requestAnimationFrame(bildlauf); else { lastT = 0; if (warten) setTimeout(wach, 300); }
  }
  const glimm = t => t <= 0 ? 0 : t < .05 ? .6 * t / .05 : t < .14 ? mix(.6, .14, (t - .05) / .09) : Math.min(1, .14 + (1 - Math.exp(-(t - .14) * 5)) * .9);
  addEventListener('scroll', () => { if (C && vis && !calm()) { rollt = performance.now() + 150; wach(); } }, { passive: true }); addEventListener('resize', () => { if (C) wach(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && C) wach(); }); setInterval(() => { if (!document.hidden && C && vis) wach(); }, 240000);
  return {
    get geht() { return !dead && !!window.WebGL2RenderingContext; }, mount, weg, wach, get an() { return !!C; },
    heb(o) { hebt = o; wach(); }, wahl(i) { if (C) { C.wahl = i; wach(); } }, licht() { if (C) wach(); }, ruhen() { hebt = null; wach(); },
    _t: { get C() { return C; }, get cv() { return cv; }, set ein(v) { auftritt = v; }, get gl() { return gl; }, setzen(h) { hebt = h; } },
  };
})();

// ---------- Tages-Anhänger: Tippen auf einen Tag zeigt seine Trainings, leere Tage lassen sich nachtragen ----------
const Kaltag = (() => {
  let T = null, offen = '';
  function zu(fokus) { if (!T) return; const t = T, el = t._el; T = null; offen = ''; Steck.wahl(null); t.classList.add('ab'); setTimeout(() => t.remove(), calm() ? 0 : 200); if (fokus && el && el.isConnected) $('svg', el)?.focus({ preventScroll: true }); }
  function auf(d, i, list, el, x, y, p) {
    if (offen === d) { zu(); return; } zu(); offen = d; const card = el.closest('.card'), t = T = document.createElement('div'); t._el = el; t.className = 'bk-t'; t.setAttribute('role', 'dialog'); const dt = fDayLong(d) + (d.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.slice(0, 4) : ''); t.setAttribute('aria-label', dt);
    t.innerHTML = `<i class="bk-o" aria-hidden="true"></i><header><b>${esc(dt).replace('. ', '.\u00a0')}</b><button type="button" class="icon-btn" data-act="day-x" aria-label="Schließen">${ic('close')}</button></header>`
      + (list.length ? `<ul>${list.map(l => `<li><button type="button" data-act="edit" data-id="${esc(l.id)}">${avatar(l.t, 'sm')}<span><b>${esc(l.name)}</b><span>${esc(l.title)}</span></span>${ic('chev')}</button></li>`).join('')}</ul>` : `<p>${d === today() ? 'Heute noch kein Training.' : 'Kein Training an diesem Tag.'}</p>`)
      + `<button type="button" class="btn sm${list.length ? ' ghost' : ''}" data-act="day-new" data-v="${esc(d)}">${ic('plus')}${list.length ? 'Weiteres Training' : d === today() ? 'Training erfassen' : 'Training nachtragen'}</button>`;
    card.appendChild(t); Steck.wahl(i);
    const cb = card.getBoundingClientRect(), eb = el.getBoundingClientRect(), W = card.clientWidth, H = card.clientHeight, w = t.offsetWidth, h = t.offsetHeight, X = eb.left - cb.left + x, Y = eb.top - cb.top + y, rechts = X + p * .62 + w < W - 12, links = X - p * .62 - w > 12;
    // neben den Tag, wo Platz ist; auf schmalen Karten darunter oder darüber
    let L, O, u; if (rechts || links) { L = rechts ? X + p * .62 : X - p * .62 - w; O = clamp(Y - 34, 12, Math.max(12, H - h - 12)); u = `${rechts ? '0' : '100%'} ${(Y - O).toFixed(0)}px`; }
    else { L = clamp(X - w / 2, 12, Math.max(12, W - w - 12)); const unten = Y + p * .7 + h < H - 8; O = unten ? Y + p * .7 : Math.max(8, Y - p * .7 - h); u = `${(X - L).toFixed(0)}px ${unten ? '0' : '100%'}`; }
    t.style.left = L.toFixed(0) + 'px'; t.style.top = O.toFixed(0) + 'px'; t.style.transformOrigin = u; void t.offsetWidth; t.classList.add('da');
    if ($('svg.tast', el)) $('button[data-act]:not([data-act=day-x])', t)?.focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', e => { if (T && !T.contains(e.target) && !T._el.contains(e.target)) zu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && T && !E) { e.stopPropagation(); zu(true); } });
  return { auf, zu, get offen() { return T && T.isConnected ? offen : ''; } };
})();
// Zeigen auf eine Trainingsart hebt ihre Scheiben im Kalender an
for (const [ev, an] of [['pointerover', 1], ['pointerdown', 1], ['focusin', 1], ['pointerout', 0], ['pointercancel', 0], ['focusout', 0]]) document.addEventListener(ev, e => {
  const b = e.target.closest && e.target.closest('#card-cal .call button'); if (!b || !Steck.an) return; if (!an && e.relatedTarget && b.contains(e.relatedTarget)) return;
  if (an) { const l = $$('.call button', b.closest('.call')).indexOf(b); Steck.heb({ c: Steck._t.C.legend[l]?.c, l }); } else Steck.ruhen();
});
