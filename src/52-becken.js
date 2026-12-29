/* ============ Becken: gerechnetes Hallenbad, darüber lebendes Wasser ============
   Gebacken sind Raum und trockenes Becken (Blick durch eine glatte Wasserfläche). Live: Wellen, Brechung, Spiegelung, Kaustik, Lichtspuren. 1 Einheit = 1 m, z oben, Wasser z=0 */
const BadGL=(()=>{
const {HEAD,COM}=GLSL;
/* Bahn der Schwimmer: 25 m hin und her, Rechtsverkehr auf der Bahn */
const PFAD=`
const float PA=12.15,PL=25.;
vec3 pth(float m,float y){float k=floor(m/PL+1e-5),f=m/PL-k,s=mod(k,2.)<.5?-1.:1.;return vec3(s*PA*(2.*f-1.),y+s*.40*smoothstep(0.,.05,f)*smoothstep(1.,.95,f),s);}
/* Punkt p gegen die Spur: Weg hinter dem Kopf, seitlicher Abstand, Richtung; j=0 laufende, 1 vorige Länge */
vec3 spur(vec2 p,vec4 R,int j){float k=floor(min(R.x,99.99)/PL+1e-5)-float(j);if(k<0.)return vec3(-99.,9.,1.);float s=mod(k,2.)<.5?-1.:1.;return vec3(R.x-(k+(p.x*s/PA+1.)*.5)*PL,p.y-R.y-s*.40,s);}
`;
/* Fenster: fällt Licht aus Richtung L durch eine Öffnung auf P? w=0 lange Wand, 1 Stirnwand */
const FEN=`
float bog(vec2 p,float r,float e){float a=smoothstep(r,r-e,abs(p.x))*smoothstep(2.35,2.35+e,p.y),c=smoothstep(r,r-e,length(vec2(p.x,p.y-5.)));float m=p.y<5.?a:c,n=r<1.6?2.:3.,v=abs(fract(p.x/r*n+.5)-.5)*r/n;m*=smoothstep(.018,.018+e,v);if(p.y<5.)m*=smoothstep(.014,.014+e,abs(fract((p.y-2.35)/.6625+.5)-.5)*.6625);else m*=smoothstep(.014,.014+e,abs(length(vec2(p.x,p.y-5.))-r*.5));return m;}
float fen(vec3 P,vec3 L,float w,float e){if(w<.5){if(L.y<.01)return 0.;vec3 q=P+L*((7.8-P.y)/L.y);float i=clamp(floor((q.x+14.4)/5.2+.5),0.,6.);return bog(vec2(q.x+14.4-5.2*i,q.z),1.45,e);}
 if(L.x>-.01)return 0.;vec3 q=P+L*((-17.2-P.x)/L.x);return max(bog(vec2(q.y+1.85,q.z),2.1,e),max(bog(vec2(q.y+6.9,q.z),1.45,e),bog(vec2(q.y-3.2,q.z),1.45,e)));}
/* Raum als Kasten mit Satteldach: Weg bis zur Hülle */
float raum(vec3 p,vec3 d){float t=60.;if(d.y>.001)t=min(t,(7.8-p.y)/d.y);else if(d.y<-.001)t=min(t,(-11.5-p.y)/d.y);if(d.x<-.001)t=min(t,(-17.2-p.x)/d.x);else if(d.x>.001)t=min(t,(20.-p.x)/d.x);
 for(int i=0;i<2;i++){float s=i==0?.35233:-.35233,k=d.z+s*d.y;if(k>.001){float h=(10.55-p.z-s*(p.y+1.85))/k;if(h>0.)t=min(t,h);}}return max(t,.01);}
`;
/* Wellenfeld als Kachel (7 m): Steigung, Höhe, Kaustik aus der Krümmung */
const WEL=HEAD+`in vec2 vQ;out vec4 o;uniform float uT;void main(){vec2 p=vQ*.5+.5,g=vec2(0);float h=0.,xx=0.,yy=0.,xy=0.;
 for(int i=0;i<26;i++){float f=float(i),a=6.2831853*(f*.618034+.13*sin(f*7.1)),r2=fract(sin(f*78.233+1.7)*2463.6345),kk=mix(2.4,20.,pow((f+.5)/26.,1.3));vec2 k=floor(kk*vec2(cos(a),sin(a))+.5);float l=max(length(k),1.);
  float am=.0120*pow(2.6/l,1.5),ph=6.2831853*dot(k,p)+uT*1.45*sqrt(l)+r2*6.2831853;vec2 K=k*.8975979;float s=sin(ph)*am;g+=K*am*cos(ph);h+=s;xx-=K.x*K.x*s;yy-=K.y*K.y*s;xy-=K.x*K.y*s;}
 const float q=1.05;float det=(1.+q*xx)*(1.+q*yy)-q*q*xy*xy;o=vec4(clamp(g*2.+.5,0.,1.),clamp(h*6.+.5,0.,1.),clamp(1./(abs(det)+.11)/6.,0.,1.));}`;
const WAS=`uniform sampler2D uWv;const mat2 RW=mat2(.8,.6,-.6,.8);
float kl(vec2 p,float l){return textureLod(uWv,p/7.,l).a*3.+textureLod(uWv,RW*p/9.3+.21,l).a*3.;}
vec2 gr(vec2 p,float l){return (texture(uWv,p/7.,l).rg-.5)*.5+((texture(uWv,RW*p/11.3+.37,l).rg-.5)*RW)*.42;}
float ka(vec2 p,float l){float a=texture(uWv,p/7.,l).a*6.,b=texture(uWv,RW*p/9.3+.21,l).a*6.;return a*b*.62+.18*(a+b);}
`;
const LAY=`uniform sampler2D uL[3],uS[3];uniform vec3 uW[3];uniform float uM[3],uShp;
vec3 lay(int i,vec2 u){vec3 a=vec3(0),b=vec3(0);if(i==0){if(uShp>0.)a=texture(uL[0],u).rgb;if(uShp<1.)b=kub(uS[0],u);}else if(i==1){if(uShp>0.)a=texture(uL[1],u).rgb;if(uShp<1.)b=kub(uS[1],u);}
 else{if(uShp>0.)a=texture(uL[2],u).rgb;if(uShp<1.)b=kub(uS[2],u);}return dec(mix(b,a,uShp),uM[i]);}
`;
/* Luft in Viertelauflösung: Sonnenstrahlen am Tag, Dunst über dem Wasser bei Nacht */
const LUFT=HEAD+COM+BahnGL.CAMU+FEN+`in vec2 vQ;out vec4 o;uniform float uT,uHD,uDay,uWm;uniform vec4 uSun;uniform vec3 uSl,uTu;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 D=ray(vQ*.5+.5),d=normalize(D),c=vec3(0);float j=ign(gl_FragCoord.xy);
 if(uDay>.5){float t1=raum(uE,d);if(d.z<0.)t1=min(t1,-uE.z/d.z);const int N=20;float dt=t1/float(N),s=0.;for(int i=0;i<N;i++){vec3 p=uE+d*(float(i)+j)*dt;float f=fen(p,uSun.xyz,uWm,.10);if(f>.001)s+=f*(.45+1.1*n2(p.xz*.42+vec2(uT*.05,p.y*.3-uT*.03)));}
  float ph=.30+1.7*pow(max(dot(d,uSun.xyz),0.),3.);c=uSl*uSun.w*s*dt*ph*.0135;}
 else if(d.z<-.01){float ta=max(0.,(uE.z-1.7)/-d.z),tb=-uE.z/d.z;const int N=8;float dt=(tb-ta)/float(N);for(int i=0;i<N;i++){vec3 p=uE+d*(ta+(float(i)+j)*dt);vec2 e=smoothstep(vec2(13.6,6.4),vec2(11.,4.),abs(p.xy));float n=fbm(p.xy*.42+vec2(uT*.07,-uT*.045)+p.z*.35);c+=uTu*e.x*e.y*exp(-p.z*1.5)*smoothstep(.34,.80,n)*min(dt,2.)*.17;}}
 o=vec4(uHD>.5?c:c/(1.+c),1.);}`;
const BAD=HEAD+COM+BahnGL.CAMU+FEN+PFAD+WAS+LAY+`in vec2 vQ;out vec4 o;uniform float uT,uDay,uHD,uPx,uWm;uniform sampler2D uGeo,uRef,uAir,uLed;uniform vec4 uRun[2];uniform vec3 uRc[2];
uniform vec4 uTaf;uniform vec3 uTa2;uniform vec4 uSun;uniform vec3 uSl,uTu;uniform vec4 uKa;/* Kaustik Sonne, Lampen, Schimmer an Wand und Decke, Wellen */uniform vec4 uAl;/* Himmelshelligkeit, Stärke der Spuren */uniform vec4 uRu;
`+BahnGL.TAFL+`
vec3 schein(vec2 p,float h2){vec3 l=vec3(0);for(int i=0;i<2;i++){vec4 R=uRun[i];if(R.w<=0.)continue;for(int j=0;j<2;j++){vec3 s=spur(p,R,j);float e=smoothstep(-1.1,.9,s.x)*exp(-max(s.x,0.)/(R.z*.42))*smoothstep(R.z,R.z*.55,s.x);l+=uRc[i]*R.w*(e*.95/(s.y*s.y+h2)+(j==0?2.1/pow(s.x*s.x+s.y*s.y+h2,1.5):0.)*h2);}}return l;}
void main(){
 vec2 q=vQ*.5+.5;vec3 D=ray(q);float t=D.z<-.02?min(-uE.z/D.z,40.):40.,w;vec2 b;vec4 g=vec4(0);
 for(int i=0;i<4;i++){b=base(uE+D*t,w);g=texture(uGeo,tuv(b));float iz=g.r*g.r*.2+max(0.,-b.y/uE0.z);float z=1./max(iz,1./60.);vec3 P=uE0+(uF0+uR0*b.x+vec3(0,0,b.y))*z;t=clamp(dot(P-uE,uF),1.2,60.);}
 vec3 P=uE+D*t,c=vec3(0);b=base(P,w);vec2 u=tuv(b);vec2 wp=(uE+D*(-uE.z/min(D.z,-.001))).xy;float wm=(b.y<uBox.z+.01?0.:g.b)*step(D.z,-.001)*smoothstep(12.56,12.50,abs(wp.x))*smoothstep(5.06,5.,abs(wp.y));
 if(wm<.995){
  vec3 a0=lay(0,u)*uW[0],a1=lay(1,u)*uW[1],a2=lay(2,u)*uW[2];float up=smoothstep(.35,1.6,P.z);
  if(uDay<.5){float k=pow(kl(P.xy*.36+vec2(P.z*.13,-P.z*.09),2.6),1.8);a2*=mix(1.,k,uKa.z*up);}
  else if(up>0.&&uSun.w>0.){vec2 W=P.xy+uSun.xy/uSun.z*P.z;float f=smoothstep(12.5,12.,abs(W.x))*smoothstep(5.,4.6,abs(W.y));if(f>0.){f*=fen(vec3(W,0.),uSun.xyz,uWm,.35);c+=min(a0/uAl.rgb,vec3(.9))*uSl*uSun.w*f*ka(P.xy*.42,.6)*uKa.z*up;}}
  c+=a0+a1+a2;
 }
 if(wm>.005){
  vec3 d=normalize(D);float ts=-uE.z/min(D.z,-.001);vec2 p=(uE+D*ts).xy;vec2 gw=gr(p,0.)*uKa.w;float fo=0.;
  /* Kielwasser: Keil, Querwellen, aufgewühlte Mitte */
  for(int i=0;i<2;i++){vec4 R=uRun[i];if(R.w<=0.)continue;for(int j=0;j<2;j++){vec3 s=spur(p,R,j);float a=s.x,y=abs(s.y),n=sign(s.y);if(a<-1.2||a>26.)continue;
    float v=exp(-pow((y-.34*a-.05)/(.20+.065*a),2.))*exp(-a*.13)*smoothstep(-.3,1.,a),ph=5.6*(y*.80+a*.60);gw+=vec2(-s.z*.55,n*.83)*cos(ph)*v*(uDay>.5?.15:.115)*R.w;
    float m=exp(-y*y*4.5)*exp(-a*.28)*smoothstep(-.35,.25,a);gw+=vec2(s.z,0.)*cos(a*4.4)*exp(-y*y*.9)*exp(-a*.22)*smoothstep(0.,.8,a)*.045*R.w;fo=max(fo,m*R.w);}}
  if(fo>.01)gw+=gr(p*4.3+vec2(uT*.4,0.),0.)*fo*2.6;
  vec3 N=normalize(vec3(-gw,1.)),r0=refract(d,vec3(0,0,1),.75),r1=refract(d,N,.75);
  float tt=1.9/max(-r0.z,.05);if(r0.y>0.)tt=min(tt,(5.-p.y)/r0.y);else tt=min(tt,(-5.-p.y)/min(r0.y,-.001));if(r0.x<0.)tt=min(tt,(-12.5-p.x)/r0.x);else tt=min(tt,(12.5-p.x)/max(r0.x,.001));tt=max(tt,.02);
  float ww;vec2 pp=clamp(p+(r1.xy-r0.xy)*tt,vec2(-12.46,-4.96),vec2(12.46,4.96)),u1=tuv(base(vec3(pp,0.),ww));if(texture(uGeo,u1).b<.75)u1=mix(u1,u,.8);if(texture(uGeo,u1).b<.5)u1=u;
  vec2 F=p+r1.xy*tt;vec3 a0=lay(0,u1)*uW[0],a1=lay(1,u1)*uW[1],a2=lay(2,u1)*uW[2];float k=ka(F,.3);
  if(uDay>.5){a1*=mix(1.,k*1.1,uKa.x);a0*=mix(1.,k,.22);}else{a1*=mix(1.,k,uKa.y);a2*=mix(1.,k,uKa.y*.62);}
  vec3 cr=a0+a1+a2;vec3 alb=min(a0/uAl.rgb,vec3(.85));cr+=alb*schein(F,2.2)*uAl.w*mix(1.,k,.6);
  cr*=exp(-vec3(.30,.040,.022)*tt*.5);cr+=uTu*(1.-exp(-tt*.11));
  /* Leuchten der Schwimmer im Wasser */
  cr+=schein(p+r1.xy*.5,.16)*vec3(.55,.95,1.)*uAl.w*.105;
  /* Spiegelung: Strahl gegen die Raumhülle, Farbe aus dem Bild */
  vec3 R=reflect(d,N);R.z=max(R.z,.02);R=normalize(R);vec3 S=vec3(p,0.),H=S+R*raum(S,R);float wh;vec2 bh=base(H,wh);vec2 uh=tuv(clamp(bh,uBox.xz+.004,uBox.yw-.004));
  vec3 rf=uTu;if(wh>.5){float fs=smoothstep(12.,21.,ts);rf=dec(texture(uS[0],uh).rgb,uM[0])*uW[0]+dec(texture(uS[1],uh).rgb,uM[1])*uW[1]+dec(texture(uS[2],uh).rgb,uM[2])*uW[2];if(fs>0.)rf=mix(rf,lay(0,uh)*uW[0]+lay(1,uh)*uW[1]+lay(2,uh)*uW[2],fs);}rf=min(rf,vec3(mix(2.2,40.,smoothstep(11.,20.,ts))));rf+=board(S,R,60.,.02,false)*smoothstep(11.,24.,ts)*.7;
  vec2 of=vec2(dot(N.xy,uR.xy),dot(N.xy,uF.xy)*2.2)*.75/ts;vec2 sz=vec2(uWin.y-uWin.x,uWin.w-uWin.z);rf+=textureLod(uRef,q+of/sz,1.3).rgb*1.5+textureLod(uRef,q+of*1.6/sz,2.6).rgb*2.2;
  if(uSun.w>0.){float f=fen(S,R,uWm,.12),gl=max(dot(R,uSun.xyz),0.);rf+=uSl*uSun.w*f*(pow(gl,2200.)*130.+pow(gl,180.)*2.2);}
  float Fr=.02+.98*pow(1.-clamp(dot(-d,N),0.,1.),5.);vec3 cw=mix(cr,rf,min(Fr,.92));
  /* Schaum am Kopf und an der Spur */
  if(fo>.02){float n=n2(p*vec2(1.9,5.)+vec2(0.,uT*.25))*.5+n2(p*vec2(5.5,13.)+uT*.3)*.32+n2(p*vec2(17.,31.))*.18;float f=smoothstep(.50,1.12,n+fo*.62)*smoothstep(.02,.4,fo);vec3 fc=(uDay>.5?uAl.rgb*1.45+uSl*uSun.w*.34*(.25+fen(S,uSun.xyz,uWm,.3)):uTu*1.1)+schein(p,.30)*uAl.w*.16;cw=mix(cw,fc,f*(uDay>.5?.80:.72));}
  c=mix(c,cw,wm);
 }
 c+=board(uE,D,t*1.03+.35,.0045,false);{vec2 e=1.1/vec2(textureSize(uAir,0));c+=(texture(uAir,q+e*vec2(-1.,-.4)).rgb+texture(uAir,q+e*vec2(.4,-1.)).rgb+texture(uAir,q+e*vec2(1.,.4)).rgb+texture(uAir,q+e*vec2(-.4,1.)).rgb)*(uHD>.5?.25:.35);}
 vec2 rq=(q-uRu.xy)/uRu.zw;float ru=exp(-dot(rq*rq,vec2(1.)));c=uDay>.5?mix(c,max(c,uAl.rgb*1.30),ru*.42):c*(1.-.62*ru);
 c=max(c,0.);o=vec4(uHD>.5?min(c,vec3(60.)):c/(1.+c),1.);}`;
/* steht etwas aus dem Bild vor dem Punkt? */
const FREI=BahnGL.CAMU+`in vec3 vP;uniform sampler2D uGeo;float frei(){float w;vec2 b=base(vP,w);if(b.y<uBox.z+.01)return 1.;float r=texture(uGeo,tuv(b)).r;return smoothstep(-.35,-.15,1./max(r*r*.2+max(0.,-b.y/uE0.z),.001)-w);}
`;
const HAND=`vec3 pt(vec4 R,int k,float d){float m=max(R.x-d,0.);vec3 h=pth(m,R.y);float s=h.z,x,y,z,q=m<PL?9.:mod(m,PL),gl=smoothstep(1.4,3.4,q)*smoothstep(PL+.2,PL-.7,q),un=1.-smoothstep(.2,2.6,q);if(k<2){float th=m*2.92+(k==0?0.:3.14159265);x=h.x+s*mix(.55,.46*cos(th),gl);y=h.y+(k==0?.30:-.30)*mix(.25,1.,gl);z=mix(-.22,.10+.44*sin(th),gl);}
 else if(k==2){x=h.x+s*.2;y=h.y;z=.10+.035*sin(m*5.84)-.30*un;}else{float th=m*11.7+(k==3?0.:3.14159265);x=h.x-s*min(1.05,.2+q*.4);y=h.y+(k==3?.13:-.13);z=.02+.085*sin(th)*(1.-un)-.28*un;}return vec3(clamp(x,-12.42,12.42),y,z);}
`;
/* Lichtspuren: Handgelenke ziehen Schleifen, Hüfte und Füße gleiten, wie bei einer Langzeitbelichtung */
const VTB=HEAD+PFAD+`uniform mat4 uVP;uniform vec3 uPx;uniform vec4 uRun[2];uniform vec3 uRc[2];uniform float uMir,uT,uDy;out vec3 vD,vP;out vec4 vC;out float vS;out float vH;
`+HAND+`void main(){const float N=420.;int r=gl_InstanceID/5,k=gl_InstanceID%5;float j=float(gl_VertexID/2),sd=float(gl_VertexID&1)*2.-1.;vec4 R=uRun[r];float f=j/N,d=R.z*pow(f,1.15);vec3 a=pt(R,k,d),b=pt(R,k,d+.03);float uw=smoothstep(-.06,.03,a.z);vP=a;if(uMir>.5){a.z=-a.z;b.z=-b.z;}
 vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.);vec2 v=(B.xy/B.w-A.xy/A.w)*uPx.xy;float l=length(v);vec2 n=l>1e-5?vec2(-v.y,v.x)/l:vec2(0.,1.);float hd=exp(-d*1.5),K=k<2?1.:k==2?1.15:.42,wd=(k==2?.030:.024)*(1.+1.3*hd)*uPx.z/A.w*smoothstep(-.01,.16,d),mi=uMir>.5?1.5:.8,g=1.;if(uDy>.5){wd*=.62;mi=.62;}mi*=smoothstep(-.004,.05,d);if(wd<mi){g=mix(wd/mi,1.,.35);wd=mi;}
 float ex=uDy>.5?1.+1./wd:uMir>.5?4.2:3.2;A.xy+=n*sd*wd*ex/uPx.xy*A.w;gl_Position=R.w>0.&&A.w>.3?A:vec4(2.,2.,2.,1.);vS=sd*ex;float I=K*exp(-d/(R.z*.45))*smoothstep(R.z,R.z*.62,d)*R.w*g*(uMir>.5?uw:mix(.05,1.,uw));vC=vec4(uRc[r],I*(1.+2.4*hd));vH=hd;vD=vec3(n,wd);if(uDy>.5)vC=vec4(uRc[r],smoothstep(R.z,R.z*.25,d)*R.w*mix(.16,1.,uw)*(k>2?.55:1.));}`;
/* am Tag: helle Seidenfäden mit farbigem Saum */
const FTN=HEAD+FREI+`in vec4 vC;in float vS,vH;out vec4 o;uniform float uHD,uMir,uGl;void main(){float g=exp(-vS*vS*(uMir>.5?.55:1.05)),k=uMir>.5?0.:exp(-vS*vS*5.5);vec3 w=mix(vec3(1.),vC.rgb/max(max(vC.r,vC.g),max(vC.b,.001)),.35);vec3 c=(vC.rgb*g*.95+w*k*(1.9+2.2*vH))*vC.a*uGl*(uMir>.5?1.:frei());o=vec4(uHD>.5?c:c/(1.+c),0.);}`;
const FTB=HEAD+FREI+`in vec4 vC;in float vS,vH;in vec3 vD;out vec4 o;uniform vec3 uSl,uAm;uniform float uHD;void main(){float w=max(vD.z,.62),e=(1.+1./w),x=abs(vS)*w,k=smoothstep(w*.62+.6,w*.62-.6,x),b=smoothstep(w+1.6,w-.4,x);vec3 li=uAm*1.25+uSl*.9,c=mix(vC.rgb*vC.rgb*li*.55,mix(vC.rgb,vec3(1.),.55+.4*vH)*li,k);float a=vC.a*max(k,b*.62)*frei();o=vec4((uHD>.5?c:c/(1.+c))*a,a);}`;
/* Tropfen: an den Händen geboren, fallen im Bogen zurück */
const VSP=HEAD+COM+PFAD+`out vec3 vP;uniform mat4 uVP;uniform vec3 uPx;uniform vec4 uRun[2];uniform vec3 uRc[2];uniform vec2 uAge;uniform float uDy;out vec4 vC;
`+HAND+`void main(){int r=gl_VertexID/130;float i=float(gl_VertexID%130);vec4 R=uRun[r];float mb=(floor(R.x/.034)-i)*.034,ag=(R.x-mb)/7.7+(r==0?uAge.x:uAge.y),id=mb/.034;vec3 h=vec3(h21(vec2(id,1.7)),h21(vec2(id,5.3)),h21(vec2(id,9.1)));
 int k=h.x<.5?0:1;vec4 Q=R;Q.x=mb;vec3 p=pt(Q,k,0.),b=pth(mb,R.y);float up=smoothstep(.0,.22,p.z)*step(p.z,.52);vec3 v=vec3(b.z*(1.5+2.4*h.y),(h.z-.5)*2.6,.5+2.1*h.x*h.y);p+=v*ag-vec3(0.,0.,4.9*ag*ag);
 vP=p;vec4 A=uVP*vec4(p,1.);float on=R.w*up*step(0.,p.z)*step(0.,mb)*smoothstep(.55,.25,ag);gl_Position=on>.01?A:vec4(2.,2.,2.,1.);gl_PointSize=clamp(uPx.z*(.009+.016*h.z*h.z*h.z)/A.w*2.,1.2,5.);vC=vec4(uRc[r],on*(.35+.65*h.y));}`;
const FSP=HEAD+FREI+`in vec4 vC;out vec4 o;uniform vec3 uSl,uAm;uniform float uHD,uDy;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p),a=smoothstep(1.,.35,d)*vC.a*frei();if(uDy>.5){vec3 c=(uAm*1.3+uSl*(.5+2.2*exp(-dot(p-vec2(.25,-.3),p-vec2(.25,-.3))*7.)));o=vec4((uHD>.5?c:c/(1.+c))*a*.85,a*.7);}else{vec3 c=mix(vC.rgb,vec3(1.),.4)*a*1.1;o=vec4(uHD>.5?c:c/(1.+c),0.);}}`;
return{WEL,LUFT,BAD,VTB,FTN,FTB,VSP,FSP};
})();
