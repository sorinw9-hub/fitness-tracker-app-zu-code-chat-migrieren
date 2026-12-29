// ---------- Neue Bestleistung: Feier in der Halle (WebGL2, läuft als Szene 'feier' auf der Bühne) ----------
/* Nachts, frontal auf die Plattform: Hallenlicht aus, die drei Lampen der Kampfrichter zünden, die Zahl schlägt Ziffer für Ziffer
   in Gold auf dem Holz auf, Scheiben in der Farbe der Trainingsart fallen darum herum. Der Raum ist gerendert (b/feier-nacht-*.webp),
   Zahl, Scheiben, Schatten, Spiegelung und Magnesia sind live. Welt wie in der Halle: 1 = 225 mm, Boden y=-1, Blick nach -z. */
const Feier = (() => {
  const U = 1 / .225, EYE = [0, 1.2 * U - 1, 5.6 * U], BOX = [-2.35 / 5.6, 2.35 / 5.6, -2.2 / 5.6, 1.7 / 5.6];
  const LA = ['mond', 'hinten', 'vorn', 'l', 'm', 'r', 'spot'], LR = .195 * U, LP = [-.56, 0, .56].map(x => [x * U, 1.52 * U - 1, -.93 * U]), SP = [-1.5 * U, 4.4 * U - 1, 5 * U], SD = (() => { const d = [0 - SP[0], -.333 - SP[1], .667 - SP[2]], l = Math.hypot(...d); return d.map(v => v / l); })();
  const MONDL = (() => { const d = [.25, .42, -1], l = Math.hypot(...d); return d.map(v => v / l); })();
  const NP = 14, NG = 12, NW = 10, GR = 44;

  /* ---- Shader ---- */
  const LIB = GLSL.HEAD + GLSL.COM + `
uniform vec3 uEye;uniform vec4 uLp[4];uniform vec3 uLc[4];uniform vec4 uSpD;uniform vec3 uMoC;/* Lampen: Ort, Radius; Farbe; Kegel des Verfolgers; Mondlicht */
uniform sampler2D uSdf;uniform vec4 uSd;uniform vec4 uNu;uniform vec4 uGl[${NG}];uniform float uGn;/* Zahl: Feld (x0,y0,Breite,Höhe), cos/sin der Drehung, halbe Tiefe, Maßstab; je Zeichen Spalte und Höhe */
const vec3 MOL=vec3(${MONDL.map(v => v.toFixed(5)).join(',')});
vec3 toL(vec3 p){return vec3(p.x*uNu.x-p.z*uNu.y,p.y+1.,p.x*uNu.y+p.z*uNu.x);}
float sdL(vec2 q){vec2 u=(q-uSd.xy)/uSd.zw,c=clamp(u,.002,.998);return texture(uSdf,vec2(c.x,1.-c.y)).r*uNu.w+length((u-c)*uSd.zw);}
float ltr(vec2 q){if(uGn>.5){float y=0.;for(int i=0;i<${NG};i++)if(q.x>=uGl[i].x&&q.x<uGl[i].y)y=uGl[i].z;q.y-=y;}return sdL(q);}
/* Schatten der Zahl für eine Lampe mit Radius r: Halbschatten wächst mit dem Abstand */
float shL(vec3 p,vec3 l,float r){vec3 a=toL(p),b=toL(l);float dz=b.z-a.z,s=0.;if(abs(dz)<1e-3||uSd.z<=0.)return 0.;for(int k=0;k<3;k++){float t=((float(k)-1.)*uNu.z-a.z)/dz;if(t<=0.||t>=1.)continue;vec2 q=mix(a.xy,b.xy,t);if(q.y<-.4)continue;float w=r*t+.012;s=max(s,smoothstep(w,-w,ltr(q)));}return s;}
/* Schatten der Scheiben: flache Ellipsoide */
uniform vec4 uPC[${NP}],uPA[${NP}];uniform int uPn;
float shP(vec3 p,vec3 l,float r,int self){float s=0.;vec3 d=l-p;for(int i=0;i<uPn;i++){if(i==self)continue;vec3 a=uPA[i].xyz,q=p-uPC[i].xyz;float R=uPC[i].w,h=uPA[i].w*1.35,qa=dot(q,a),da=dot(d,a);vec3 q1=(q-a*qa)/R+a*qa/h,d1=(d-a*da)/R+a*da/h;float t=clamp(-dot(q1,d1)/dot(d1,d1),0.,1.);if(t<=.0005||t>=.999)continue;float m=length(q1+d1*t),w=r*t/R+.02;s=max(s,smoothstep(1.+w,1.-w,m));}return s;}
float aoP(vec3 p){float s=1.;for(int i=0;i<uPn;i++){vec3 a=uPA[i].xyz,q=p-uPC[i].xyz;float qa=dot(q,a),l=length((q-a*qa)/uPC[i].w+a*qa/(uPA[i].w*1.5));s*=1.-.62*exp(-max(l-1.,0.)*2.6);}return s;}
/* Licht einer Lampe am Ort p: nach vorn gerichtet; Verfolger als Kegel */
float lat(int i,vec3 p){vec3 q=uLp[i].xyz-p;float d2=dot(q,q);vec3 l=q/sqrt(d2);if(i<3)return max(-l.z*.85+.15,0.)*18./d2;return smoothstep(uSpD.w,uSpD.w+.030,dot(-l,uSpD.xyz))*320./d2;}
vec3 dcu(vec3 c){c=min(c,vec3(.988));c*=c;return c/(1.-c);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
  const BL = (() => { const f = v => v.toFixed(5); return `const vec4 BX=vec4(${BOX.map(f).join(',')});const vec3 E0=vec3(${EYE.map(f).join(',')});vec2 inPic(vec3 q){vec3 d=q-E0;return(vec2(d.x,d.y)/max(-d.z,.1)-BX.xz)/(BX.yw-BX.xz);}`; })();
  /* gemischter Raum, klein: davon leben Spiegelungen in Gold */
  const F_MIX = GLSL.HEAD + GLSL.COM + `in vec2 vQ;out vec4 o;uniform sampler2D uL[7];uniform vec3 uW[7];uniform float uM[7];
void main(){vec2 u=vQ*.5+.5;u.y=1.-u.y;vec3 c=vec3(0);
#define LY(i) c+=dec(kub(uL[i],u),uM[i])*uW[i];
 LY(0)LY(1)LY(2)LY(3)LY(4)LY(5)LY(6)o=vec4(c,1.);}`;
  /* Raum: Lagen mit Schatten, Spiegelbild, Körper, Dunst */
  const F_ROOM = LIB + BL + `in vec2 vQ;out vec4 o;uniform vec4 uWin;uniform sampler2D uL[7],uS;/* höchstens 16 Texturen: mehr erlaubt das iPad nicht */uniform vec3 uW[7];uniform float uM[7],uShp,uHD,uDim,uTime;uniform sampler2D uObj,uRef,uVb,uVf;uniform vec4 uRes;uniform vec3 uLon;uniform vec4 uSea,uFl;uniform vec2 uFs;
vec4 wei(sampler2D t,vec2 u){vec2 e=uRes.zw*4.;return .25*(texture(t,u+e*vec2(1.35,.45))+texture(t,u+e*vec2(-.45,1.35))+texture(t,u+e*vec2(-1.35,-.45))+texture(t,u+e*vec2(.45,-1.35)));}
/* Schnee, Laub oder Blüten vor den Hallenfenstern */
float treib(vec2 q){float a=0.;for(int i=0;i<3;i++){float f=float(i),s=mix(.42,1.55,f*.5)/uFs.x;vec2 g=q*s+vec2(f*7.3+uTime*uFs.y*(1.-.22*f)*s+sin(uTime*.23+f*2.1)*.45,uTime*uFl.w*(1.-.20*f)*s),c=floor(g),e=fract(g)-.5;
 float h=h21(c+f*31.7),k=h21(c*1.37+f*11.3+4.1);if(h>uSea.w)continue;vec2 o=vec2(k-.5,fract(k*17.31)-.5)*.62+vec2(sin(uTime*(.9+k)+h*40.),cos(uTime*(.7+k)+k*30.)*.5)*.09;float r=.085+.10*fract(h*37.7);a+=smoothstep(r,r*.08,length(e-o))*mix(.95,.42,f*.5)*(.35+.65*fract(k*51.7));}return min(a,1.);}
float fenster(vec2 q){float c=floor(q.x/WP+.5)*WP,dx=abs(q.x-c);if(abs(c)>20.)return 0.;float top=SPR+sqrt(max(0.,WR*WR-dx*dx)),w=.14,r=smoothstep(w,-w,dx-WR+.12)*smoothstep(w,-w,q.y-top+.1)*smoothstep(-w,w,q.y-SILL-.1),gx=abs(dx-WR*.5),gy=abs(fract((q.y-SILL)/2.489+.5)-.5)*2.489;return r*(1.-max(smoothstep(.22,.08,dx),max(smoothstep(.17,.06,gx),smoothstep(.17,.06,gy))));}
void main(){vec2 tn=mix(uWin.xz,uWin.yw,vQ*.5+.5);vec3 d=vec3(tn,-1.),E=E0;vec2 uv=(tn-BX.xz)/(BX.yw-BX.xz);uv=clamp(uv,.001,.999);vec2 ut=vec2(uv.x,1.-uv.y);
 float t=1e5;bool fl=false,pl=false;vec3 p=E+d*200.;if(d.y<0.){t=(-1.-E.y)/d.y;p=E+d*t;fl=p.z>-24.;pl=abs(p.x)<6.98&&abs(p.z)<6.22;if(!pl){t=(-1.311-E.y)/d.y;p=E+d*t;}}
 float S[7];for(int i=0;i<7;i++)S[i]=1.;float ao=1.;
 if(fl&&p.z>-12.){
  if(uSd.z>0.){vec3 a=toL(p);float f=ltr(vec2(a.x,.10)),z=max(abs(a.z)-uNu.z,0.),r=length(vec2(max(f,0.),z));float lo=uGn>.5?.0:1.;ao*=1.-.70*exp(-r*2.4)*lo-.18*exp(-r*.55)*lo;}
  ao*=aoP(p);
  for(int i=0;i<4;i++){if(dot(uLc[i],vec3(1))<=.0001)continue;float s=max(shL(p,uLp[i].xyz,uLp[i].w),shP(p,uLp[i].xyz,uLp[i].w,-1));S[i<3?i+3:6]=1.-s*.95;}
  float sm=max(shL(p,p+MOL*30.,.42),shP(p,p+MOL*30.,.42,-1));S[0]=1.-.62*sm;
 }
 vec3 c=vec3(0);
 if(uShp>0.){
#define LY(i) c+=dec(textureLod(uL[i],ut,0.).rgb,uM[i])*uW[i]*S[i];
 LY(0)LY(1)LY(2)LY(3)LY(4)LY(5)LY(6)}
 if(uShp<1.)c=mix(textureLod(uS,uv,0.).rgb*mix(.35,1.,min(S[6],S[0])),c,uShp);
 c*=ao;
 if(uSea.w>0.&&p.z<-24.){vec3 q=E+d*((WZ-E.z)/d.z);float f=fenster(q.xy);if(f>0.){vec2 b=abs(tn-vec2(0.,(uLp[1].y-E.y)/(E.z-uLp[1].z)))*(E.z-uLp[1].z);f*=max(step(3.78,b.x),step(1.42,b.y));c=mix(c,uFl.rgb,treib(q.xy)*f*.8);}}
 /* Opalglas strahlt über die 8 Bit hinaus */
 for(int i=0;i<3;i++){float r=length((tn-(uLp[i].xy-E.xy)/(E.z-uLp[i].z)))*(E.z-uLp[i].z)/uLp[i].w;c=mix(c,vec3(1.,.93-.10*smoothstep(.75,1.,r),.80-.22*smoothstep(.75,1.,r))*uLon[i]*(1.3+7.*exp(-r*r*2.3)),smoothstep(1.005,.965,r)*min(uLon[i]*3.,1.));}
 vec2 sc=gl_FragCoord.xy*uRes.zw;
 if(fl){float wd=pl?smoothstep(2.80,2.74,abs(p.x)):0.,nv=-d.y/length(d),F=.04+.96*pow(1.-nv,5.);F*=pl?mix(.10,1.,wd):.35;
  float dc=max(abs(p.z)*.42,.05),lo=mix(3.6,.7+dc*1.5,wd);vec4 a=vec4(0);for(int i=0;i<4;i++){vec2 j=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);vec4 s=textureLod(uRef,sc+j*uRes.zw*exp2(lo)*vec2(.7,1.25),lo);if(s.a>.002)a+=vec4(dcu(s.rgb/s.a)*s.a,s.a);}a*=.25;
  float gr=.86+.28*n2(p.xz*vec2(9.,1.1));c=c*(1.-a.a*F*.9)+a.rgb*F*1.35*gr;}
 vec4 vb=wei(uVb,sc),vf=wei(uVf,sc);c=c*vb.a+dcu(vb.rgb);
 vec4 b=texture(uObj,sc);if(b.a>0.){vec3 q=dcu(b.rgb/b.a);c=c*(1.-b.a)+q*b.a;}
 c=c*vf.a+dcu(vf.rgb);c*=uDim;if(uHD<.5)c=c/(1.+c);o=vec4(c,1.);}`;
  /* Dunst und Magnesia: Lichtschächte zwischen den Ziffern, mit echten Schatten durch die Luft */
  const F_VOL = LIB + BL + `in vec2 vQ;out vec4 o;uniform vec4 uWin,uPf[${NW}];uniform vec2 uPg[${NW}];uniform vec2 uRg;uniform float uTime,uBase;
void main(){vec2 tn=mix(uWin.xz,uWin.yw,vQ*.5+.5);vec3 d=vec3(tn,-1.);float za=uRg.x,zb=uRg.y;/* z von..bis */float ta=(E0.z-za),tb=(E0.z-zb);if(d.y<0.)tb=min(tb,(-1.-E0.y)/d.y);if(tb<=ta){o=vec4(0,0,0,1);return;}
 const int N=13;float j=ign(gl_FragCoord.xy+fract(uTime*.61)*37.),st=(tb-ta)/float(N),T=1.;vec3 c=vec3(0);
 for(int i=0;i<N;i++){vec3 p=E0+d*(ta+st*(float(i)+j));float n=fbm(p.xy*.42+vec2(p.z*.31+uTime*.05,-uTime*.09)),r=uBase*(.35+1.3*n)*exp(-max(p.y,0.)*.05);
  for(int k=0;k<${NW};k++){if(uPg[k].x<=0.)continue;vec3 q=p-uPf[k].xyz;q.y*=q.y>0.?1.9:3.;float e=length(q)/uPf[k].w;if(e>1.8)continue;float w=n2(q.xy*(1.6/uPf[k].w)*1.7+vec2(q.z*1.1+float(k)*3.1,uPg[k].y*.6))*.62+n2(q.xz*(3.9/uPf[k].w)+float(k)*7.7)*.38;float g=min(uPg[k].y*2.2,1.);r+=uPg[k].x*mix(exp(-e*e*2.4),exp(-pow((e-.72)/.34,2.))*1.25+exp(-e*e*3.)*.35,g)*smoothstep(.24,.80,w)*1.9;}
  if(r<=1e-4)continue;vec3 L=uMoC*.045+vec3(.010,.009,.008);
  for(int m=0;m<4;m++){if(dot(uLc[m],vec3(1))<=.0001)continue;float a=lat(m,p);if(a<1e-4)continue;vec3 q=normalize(uLp[m].xyz-p);float ph=m<3?.42+.95*pow(max(dot(normalize(d),q),0.),5.):.34;L+=uLc[m]*a*ph*(1.-shL(p,uLp[m].xyz,uLp[m].w*.45));}
  float e=exp(-r*st);c+=T*(1.-e)*L;T*=e;}
 o=vec4(sqrt(c/(1.+c)),T);}`;
  /* Zahl: Zeichen als abgerundete Körper aus einem Abstandsfeld, je Zeichen ein Kasten */
  const V_LET = GLSL.HEAD + `uniform mat4 uVP,uGM;uniform vec4 uGb;uniform vec2 uGz;uniform float uMir;out vec3 vP;
void main(){int i=gl_VertexID,f=i/6,k=i%6;vec2 q=k==0||k==5?vec2(-1,-1):k==1?vec2(1,-1):k==2||k==3?vec2(1,1):vec2(-1,1);vec3 p=f==0?vec3(q,1):f==1?vec3(-q.x,q.y,-1):f==2?vec3(1,q.y,-q.x):f==3?vec3(-1,q.y,q.x):f==4?vec3(q.x,1,-q.y):vec3(q.x,-1,q.y);
 vec3 l=vec3(mix(uGb.xz,uGb.yw,p.xy*.5+.5),p.z*uGz.x);vP=l;vec4 w=uGM*vec4(l,1.);if(uMir>.5)w.y=-2.-w.y;gl_Position=uVP*w;}`;
  const F_LET = LIB + BL + GLSL.ENVF.replace(/^/, 'uniform sampler2D uEnv;uniform vec3 uSH[9];') + `in vec3 vP;out vec4 o;uniform mat4 uVP,uGM;uniform vec4 uGb;uniform vec2 uGz;uniform vec3 uEl;uniform float uMir,uPx,uSw,uHot,uCard,uGk;uniform sampler2D uBg;
float g_=0.;float sg(vec2 q){return sdL(q);}
float map(vec3 p){float d=sg(p.xy)+uGz.y,z=abs(p.z)-uGz.x+uGz.y+.02;return min(max(d,z),0.)+length(max(vec2(d,z),0.))-uGz.y;}
vec3 floorR(vec3 p,vec3 R,float ro){float t=(p.y+1.)/max(-R.y,.001);vec3 q=p+R*t;vec2 u=inPic(q);float f=smoothstep(-.10,.06,u.y)*smoothstep(-.1,.05,u.x)*smoothstep(1.1,.95,u.x)*smoothstep(26.,14.,abs(q.z-6.));return textureLod(uBg,clamp(u,.01,.99),clamp(1.+log2(1.+t*ro*3.4),0.,6.)).rgb*f;}
void main(){vec3 ro=uEl,rd=normalize(vP-ro);float t=length(vP-ro),mn=1e9,tm=t,te=t+uGz.x*2./max(abs(rd.z),.08)+1.2;bool hit=false;
 for(int i=0;i<72;i++){vec3 p=ro+rd*t;if(p.x<uGb.x-.01||p.x>uGb.y+.01||p.y<uGb.z-.01||p.y>uGb.w+.01||abs(p.z)>uGz.x+.01)break;float d=map(p);if(d<mn){mn=d;tm=t;}if(d<.0022){hit=true;break;}t+=max(d*.92,.006);if(t>te)break;}
 float px=uPx*tm,al=hit?1.:clamp(1.-mn/px,0.,1.);if(al<=.004)discard;vec3 p=ro+rd*tm;
 vec2 e=vec2(uNu.w*mix(.0045,.0075,smoothstep(.3,1.,uGk)),0.);float s0=sg(p.xy);vec2 g=vec2(sg(p.xy+e.xy)-sg(p.xy-e.xy),sg(p.xy+e.yx)-sg(p.xy-e.yx));g/=max(length(g),1e-5);
 float bv=uGz.y,dz=abs(p.z)-uGz.x+bv+.02;vec2 w=vec2(max(s0+bv,0.),max(dz,0.));w/=max(length(w),1e-4);if(s0+bv<=0.)w=vec2(0.,1.);
 float em=uNu.w*uGk,face=w.y*step(0.,p.z);vec3 n=vec3(g*w.x,sign(p.z)*w.y);
 /* Vorderseite leicht gewölbt, feine gravierte Linie am Rand */
 float pi_=smoothstep(-.105*em,-.01*em,s0),gv=(s0+.052*em)/max(.0080*em,px*.8);n.xy+=g*face*(.30*pi_*pi_+.55*gv*exp(-gv*gv));
 float br=n2(vec2(p.x*160./em,p.y*7./em))-.5;n.x+=br*.028*face;n=normalize(n);
 vec3 N=normalize(mat3(uGM)*n),W=(uGM*vec4(p,1.)).xyz,E=uEye;if(uMir>.5)E.y=-2.-E.y;vec3 V=normalize(E-W);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);float NV=max(dot(N,V),.001);vec3 R=reflect(-V,N);
 vec3 F0=vec3(1.,.655,.215);float rg=mix(.13,.27+.05*br,face);vec3 F=brdf(F0,rg,NV);
 vec3 c=mix(floorR(W,R,rg),env(R,rg)*1.5,smoothstep(-.04,.10,R.y));
 /* Lampen der Kampfrichter spiegeln sich als helle Scheiben */
 if(R.z<-.01){vec3 q=W+R*((LPZ-W.z)/R.z);for(int i=0;i<3;i++){float r=length(q.xy-uLp[i].xy),b=.20+rg*length(q-W)*.55;c+=uLc[i]*7.*smoothstep(uLp[i].w+b,uLp[i].w-b,r)*uLp[i].w*uLp[i].w/((uLp[i].w+b*.6)*(uLp[i].w+b*.6));}}
 /* weiche Lichtwand vor der Zahl: Streulicht des Verfolgers */
 {float u=smoothstep(-.42,.62,R.y)*smoothstep(1.02,.55,R.y)*smoothstep(-.15,.5,R.z);u*=.42+.58*smoothstep(-.9,.35,-R.x*.7+R.y*.5);c+=vec3(1.,.90,.74)*uCard*u*(.62+.38*smoothstep(-.1,.0,sin(R.x*7.+R.y*2.)));}
 float fl=smoothstep(-1.02,-.72,W.y);c*=mix(.42,1.,fl);c*=F;
 for(int i=0;i<4;i++){if(dot(uLc[i],vec3(1))<=.0001)continue;vec3 L=normalize(uLp[i].xyz-W),H=normalize(L+V);float nl=max(dot(N,L),0.);if(nl<=0.)continue;float a=max(rg*rg,.035)+(i<3?.05:.012);c+=uLc[i]*lat(i,W)*nl*min(ggx(max(dot(N,H),0.),a),26.)*F*.9/max(NV*.7+.3,.2);}
 c+=F0*sh(N)*.10*mix(.5,1.,fl);
 float sw=exp(-pow((p.x*.94+p.y*.34-uSw)/(.11*em),2.));c+=vec3(1.,.86,.58)*sw*(face*.55+(1.-face)*2.2)*(.4+.6*F.r);
 c+=vec3(3.4,1.7,.45)*uHot*(.10+.90*(1.-face))*smoothstep(1.6,-.9,W.y);
 vec4 cl=uVP*vec4(W.x,uMir>.5?-2.-W.y:W.y,W.z,1.);gl_FragDepth=clamp(cl.z/cl.w*.5+.5,0.,1.);
 c=min(max(c,0.),vec3(30.));o=vec4(sqrt(c/(1.+c))*al,al);}`.replace(/LPZ/g, (LP[0][2]).toFixed(4));
  /* Scheiben: wie an der Hantel, aber frei im Raum gedreht */
  const V_PLA = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=1) in vec3 aN;uniform mat4 uVP;uniform mat3 uAx;uniform vec4 uC;uniform float uTh,uMir;out vec3 vW,vN;out vec4 vL;flat out float vM;
void main(){float c=cos(aP.w),s=sin(aP.w);vec3 l=vec3((aP.x*uTh+aP.y)/1.,aP.z*c*uC.w,aP.z*s*uC.w);vW=uC.xyz+uAx*l;vN=uAx*vec3(aN.x,aN.y*c,aN.y*s);vL=vec4(l.x,aP.z*c,aP.z*s,aP.x);vM=aN.z;vec4 q=vec4(vW,1.);if(uMir>.5)q.y=-2.-q.y;gl_Position=uVP*q;}`;
  const F_PLA = LIB + GLSL.ENVF.replace(/^/, 'uniform sampler2D uEnv;uniform vec3 uSH[9];') + `in vec3 vW,vN;in vec4 vL;flat in float vM;out vec4 o;uniform mat3 uAx;uniform vec4 uC;uniform vec3 uCol,uInk;uniform float uLy,uMir,uWear,uAl;uniform int uSelf;uniform sampler2DArray uLab;uniform sampler2D uScf;
void main(){vec3 N=normalize(vN),G=N,A=uAx[0],E=uEye;if(uMir>.5)E.y=-2.-E.y;vec3 V=normalize(E-vW);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
 float ax=dot(G,A),r=length(vL.yz),mm=r*225.,face=smoothstep(.8,.97,abs(ax));int m=int(vM+.5);vec2 rad=vL.yz/max(r,1e-4);vec3 rw=uAx*vec3(0.,rad);
 vec2 uv=vec2(.5-.5*vL.z*sign(ax),.5-.5*vL.y);bool lab=uLy>=0.&&m==0;float ink=lab?texture(uLab,vec3(uv,uLy)).r*face:0.;
 vec3 alb=uCol,F0=vec3(.045);float ro=.42,metal=0.,ani=0.,ao=1.;
 if(m==0){
  if(lab&&face>.5&&uMir<.5){vec2 e=vec2(1.6/1024.,0.);float a=texture(uLab,vec3(uv+e.xy,uLy)).r-texture(uLab,vec3(uv-e.xy,uLy)).r,b=texture(uLab,vec3(uv+e.yx,uLy)).r-texture(uLab,vec3(uv-e.yx,uLy)).r;N=normalize(N+(uAx[2]*a*sign(ax)+uAx[1]*b)*.38);}
  float g=n2(vL.yz*46.+vL.x*17.),g2=n2(vL.yz*170.+vL.x*90.);alb=mix(alb,uInk,ink);ro=mix(.38+.10*g+.05*g2,.46,ink);
  if(uWear>0.){float rt=float(uSelf)*2.399+1.3,an=abs(atan(vL.z,vL.y))/PI;vec2 q=mat2(cos(rt),sin(rt),-sin(rt),cos(rt))*vL.yz*.985*.5+.5;vec2 sc=mix(texture(uScf,vec2(an*1.15+float(uSelf)*.17,vL.x*1.3+.3+float(uSelf)*.21)).rg*vec2(.8,.5),texture(uScf,q).rg,face)*uWear;
   float ck=sc.r*(.95+.5*(g2-.5))*(1.-.35*ink);alb=mix(alb,vec3(.60,.585,.56),clamp(ck*.80,0.,.8));alb=mix(alb,alb*1.45+vec3(.045),sc.g*.62);ro=clamp(ro+ck*.34+sc.g*.12,0.,.9);}
  N=normalize(N+(vec3(g2,n2(vL.zy*170.+5.),n2(vL.yz*150.+9.))-.5)*.045);ao*=1.-.42*exp(-abs(mm-153.)*.14)*step(mm,154.)*face;
 }else{metal=1.;F0=vec3(.62,.61,.59);ro=.24;ani=face;float a=atan(rad.y,rad.x),k=1.25663706;a=mod(a+k*.5,k)-k*.5;vec2 q=mm*vec2(cos(a),sin(a))-vec2(63.,0.);float bd=length(q);
  if(face>.5&&bd<11.){float dome=smoothstep(8.2,7.2,bd);ao*=mix(1.-.8*smoothstep(11.,8.4,bd),1.,dome);ani*=1.-dome;float hx=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y));ao*=mix(.25,1.,smoothstep(2.7,3.5,hx));}
  ao*=1.-.7*exp(-max(mm-25.,0.)*.11)*face;ao*=1.-.5*exp(-abs(mm-87.)*.22)*step(mm,88.)*face;if(mm<26.)ao*=.15;}
 float NV=max(dot(N,V),.001);vec3 R=reflect(-V,N),sp;
 if(ani>.01){sp=vec3(0);float W=0.;for(int i=-3;i<=3;i++){float t=float(i)/3.,w=exp(-t*t*1.4);sp+=w*env(reflect(-V,normalize(N+rw*t*.55)),.20);W+=w;}sp/=W;sp*=.86+.28*n2(vec2(mm*2.1,1.));}else sp=env(R,ro);
 vec3 F=brdf(F0,ro,NV),di=sh(N)*1.1;sp*=F;float gr=smoothstep(-1.02,-.35,vW.y);di*=mix(.55,1.,gr);sp*=mix(.55,1.,gr);
 for(int i=0;i<4;i++){if(dot(uLc[i],vec3(1))<=.0001)continue;vec3 L=normalize(uLp[i].xyz-vW);float nl=max(dot(N,L)*.94+.06,0.)*step(-.1,dot(G,L)),at=lat(i,vW);if(nl<=0.||at<1e-4)continue;at*=1.-.95*max(shL(vW+G*.02,uLp[i].xyz,uLp[i].w),shP(vW+G*.02,uLp[i].xyz,uLp[i].w,uSelf));di+=uLc[i]*at*nl;vec3 H=normalize(L+V);float a=max(ro*ro,.03)+(i<3?.05:.01);sp+=uLc[i]*at*nl*min(ggx(max(dot(N,H),0.),a),40.)*.8*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))/max(NV*.7+.3,.1);}
 {float nl=max(dot(N,MOL),0.);di+=uMoC*nl*(1.-.9*shL(vW+G*.02,vW+MOL*30.,.42));}
 vec3 c=alb*di*(1.-metal)*ao+sp*mix(ao,1.,.12);c=min(max(c,0.),vec3(24.));o=vec4(sqrt(c/(1.+c))*uAl,uAl);}`;
  /* Funken */
  const V_FUN = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aA;uniform mat4 uVP;uniform vec2 uSc;out vec2 vA;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=clamp(aP.w*uSc.x/gl_Position.w,1.5,uSc.y);vA=aA.xy;}`;
  const F_FUN = GLSL.HEAD + `in vec2 vA;out vec4 o;uniform float uHD;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);vec3 g=mix(vec3(9.,4.6,1.1),vec3(16.,12.,7.),exp(-r*r*12.))*vA.x*exp(-r*r*4.2)*smoothstep(1.,.75,r);if(uHD<.5)g=g/(1.+g);o=vec4(g,0.);}`;

  /* ---- Rechnen ---- */
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };/* Spalten hintereinander */
  const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };

  /* ---- Abstandsfeld der Zahl ---- */
  function feld(a, w, h) {/* a: Deckung 0..1; Ergebnis: Abstand in Pixeln, innen negativ */
    const N = w * h, Nx = new Float32Array(N), Ny = new Float32Array(N), Ex = new Float32Array(N), Ey = new Float32Array(N), I = new Int32Array(N).fill(-1), D = new Float32Array(N).fill(1e9), q2 = Math.SQRT2;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x, v = a[k]; if (v <= 0 || v >= 1) { if (v >= 1 ? a[k - 1] > 0 && a[k + 1] > 0 && a[k - w] > 0 && a[k + w] > 0 : a[k - 1] < 1 && a[k + 1] < 1 && a[k - w] < 1 && a[k + w] < 1) continue; }
      let gx = a[k - w + 1] + q2 * a[k + 1] + a[k + w + 1] - a[k - w - 1] - q2 * a[k - 1] - a[k + w - 1], gy = a[k + w - 1] + q2 * a[k + w] + a[k + w + 1] - a[k - w - 1] - q2 * a[k - w] - a[k - w + 1]; const l = Math.hypot(gx, gy); if (l < 1e-4) continue; gx /= l; gy /= l;
      let u = Math.abs(gx), t = Math.abs(gy); if (u < t) [u, t] = [t, u]; const a1 = .5 * t / u, d = v < a1 ? .5 * (u + t) - Math.sqrt(2 * u * t * v) : v < 1 - a1 ? (.5 - v) * u : -.5 * (u + t) + Math.sqrt(2 * u * t * (1 - v)); Nx[k] = gx; Ny[k] = gy; Ex[k] = x + d * gx; Ey[k] = y + d * gy; I[k] = k; D[k] = Math.abs(d);
    }
    const nah = (k, x, y, n) => { const e = I[n]; if (e < 0 || e === I[k]) return; const vx = x - Ex[e], vy = y - Ey[e], dn = vx * Nx[e] + vy * Ny[e], lt = Math.abs(vx * Ny[e] - vy * Nx[e]) - .75, d = lt > 0 ? Math.sqrt(dn * dn + lt * lt) : Math.abs(dn); if (d < D[k] - 1e-5) { D[k] = d; I[k] = e; } };
    for (let r = 0; r < 2; r++) {
      for (let y = 1; y < h; y++) { const o = y * w; for (let x = 1; x < w - 1; x++) { const k = o + x; nah(k, x, y, k - 1); nah(k, x, y, k - w - 1); nah(k, x, y, k - w); nah(k, x, y, k - w + 1); } for (let x = w - 2; x >= 0; x--) nah(o + x, x, y, o + x + 1); }
      for (let y = h - 2; y >= 0; y--) { const o = y * w; for (let x = w - 2; x > 0; x--) { const k = o + x; nah(k, x, y, k + 1); nah(k, x, y, k + w + 1); nah(k, x, y, k + w); nah(k, x, y, k + w - 1); } for (let x = 1; x < w; x++) nah(o + x, x, y, o + x - 1); }
    }
    for (let k = 0; k < N; k++) { const e = I[k]; let d = Math.min(D[k], 400); if (e >= 0 && d < 1.5) { const x = k % w, y = (k - x) / w; d = -((x - Ex[e]) * Nx[e] + (y - Ey[e]) * Ny[e]); } else if (a[k] > .5) d = -d; D[k] = d; }
    /* leicht glätten: ruhige Normalen, Ecken wie gegossen */
    const T = new Float32Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w, g = i => D[o + (i < 0 ? 0 : i >= w ? w - 1 : i)]; T[o + x] = .06 * (g(x - 2) + g(x + 2)) + .24 * (g(x - 1) + g(x + 1)) + .40 * D[o + x]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = i => T[(i < 0 ? 0 : i >= h ? h - 1 : i) * w + x]; D[y * w + x] = .06 * (g(y - 2) + g(y + 2)) + .24 * (g(y - 1) + g(y + 1)) + .40 * T[y * w + x]; }
    return D;
  }
  function schrift(num, unit) {/* Maße in Geviert (em) */
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), F = px => { x.font = `900 expanded ${px}px Archivo, "Arial Black", sans-serif`; }, B = 200, L = []; let X = 0, lu = 0;
    const add = (s, k, gap) => { F(B * k); for (const ch of s) { const m = x.measureText(ch), o = { ch, k, x: X, a: X - m.actualBoundingBoxLeft / B, b: X + m.actualBoundingBoxRight / B, top: m.actualBoundingBoxAscent / B, d: m.actualBoundingBoxDescent / B, u: k < 1 }; L.push(o); X += m.width / B + gap * k; } };
    add(num, 1, -.012); const cap = Math.max(...L.map(l => l.top)); X += .055; add(unit, .34, .01); for (const l of L) if (l.u) lu = Math.max(lu, l.d); for (const l of L) l.lift = l.u ? lu : l.d;
    const foot = lu > .03, x0 = Math.min(...L.map(l => l.a)), x1 = Math.max(...L.map(l => l.b)), pad = .15, wd = x1 - x0, P = Math.min(1400 / (wd + 2 * pad), 460), w = c.width = Math.ceil((wd + 2 * pad) * P), h = c.height = Math.ceil((cap + 2 * pad) * P);
    x.fillStyle = '#000'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; for (const l of L) { F(P * l.k); x.fillText(l.ch, (l.x - x0 + pad) * P, h - (pad + l.lift) * P); }
    if (foot) { const u = L.filter(l => l.u), a = (u[0].a - x0 + pad) * P, b = (u[u.length - 1].b - x0 + pad) * P; x.fillRect(a, h - (pad + .034) * P, b - a, .034 * P); }
    const d = x.getImageData(0, 0, w, h).data, N = w * h, a = new Float32Array(N); for (let k = 0; k < N; k++) a[k] = d[k * 4 + 3] / 255; const s = feld(a, w, h); for (let k = 0; k < N; k++) s[k] /= P;
    const G = L.map((l, k) => ({ a: k ? (L[k - 1].b + l.a) / 2 : x0 - pad * .5, b: k < L.length - 1 ? (l.b + L[k + 1].a) / 2 : x1 + pad * .5, top: l.top + l.lift, m: (l.a + l.b) / 2, u: l.u }));
    /* Fuß verbindet die Einheit: sie landet als ein Stück */
    const Z = []; for (const g of G) { const p = Z[Z.length - 1]; if (g.u && p && p.u) { p.b = g.b; p.top = Math.max(p.top, g.top); p.m = (p.a + p.b) / 2; } else Z.push(g); }
    return { s, w, h, cap, wd, x0, x1, pad, G: Z.map(g => ({ ...g, a: g.a - (x0 + x1) / 2, b: g.b - (x0 + x1) / 2, m: g.m - (x0 + x1) / 2 })), X0: -wd / 2 - pad, Y0: -pad, W: wd + 2 * pad, H: cap + 2 * pad };
  }

  /* ---- Ablauf ---- */
  const TA = { aus: .42, lampe: [1.02, 1.30, 1.58], zahl: 2.02, je: .115 };
  let Z = null, gl = null, P = {}, K = {}, sdfT = null, sdfK = null;
  const glow = t => t <= 0 ? 0 : t < .05 ? 1.7 * t / .05 : t < .16 ? mix(1.7, .5, (t - .05) / .11) : .5 + .5 * (1 - Math.exp(-(t - .16) * 9));
  const rnd = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* Bildausschnitt: Zahl steht im unteren Drittel, alle drei Lampen im Bild */
  function rahmen(W, H, z = 1) {
    const a = W / H, bw = BOX[1] - BOX[0], bh = BOX[3] - BOX[2]; let w, h; if (a > bw / bh) { w = bw * .965; h = w / a; } else { h = bh * .975; w = h * a; } w *= z; h *= z;
    const ground = -1.2 / 5.6, want = a > 1.95 ? .23 : a > 1.7 ? .31 : a > 1.1 ? .335 : a > .62 ? .345 : .30, b = cl(ground - h * want, BOX[2] + .006, BOX[3] - .006 - h); return { L: -w / 2, R: w / 2, B: b, T: b + h, w, h };
  }
  let mem = null; const feldVon = o => { const k = o.num + '|' + o.unit; return mem && mem.k === k ? mem.t : (mem = { k, t: schrift(o.num, o.unit) }).t; };
  function aufbau(o, W, H) {
    const t = feldVon(o), f = rahmen(W, H), vis = f.w * EYE[2], port = W / H < .8, em = Math.min(2.72 * U / t.wd, vis * (W / H < .62 ? .82 : port ? .76 : .66) / t.wd, (port ? .60 : W / H > 1.95 ? .54 : .66) * U / t.cap), hw = t.wd * em / 2, R = rnd(o.seed || 7), pl = [], add = p => pl.push(p);
    const z = { o, t, em, hw, port, G: t.G.map((g, i) => ({ ...g, t: TA.zahl + i * TA.je, y: 1, r: 0, hit: false })), pl, puff: [], funk: [], T: 0, shake: 0, yaw: -.16, vy: 0, dy: 0, hot: 0, end: 0, W, H, sw: -9 };
    const land = TA.zahl + (t.G.length - 1) * TA.je, r0 = cl(t.cap * em * .40, .52, 1), side = z => Math.min(6.1, f.w * .47 * (EYE[2] - z) - r0 * 1.12), zf = port ? 1.35 : 1.6;
    /* Ruheplätze: vorn um die Zahl herum, zwei kleine Stapel, je Seite höchstens einer daneben */
    const S = port ? [[-.62, 1.7], [.60, 2.1], [-.12, 3.0], [.74, 3.5], [-.62, 1.7, -2, .55, .5], [.60, 2.1, 1]] : [[-.84, 1.35], [.80, 1.55], [-.50, 2.75], [.44, 2.95], [-.84, 1.35, 1], [.80, 1.55, -2, 1.02, .52], [.03, 2.05], [-.50, 2.75, -2, -1.0, .55], [.96, 2.95]];
    S.forEach(([sx, sz, up, ax, az], i) => { const th = .115 * r0, q = up === -2 ? [ax * r0 * 1.28, az * r0 * 1.28] : null, j = up ? 0 : 1, zz = Math.min(5.4, sz * zf * Math.sqrt(r0) + (j ? (R() - .5) * .3 : q ? q[1] : -.10)), S1 = side(zz), x = cl(sx * S1 + (j ? (R() - .5) * .3 : q ? q[0] : .16), -S1, S1); add({ x, z: zz, R: r0, h: th, base: up === 1 ? th * 2 + .004 : 0, te: q ? .135 : 0, pe: q ? Math.atan2(q[1], q[0]) : null, t0: land + .16 + i * .13 + R() * .08, H: 11 + R() * 2.5, th0: 1.1 + R() * 2.4, th1: .62 + R() * .42, ph: R() * TAU, om: (R() < .5 ? -1 : 1) * (6 + 3 * R()), Te: 1.15 + R() * .65, ps: (R() - .5) * 1.1, dr: (R() - .5) * 1.2, e: .27 + R() * .06, n: i, hits: 0 }); });
    z.land = land; z.fertig = land + 4.2; return z;
  }
  /* Lage einer Scheibe zur Zeit t: Fall, Hüpfer, dann Kreiseln wie eine Münze */
  function lage(p, t) {
    const s = t - p.t0; if (s < -(p.up || 0)) return null; const yc = a => -1 + p.base + p.R * Math.abs(Math.sin(a)) + p.h * Math.abs(Math.cos(a)), y1 = yc(p.th1), T1 = Math.sqrt(2 * (p.H - y1) / GR); let y, th, ph = p.ph, st = 0;
    if (s < T1 && p.pe != null) { const v = p.e * GR * T1; ph += p.pe - (p.ph + p.om * v / GR + 2 * p.om * p.Te); }
    if (s < T1) { const k = p.up ? (s + p.up) / (T1 + p.up) : s / T1; y = p.H - .5 * GR * s * s; th = p.up ? p.th1 * k : mix(p.th0, p.th1, sm(k)); ph += (1 - k) * -1.6 * Math.sign(p.om); }
    else { const v = p.e * GR * T1, T2 = 2 * v / GR, u = s - T1, t2 = p.th1 * .74; st = 1; if (u < T2) { y = y1 + v * u - .5 * GR * u * u; th = mix(p.th1, t2, u / T2); y = Math.max(y, yc(th)); ph += p.om * .5 * u; } else { const k = Math.max(0, 1 - (u - T2) / p.Te); st = k > 0 ? 2 : 3; th = p.te + (t2 - p.te) * Math.pow(k, .62); y = yc(th); ph += p.om * .5 * T2 + 2 * p.om * p.Te * (1 - Math.sqrt(k)); } if (p.pe != null) ph += p.pe - (p.ph + p.om * .5 * T2 + 2 * p.om * p.Te); }
    const sp = p.ps * Math.min(1, Math.max(0, s) / (T1 + p.Te)); return { c: [p.x, y, p.z], A: mul(mul(ry(-ph), rz(Math.PI / 2 - th)), mul(ry(0), [1, 0, 0, 0, Math.cos(sp + p.dr), Math.sin(sp + p.dr), 0, -Math.sin(sp + p.dr), Math.cos(sp + p.dr)])), st, th, ph, T1 };
  }
  function staub(x, y, z, r, a) { Z.puff.push({ x, y, z, r, a, t: 0 }); if (Z.puff.length > NW) Z.puff.shift(); }
  function funken(x, z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1.5 + 6.5 * Math.random() ** 2; Z.funk.push({ x, y: -.95, z, vx: Math.cos(a) * v, vy: 2 + 8 * Math.random(), vz: Math.sin(a) * v * .8, t: 0, l: .5 + 1.1 * Math.random(), s: .020 + .026 * Math.random() }); } }
  const on = () => ({ mond: 0, hinten: 0, vorn: 0, l: 0, m: 0, r: 0, spot: 0 });
  function licht(T) {
    const w = on(), a = TA.aus, z = Z, L = z.land; w.mond = sm(T / .35) * mix(1, 1.9, sm((T - a - .1) / .5)); const out = (t, d) => T < t ? 1 : Math.exp(-(T - t) * d);
    const back = sm((T - L - 1.5) / 2.2); w.vorn = sm(T / .25) * out(a, 13) + .07 * back; w.hinten = sm(T / .25) * out(a + .13, 11) + .16 * back; ['l', 'm', 'r'].forEach((k, i) => { w[k] = glow(T - TA.lampe[i]); }); w.spot = glow(T - L - .10); return w;
  }
  function step(dt, g) {
    const z = Z; if (!z) return false; if (!g.ready) return true; if (g.calm && !z.calm) { z.calm = 1; z.T = Math.max(z.T, z.fertig + 1); for (const q of z.G) q.hit = true; for (const p of z.pl) p.hits = 9; }
    const T = z.T += dt; let act = T < z.fertig + 2.5;
    for (const q of z.G) { const s = T - q.t, y0 = 13, tf = Math.sqrt(2 * y0 / (GR * 1.5)); if (s < -tf) { q.y = 99; continue; } if (s < 0) { q.y = y0 - .75 * GR * (s + tf) ** 2; q.r = .10 * (q.m > 0 ? 1 : -1) * -s; q.hot = 0; } else { if (!q.hit) { q.hit = true; z.shake = Math.min(1.4, z.shake + (q.u ? .35 : .8)); staub(q.m * z.em, -.93, .30, q.u ? .75 : 1.15, q.u ? .45 : .95); if (!g.calm) funken(q.m * z.em, .3, q.u ? 6 : 13); } const k = Math.exp(-s * 13); q.y = .20 * k * Math.abs(Math.sin(s * 21)); q.r = .028 * k * Math.sin(s * 34) * (q.m > 0 ? 1 : -1); q.hot = .42 * Math.exp(-s * 6); } }
    for (const p of z.pl) { const l = p.l = lage(p, T); if (!l) continue; const n = l.st; if (n >= 1 && p.hits < 1) { p.hits = 1; z.shake = Math.min(1.2, z.shake + .22); staub(p.x, -.93, p.z, .80 * p.R + .15, .55); } if (n >= 2 && p.hits < 2) { p.hits = 2; staub(p.x, -.95, p.z, .75 * p.R, .22); } if (n < 3) act = true; }
    for (let i = z.puff.length; i--;) { const p = z.puff[i]; p.t += dt; if (p.t > 5.5) z.puff.splice(i, 1); } if (z.puff.length) act = true;
    for (let i = z.funk.length; i--;) { const p = z.funk[i]; p.t += dt; if (p.t > p.l) { z.funk.splice(i, 1); continue; } const k = Math.exp(-dt * .8); p.vx *= k; p.vz *= k; p.vy = p.vy * k - dt * 22; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < -.98 && p.vy < 0) { p.y = -.98; p.vy *= -.42; } }
    z.shake = z.shake < .004 ? 0 : z.shake * Math.exp(-dt * 6.5);
    /* Drehung: schwingt langsam, folgt dem Finger */
    const ruhe = g.calm ? -.13 : -.15 * Math.cos(Math.max(0, T - z.land) * .42); if (!z.drag) { z.vy += (-z.dy * 14 - z.vy * 4.2) * dt; z.dy += z.vy * dt; } z.yaw = ruhe + z.dy;
    { const s = (T - z.land - 1.0) % 6.5, t = z.hw * 2.6; z.sw = g.calm || T < z.land + 1 ? -99 : -t * .5 - 1 + (t + 2) * s / 1.15; }
    z.w = licht(T); if (!z.sag && T > z.land + .35) { z.sag = 1; z.o.text && z.o.text(); } return act || !g.calm;
  }

  /* ---- Zeichnen ---- */
  function init(G) {
    gl = G.gl; sdfT = null; sdfK = null; K = {}; P = {}; P.mix = G.prg(GLSL.VQ, F_MIX); P.room = G.prg(GLSL.VQ, F_ROOM); P.vol = G.prg(GLSL.VQ, F_VOL); P.let = G.prg(V_LET, F_LET); P.pla = G.prg(V_PLA, F_PLA); P.fun = G.prg(V_FUN, F_FUN);
    const va = K.fva = gl.createVertexArray(); K.fb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, K.fb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindVertexArray(null);
  }
  function attach(s, frisch, g) { if (frisch || !Z || Z.o !== s.o) { Z = aufbau(s.o, g.W, g.H); Z.T = s.o.von || 0; } }
  function sdf(t) {
    if (sdfK === t && sdfT) return; if (sdfT) gl.deleteTexture(sdfT); sdfK = t; sdfT = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sdfT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, t.w, t.h, 0, gl.RED, gl.FLOAT, t.s);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  function kamera(g) {/* Ausschnitt mit langsamer Zufahrt und Erschütterung */
    const T = Z.T, z = g.calm ? .95 : mix(1, .94, sm(T / (Z.fertig + 1))), f = rahmen(g.W, g.H, z), s = Z.shake * .0052, sx = s * Math.sin(T * 71), sy = s * Math.sin(T * 93 + 1); f.L = Math.max(BOX[0], f.L + sx); f.R = Math.min(BOX[1], f.R + sx); f.B = Math.max(BOX[2], f.B + sy); f.T = Math.min(BOX[3], f.T + sy);
    const n = 1, q = 90, fx = 2 / (f.R - f.L), fy = 2 / (f.T - f.B), a = -(f.R + f.L) / (f.R - f.L), b = -(f.T + f.B) / (f.T - f.B), A = (q + n) / (n - q), B = 2 * q * n / (n - q), m = new Float32Array(16), E = EYE;/* Blick -z: w = E.z - z */
    m[0] = fx; m[5] = fy; m[8] = -a; m[9] = -b; m[10] = A; m[11] = -1; m[12] = -fx * E[0] + a * E[2]; m[13] = -fy * E[1] + b * E[2]; m[14] = -A * E[2] + B; m[15] = E[2]; return { f, m };
  }
  const v3 = (a, k) => a.map(v => v * k);
  function setzen(u, g, C) {/* gemeinsame Größen aller Programme */
    const z = Z, w = z.w, lp = new Float32Array(16), lc = new Float32Array(12); LP.forEach((p, i) => { lp.set([...p, LR], i * 4); lc.set(v3([1, .965, .90], w[LA[3 + i]] * KL), i * 3); }); lp.set([...SP, .44], 12); lc.set(v3([1, .87, .70], w.spot * KS), 9);
    gl.uniform3fv(u.uEye, EYE); gl.uniform4fv(u.uLp, lp); gl.uniform3fv(u.uLc, lc); gl.uniform4f(u.uSpD, ...SD, Math.cos(.285)); gl.uniform3fv(u.uMoC, v3([.42, .62, 1], .30 * w.mond));
    G_T(g, 15, sdfT); gl.uniform1i(u.uSdf, 15); const t = z.t, e = z.em; gl.uniform4f(u.uSd, t.X0 * e, t.Y0 * e, t.W * e, t.H * e); gl.uniform4f(u.uNu, Math.cos(z.yaw), Math.sin(z.yaw), .092 * e, e);
    const gg = new Float32Array(NG * 4).fill(-99); let fly = 0; z.G.forEach((q, i) => { gg.set([q.a * e, q.b * e, q.y, 0], i * 4); if (Math.abs(q.y) > .001) fly = 1; }); gl.uniform4fv(u.uGl, gg); gl.uniform1f(u.uGn, fly);
    const pc = new Float32Array(NP * 4), pa = new Float32Array(NP * 4); let n = 0; for (const p of z.pl) { p.ix = -1; if (!p.l || p.l.c[1] > 9 || n >= NP) continue; pc.set([...p.l.c, p.R], n * 4); pa.set([p.l.A[0], p.l.A[1], p.l.A[2], p.h], n * 4); p.ix = n++; } gl.uniform4fv(u.uPC, pc); gl.uniform4fv(u.uPA, pa); gl.uniform1i(u.uPn, n);
  }
  const G_T = (g, i, t) => g.bindT(i, t), KL = 2.6, KS = 1.0, WL = { mond: 1.25, hinten: .85, vorn: .85, l: 3.4, m: 3.4, r: 3.4, spot: 6.5 };
  function koerper(g, C, env, buf, mir, sc) {
    const z = Z, w = Math.round(gl_W * sc), h = Math.round(gl_H * sc); gl.bindFramebuffer(gl.FRAMEBUFFER, buf); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(mir ? gl.CW : gl.CCW); gl.disable(gl.BLEND);
    let u = P.pla.u; gl.useProgram(P.pla.p); setzen(u, g, C); gl.uniformMatrix4fv(u.uVP, false, C.m); gl.uniform1f(u.uMir, mir ? 1 : 0); gl.uniform3fv(u.uSH, env.sh); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, g.tex); gl.uniform1i(u.uLab, 0); g.bindT(1, env.t); gl.uniform1i(u.uEnv, 1); const sf = g.scuff(); g.bindT(2, sf.t); gl.uniform1i(u.uScf, 2); gl.uniform1f(u.uWear, sf.t ? .8 : 0);
    const me = g.M.bump; gl.bindVertexArray(me.va); for (const p of z.pl) { if (!p.l || p.l.c[1] > 13) continue; const c = z.o.farbe(p.n); gl.uniformMatrix3fv(u.uAx, false, new Float32Array(p.l.A)); gl.uniform4f(u.uC, ...p.l.c, p.R); gl.uniform1f(u.uTh, p.h); gl.uniform3fv(u.uCol, c.col); gl.uniform3fv(u.uInk, c.ink); gl.uniform1f(u.uLy, p.ly ?? -1); gl.uniform1i(u.uSelf, p.ix); gl.uniform1f(u.uAl, 1); gl.drawElements(gl.TRIANGLES, me.n, gl.UNSIGNED_INT, 0); }
    /* Zahl */
    u = P.let.u; gl.useProgram(P.let.p); setzen(u, g, C); gl.uniformMatrix4fv(u.uVP, false, C.m); gl.uniform1f(u.uMir, mir ? 1 : 0); gl.uniform3fv(u.uSH, env.sh); g.bindT(1, env.t); gl.uniform1i(u.uEnv, 1); g.bindT(3, K.bg.t); gl.uniform1i(u.uBg, 3); gl.uniform1f(u.uPx, (C.f.R - C.f.L) / w); gl.uniform1f(u.uSw, z.sw); gl.uniform1f(u.uCard, z.w.spot * .80 + (z.w.l + z.w.m + z.w.r) * .05 + .10 * (z.w.vorn + z.w.hinten));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(g.quad); const e = z.em, cy = Math.cos(z.yaw), sy = Math.sin(z.yaw), H = .092 * e, bv = .024 * e;
    /* äußere Zeichen zuerst: die Kanten liegen richtig übereinander */
    for (const q of [...z.G].sort((a, b) => Math.abs(b.m) - Math.abs(a.m))) {
      if (q.y > 20) continue; const mx = q.m * e, c = Math.cos(q.r), s = Math.sin(q.r);/* Kippen um den Fußpunkt, dann Drehung der ganzen Zahl */
      const X = [c * cy, s, -c * sy], Y = [-s * cy, c, s * sy], N = [sy, 0, cy], T = [mx * cy - (mx * X[0]), q.y - 1 - mx * X[1], -mx * sy - (mx * X[2])], M = new Float32Array([...X, 0, ...Y, 0, ...N, 0, ...T, 1]), E = [EYE[0] - T[0], (mir ? -2 - EYE[1] : EYE[1]) - T[1], EYE[2] - T[2]], dot = a => a[0] * E[0] + a[1] * E[1] + a[2] * E[2];
      gl.uniformMatrix4fv(u.uGM, false, M); gl.uniform3f(u.uEl, dot(X), dot(Y), dot(N)); gl.uniform4f(u.uGb, q.a * e, q.b * e, -.012, q.top * e + .06); gl.uniform1f(u.uHot, q.hot || 0); const k = q.u ? .42 : 1; gl.uniform1f(u.uGk, k); gl.uniform2f(u.uGz, q.u ? H * .62 : H, bv * k); gl.drawArrays(gl.TRIANGLES, 0, 36);
    }
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
  }
  let gl_W = 1, gl_H = 1;
  function draw(g, sc) {
    const z = Z; if (!z || !z.w || !g.ready) { gl.clearColor(.004, .004, .005, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (z.W !== g.W || z.H !== g.H) { const T = z.T, a = aufbau(z.o, g.W, g.H); a.T = T; a.sag = z.sag; a.G.forEach((q, i) => { q.hit = z.G[i].hit; q.y = z.G[i].y; }); a.pl.forEach(p => { p.hits = 9; }); a.w = z.w; a.yaw = z.yaw; Z = a; for (const p of a.pl) { p.l = lage(p, T); } return draw(g, sc); }
    gl_W = sc.w; gl_H = sc.h; sdf(z.t); const C = kamera(g), w = z.w, W3 = new Float32Array(21), Mm = new Float32Array(7), full = [], mini = []; for (const p of z.pl) p.ly = g.layer(z.o.label(p.n));
    LA.forEach((n, i) => { const k = 'feier-nacht-' + n, t = g.texOf(k), v = w[n] * WL[n]; W3.set([v, v, v], i * 3); Mm[i] = FEIERB.m[k]; full.push(t.t); mini.push(t.s || t.t); });
    const env = g.env([w.mond * 1.3, w.mond * 1.2, w.hinten * 1.0 + .10 * w.spot, w.hinten + .10 * w.spot, w.vorn * .9 + .16 * w.spot]); gl.disable(gl.BLEND);
    /* kleiner Raum für Spiegelungen im Gold */
    K.bg = g.rt('f-bg', 384, 319, 1, 0, 0, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, K.bg.f); gl.viewport(0, 0, 384, 319); let u = P.mix.u; gl.useProgram(P.mix.p); mini.forEach((t, i) => g.bindT(i, t)); gl.uniform1iv(u.uL, [0, 1, 2, 3, 4, 5, 6]); gl.uniform3fv(u.uW, W3); gl.uniform1fv(u.uM, Mm); gl.bindVertexArray(g.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); g.bindT(3, K.bg.t); gl.generateMipmap(gl.TEXTURE_2D);
    const ob = g.rt('f-ob', sc.w, sc.h, 0, 1, 1), rf = g.rt('f-rf', sc.w * .5, sc.h * .5, 0, 1, 0, 1); koerper(g, C, env, rf.f, true, .5); koerper(g, C, env, ob.mf || ob.f, false, 1);
    if (ob.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ob.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ob.f); gl.blitFramebuffer(0, 0, ob.w, ob.h, 0, 0, ob.w, ob.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
    g.bindT(2, rf.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindVertexArray(g.quad);
    /* Dunst in Viertelauflösung: hinter und vor der Zahl */
    const vw = sc.w >> 2, vh = sc.h >> 2, vb = g.rt('f-vb', vw, vh, 0), vf = g.rt('f-vf', vw, vh, 0), pf = new Float32Array(NW * 4), pg = new Float32Array(NW * 2); z.puff.forEach((p, i) => { const k = p.t, r = p.r * (.45 + 1.55 * (1 - Math.exp(-k * 2.6)) + .24 * k); pf.set([p.x, p.y + .16 * k, p.z + .25 * k, r], i * 4); pg.set([p.a * Math.min(1, k * 26) * Math.exp(-k * 1.35) * (1 - k / 5.5), k], i * 2); });
    u = P.vol.u; gl.useProgram(P.vol.p); setzen(u, g, C); gl.uniform4f(u.uWin, C.f.L, C.f.R, C.f.B, C.f.T); gl.uniform4fv(u.uPf, pf); gl.uniform2fv(u.uPg, pg); gl.uniform1f(u.uTime, g.calm ? 3 : z.T); gl.uniform1f(u.uBase, .0024 + .0030 * sm((z.T - z.land) / .8) * Math.exp(-Math.max(0, z.T - z.land - 2) * .16));
    gl.bindFramebuffer(gl.FRAMEBUFFER, vb.f); gl.viewport(0, 0, vb.w, vb.h); gl.uniform2f(u.uRg, 0, -4); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, vf.f); gl.uniform2f(u.uRg, 9, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* Raum */
    gl.bindFramebuffer(gl.FRAMEBUFFER, sc.f); gl.viewport(0, 0, sc.w, sc.h); u = P.room.u; gl.useProgram(P.room.p); setzen(u, g, C); const sh = g.sharp; (sh > 0 ? full : mini).forEach((t, i) => g.bindT(i, t)); g.bindT(7, K.bg.t);
    g.bindT(11, ob.t); g.bindT(12, rf.t); g.bindT(13, vb.t); g.bindT(14, vf.t); gl.uniform1i(u.uObj, 11); gl.uniform1i(u.uRef, 12); gl.uniform1i(u.uVb, 13); gl.uniform1i(u.uVf, 14); gl.uniform1iv(u.uL, [0, 1, 2, 3, 4, 5, 6]); gl.uniform1i(u.uS, 7); gl.uniform1f(u.uShp, sm(sh)); gl.uniform3fv(u.uW, W3); gl.uniform1fv(u.uM, Mm);
    gl.uniform4f(u.uWin, C.f.L, C.f.R, C.f.B, C.f.T); gl.uniform4f(u.uRes, sc.w, sc.h, 1 / sc.w, 1 / sc.h); gl.uniform1f(u.uHD, g.hdr); gl.uniform1f(u.uDim, sm(z.T / .22)); gl.uniform1f(u.uTime, z.T); gl.uniform3f(u.uLon, w.l, w.m, w.r); { const e = g.sea; gl.uniform4fv(u.uSea, e.s); gl.uniform4f(u.uFl, ...e.c.map(v => v * .9 * w.mond), g.calm ? 0 : e.v); gl.uniform2f(u.uFs, e.g, g.calm ? 0 : e.w); } gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (z.funk.length) { const D = []; for (const p of z.funk) { const k = p.t / p.l; D.push(p.x, p.y, p.z, p.s, Math.min(1, k * 20) * (1 - k * k) * (.65 + .35 * Math.sin(p.t * 41 + p.l * 90)), 0); } u = P.fun.u; gl.useProgram(P.fun.p); gl.uniformMatrix4fv(u.uVP, false, C.m); gl.uniform2f(u.uSc, 2 * sc.w / (C.f.R - C.f.L), 60 * g.px); gl.uniform1f(u.uHD, g.hdr); gl.bindVertexArray(K.fva); gl.bindBuffer(gl.ARRAY_BUFFER, K.fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, z.funk.length); gl.disable(gl.BLEND); gl.bindVertexArray(g.quad); }
  }
  const N_ = { f: 'nacht', L: LA.map(n => ({ n, w: [1, 1, 1], on: -9, up: 1 })), ex: 1.12, hl: .6, bl: .36, th: .95, vg: .34, sat: 1.06, gr: .018, lift: [.004, .005, .008] };
  Stage.scene('feier', { mood: { nacht: N_, tag: N_, morgen: N_, abend: N_ }, files: () => ['sky', 'sun', 'lampA', 'lampB', 'lampC'].map(n => 'env-nacht-' + n), init, attach, step, draw, ex: () => Z && Z.w ? 1 + .22 * Z.shake * .5 : 1, drag(dx) { if (Z) { Z.drag = 1; Z.dy = cl(Z.dy + dx * .0042, -.62, .62); Z.vy = 0; clearTimeout(Z.dt); Z.dt = setTimeout(() => { if (Z) Z.drag = 0; }, 120); } }, tap(x, y, g) { Z && Z.o.tap && Z.o.tap(x, y, g); }, t: FEIERB.t, m: FEIERB.m, rts: ['f-bg', 'f-ob', 'f-rf', 'f-vb', 'f-vf'], spaet: true });
  /* ---- Antippen: Scheibe hüpft, Nachbarn wackeln mit ---- */
  function treffer(x, y, g) {
    const z = Z; if (!z) return null; const f = kamera(g).f, d = [mix(f.L, f.R, x / g.W), mix(f.T, f.B, y / g.H), -1]; let best = null, bt = 1e9;
    for (const p of z.pl) { if (!p.l || p.l.st < 2) continue; const a = [p.l.A[0], p.l.A[1], p.l.A[2]], q = EYE.map((v, i) => v - p.l.c[i]), da = d[0] * a[0] + d[1] * a[1] + d[2] * a[2], qa = q[0] * a[0] + q[1] * a[1] + q[2] * a[2], h = p.h * 1.6 + .10, R = p.R * 1.06, D = d.map((v, i) => (v - a[i] * da) / R + a[i] * da / h), O = q.map((v, i) => (v - a[i] * qa) / R + a[i] * qa / h), A = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, b = O[0] * D[0] + O[1] * D[1] + O[2] * D[2], c = O[0] ** 2 + O[1] ** 2 + O[2] ** 2 - 1, k = b * b - A * c; if (k > 0) { const t = (-b - Math.sqrt(k)) / A; if (t < bt) { bt = t; best = p; } } }
    return best;
  }
  function stoss(p, hoch) {
    const z = Z, T = z.T, y = p.l.c[1], up = Math.sqrt(2 * hoch / GR); p.H = y + hoch; p.up = up; p.t0 = T + up; p.th0 = 0; p.th1 = .34 + .30 * Math.min(1, hoch / 2.4) + Math.random() * .22; p.ph = Math.random() * TAU; p.om = (Math.random() < .5 ? -1 : 1) * (6 + 3 * Math.random()); p.Te = .8 + Math.random() * .6; p.hits = 0;
  }
  function sprung() { const z = Z; z.T = z.fertig + .4; z.shake = 0; z.puff = []; z.funk = []; for (const q of z.G) q.hit = true; for (const p of z.pl) p.hits = 9; Stage.kick(); }
  function kick(p) { stoss(p, 2 + Math.random() * 1.2); for (const q of Z.pl) if (q !== p && q.l && q.l.st >= 3) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 2.6) stoss(q, .25 + .5 * (1 - d / 2.6) + (q.base > p.base && d < .6 ? 2 : 0)); } staub(p.x, -.9, p.z, .8, .3); Stage.kick(); }

  /* ---- Ebene über der App ---- */
  let el = null, back = null, tm = 0, cfg = null;
  const INKD = [.0086, .0091, .0103], INKL = [.86, .86, .83];
  function play(o) {
    if (el) close(true); if (!Stage.ok || !Stage.has('feier') || Rueck.on) return false; cfg = o; back = document.activeElement; const c = slotKey(o.type), col = Stage.paint[c] || Stage.paint.cx, ink = c === 'c2' ? INKD : INKL, lab = { top: o.type.name.toUpperCase(), bot: (o.datum || '').toUpperCase() };
    el = document.createElement('div'); el.className = 'fei'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${o.title}: ${o.big} ${o.unit}. ${o.sub}`);
    el.innerHTML = `<div class="fei-s"></div><i class="fei-v" aria-hidden="true"></i><div class="fei-t"><h2>${esc(o.title)}</h2><p>${o.html || esc(o.sub)}</p><div class="fei-k"><button type="button" class="btn" data-fei="zu">${o.sid ? 'Schließen' : 'Weiter'}</button><button type="button" class="btn ghost" data-fei="bild">${ic('download')}Bild sichern</button>${o.sid && !S.demo ? '<button type="button" class="btn ghost" data-fei="auf">Training öffnen</button>' : ''}</div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add('fei-on'); for (const n of document.body.children) if (n !== el && n.id !== 'toast' && !n.inert) { n.inert = true; n.dataset.feiI = '1'; }
    el.addEventListener('click', e => { const b = e.target.closest('[data-fei]'), a = b && b.dataset.fei; if (a === 'zu') close(); else if (a === 'auf') { const id = cfg.sid; close(); openEdit(id); } else if (a === 'bild') sichern(); }); document.addEventListener('keydown', keys, true); el.addEventListener('pointerdown', () => { if (Z && Z.sag) wecker(20000); });
    const spec = { id: 'feier', scene: 'feier', mood: 'nacht', hart: true, fire: true, o: { num: o.big, unit: o.unit, seed: o.seed, farbe: () => ({ col, ink }), label: () => lab, text: () => { if (el) { wecker(20000); el.classList.add('da'); clearTimeout(bt); bt = setTimeout(vorrat, calm() ? 300 : 3400); } }, von: o.von || 0, tap(x, y, g) { if (Z && Z.T < Z.land + .9) { sprung(); return; } const p = treffer(x, y, g); if (p) kick(p); else close(); } } };
    el._spec = spec; const go = () => { if (el && el._spec === spec) { Stage.scroll(0, 0); if (Stage.attach($('.fei-s', el), spec, true) === false || !Stage.ok) { close(true); celebrate(cfg); return; } el.focus({ preventScroll: true }); wt = -1; ws = 0; clearTimeout(wa); if (!o.steht) wa = setTimeout(wache, 1000); } };
    let ok = false; const once = () => { if (!ok) { ok = true; go(); } }; try { document.fonts.load('900 expanded 120px Archivo', o.big).then(once, once); } catch (e) { } setTimeout(once, 250); return true;
  }
  function wecker(ms) { clearTimeout(tm); if (cfg && !cfg.sid && !cfg.bleib) tm = setTimeout(() => close(), ms); }
  /* Kommt die Szene nicht voran (Grafik weg, Bilder fehlen), übernimmt die gezeichnete Feier */
  let wa = 0, wt = -1, ws = 0;
  function wache() { if (!el || Z && Z.sag) return; const t = Z ? Z.T : -1; if (t !== wt || document.hidden) ws = 0; else ws++; wt = t; if (!Stage.ok || ws >= 4) { const c = cfg; close(true); if (c.sid) openEdit(c.sid); else celebrate(c); return; } wa = setTimeout(wache, 1000); }
  /* Bild des Moments, 4:5: liegt bereit, bevor jemand auf Sichern tippt */
  let bt = 0, bild = null, soll = false;
  async function vorrat() {
    const o = cfg, me = el; if (!me || bild || !Z) return; if (Z.T < Z.fertig) { bt = setTimeout(vorrat, 500); return; } const p = bild = { o, b: null };
    try {
      const W = 1080, H = 1350, pic = await Stage.poster(me._spec, W, H); if (!pic || bild !== p) { if (bild === p) bild = null; return; } const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), m = 64, g = x.createLinearGradient(0, 880, 0, H); x.drawImage(pic, 0, 0); g.addColorStop(0, 'rgb(8 6 5/0)'); g.addColorStop(.42, 'rgb(8 6 5/.80)'); g.addColorStop(1, 'rgb(8 6 5/.97)'); x.fillStyle = g; x.fillRect(0, 880, W, H - 880);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; Plakat.wide(x, o.was, 76, W - 2 * m, { t: -.045 }); x.fillText(o.was, m - 3, 1164); x.fillStyle = 'rgb(255 255 255/.82)'; const z = [o.wie, o.dv].filter(Boolean).join(' · '); if (z) { Plakat.wide(x, z, 33, W - 2 * m, { w: 600, s: 'normal', t: -.005 }); x.fillText(z, m, 1216); } Plakat.F(x, 33, { w: 600, s: 'normal', t: -.005 }); x.fillText(o.tag, m, H - 62); Plakat.marke(x, W - m, H - 74, 34);
      p.b = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('leer')), 'image/png')); if (soll && bild === p) { soll = false; toast('Bild ist fertig: noch einmal tippen'); }
    } catch (e) { if (bild === p) bild = null; }
  }
  function sichern() { if (!bild || !bild.b) { soll = true; clearTimeout(bt); if (Z && Z.T < Z.fertig) sprung(); vorrat(); toast('Bild wird gezeichnet …'); return; } Plakat.sichern(`bestleistung-${bild.o.was}-${bild.o.d}`.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-') + '.png', bild.b); }
  function close(hart) {
    if (!el) return; const o = el; el = null; clearTimeout(tm); clearTimeout(bt); clearTimeout(wa); bild = null; soll = false; mem = null; document.removeEventListener('keydown', keys, true); for (const n of document.body.children) if (n.dataset.feiI) { n.inert = false; delete n.dataset.feiI; } document.documentElement.classList.remove('fei-on'); Z = null; syncStage($('#view'), false); o.classList.add('out'); setTimeout(() => o.remove(), hart || calm() ? 0 : 420); if (back && back.isConnected && back !== document.body) back.focus({ preventScroll: true }); if (document.activeElement !== back || back === document.body) { const b = $('#fab'); b && b.focus({ preventScroll: true }); }
  }
  function keys(e) { if (!el) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); $('.btn', el).focus(); } }
  window.addEventListener('hashchange', () => close(true)); window.addEventListener('resize', debounce(() => { if (el) Stage.kick(); }, 200));
  return { play, close, get on() { return !!el; }, get z() { return Z; }, get bild() { return bild; }, vorrat, EYE, rahmen, lage, kick };
})();
const tagLang = d => `${RK.dLong(d)} ${d.slice(0, 4)}`;
/* Rekordwand: den Moment noch einmal ansehen; ohne WebGL öffnet sich gleich das Training */
function rekordZeigen(i) {
  const r = records()[i]; if (!r) return; const N = s => s.replace(/ /g, '\u00a0'); if (!Feier.play({ type: r.t, sid: r.sid, von: .62, seed: 3 + i * 7, datum: fDate(r.d), title: 'Bestleistung', big: r.val, unit: r.unit, was: r.what, wie: r.sub, dv: r.dv || '', d: r.d, tag: tagLang(r.d), sub: `${r.what}${r.sub ? ', ' + r.sub : ''}${r.dv ? ` (${r.dv})` : ''}, ${tagLang(r.d)}`, html: `${esc(r.what)}${r.sub ? ', ' + esc(r.sub) : ''}<br>${r.dv ? `<b>${esc(N(r.dv))}</b> am ` : ''}${esc(tagLang(r.d))}` })) openEdit(r.sid);
}
/* Rekord feiern: in der Halle, ohne WebGL mit der gezeichneten Fläche */
function feiern(o) { if (Feier.play(o)) return; Stage.hold(true); celebrate({ ...o, done: () => Stage.hold(false) }); }
