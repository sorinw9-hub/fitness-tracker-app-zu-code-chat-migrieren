/* ============ Bahn: das kleine Stadion neben der Halle ============
   Vorgerechnete Lichtlagen (b/track-*.webp, Modell in tools/halle/stadion.py; im Winter b/track-winter-*.webp aus winter.py) werden wie in der Halle live gemischt; Himmel, Wolken, Lichtkegel,
   Nebel, Lichtspuren, Bänder, Spiegelungen und die Anzeigetafel entstehen hier. Koordinaten wie im Modell: x Gerade, y Tiefe, z oben. */
const BahnGL=(()=>{
const {HEAD,COM}=GLSL;
/* Bahnkoordinaten: s ab Ziel gegen den Uhrzeigersinn, o Abstand von der Innenkante */
const TRK=`
const float TA=36.,TR0=25.,TLW=2.05,TRM=26.025,TCU=81.7599,TOT=307.5198;
vec2 trk(vec2 p){if(p.x>TA)return vec2(atan(p.x-TA,-p.y)*TRM,length(p-vec2(TA,0.))-TR0);
 if(p.x<-TA)return vec2(TCU+72.+atan(-p.x-TA,p.y)*TRM,length(p+vec2(TA,0.))-TR0);
 return p.y>0.?vec2(TCU+TA-p.x,p.y-TR0):vec2(2.*TCU+108.+p.x,-p.y-TR0);}
vec2 trp(float s,float o){s=mod(s,TOT);float r=TR0+o;if(s<TCU){float p=s/TRM;return vec2(TA+sin(p)*r,-cos(p)*r);}s-=TCU;
 if(s<72.)return vec2(TA-s,r);s-=72.;if(s<TCU){float p=s/TRM;return vec2(-TA-sin(p)*r,cos(p)*r);}return vec2(-TA+s-TCU,-r);}
`;
/* Himmel: Verlauf, Schein am Horizont, ziehende Wolken, nachts Sterne */
const SKY=`
uniform vec3 uSk[6];/* oben, Horizont, Schein, Wolke hell, Wolke dunkel, Wolkensaum */uniform vec4 uSd;/* Richtung des Scheins xy, Schärfe, Höhe */uniform vec4 uSc;/* Bedeckung, Weichheit, Zug, Sterne */uniform float uSn;/* Sternraster je Radiant */
float n5(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 j=mod(i+1.,289.);i=mod(i,289.);return mix(mix(h21(i+.37),h21(vec2(j.x,i.y)+.37),f.x),mix(h21(vec2(i.x,j.y)+.37),h21(j+.37),f.x),f.y);}
float fb5(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*n5(p);p=m*p*2.03+11.7;a*=.5;}return s;}
vec3 sky(vec3 d,float px){
 d=normalize(d);float y=max(d.z,0.);vec2 h=normalize(d.xy);float az=max(dot(h,uSd.xy),0.);
 vec3 c=mix(uSk[1],uSk[0],1.-exp(-y*3.1));float g=pow(az,uSd.z)*exp(-y/uSd.w);c+=uSk[2]*g;
 if(uSc.w>0.){vec2 q=vec2(atan(d.y,d.x),asin(clamp(d.z,0.,1.)))*uSn;vec2 i=floor(q),f=fract(q);float r=h21(i+3.1);if(r>.80){vec2 o=vec2(h21(i+7.7),h21(i+1.9))*.7+.15;float m=pow(h21(i+5.3),7.);float e=length((f-o)*vec2(cos(q.y/uSn),1.));float w=max(.030,px*uSn*.62);
   c+=mix(vec3(.72,.82,1.),vec3(1.,.86,.68),h21(i+9.))*exp(-e*e/(w*w))*(.10+2.1*m)*(.030/w)*(.80+.20*sin(uT*(1.5+4.*r)+r*90.))*uSc.w*smoothstep(.05,.34,y);}}
 vec2 p=d.xy/(d.z+.13)*.62+vec2(uSc.z*uT,uSc.z*.35*uT);vec2 wq=vec2(fb5(p*.55+3.),fb5(p*.55+9.4));float f=fb5(p*vec2(1.05,1.25)+wq*1.15);
 float k=smoothstep(uSc.x,uSc.x+uSc.y,f);if(k>.002){vec2 l=uSd.xy*.30;float f2=fb5(p*vec2(1.05,1.25)+wq*1.15+l);float lit=clamp((f-f2)*2.6+.5,0.,1.);
  vec3 w=mix(uSk[4],uSk[3],lit*lit*(3.-2.*lit));w+=uSk[5]*g*(1.4-k)*1.2+uSk[5]*pow(1.-abs(k*2.-1.),2.)*.12*az;c=mix(c,w,k*smoothstep(0.,.10,y)*.92);}
 return c;}
`;
const CAMU=`uniform vec3 uE,uF,uR,uU,uE0,uF0,uR0;uniform vec4 uWin,uBox;
vec3 ray(vec2 q){return uF+uR*mix(uWin.x,uWin.y,q.x)+uU*mix(uWin.z,uWin.w,q.y);}
vec2 base(vec3 P,out float w){vec3 q=P-uE0;w=dot(q,uF0);return vec2(dot(q,uR0),q.z)/max(w,.01);}
vec2 tuv(vec2 t){float b=uBox.z+.006;if(t.y<b)t.y=b+(b-t.y)*.42;return vec2((t.x-uBox.x)/(uBox.y-uBox.x),(uBox.w-t.y)/(uBox.w-uBox.z));}
`;
const LAMP=`uniform vec4 uLp[4];uniform vec3 uLc[4];uniform vec3 uLa[4];`;/* Ort + Stärke, Farbe, Richtung */
/* Lichtkegel und Bodennebel in Viertelauflösung */
const AIR=HEAD+COM+TRK+CAMU+LAMP+`in vec2 vQ;out vec4 o;uniform float uT,uHD;uniform sampler2D uGeo;uniform vec4 uFog;/* Dichte, Bodennebel, -, - */
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec3 D=ray(vQ*.5+.5);float L=length(D);vec3 d=D/L;float tg=d.z<-.001?-uE.z/d.z:900.;float t1=min(tg,300.);vec3 c=vec3(0);float j=ign(gl_FragCoord.xy);
 float t0=d.z<0.?max(0.,(uE.z-60.)/-d.z):0.;const int N=14;float dt=(t1-t0)/float(N);
 for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dt;vec3 p=uE+d*t;if(p.z>62.)break;float n=.55+.9*n2(p.xy*.035+vec2(uT*.16,p.z*.05))*n2(p.xy*.011-uT*.03+p.z*.02+4.);
  for(int k=0;k<4;k++){if(uLp[k].w<=.001)continue;vec3 l=uLp[k].xyz-p;float r=length(l);l/=r;float a=dot(-l,uLa[k]);float s=smoothstep(.52,.93,a);float ph=.55+1.5*pow(max(dot(-l,-d),0.),5.);
   c+=uLc[k]*uLp[k].w*s*ph*n*exp(-r*.012)/(r*r+16.)*dt;}}
 vec3 P=uE+d*tg;if(d.z<-.02&&tg<420.){float e=length(vec2(max(0.,abs(P.x)-TA),P.y));vec2 q=P.xy*.032+vec2(uT*.035,-uT*.014);float m=fbm(q+fbm(q*1.7)*.9);m=smoothstep(.40,.86,m)*smoothstep(60.,22.,e);float lit=0.;for(int k=0;k<4;k++)lit+=uLp[k].w;
  c+=uLc[0]*uFog.y*m*(.05+lit*.30)*min(1./-d.z,4.5)*(.6+.4*uFog.x);}
 c*=uFog.x;o=vec4(uHD>.5?c:c/(1.+c),1.);}`;
const TAFL=`/* Tafel: Schnitt mit der Vorderseite */
vec3 board(vec3 E,vec3 D,float lim,float bl,bool sp){vec2 n=vec2(sin(uTa2.y),-cos(uTa2.y)),X=vec2(cos(uTa2.y),sin(uTa2.y));float dn=dot(D.xy,n);if(dn>-.0001)return vec3(0);float t=dot(uTaf.xy+n*.07-E.xy,n)/dn;if(t<0.||t>lim)return vec3(0);
 vec3 h=E+D*t;vec2 u=vec2(dot(h.xy-uTaf.xy,X)/uTaf.z*.5+.5,(h.z-uTa2.x)/(2.*uTaf.w));vec2 m=smoothstep(vec2(-.004-bl),vec2(.004+bl),u)*smoothstep(vec2(1.004+bl),vec2(.996-bl),u);float a=m.x*m.y;if(a<=0.)return vec3(0);
 u.y=1.-u.y;vec3 c=vec3(0);for(int i=0;i<6;i++){float w=float(i)*2.399;vec2 f=sp?vec2((float(i)-2.5)*.35,(float(i)-2.5)*2.2):vec2(cos(w),sin(w)*2.27)*sqrt((float(i)+.5)/6.);c+=texture(uLed,u+f*bl).rgb;}return (c/6.*c/6.*1.4+vec3(.004,.0042,.005))*a*uTa2.z;}
`;
/* Bild */
const MAIN=HEAD+COM+TRK+`uniform float uT;`+SKY+CAMU+LAMP+GLSL.FEUER+`in vec2 vQ;out vec4 o;
uniform sampler2D uL[5],uS[5],uGeo,uDu,uRef,uAir,uLed;uniform vec3 uW[5];uniform float uM[5],uShp,uDay,uHD,uWet,uDk;uniform vec4 uRun[2];uniform vec3 uRc[2];
uniform vec4 uTaf;uniform vec3 uTa2;/* x,y,halbe Breite,halbe Höhe | Unterkante, Drehung, Helligkeit */uniform vec3 uFc,uFs;uniform vec4 uHz;/* Dunst: Dichte, ab, Schein, Wolkenschatten */uniform vec4 uSun;uniform vec4 uAl;uniform float uPx;uniform vec4 uGap;uniform vec4 uSch;/* Winter, Schneefall, Herbst, Frühling */uniform vec3 uRa,uRb,uBl;/* Rauch: im Licht, im Schatten; Schein des Feuerwerks */
/* Rauchfahne über dem Schornstein der Halle, in der Ebene quer zum Blick; li: Lichtseite */
const vec3 SCH=vec3(45.47,91.94,33.3);
float rauch(vec3 D,out float li){li=0.;vec3 n=normalize(vec3(uF.xy,0.));float k=dot(D,n);if(k<.05)return 0.;vec3 X=uE+D*(dot(SCH-uE,n)/k)-SCH;float h=X.z;if(h<-.6||h>70.)return 0.;float x=dot(X.xy,normalize(uR.xy)),y=max(h,0.);
 float cx=-(y*.38+y*y*.0095)+(n2(vec2(y*.060-uT*.17,1.7))-.5)*y*.46,r=1.75+y*.215,q=(x-cx)/r;if(abs(q)>2.1)return 0.;vec2 u=vec2(q*1.15,y*.105-uT*.30);float w=fbm(u*1.9+3.),f=fbm(u+w*1.05);
 li=clamp(.46+q*.34+(f-w)*1.7,0.,1.);return exp(-q*q*1.35)*smoothstep(.16,.52,f+.20*exp(-q*q*3.)-.04)*exp(-y*.026)*smoothstep(-.6,.5,h);}
vec3 lay(int i,vec2 u){vec3 a=vec3(0),b=vec3(0);
 if(i==0){if(uShp>0.)a=texture(uL[0],u).rgb;if(uShp<1.)b=kub(uS[0],u);}else if(i==1){if(uShp>0.)a=texture(uL[1],u).rgb;if(uShp<1.)b=kub(uS[1],u);}
 else if(i==2){if(uShp>0.)a=texture(uL[2],u).rgb;if(uShp<1.)b=kub(uS[2],u);}else if(i==3){if(uShp>0.)a=texture(uL[3],u).rgb;if(uShp<1.)b=kub(uS[3],u);}
 else{if(uShp>0.)a=texture(uL[4],u).rgb;if(uShp<1.)b=kub(uS[4],u);}return dec(mix(b,a,uShp),uM[i]);}
`+TAFL+`void main(){
 vec2 q=vQ*.5+.5;vec3 D=ray(q);float t=D.z<-.02?min(-uE.z/D.z,900.):900.,w;vec2 b;vec4 g=vec4(0);
 for(int i=0;i<4;i++){b=base(uE+D*t,w);g=texture(uGeo,tuv(b));float iz=g.r*g.r*.025+max(0.,-b.y/uE0.z);float z=1./max(iz,1./900.);vec3 P=uE0+(uF0+uR0*b.x+vec3(0,0,b.y))*z;t=clamp(dot(P-uE,uF),6.,900.);}
 vec3 P=uE+D*t;b=base(P,w);vec2 u=tuv(b);
 /* Laub im Wind */
 float lf=g.b*g.g;if(lf>.02){float gu=n2(P.xy*.02+uT*.25);u+=vec2(sin(uT*1.7+P.x*.5+P.z*.35)+.6*sin(uT*3.1+P.y*.9),.45*sin(uT*2.1+P.y*.6+P.z*.4))*(.35+gu)*.00042*lf*smoothstep(1.,9.,P.z+lf*4.);}
 vec3 sk=lay(0,u),c=sk*uW[0];float al=b.y>uBox.w-.004?0.:g.g;float gnd=(1.-smoothstep(.0,.05,g.r))*step(D.z,-.02);
 float th=t;/* geglättete Entfernung aus dem Renderer: Baumkronen lassen den fernen Dunst durch. Ohne sie die Tiefenkarte, um deren Aufweitung (ein Pixel für die Kamerafahrt) verkleinert */
 {float ko=(h21(gl_FragCoord.xy+17.)-.5)/255.;if(uDk>.5)th=-600.*log(max(1.-(texture(uDu,u).r+ko)*.77687,.2232));
 else if(t>uHz.y+20.&&al>.004){vec2 px=1./vec2(textureSize(uGeo,0));float r=min(min(texture(uGeo,u).r,min(texture(uGeo,u+vec2(px.x,0)).r,texture(uGeo,u-vec2(px.x,0)).r)),min(texture(uGeo,u+vec2(0,px.y)).r,texture(uGeo,u-vec2(0,px.y)).r));r=max(0.,r+ko);th=max(t,min(900.,1./max(r*r*.025+max(0.,-b.y/uE0.z),1./900.)));}}
 float cs=1.;if(uHz.w>0.){vec2 cq=(uE+D*mix(t,th,step(170.,t))).xy*.0075+vec2(uT*.020,uT*.007);cs=mix(1.,smoothstep(.70,.38,fbm(cq+fbm(cq*1.6)*.5)),uHz.w*mix(1.,.38,smoothstep(190.,420.,th)));}
 vec2 sr=trk(P.xy);float onT=gnd*step(0.,sr.y)*smoothstep(16.9,16.7,sr.y);
 /* Schatten der Bänder am Tag */
 float sh=1.;if(uDay>.5&&gnd>.1&&uSun.w>0.){vec2 s1=trk(P.xy+uSun.xy/uSun.z*2.5);for(int i=0;i<2;i++){vec4 r=uRun[i];if(r.w<=0.)continue;float dd=mod(r.x-sr.x-.5*(mod(s1.x-sr.x+TOT*.5,TOT)-TOT*.5),TOT),dl=s1.y-sr.y;float k=(r.y-sr.y)/(abs(dl)<.02?.02*sign(dl+1e-5):dl)*2.5;
   float wv=.22*sin(dd*.55+uT*1.6)+.14*sin(dd*.23-uT*.9);k+=wv/max(abs(dl),.3)*2.;float a=smoothstep(.25,.65,k)*smoothstep(2.5,2.05,k)*smoothstep(r.z,r.z*.55,dd)*smoothstep(0.,1.2,dd);sh*=1.-.72*a*r.w;}}
 vec3 di=lay(1,u)*uW[1]*(uDay>.5?cs*sh:1.);c+=di;
 if(uDay<.5){di=lay(2,u)*uW[2]+lay(3,u)*uW[3];c+=di+lay(4,u)*uW[4];}
 float wet=0.,schn=0.;const vec3 Y=vec3(.3,.59,.11);
 if(uSch.x>.5&&al>.01){/* Winter: die Schneedecke steckt in den Lagen. Hier nur noch: wo liegt Schnee (bleibt matt), einzelne Kristalle blitzen auf */
  schn=smoothstep(.30,.62,dot(clamp(sk/uAl.rgb,vec3(0.),vec3(1.)),Y));
  if(t<150.&&schn>.1&&onT<.5&&D.z<-.02){vec2 gq=P.xy*1.15,gk=floor(gq);float gh=h21(gk);if(gh>.84){vec2 ge=fract(gq)-.5-(vec2(h21(gk+3.3),h21(gk+8.8))-.5)*.8;float gr=max(1.15*uPx*t,.018),tw=pow(max(sin(uT*(.7+1.6*fract(gh*91.))+gh*300.+dot(uR.xy,gk)*.3),0.),14.);c+=di*(uDay>.5?7.:10.)*smoothstep(gr,0.,length(ge*vec2(1.,.55)))*tw*schn;}}}
 else if(uSch.z+uSch.w>.001&&al>.01){/* Herbst und Frühling: Laub aus der Eigenfarbe schätzen und umfärben */
  vec3 a0=clamp(sk/uAl.rgb,vec3(.004),vec3(.9));float fol=smoothstep(1.02,1.22,a0.g/a0.r)*(1.-gnd)*smoothstep(18.5,21.,sr.y),n=n2(P.xy*.09+7.);
  c*=mix(vec3(1.),mix(vec3(2.1,1.05,.30),vec3(2.5,.70,.22),n),fol*uSch.z*(.45+.55*n));c*=mix(vec3(1.),vec3(2.6,1.5,2.2),fol*uSch.w*smoothstep(.52,.70,n));}
 if(uFn>0)c+=clamp(sk/uAl.rgb,vec3(0.),vec3(1.))*uBl;
 if(gnd>.01){
  /* Licht der Spuren auf dem Boden: Farbe des Bodens aus der Himmelslage geschätzt */
  vec3 alb=min(sk/uAl.rgb,vec3(.9));vec3 tl=vec3(0);
  if(uDay<.5)for(int i=0;i<2;i++){vec4 r=uRun[i];if(r.w<=0.)continue;float dd=mod(r.x-sr.x,TOT);if(dd>TOT-24.)dd-=TOT;float x=sr.y-r.y,e=smoothstep(-1.6,2.4,dd)*exp(-max(dd,0.)/(r.z*.55))*smoothstep(r.z,r.z*.6,dd);
   float hd=dd*dd+x*x+3.2;tl+=uRc[i]*r.w*(e*2.9/(x*x+2.6)+7./(hd*sqrt(hd)));}
  c+=alb*tl*gnd*uAl.w;
  if(uGap.w>0.){float a=mod(uGap.y-sr.x+3.,TOT)-3.,L=uGap.x,x=abs(sr.y-uGap.z);float dash=smoothstep(.40,.46,abs(fract(a/1.55)-.5)*-1.+.86);float m=smoothstep(.13,.06,x)*step(0.,a)*step(a,L)*dash;c+=uFs*m*uGap.w*gnd;}
  wet=uWet*gnd*(onT>.5?1.:sr.y<0.?.16:.07)*(1.-schn)*(uSch.x>.5?step(.5,onT)*.85:1.);
  if(wet>.005){vec3 d=normalize(D);float cs_=-d.z,F=.022+.978*pow(1.-cs_,5.);float n=n2(P.xy*vec2(2.1,2.1))*.6+n2(P.xy*6.3)*.4,pu=smoothstep(.42,.70,fbm(P.xy*.21+2.));vec2 of=vec2(n-.5,(n2(P.yx*3.7)-.5)*2.4)*mix(.0062,.0016,pu);
   vec3 r=vec3(0);for(int i=0;i<5;i++){float k=(float(i)-2.)*.5;r+=texture(uRef,q+of+vec2(0.,k*mix(.013,.002,pu))).rgb*(1.-abs(k)*.45);}r/=3.65;
   if(onT>.5&&P.y>18.)r+=board(P,vec3(d.xy+of.x*.6,-d.z),400.,.05,true)*.8;c+=r*F*wet*mix(3.0,4.6,pu);}
 }
 c+=board(uE,D,t*1.03+1.5,.0045,false);
 /* Dunst nach Tiefe, Himmel dahinter */
 vec3 dn=normalize(D);vec3 fc=uFc+uFs*pow(max(dot(normalize(dn.xy),uSd.xy),0.),uSd.z*.8)*uHz.z;float fa=1.-exp(-max(th-uHz.y,0.)*uHz.x);c=mix(c,fc,fa);if(uDay>.5)c=mix(c,uFc*vec3(1.12,1.02,.88),smoothstep(-.70,-1.12,b.y)*.34);
 {float li,ra=uSch.x>.5?rauch(D,li):0.;vec3 rc=mix(uRb,uRa,li);if(ra>0.&&t>177.)c=mix(c,rc,ra*.92);
 if(al<.999){vec3 h=sky(D,uPx);if(uFn>0)h+=feuer(b,uPx,uT)*5.5;c=mix(mix(h,rc,ra*.92),c,al);}}
 {vec2 e=.75/vec2(textureSize(uAir,0));c+=(texture(uAir,q+e).rgb+texture(uAir,q-e).rgb+texture(uAir,q+vec2(e.x,-e.y)).rgb+texture(uAir,q+vec2(-e.x,e.y)).rgb)*(uHD>.5?.25:.35);}
 if(uSch.y>.001){/* fallender Schnee in fünf Tiefen, von den Flutlichtern beschienen */
  for(int i=4;i>=0;i--){float fi=float(i),z=6.5+fi*fi*5.2;if(z>t&&al>.5)continue;vec3 X=uE+D*z;float s=mix(2.1,.42,fi*.25);
   vec2 g=vec2(dot(X,uR)+uT*(.55+.12*fi)+.35*sin(uT*.31+fi*2.),X.z+uT*(1.45+.10*fi))*s+fi*vec2(13.7,5.3),k=floor(g),e=fract(g)-.5;float h=h21(k+fi*17.),dn=min(1.,pow(uSn*.75/(s*z),2.));/* kleine Bilder: weniger ferne Flocken, sonst Grieseln */if(h>uSch.y*dn)continue;
   vec2 oo=(vec2(h21(k+3.1),h21(k+8.7))-.5)*.62+.06*vec2(sin(uT*1.3+h*40.),cos(uT*1.1+h*30.));float r=max(.013+.020*h21(k+5.5),.95*uPx*z),a=smoothstep(r,r*.15,length(e-oo)/s);if(a<=0.)continue;
   vec3 L=mix(vec3(dot(uFc,vec3(.3,.59,.11))),uFc,.45)*(uDay>.5?1.25:1.5);if(uDay<.5)for(int j=0;j<4;j++){vec3 v=uLp[j].xyz-X;L+=uLc[j]*uLp[j].w*70./(dot(v,v)+90.);}
   c=mix(c,max(L,c*1.12),a*(uDay>.5?.80:.72));}}
 /* Strahlen an den Lampen */
 if(uDay<.5)for(int k=0;k<2;k++){if(uLp[k].w<.01)continue;vec3 v=uLp[k].xyz-uE;float z=dot(v,uF);vec2 p=vec2(dot(v,uR),dot(v,uU))/z,m=vec2(mix(uWin.x,uWin.y,q.x),mix(uWin.z,uWin.w,q.y))-p;m.x-=0.;float r=length(m)+1e-5,s=0.;for(int i=0;i<3;i++){float a=float(i)*1.0472+.26;vec2 e=vec2(cos(a),sin(a));s+=exp(-abs(dot(m,vec2(-e.y,e.x)))*900.)*exp(-abs(dot(m,e))*46.);}
  c+=uLc[k]*uLp[k].w*(s*.42+.030*exp(-r*22.)+.05*exp(-r*70.)+exp(-abs(m.y)*700.)*exp(-abs(m.x)*13.)*.05);}
 c=max(c,0.);o=vec4(uHD>.5?min(c,vec3(60.)):c/(1.+c),1.);}`;
/* Lichtspuren: neun Linien je Läufer wie bei einer Langzeitbelichtung. Ohne Puffer, alles aus der Eckennummer */
const VTR=HEAD+TRK+`uniform mat4 uVP;uniform vec3 uPx;/* halbe Breite, halbe Höhe, Pixel je Einheit */uniform vec4 uRun[2];uniform vec3 uRc[2];uniform float uMir,uT,uDy;out vec3 vD;out vec4 vC;out float vS;out float vH;
const vec4 K1[9]=vec4[9](vec4(2.95,0.,.07,1.),vec4(2.70,.16,.10,.36),vec4(2.20,.50,.20,.46),vec4(2.05,-.50,.20,.46),vec4(1.75,.20,.12,.24),vec4(1.45,-.24,.14,.22),vec4(1.05,.36,.18,.30),vec4(.80,-.34,.20,.34),vec4(.45,.08,.10,.20));
const vec3 K2[9]=vec3[9](vec3(.50,0.,1.30),vec3(.34,1.3,.70),vec3(.42,0.,.95),vec3(.42,3.1416,.95),vec3(.30,.7,.6),vec3(.26,2.2,.6),vec3(.38,3.1416,.80),vec3(.38,0.,.85),vec3(.22,4.,.7));
vec3 pt(vec4 R,int k,float d){vec4 a=K1[k];vec3 b=K2[k];float q=R.x-d,w=q/6.4*6.2831853*b.x+b.y,s=sin(w);float dr=.09*sin(q*.17+float(k)*1.7)+.05*sin(q*.29+float(k)*2.9);float c=mix(.10,1.,smoothstep(0.,uDy>.5?11.:8.,d)),h=1.62+(a.x+dr+a.z*s-1.62)*c;return vec3(trp(q,R.y+(a.y+cos(w)*.10+dr)*c),h);}
void main(){const float N=170.;int r=gl_InstanceID/9,k=gl_InstanceID%9;float j=float(gl_VertexID/2),sd=float(gl_VertexID&1)*2.-1.;vec4 R=uRun[r];float f=j/N,d=R.z*pow(f,1.45);
 vec3 a=pt(R,k,d),b=pt(R,k,d+.22);if(uMir>.5){a.z=-a.z;b.z=-b.z;}vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.);vec2 v=(B.xy/B.w-A.xy/A.w)*uPx.xy;float l=length(v);vec2 n=l>1e-5?vec2(-v.y,v.x)/l:vec2(0.,1.);
 float hd=exp(-d*.55),wd=.105*K2[k].z*(1.+1.4*hd)*uPx.z/A.w,mi=uMir>.5?1.6:.85,g=1.;if(uDy>.5)wd=.100*K2[k].z*(1.+1.5*hd)*(1.-.45*f)*sqrt(clamp(d/.7,0.,1.))*uPx.z/A.w;if(wd<mi){g=wd/mi;wd=mi;}float ex=uDy>.5?2.3:uMir>.5?4.2:3.;
 A.xy+=n*sd*wd*ex/uPx.xy*A.w;gl_Position=R.w>0.?A:vec4(2.,2.,2.,1.);vS=sd*ex;float fl=.86+.14*sin((R.x-d)*.37+float(k)*2.1);
 float I=K1[k].w*exp(-d/(R.z*.42))*smoothstep(R.z,R.z*.62,d)*fl*R.w*g;vC=vec4(uRc[r],I*(1.+2.2*hd));vH=hd;vD=vec3(n,wd);if(uDy>.5)vC=vec4(uRc[r]*(.70+.17*mod(float(k)*2.,5.)),mix(.62,1.,K1[k].w)*smoothstep(R.z,R.z*.40,d)*R.w*g);}`;
const FTR=HEAD+`in vec4 vC;in float vS,vH;out vec4 o;uniform float uHD,uMir,uGl;void main(){float g=exp(-vS*vS*(uMir>.5?.55:1.05)),k=uMir>.5?0.:exp(-vS*vS*5.5);vec3 w=mix(vec3(1.),vC.rgb/max(max(vC.r,vC.g),max(vC.b,.001)),.35);vec3 c=(vC.rgb*g*.95+w*k*(1.9+2.2*vH))*vC.a*uGl;o=vec4(uHD>.5?c:c/(1.+c),0.);}`;
/* am Tag: weiche Lichtbahnen in der Farbe der Art, am Kopf weiß glühend */
const FTD=HEAD+`in vec4 vC;in float vS,vH;in vec3 vD;out vec4 o;uniform vec3 uR,uU,uF,uSl,uAm;uniform vec4 uSun;uniform float uHD;void main(){float g=exp(-vS*vS*1.35),k=exp(-vS*vS*6.)*(.10+.90*vH);vec3 li=uSl*.62+uAm*.85,c=mix(vC.rgb*li*1.55,li*1.9,clamp(k,0.,1.));float a=vC.a*clamp(g*.92+k*.3,0.,1.);o=vec4((uHD>.5?c:c/(1.+c))*a,a);}`;
/* Falter im Licht, Funken am Kopf */
const VPT=HEAD+COM+`uniform mat4 uVP;uniform vec4 uLp[4];uniform float uT,uSz;out vec2 vA;void main(){float i=float(gl_VertexID),k=mod(i,2.);vec4 L=uLp[int(k)];vec3 r=vec3(h21(vec2(i,1.3)),h21(vec2(i,7.7)),h21(vec2(i,3.9)));float t=uT*(.5+r.x*.9)+r.y*40.;
 float R=1.6+5.5*r.z*r.z;vec3 p=L.xyz+vec3(cos(t*1.7+r.x*9.),sin(t*1.3+r.y*9.),.9*sin(t*2.3+r.z*9.))*R*(.6+.4*sin(t*.7))+vec3(.4*sin(t*7.),.4*cos(t*6.1),.4*sin(t*8.3));vec4 A=uVP*vec4(p,1.);gl_Position=A;gl_PointSize=clamp(uSz*.16/A.w,1.4,7.);vA=vec2(L.w*(.35+.65*abs(sin(t*9.+r.x*6.)))/(1.+R*R*.05),gl_PointSize);}`;
const FPT=HEAD+`in vec2 vA;out vec4 o;uniform float uHD;void main(){vec2 p=gl_PointCoord*2.-1.;float a=exp(-dot(p,p)*3.)*vA.x*2.2;vec3 c=vec3(1.,.93,.80)*a;o=vec4(uHD>.5?c:c/(1.+c),0.);}`;
/* Tanne im Advent: über den mitgerechneten Lampen funkeln immer andere kurz auf */
const VTA=HEAD+COM+`uniform mat4 uVP;uniform vec3 uKe[40];uniform float uT,uSz,uK;out float vA;void main(){int i=gl_VertexID;float f=float(i),r=h21(vec2(f,2.3)),s=i==39?1.:0.;gl_Position=uVP*vec4(uKe[i],1.);float p=max(0.,sin(uT*(.55+.9*r)+r*83.));vA=uK*(s>0.?.55+.20*sin(uT*1.3):.07+.95*pow(p,9.));gl_PointSize=clamp(uSz*(s>0.?2.6:1.25)/gl_Position.w,3.,26.);}`;
const FTA=HEAD+`in float vA;out vec4 o;uniform float uHD;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=exp(-r*r*9.)*1.5+.55*exp(-abs(p.x)*14.)*exp(-abs(p.y)*3.2)+.55*exp(-abs(p.y)*14.)*exp(-abs(p.x)*3.2);vec3 c=vec3(1.,.70,.36)*a*vA*smoothstep(1.,.6,r)*2.4;o=vec4(uHD>.5?c:c/(1.+c),0.);}`;
return{TRK,SKY,CAMU,TAFL,AIR,MAIN,VTR,FTR,FTD,VPT,FPT,VTA,FTA};
})();
/* ---- Gemeinsames für Bahn und Becken: Rennen, Farben, Schilder ---- */
const Lauf=(()=>{
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
/* Verlauf der Zeit: anlaufen, gleichmäßig, die letzten Meter in Zeitlupe */
const VK=1/.89,weg=x=>x<=0?0:x<.08?VK*x*x/.16:x<.86?VK*(x-.04):x<1?1-VK*(1-x)*(1-x)/.28:1;
/* beide laufen dieselbe Uhr; das Rennen endet, wenn der Schnellere im Ziel ist */
function neu(spec,wait,calm){const r=spec.race;return r?{t:calm?1e9:-wait,dur:r.dur||11,done:false,k:0,ma:0,mb:0,uhr:0,out:0,fl:0}:null}
function schritt(z,spec,dt){
 const r=spec.race;z.t+=dt;const a=!r.b||r.a.sec<=r.b.sec,x=z.t/z.dur;z.k=weg(x);const m=r.dist*z.k;z.ma=a?m:m*r.b.sec/r.a.sec;z.mb=r.b?(a?m*r.a.sec/r.b.sec:m):0;z.uhr=(a?r.a.sec:r.b.sec)*z.k;
 z.fl=z.t<0?0:Math.exp(-z.t*5);z.out=smooth((x-.80)/.20);z.nach=Math.max(0,z.t-z.dur);
 if(x>=1&&!z.done){z.done=true;if(spec.onRace)spec.onRace(true)}
 return z.t<z.dur+2.6;
}
const WARM={c0:1,c2:1,c6:1,c7:1};
/* leuchtende Fassung der Artfarbe; der Gegner bekommt Weiß, warm oder kühl, je nachdem was sich absetzt */
const licht=c=>{const p=Stage.paint[c]||Stage.paint.c1,m=Math.max(...p);return p.map(v=>mix(v/m,1,.13))};
const gegner=c=>WARM[c]?[.62,.82,1]:[1,.80,.50];
const css=c=>'rgb('+c.map(v=>Math.round(255*Math.pow(cl(v,0,1),1/2.2))).join(',')+')';
/* HTML-Schilder folgen den Läufern und weichen einander aus */
function schilder(els,at,W,x0=0,kopf=null,dock=0,taf=null){
 for(let i=0;i<els.length;i++){const e=els[i],p=at[i],on=!!p&&p.on;if(e._on!==on){e._on=on;e.classList.toggle('on',on)}if(on){if(!e._w||e._W!==W){const c=e.firstElementChild;e._w=(c?c.offsetWidth:80)/2+8;e._W=W}p.w=e._w;p.x=cl(p.x,x0+p.w,W-p.w);p.y=Math.max(60,p.y)}}
 const a=at[0],b=at[1];if(els.length>1&&a.on&&b.on){const o=a.w+b.w-8-Math.abs(a.x-b.x);if(o>0&&Math.abs(a.y-b.y)<56){const s=(a.x>=b.x?1:-1)*o/2;a.x=cl(a.x+s,x0+a.w,W-a.w);b.x=cl(b.x-s,x0+b.w,W-b.w);const r=a.w+b.w-8-Math.abs(a.x-b.x);if(r>0){if(a.x>=b.x){if(b.x<=x0+b.w+1)a.x+=r;else b.x-=r}else if(a.x<=x0+a.w+1)b.x+=r;else a.x-=r}}}
 /* nie über die Überschrift: darunter bleiben, zur Not kurz ausblenden */
 if(kopf)for(let i=0;i<els.length;i++){const p=at[i],e=els[i];if(!p||!p.on)continue;const h=(e._h||(e._h=e.firstElementChild?e.firstElementChild.offsetHeight:36))+12,u=kopf[3]-36;let weg=false;if(p.x-p.w<kopf[2]-52&&p.y-h<u+6&&p.y>kopf[1]+50){const y=u+8+h;if(y-p.y>84)weg=true;else p.y=y}if(dock&&p.y-10>dock)weg=true;if(e._weg!==weg){e._weg=weg;e.style.visibility=weg?'hidden':''}}
 /* vor der Anzeigetafel hängt das Schild unter dem Läufer */
 if(taf)for(let i=0;i<els.length;i++){const p=at[i],e=els[i];if(!p||!p.on)continue;const h=(e._h||48)+12,m=e._un?20:5,un=p.x+p.w-8>taf[0]-m&&p.x-p.w+8<taf[2]+m&&p.y-12>taf[1]-m&&p.y-h<taf[3]+m;if(e._un!==un){e._un=un;e.classList.toggle('un',un)}}
 for(let i=0;i<els.length;i++)if(at[i]&&at[i].on)els[i].style.transform='translate('+at[i].x.toFixed(1)+'px,'+at[i].y.toFixed(1)+'px)';
}
/* Kamera: Pose in Modellkoordinaten (z oben) und Projektionsmatrix */
function matrix(C,w,n,z){const fx=2/(w[1]-w[0]),fy=2/(w[3]-w[2]),sx=-(w[1]+w[0])/(w[1]-w[0]),sy=-(w[3]+w[2])/(w[3]-w[2]),A=(z+n)/(n-z),B=2*z*n/(n-z),V=C.VP,{R,U,F,E}=C,d=u=>-(u[0]*E[0]+u[1]*E[1]+u[2]*E[2]),fw=d(F);
 for(let i=0;i<3;i++){V[i*4]=R[i]*fx+F[i]*sx;V[i*4+1]=U[i]*fy+F[i]*sy;V[i*4+2]=-F[i]*A;V[i*4+3]=F[i]}V[12]=d(R)*fx+fw*sx;V[13]=d(U)*fy+fw*sy;V[14]=-fw*A+B;V[15]=fw}
function pose(C,ps,ph){const c=Math.cos(ps),s=Math.sin(ps),k=Math.cos(ph),h=Math.sin(ph);C.F=[c*k,s*k,h];C.R=[s,-c,0];C.U=[-c*h,-s*h,k]}
function punkt(C,W,H,x,y,z,o){const m=C.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];o.x=((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W;o.y=(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*H;o.w=w;return o}
/* Umriss der Anzeigetafel im Bild: links, oben, rechts, unten */
function rahmen(C,W,H,t){const o={},c=Math.cos(t[5])*t[2],s=Math.sin(t[5])*t[2],r=[1e9,1e9,-1e9,-1e9];for(let i=0;i<4;i++){const k=i&1?1:-1;punkt(C,W,H,t[0]+c*k,t[1]+s*k,t[4]+(i>1?2*t[3]:0),o);if(o.w<=0)return null;r[0]=Math.min(r[0],o.x);r[1]=Math.min(r[1],o.y);r[2]=Math.max(r[2],o.x);r[3]=Math.max(r[3],o.y)}return r}
/* Ziehen mit Rückfedern */
const feder=(c,dt)=>{if(!c.yaw&&!c.pit&&!c.vy&&!c.vp)return false;const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;for(let k=0;k<n;k++){c.vy+=(-c.yaw*26-c.vy*7.4)*h;c.yaw+=c.vy*h;c.vp+=(-c.pit*26-c.vp*7.4)*h;c.pit+=c.vp*h}if(Math.abs(c.vy)+Math.abs(c.vp)+Math.abs(c.yaw)+Math.abs(c.pit)<.004)c.yaw=c.pit=c.vy=c.vp=0;return true};
return{cl,mix,smooth,neu,schritt,licht,gegner,css,schilder,matrix,pose,punkt,rahmen,feder};
})();
{
const {cl,mix,smooth}=Lauf,DEG=Math.PI/180,rgb=(r,g,b)=>[r,g,b],az=a=>[Math.cos(a*DEG),Math.sin(a*DEG)];
const TR={A:36,R0:25,LW:2.05,RM:26.025,CU:81.7599,TOT:307.5198},U=TR.TOT/400;
function bahn(s,o,q){s=((s%TR.TOT)+TR.TOT)%TR.TOT;const r=TR.R0+o,{A,RM,CU}=TR;if(s<CU){const p=s/RM;q.x=A+Math.sin(p)*r;q.y=-Math.cos(p)*r;return q}s-=CU;if(s<2*A){q.x=A-s;q.y=r;return q}s-=2*A;if(s<CU){const p=s/RM;q.x=-A-Math.sin(p)*r;q.y=Math.cos(p)*r;return q}q.x=-A+s-CU;q.y=-r;return q}
/* Aufnahmestandpunkt des Modells */
const E0=[72.26610548675669,-80.25964115155858,31],PSI=124.22530131414301*DEG,BOX=[-.93,.81,-1.20,.24],TAF=[12,55,15,6.6,4.0,.16];
const LP=[[-17,60,45],[42,58,45],[-70,-52,45],[100,-44,45]],AIM=[[-6,-3,0],[8,-5,0],[-16,-21,0],[25,-23,0]];
const SKY={/* oben, Horizont, Schein, Wolke hell, dunkel, Saum; Richtung+Schärfe+Höhe; Bedeckung; Dunstfarbe, Dunstschein, Dunst */
 nacht:{c:[[.010,.026,.092],[.082,.128,.275],[.46,.185,.085],[.105,.115,.200],[.026,.038,.092],[.34,.15,.075]],d:[...az(158),6,.15],k:[.50,.30,.0045,1],f:[.034,.054,.118],s:[.115,.050,.026],h:[.0017,125,1,0],a:[.17,.27,.62,.42],air:[1,.30]},
 tag:{c:[[.135,.335,.86],[.66,.83,1.06],[.30,.25,.16],[1.42,1.40,1.36],[.56,.66,.82],[.10,.10,.09]],d:[...az(205),3,.5],k:[.47,.20,.0060,0],f:[.50,.64,.84],s:[.16,.13,.08],h:[.0012,140,1,.60],a:[.6,.75,.95,0],air:[0,0]},
 morgen:{c:[[.215,.385,.74],[1.02,.84,.76],[1.05,.50,.22],[1.32,1.05,.92],[.60,.57,.68],[.75,.36,.18]],d:[...az(38),2.4,.36],k:[.49,.24,.0045,0],f:[.86,.74,.70],s:[.60,.30,.13],h:[.0030,88,1,.35],a:[.6,.75,.95,0],air:[1,1]},
 abend:{c:[[.150,.225,.50],[1.18,.62,.33],[1.55,.62,.15],[1.42,.74,.42],[.40,.31,.44],[1.25,.46,.12]],d:[...az(197),2,.30],k:[.46,.26,.0045,0],f:[.82,.48,.30],s:[.80,.34,.09],h:[.0024,100,1,.30],a:[.6,.75,.95,0],air:[0,0]}
};
const sonne=(a,h)=>[Math.cos(a*DEG)*Math.cos(h*DEG),Math.sin(a*DEG)*Math.cos(h*DEG),Math.sin(h*DEG)];
const SUN={tag:{d:sonne(205,47),c:[4.6,4.2,3.7],a:[.55,.66,.86]},morgen:{d:sonne(38,16),c:[4.4,3.0,1.9],a:[.40,.42,.52]},abend:{d:sonne(197,13),c:[5.2,2.8,1.15],a:[.34,.33,.42]}};
const w3=(a,k=1)=>[a*k,a*k,a*k];
const MO={
 nacht:{f:'nacht',L:[{n:'sky',w:w3(1.9),on:-.7,up:1},{n:'halle',w:w3(1),on:-.35,up:.9},{n:'flutA',w:w3(1),on:.55,z:1},{n:'flutB',w:w3(1),on:1.05,z:1},{n:'flutC',w:w3(1.1),on:1.6,z:1}],ex:1.0,bl:.36,vg:.30,sat:1.08,gr:.018,lift:[.003,.004,.008]},
 tag:{f:'tag',L:[{n:'sky',w:w3(.85),on:-.7,up:1},{n:'sun',w:w3(1.15),on:.2,up:1.4}],ex:.85,bl:.12,vg:.14,sat:1.05,gr:.013,lift:[0,0,0]},
 morgen:{f:'tag',L:[{n:'sky',w:w3(.42),on:-.7,up:1},{n:'sunM',w:w3(1.3),on:.2,up:1.6}],ex:1.15,bl:.16,vg:.18,sat:1.04,gr:.014,lift:[.004,.003,.002]},
 abend:{f:'tag',L:[{n:'sky',w:w3(.24),on:-.7,up:1},{n:'sunA',w:w3(1.35),on:.2,up:1.6}],ex:1.25,bl:.17,vg:.20,sat:1.06,gr:.014,lift:[.003,.002,.002]}
};
/* Winter: eigener Satz Lichtlagen (tools/halle/winter.py) mit echter Schneedecke; im Advent brennt dazu die Tanne vor der Halle, dafür liegen Flutlicht B und C in einer Lage.
   al: Himmelslicht auf Weiß (roh) und Licht der Spuren, sf: Helligkeit des Himmels, ra: Rauch im Licht und im Schatten */
const winter=()=>Stage.sea().s[0]>.5,advent=()=>{const d=Stage.now(),m=d.getMonth();return m===11||m===0&&d.getDate()<=6};
const WN={f:'winter-nacht',L:[{n:'sky',w:w3(1.7),on:-.7,up:1},{n:'halle',w:w3(1.25),on:-.35,up:.9},{n:'flutA',w:w3(.62),on:.55,z:1},{n:'flutB',w:w3(.62),on:1.05,z:1},{n:'flutC',w:w3(.07),on:1.6,z:1}],hi:{...SKY.nacht,c:[[.010,.028,.102],[.078,.118,.300],[.42,.150,.170],[.105,.115,.210],[.026,.038,.100],[.30,.12,.11]],d:[...az(158),6,.095]},ex:1.12,ruh:[.026,.034,.066],bl:.36,vg:.30,sat:1.08,gr:.018,lift:[.003,.004,.008],al:[.01076,.0241,.0789,.42],sf:.9,hz:[1,1],ra:[[.30,.32,.40],[.055,.075,.15]]};
const WA={...WN,L:[WN.L[0],WN.L[1],WN.L[2],{n:'flutBC',w:w3(.62),on:1.1,z:1},{n:'kette',w:w3(.55),on:2.35,up:1.1}],lp:[2,3,3,3],baum:1};
const MW={get nacht(){return advent()?WA:WN},
 tag:{f:'winter-tag',L:[{n:'sky',w:w3(.62),on:-.7,up:1},{n:'sun',w:w3(.95),on:.2,up:1.4}],ex:.62,bl:.12,vg:.14,sat:1.05,gr:.013,lift:[0,0,0],al:[.2314,.4461,.944,0],sf:1.25,hz:[.8,.9],ra:[[1.75,1.70,1.62],[.62,.72,.92]]},
 morgen:{f:'winter-tag',L:[{n:'sky',w:w3(.42),on:-.7,up:1},{n:'sunM',w:w3(1.2),on:.2,up:1.6}],ex:.78,bl:.16,vg:.18,sat:1.04,gr:.014,lift:[.004,.003,.002],al:[.2314,.4461,.944,0],sf:1.3,hz:[.42,.80],ra:[[1.85,1.30,.95],[.62,.58,.72]]},
 abend:{f:'winter-tag',L:[{n:'sky',w:w3(.24),on:-.7,up:1},{n:'sunA',w:w3(1.25),on:.2,up:1.6}],ex:1.0,bl:.17,vg:.20,sat:1.06,gr:.014,lift:[.003,.002,.002],al:[.2314,.4461,.944,0],sf:1.15,hz:[.5,.85],ra:[[1.95,1.08,.56],[.42,.38,.52]]}
};
const KE=new Float32Array([361,550,8,316,538,15,321,528,16,331,525,17,340,531,18,354,532,19,356,542,19,356,552,21,319,535,27,327,529,30,337,532,30,351,532,32,357,540,31,359,550,33,323,537,41,333,535,42,347,531,43,353,538,44,355,548,44,320,539,53,328,532,53,338,531,55,348,535,56,348,546,55,317,541,64,324,533,65,334,534,66,344,537,68,350,546,69,329,540,77,340,536,79,346,544,81,331,541,90,343,540,91,347,550,94,330,546,101,340,546,103,332,545,115,339,549,117,335,550,134].map(v=>v/10));/* Lampen an der Tanne, zuletzt der Stern */
const C={E:[...E0],F:null,R:null,U:null,VP:new Float32Array(16),w:[0,1,0,1],k:700},B0={};Lauf.pose(B0,PSI,0);
const cam={yaw:0,pit:0,vy:0,vp:0};let P={},race=null,els=[],tint='c1',boot=false,led=null,ledT=null,ledK='',eins=null,nix=null,z0=0;
const run=new Float32Array(8),rc=new Float32Array(6),at=[{x:0,y:0,w:0,on:false},{x:0,y:0,w:0,on:false}],pq={x:0,y:0},lp=new Float32Array(16),lc=new Float32Array(12),la=new Float32Array(12),W3=new Float32Array(15),Mm=new Float32Array(5),sk=new Float32Array(18);
AIM.forEach((a,i)=>{const v=[0,1,2].map(k=>a[k]-LP[i][k]),l=Math.hypot(...v);la.set(v.map(x=>x/l),i*3);lc.set([1,.93,.81],i*3)});
/* Bildfeld: das ganze Oval zwischen Kopfzeile und Glastafeln */
function feld(g){
 const W=g.W,H=g.H,s0=window.innerWidth>=1024?104:0,dock=Math.min(g.dock,H*.95),k=Math.max((W-s0-Math.max(16,W*.024))/1.444,W/1.64),cx=cl(s0+(W-s0)/2,W+(BOX[0]+.05)*0-(BOX[1]-.045)*k,-(BOX[0]+.045)*k),hy=Math.max(dock-cl(H*.010,5,12)-.667*k,H*.15);
 C.k=k;C.s0=s0;const w=C.w;w[0]=-cx/k;w[1]=(W-cx)/k;w[2]=(hy-H)/k;w[3]=hy/k;
}
function kamera(g){
 feld(g);const T=g.T,e=1-smooth(g.ent),br=g.calm?0:1,PX=2,PY=-8,a=(cam.yaw+br*.32*Math.sin(T*.19)+e*3.4)*DEG,c=Math.cos(a),s=Math.sin(a),dx=E0[0]-PX,dy=E0[1]-PY,q=1-.13*e;
 C.E[0]=PX+(c*dx-s*dy)*q;C.E[1]=PY+(s*dx+c*dy)*q;C.E[2]=E0[2]*(1-.16*e)+cam.pit*1.1+g.scr*6+br*.25*Math.sin(T*.157+1);
 const h0=Math.atan2(E0[2],Math.hypot(dx,dy)),h1=Math.atan2(C.E[2],Math.hypot(C.E[0]-PX,C.E[1]-PY));Lauf.pose(C,PSI+a,h0-h1);Lauf.matrix(C,C.w,2,1500);
}
/* Anzeigetafel: Uhr und Meter, danach das Ergebnis; ohne Rennen die Uhrzeit */
const mmss=(s,z)=>{const t=z?Math.floor(s*10)/10:Math.round(s),m=Math.floor(t/60),r=t-m*60;return m+':'+(z?r.toFixed(1).replace('.',',').padStart(4,'0'):String(Math.round(r)).padStart(2,'0'))};
function tafel(g){
 const gl=g.gl,R=g.spec.race;let k,f;
 if(!R||!race||boot){const d=new Date(),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');k='u'+h;f=x=>{x.font='800 expanded 78px Archivo,"Arial Black",sans-serif';x.fillStyle='#ffb648';x.textAlign='center';x.fillText(h,128,84)}}
 else if(!race.done){const m=Math.min(R.dist,Math.floor(Math.max(race.ma,race.mb)/10)*10),u=mmss(Math.max(0,race.uhr),1);k=u+m;f=x=>{x.textAlign='center';x.fillStyle='#ffb648';x.font='800 expanded 62px Archivo,"Arial Black",sans-serif';x.fillText(u,128,60);x.font='700 30px Archivo,sans-serif';x.fillStyle='#e9ecf2';x.fillText(m+' m',128,98)}}
 else{const Z=[[R.a.sec,0]].concat(R.b?[[R.b.sec,1]]:[]).sort((a,b)=>a[0]-b[0]);k='z'+Z.join('|')+tint;f=x=>{x.textAlign='left';Z.forEach(([s,i],n)=>{const y=Z.length>1?50+n*46:74;x.fillStyle=Lauf.css(i?Lauf.gegner(tint):Lauf.licht(tint));x.beginPath();x.arc(34,y-14,11,0,7);x.fill();x.fillStyle=n?'#c9ced8':'#ffffff';x.font=(n?'700 38px':'800 expanded 46px')+' Archivo,"Arial Black",sans-serif';x.fillText(mmss(s),62,y)})}}
 if(k===ledK&&ledT)return;ledK=k;if(!led){const c=document.createElement('canvas');c.width=256;c.height=112;led=c.getContext('2d')}
 led.fillStyle='#000';led.fillRect(0,0,256,112);led.textBaseline='alphabetic';f(led);
 if(!ledT){ledT=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ledT);g.tpar(gl.LINEAR)}else{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ledT)}
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,led.canvas);
}
function farben(g){
 const n=!g.day;let a,b;if(n){a=Lauf.licht(tint);b=Lauf.gegner(tint)}else if(tint==='c0'||tint==='c6'||tint==='c7'){a=[.86,.84,.80];b=[.028,.030,.036]}else{a=(Stage.paint[tint]||Stage.paint.c1).map(v=>v*1.25+.012);b=[.86,.84,.80]}
 rc.set(a,0);rc.set(b,3);
}
function stellen(g){/* wo sind die Läufer gerade */
 run.fill(0);const R=g.spec.race;at[0].on=at[1].on=false;if(boot)return;
 if(!R||!race){/* kein Lauf: ein stiller Schrittmacher zieht seine Runden */if(!g.ready)return;const v=g.calm?TR.TOT*.995:g.T*7.6;run.set([v%(TR.TOT*2),1.5*TR.LW,58,cl((g.li-1.9)/1.2,0,1)*.62]);rc.set(g.day?[.86,.84,.80]:[1,.82,.56],0);return}
 const st=(400-R.dist%400)%400,sa=(st+race.ma)*U,sb=(st+race.mb)*U,L=mix(66,136,race.out),up=smooth((race.t+.6)/.6),fd=race.t>=0?1:up*.9;
 run[0]=sa;run[1]=1.5*TR.LW;run[2]=Math.min(L,race.ma*U+2.2);run[3]=fd;if(R.b){run[4]=sb;run[5]=3.5*TR.LW;run[6]=Math.min(L*.92,race.mb*U+2.2);run[7]=fd*.92}
 const on=race.t>.12,n=R.b?2:1;for(let i=0;i<n;i++){bahn(run[i*4],run[i*4+1],pq);const p=Lauf.punkt(C,g.W,g.H,pq.x,pq.y,4.4,at[i]);p.on=on}
}
/* Fläche hinter der Überschrift: nachts dunkler, am Tag heller */
const RU=new Float32Array(4);function ruhe(g){const W=g.W,H=g.H,q=W>H,b=q?Math.min(W*.62,C.s0+640):W*1.05;RU[0]=(C.s0+(q?60:0)+(b-C.s0)*.30)/W;RU[1]=1-g.head*.50/H;RU[2]=b*.62/W;RU[3]=g.head*.86/H}
const quad=g=>{g.gl.bindVertexArray(g.quad);g.gl.drawArrays(g.gl.TRIANGLES,0,3)};
function kamU(gl,u,e0=E0,b0=B0,bx=BOX){gl.uniform3fv(u.uE,C.E);gl.uniform3fv(u.uF,C.F);gl.uniform3fv(u.uR,C.R);gl.uniform3fv(u.uU,C.U);gl.uniform3fv(u.uE0,e0);gl.uniform3fv(u.uF0,b0.F);gl.uniform3fv(u.uR0,b0.R);gl.uniform4fv(u.uWin,C.w);gl.uniform4fv(u.uBox,bx)}
/* gilt für Bahn und Becken: anhängen, wiederholen, ziehen */
const GEM={
 attach(s,fresh,g){tint=s.tint||'c1';boot=!!s.boot;els=g.slot?[...g.slot.querySelectorAll('[data-tag]')]:[];for(const e of els)e._on=null;ledK='';
  if(fresh||!race&&s.race||race&&!s.race){race=boot?null:Lauf.neu(s,g.cold?Math.max(.6,2.7-g.li):.7,g.calm);cam.yaw=cam.pit=cam.vy=cam.vp=0;if(race&&s.onRace)s.onRace(g.calm)}},
 replay(g){if(!g.spec.race)return;race=Lauf.neu(g.spec,.45,g.calm);if(g.spec.onRace)g.spec.onRace(false)},
 tap(x,y,g){if(g.spec.onTap)g.spec.onTap(null);else this.replay(g)},
 drag(dx,dy,g){const k=9/Math.max(g.W,320),r=1-Math.min(.94,Math.abs(cam.yaw)/2.6);cam.yaw=cl(cam.yaw-dx*k*(Math.sign(-dx)===Math.sign(cam.yaw)?r:1),-2.6,2.6);cam.pit=cl(cam.pit+dy*k*1.1,-2.4,4);cam.vy=cam.vp=0;z0=.12},
 step(dt,g){let act=false;if(z0>0){z0-=dt;act=true}else if(Lauf.feder(cam,dt))act=true;if(race&&(g.ready||g.calm)&&(!g.cold||g.li>.4||race.t>0)){if(Lauf.schritt(race,g.spec,dt))act=true}return act||!race&&!boot&&!g.calm}};
Stage.scene('track',{get mood(){return winter()?MW:MO},t:AUSB.t,m:AUSB.m,files:()=>winter()?['track-winter-geo','track-winter-dunst']:['track-geo','track-dunst'],
 init(g){P={};ledT=null;ledK='';eins=null;const gl=g.gl;P.air=g.prg(GLSL.VQ,BahnGL.AIR);P.main=g.prg(GLSL.VQ,BahnGL.MAIN);P.tr=g.prg(BahnGL.VTR,BahnGL.FTR);P.td=g.prg(BahnGL.VTR,BahnGL.FTD);P.pt=g.prg(BahnGL.VPT,BahnGL.FPT);P.ta=g.prg(BahnGL.VTA,BahnGL.FTA);
  const px=(...c)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(c));g.tpar(gl.LINEAR);return t};eins=px(0,255,0,255);nix=px(0,0,0,255)},
 ...GEM,
 draw(g,sc){
  const gl=g.gl,T=g.T,n=!g.day,m=g.mo,S=m.hi||SKY[g.mood]||SKY.nacht,w=sc.w,h=sc.h;kamera(g);ruhe(g);farben(g);stellen(g);tafel(g);
  const fl=race?1+race.fl*1.4+(race.done?1.3*Math.exp(-race.nach*3.2):0):1;const wi=!!m.al,LI=m.lp||[2,3,4,4];for(let i=0;i<4;i++){lp.set(LP[i],i*4);lp[i*4+3]=n?g.lw[LI[i]]:0}
  let ref=null,air=null;const zieh=(u,mir,f)=>{gl.uniformMatrix4fv(u.uVP,false,C.VP);gl.uniform4fv(u.uRun,run);gl.uniform3fv(u.uRc,rc);gl.uniform3f(u.uPx,w/2*f,h/2*f,C.k*g.px*f*cl(560/C.k,1,n?1.35:1.75));gl.uniform1f(u.uMir,mir);gl.uniform1f(u.uDy,n?0:1);gl.uniform1f(u.uT,T);gl.uniform1f(u.uHD,g.hdr);gl.uniform1f(u.uGl,(mir?1.5:1.0)*fl);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,342,run[7]>0?18:9)};
  gl.bindVertexArray(g.quad);
  if(n){/* Spiegelbild der Spuren */ref=g.rt('trR',w>>1,h>>1,1);gl.bindFramebuffer(gl.FRAMEBUFFER,ref.f);gl.viewport(0,0,ref.w,ref.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(run[3]>0){gl.useProgram(P.tr.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);zieh(P.tr.u,1,.5);gl.disable(gl.BLEND)}}
  if(S.air[0]>0){air=g.rt('trA',w>>2,h>>2,1);gl.bindFramebuffer(gl.FRAMEBUFFER,air.f);gl.viewport(0,0,air.w,air.h);const u=P.air.u;gl.useProgram(P.air.p);kamU(gl,u);gl.uniform4fv(u.uLp,lp);gl.uniform3fv(u.uLc,n?lc:MLC);gl.uniform3fv(u.uLa,la);gl.uniform1f(u.uT,T);gl.uniform1f(u.uHD,g.hdr);if(n)gl.uniform4f(u.uFog,wi?.15:.34,wi?.012:.020,0,0);else gl.uniform4f(u.uFog,1,.9*g.lw[1],0,0);quad(g)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,sc.f);gl.viewport(0,0,w,h);
  const u=P.main.u;gl.useProgram(P.main.p);kamU(gl,u);
  for(let i=0;i<5;i++){const l=m.L[i],nm=l&&`track-${m.f}-${l.n}`,t=nm&&g.texOf(nm);if(g.sharp>0)g.bindT(i,t&&t.t);if(g.sharp<1)g.bindT(8+i,t&&(t.s||t.t));Mm[i]=nm&&AUSB.m[nm]||1;const a=l&&t.ok?g.lw[i]*(AUSB.g[nm]||1):0;for(let k=0;k<3;k++)W3[i*3+k]=l?l.w[k]*a:0}
  const ge=g.texOf(wi?'track-winter-geo':'track-geo'),du=g.texOf(wi?'track-winter-dunst':'track-dunst');g.bindT(5,ge.ok?ge.t:eins);g.bindT(6,ref?ref.t:nix);g.bindT(7,air?air.t:nix);g.bindT(13,ledT);g.bindT(15,du.ok?du.t:nix);gl.uniform1i(u.uDu,15);gl.uniform1f(u.uDk,du.ok?1:0);
  gl.uniform1iv(u.uL,g.sharp>0?ILO:IHI);gl.uniform1iv(u.uS,g.sharp<1?IHI:ILO);gl.uniform1f(u.uShp,smooth(g.sharp));gl.uniform1i(u.uGeo,5);gl.uniform1i(u.uRef,6);gl.uniform1i(u.uAir,7);gl.uniform1i(u.uLed,13);gl.uniform3fv(u.uW,W3);gl.uniform1fv(u.uM,Mm);
  gl.uniform1f(u.uT,T);gl.uniform1f(u.uDay,g.day);gl.uniform1f(u.uHD,g.hdr);gl.uniform1f(u.uWet,n?1:0);gl.uniform4fv(u.uRun,run);gl.uniform3fv(u.uRc,rc);gl.uniform4f(u.uTaf,TAF[0],TAF[1],TAF[2],TAF[3]);gl.uniform3f(u.uTa2,TAF[4],TAF[5],g.lw[0]*(n?2.1:2.6));
  for(let i=0;i<6;i++)sk.set(S.c[i],i*3);const v=g.lw[0]*(m.sf||1);gl.uniform3fv(u.uSk,sk.map(x=>x*v));gl.uniform4fv(u.uSd,S.d);gl.uniform4fv(u.uSc,S.k);gl.uniform1f(u.uSn,cl(C.k/12,20,60));{const z=m.hz||[1,1],e=v*z[1];gl.uniform3f(u.uFc,S.f[0]*e,S.f[1]*e,S.f[2]*e);gl.uniform3f(u.uFs,S.s[0]*e,S.s[1]*e,S.s[2]*e);gl.uniform4f(u.uHz,S.h[0]*z[0],S.h[1],S.h[2],S.h[3])}{const q=wi&&AUSB.g[`track-${m.f}-sky`]||1;gl.uniform4fv(u.uAl,wi?m.al.map((x,i)=>i<3?x/q:x):S.a);const r=m.ra||[W0,W0];gl.uniform3f(u.uRa,r[0][0]*v,r[0][1]*v,r[0][2]*v);gl.uniform3f(u.uRb,r[1][0]*v,r[1][1]*v,r[1][2]*v)}
  {const w=C.w,f=g.feuer(Math.max(w[0]+(w[1]-w[0])*(g.W>g.H?.47:.12),-.62),Math.min(w[1]-.05,.72),.168,Math.max(.200,Math.min(w[3]-.115,.36)),.088*cl(620/C.k,1,1.7));gl.uniform1i(u.uFn,f.n);if(f.n){gl.uniform4fv(u.uFp,f.p);gl.uniform4fv(u.uFq,f.q)}gl.uniform3f(u.uBl,f.l[0]*.13,f.l[1]*.13,f.l[2]*.13)}
  const so=SUN[g.mood];gl.uniform4f(u.uSun,so?so.d[0]:0,so?so.d[1]:0,so?so.d[2]:1,so?1:0);gl.uniform1f(u.uPx,1/(C.k*g.px));{const e=g.sea.s;gl.uniform4f(u.uSch,e[0],g.calm?0:e[0]*e[3],e[1],e[2])}const R=g.spec.race;{const d=run[0]-run[4],o=R&&R.b&&race?race.out:0;gl.uniform4f(u.uGap,Math.abs(d),Math.max(run[0],run[4]),2.5*TR.LW,o*.8*(n?1:1.6))}gl.uniform4fv(u.uLp,lp);gl.uniform3fv(u.uLc,lc);
  quad(g);gl.enable(gl.BLEND);
  if(run[3]>0){if(n){gl.useProgram(P.tr.p);gl.blendFunc(gl.ONE,gl.ONE);zieh(P.tr.u,0,1)}
   else{const b=P.td.u,L=SUN[g.mood]||SUN.tag,k=.30*g.lw[1];gl.useProgram(P.td.p);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform3fv(b.uR,C.R);gl.uniform3fv(b.uU,C.U);gl.uniform3fv(b.uF,C.F);gl.uniform3f(b.uSl,L.c[0]*k,L.c[1]*k,L.c[2]*k);gl.uniform3fv(b.uAm,L.a);gl.uniform4f(b.uSun,L.d[0],L.d[1],L.d[2],1);zieh(b,0,1)}}
  if(n&&!g.calm&&g.lw[2]>.05&&!g.sea.s[0]){const p=P.pt.u;gl.useProgram(P.pt.p);gl.blendFunc(gl.ONE,gl.ONE);gl.uniformMatrix4fv(p.uVP,false,C.VP);gl.uniform4fv(p.uLp,lp);gl.uniform1f(p.uT,T);gl.uniform1f(p.uSz,C.k*g.px);gl.uniform1f(p.uHD,g.hdr);gl.drawArrays(gl.POINTS,0,36)}
  if(m.baum&&!g.calm&&g.lw[4]>.05){const p=P.ta.u;gl.useProgram(P.ta.p);gl.blendFunc(gl.ONE,gl.ONE);gl.uniformMatrix4fv(p.uVP,false,C.VP);gl.uniform3fv(p.uKe,KE);gl.uniform1f(p.uT,T);gl.uniform1f(p.uSz,C.k*g.px);gl.uniform1f(p.uK,g.lw[4]);gl.uniform1f(p.uHD,g.hdr);gl.drawArrays(gl.POINTS,0,40)}
  gl.disable(gl.BLEND);if(els.length)Lauf.schilder(els,at,g.W,C.s0,g.kopf,g.dock,Lauf.rahmen(C,g.W,g.H,TAF));
 }});
/* ---- Becken ---- */
const EB=[17.5,-8.6,3.6],PB=150*DEG,BOXB=[-.66,.90,-1.02,.84],TAB=[7.6,6.75,2.05,.90,4.90,.38],YB=[-1.25,1.25],B1={};Lauf.pose(B1,PB,0);
const SB={tag:{d:sonne(104,30),c:[3.0,2.72,2.30],w:0,a:[.62,.68,.76],l:.30},morgen:{d:sonne(164,12.5),c:[2.7,2.0,1.28],w:1,a:[.46,.46,.52],l:.75},abend:{d:sonne(164,12.5),c:[3.5,1.8,.68],w:1,a:[.40,.33,.34],l:.95}};
const MB={
 nacht:{f:'nacht',K:[0,2,3],L:[{n:'sky',w:w3(.62),on:-.7,up:1},{n:'sky',w:w3(0),on:-.7,up:1},{n:'lampe',w:w3(.30),on:.5,z:1},{n:'unter',w:[.17,.30,.345],on:1.15,z:1},{n:'unter',w:w3(0),on:1.15,z:1}],ex:1.05,bl:.32,vg:.30,sat:1.08,gr:.016,lift:[.003,.005,.008],tu:[.006,.052,.070],ka:[0,.80,.55,1.0],al:[.030,.052,.150,.36]},
 tag:{f:'tag',K:[0,1],L:[{n:'sky',w:w3(.84),on:-.7,up:1},{n:'sun',w:w3(2.3),on:.2,up:1.4}],ex:.94,bl:.15,vg:.16,sat:1.10,gr:.012,lift:[0,0,0],tu:[.045,.250,.290],ka:[.95,0,.10,.9],al:[.62,.70,.80,.35]},
 morgen:{f:'tag',K:[0,1],L:[{n:'sky',w:[.62,.64,.72],on:-.7,up:1},{n:'sunA',w:[3.0,2.7,2.4],on:.2,up:1.6}],ex:1.06,bl:.18,vg:.17,sat:1.03,gr:.013,lift:[.003,.003,.003],tu:[.035,.180,.215],ka:[.95,0,.10,.9],al:[.40,.46,.58,.35]},
 abend:{f:'tag',K:[0,1],L:[{n:'sky',w:[.38,.32,.32],on:-.7,up:1},{n:'sunA',w:[3.7,3.1,2.7],on:.2,up:1.6}],ex:1.22,bl:.20,vg:.20,sat:1.05,gr:.014,lift:[.003,.002,.002],tu:[.028,.105,.120],ka:[.95,0,.12,.9],al:[.24,.22,.25,.35]}
};
function feldB(g){const W=g.W,H=g.H,s0=window.innerWidth>=1024?104:0,dock=Math.min(g.dock,H*.95),q=W>H,k=Math.max(Math.min((W-s0)*.86/.94,(dock-g.head-(q?86:W<600?70:130))/.45),W/1.53),cx=cl(s0+(W-s0)/2-.18*k,W-(BOXB[1]-.03)*k,-(BOXB[0]+.03)*k),hy=Math.min(dock-cl(H*.056,34,50)-.45*k,(BOXB[3]-.015)*k);C.k=k;C.s0=s0;const w=C.w;w[0]=-cx/k;w[1]=(W-cx)/k;w[2]=(hy-H)/k;w[3]=hy/k}
function kameraB(g){feldB(g);const T=g.T,e=1-smooth(g.ent),br=g.calm?0:1,PX=1,PY=0,a=(cam.yaw*.72+br*.26*Math.sin(T*.17)+e*2.6)*DEG,c=Math.cos(a),s=Math.sin(a),dx=EB[0]-PX,dy=EB[1]-PY,q=1-.05*e;
 C.E[0]=PX+(c*dx-s*dy)*q;C.E[1]=PY+(s*dx+c*dy)*q;C.E[2]=EB[2]*(1-.18*e)+cam.pit*.11+g.scr*.7+br*.035*Math.sin(T*.141+1);const h0=Math.atan2(EB[2],Math.hypot(dx,dy)),h1=Math.atan2(C.E[2],Math.hypot(C.E[0]-PX,C.E[1]-PY));Lauf.pose(C,PB+a,(h0-h1)*.6);Lauf.matrix(C,C.w,.2,200)}
function bahnB(m,y,q){const M=Math.min(m,99.99),k=Math.floor(M/25+1e-9),f=M/25-k,s=k%2?1:-1;q.x=s*12.15*(2*f-1);q.y=y+s*.4*smooth(f/.05)*smooth((1-f)/.05);return q}
function stellenB(g){run.fill(0);const R=g.spec.race;at[0].on=at[1].on=false;if(boot)return;
 if(!R||!race){if(!g.ready)return;const v=g.calm?70:g.T*1.25%100;run.set([v,YB[0],15,cl((g.li-1.9)/1.2,0,1)*.6*(g.calm?1:smooth(v/3)*smooth((100-v)/3))]);rc.set(g.day?[.86,.84,.80]:[1,.82,.56],0);return}
 const L=mix(12.5,27,race.out),up=smooth((race.t+.6)/.6),fd=race.t>=0?1:up*.9;run[0]=race.ma;run[1]=YB[0];run[2]=Math.min(L,race.ma+.35);run[3]=fd;if(R.b){run[4]=race.mb;run[5]=YB[1];run[6]=Math.min(L*.92,race.mb+.35);run[7]=fd*.92}
 const on=race.t>.12,n=R.b?2:1;for(let i=0;i<n;i++){bahnB(run[i*4],run[i*4+1],pq);const p=Lauf.punkt(C,g.W,g.H,pq.x,pq.y,1.0,at[i]);p.on=on}}
const PQ={};
Stage.scene('pool',{mood:MB,files:()=>['pool-geo'],
 init(g){ledT=null;ledK='';const G=BadGL;PQ.wel=g.prg(GLSL.VQ,G.WEL);PQ.luft=g.prg(GLSL.VQ,G.LUFT);PQ.bad=g.prg(GLSL.VQ,G.BAD);PQ.tr=g.prg(G.VTB,G.FTN);PQ.td=g.prg(G.VTB,G.FTB);PQ.sp=g.prg(G.VSP,G.FSP);const gl=g.gl;gl.activeTexture(gl.TEXTURE0);nix=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,nix);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));g.tpar(gl.LINEAR);PQ.g0=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,PQ.g0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,255,255,255]));g.tpar(gl.LINEAR)},
 ...GEM,
 step(dt,g){return GEM.step.call(this,dt,g)||!g.calm},
 draw(g,sc){
  const gl=g.gl,T=g.T,n=!g.day,m=g.mo,w=sc.w,h=sc.h,so=SB[g.mood];kameraB(g);ruhe(g);farben(g);stellenB(g);tafel(g);
  const fl=race?1+race.fl*1.2+(race.done?1.2*Math.exp(-race.nach*3.2):0):1,u0=n?g.lw[3]:g.lw[0];
  const zieh=(u,mir,f)=>{kamU(gl,u,EB,B1,BOXB);gl.uniform1i(u.uGeo,5);gl.uniformMatrix4fv(u.uVP,false,C.VP);gl.uniform4fv(u.uRun,run);gl.uniform3fv(u.uRc,rc);gl.uniform3f(u.uPx,w/2*f,h/2*f,C.k*g.px*f*cl(620/C.k,1,n?1.4:1.8));gl.uniform1f(u.uMir,mir);gl.uniform1f(u.uDy,n?0:1);gl.uniform1f(u.uT,T);gl.uniform1f(u.uHD,g.hdr);gl.uniform1f(u.uGl,(mir?.42:.27)*fl);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,842,run[7]>0?10:5)};
  gl.bindVertexArray(g.quad);
  /* Wellenfeld */
  const wl=g.rt('bdW',320,320,1,0,0,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,wl.t);if(!wl.rep){wl.rep=1;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)}
  g.bindT(0,null);gl.bindFramebuffer(gl.FRAMEBUFFER,wl.f);gl.viewport(0,0,320,320);gl.useProgram(PQ.wel.p);gl.uniform1f(PQ.wel.u.uT,g.calm?4:T);quad(g);g.bindT(0,wl.t);gl.generateMipmap(gl.TEXTURE_2D);
  let ref=null;if(n&&run[3]>0){ref=g.rt('bdR',w>>1,h>>1,1,0,0,1);g.bindT(0,null);gl.bindFramebuffer(gl.FRAMEBUFFER,ref.f);gl.viewport(0,0,ref.w,ref.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(PQ.tr.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);zieh(PQ.tr.u,1,.5);gl.disable(gl.BLEND);g.bindT(6,ref.t);gl.generateMipmap(gl.TEXTURE_2D)}
  const air=g.rt('trA',w>>2,h>>2,1),a=PQ.luft.u;gl.bindFramebuffer(gl.FRAMEBUFFER,air.f);gl.viewport(0,0,air.w,air.h);gl.useProgram(PQ.luft.p);kamU(gl,a,EB,B1,BOXB);gl.uniform1f(a.uT,T);gl.uniform1f(a.uHD,g.hdr);gl.uniform1f(a.uDay,g.day);gl.uniform1f(a.uWm,so?so.w:0);gl.uniform4f(a.uSun,so?so.d[0]:0,so?so.d[1]:0,so?so.d[2]:1,so?g.lw[1]*so.l:0);gl.uniform3fv(a.uSl,so?so.c:W0);gl.uniform3f(a.uTu,m.tu[0]*u0,m.tu[1]*u0,m.tu[2]*u0);quad(g);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sc.f);gl.viewport(0,0,w,h);const u=PQ.bad.u;gl.useProgram(PQ.bad.p);kamU(gl,u,EB,B1,BOXB);W3.fill(0);
  for(let i=0;i<3;i++){const j=m.K[i],l=m.L[j],nm=l&&`pool-${m.f}-${l.n}`,t=nm&&g.texOf(nm);if(g.sharp>0)g.bindT(i,t?t.t:nix);g.bindT(8+i,t?t.s||t.t:nix);Mm[i]=nm&&AUSB.m[nm]||1;const b=l&&t.ok?g.lw[j]*(AUSB.g[nm]||1):0;for(let k=0;k<3;k++)W3[i*3+k]=l?l.w[k]*b:0}
  const ge=g.texOf('pool-geo');g.bindT(5,ge.ok?ge.t:PQ.g0);g.bindT(6,ref?ref.t:nix);g.bindT(7,air.t);g.bindT(11,wl.t);g.bindT(13,ledT);
  gl.uniform1iv(u.uL,g.sharp>0?I3:I3h);gl.uniform1iv(u.uS,I3h);gl.uniform1f(u.uShp,smooth(g.sharp));gl.uniform1i(u.uGeo,5);gl.uniform1i(u.uRef,6);gl.uniform1i(u.uAir,7);gl.uniform1i(u.uWv,11);gl.uniform1i(u.uLed,13);gl.uniform3fv(u.uW,W3.subarray(0,9));gl.uniform1fv(u.uM,Mm.subarray(0,3));
  gl.uniform1f(u.uT,T);gl.uniform1f(u.uDay,g.day);gl.uniform1f(u.uHD,g.hdr);gl.uniform1f(u.uPx,1/(C.k*g.px));gl.uniform4fv(u.uRu,RU);gl.uniform1f(u.uWm,so?so.w:0);gl.uniform4fv(u.uRun,run);gl.uniform3fv(u.uRc,rc);gl.uniform4f(u.uTaf,TAB[0],TAB[1],TAB[2],TAB[3]);gl.uniform3f(u.uTa2,TAB[4],TAB[5],g.lw[0]*(n?1.7:2.4));
  gl.uniform4f(u.uSun,so?so.d[0]:0,so?so.d[1]:0,so?so.d[2]:1,so?g.lw[1]:0);gl.uniform3fv(u.uSl,so?so.c:W0);gl.uniform3f(u.uTu,m.tu[0]*u0,m.tu[1]*u0,m.tu[2]*u0);gl.uniform4fv(u.uKa,m.ka);gl.uniform4fv(u.uAl,m.al);quad(g);
  if(run[3]>0){gl.enable(gl.BLEND);if(n){gl.useProgram(PQ.tr.p);gl.blendFunc(gl.ONE,gl.ONE);zieh(PQ.tr.u,0,1)}
   else{const b=PQ.td.u,k=.34*g.lw[1];gl.useProgram(PQ.td.p);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform3f(b.uSl,so.c[0]*k,so.c[1]*k,so.c[2]*k);gl.uniform3fv(b.uAm,so.a);zieh(b,0,1)}
   if(race&&!g.calm){const b=PQ.sp.u,k=.34*g.lw[1],a=race.done?race.nach:0;gl.useProgram(PQ.sp.p);gl.uniform3f(b.uSl,so?so.c[0]*k:0,so?so.c[1]*k:0,so?so.c[2]*k:0);gl.uniform3fv(b.uAm,so?so.a:W0);gl.uniform1f(b.uDy,n?0:1);gl.uniform1f(b.uHD,g.hdr);gl.uniform2f(b.uAge,a,a);kamU(gl,b,EB,B1,BOXB);gl.uniform1i(b.uGeo,5);gl.uniformMatrix4fv(b.uVP,false,C.VP);gl.uniform4fv(b.uRun,run);gl.uniform3fv(b.uRc,rc);gl.uniform3f(b.uPx,w/2,h/2,C.k*g.px);gl.drawArrays(gl.POINTS,0,run[7]>0?260:130)}gl.disable(gl.BLEND)}
  if(els.length)Lauf.schilder(els,at,g.W,C.s0,g.kopf,g.dock,Lauf.rahmen(C,g.W,g.H,TAB));
 }});
const W0=new Float32Array(3),I3=new Int32Array([0,1,2]),I3h=new Int32Array([8,9,10]);
const ILO=[0,1,2,3,4],IHI=[8,9,10,11,12],MLC=new Float32Array([1,.80,.66,0,0,0,0,0,0,0,0,0]);
}
