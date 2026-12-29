// ---------- Rückblick: das Studio (WebGL2, läuft als Szene 'rueck' auf der Bühne) ----------
/* Jedes Training ist eine Scheibe, jedes Kapitel eine neue Anordnung derselben Scheiben. Welt: 1 = Scheibenradius (225 mm), Boden y=0, Wand hinten.
   Das Studio ist eine Hohlkehle in Lackfarbe (Farbwechsel laufen als Welle über Boden und Wand), ein Schlaglicht mit Schatten, ein Lichtdach,
   Schrift als Farbe auf Wand oder Boden, dazu Bahnlinien und Kampfrichterlampen. Alles wird je Bild aus Z gezeichnet, nichts läuft von selbst. */
const RK3 = (() => {
  const LIB = GLSL.HEAD + GLSL.COM + `
uniform vec3 uEye,uFw,uKey,uKeyC,uTopC,uGnd,uSky;uniform vec4 uPool,uBox;uniform mat4 uSK;uniform highp sampler2DShadow uMK;uniform highp sampler2D uMD;uniform vec4 uSh,uDof;
uniform vec4 uLm[3];uniform vec3 uLmC;uniform float uZw;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vog(int i,float n,float ph){float r=sqrt((float(i)+.5)/n),a=float(i)*2.3999632+ph;return vec2(cos(a),sin(a))*r;}
float pool(vec3 p){vec3 q=p-uPool.xyz;q-=uKey*dot(q,uKey);return smoothstep(uPool.w*1.22,uPool.w*.60,length(q));}
/* Schatten des Schlaglichts: nah am Körper hart, entfernt weich */
float shk(vec3 p,vec3 n){vec4 q=uSK*vec4(p+n*uSh.z,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(.002)))||any(greaterThan(c,vec3(.998))))return 1.;
 float ph=TAU*ign(gl_FragCoord.xy),b=0.,k=0.;for(int i=0;i<7;i++){float d=textureLod(uMD,c.xy+vog(i,7.,ph)*uSh.y,0.).r;if(d<c.z-.0004){b+=d;k+=1.;}}
 if(k<.5)return 1.;b/=k;float w=clamp((c.z-b)*uSh.x,uSh.w,uSh.y),s=0.;for(int i=0;i<12;i++)s+=texture(uMK,vec3(c.xy+vog(i,12.,ph)*w,c.z));return s/12.;}
float bx(vec2 q,vec2 h,float b){vec2 d=smoothstep(h+b,h-b,abs(q));return d.x*d.y;}
/* was glänzende Flächen sehen: Lichtdach, zwei Seitenlichter, Boden und Wand in der Lackfarbe, Lampen */
vec3 studio(vec3 d,float ro,vec3 p){float b=.04+ro*1.25,k=1./(1.+ro*ro*5.);vec3 c=mix(uGnd,uSky,smoothstep(-.12-ro*.9,.12+ro*.9,d.y));
 if(d.y>.03)c+=uTopC*2.6*k*bx(d.xz/d.y-uBox.xy,uBox.zw,b*2.2)*smoothstep(.03,.2,d.y);
 vec2 s=vec2(d.y,d.z)/max(abs(d.x),.001);c+=(uTopC*.8+uKeyC*.25)*k*bx(s-vec2(.55,-.35),vec2(.75,.12),b)*smoothstep(.12,.4,abs(d.x));
 for(int i=0;i<3;i++)if(uLm[i].w>0.&&d.z<-.02){vec3 q=p+d*((-uZw-p.z)/d.z);float e=length(q.xy-uLm[i].xy)-uLm[i].z,f=.05+ro*uLm[i].z*2.2;c+=uLmC*uLm[i].w*smoothstep(f,-f,e)*.55;}
 return c;}
vec3 lamp(vec3 p,vec3 n){vec3 c=vec3(0);for(int i=0;i<3;i++)if(uLm[i].w>0.){vec3 q=vec3(uLm[i].xy,-uZw+.05)-p;float d2=dot(q,q);vec3 l=q/sqrt(d2);c+=uLmC*uLm[i].w*uLm[i].z*uLm[i].z*max(dot(n,l)*.85+.15,0.)*max(-l.z,0.)/(d2+uLm[i].z*uLm[i].z);}return c;}
vec3 brdf(vec3 F0,float ro,float nv){vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*a+r.zw;return F0*ab.x+ab.y;}
float ggx(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(PI*d*d);}
vec4 enc(vec3 c,vec3 p){c=min(max(c,0.),vec3(40.));float z=dot(p-uEye,uFw),k=clamp(.5+.5*uDof.x*(z-uDof.y)/(max(z,.05)*max(uDof.z,.01)),0.,1.);return vec4(sqrt(c/(1.+c))+(h21(gl_FragCoord.xy)-.5)/255.,k);}
`;
  const VS = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iP;layout(location=3) in vec4 iQ;layout(location=4) in vec4 iC;layout(location=5) in vec4 iI;layout(location=6) in vec4 iX;
uniform mat4 uVP;uniform float uMir;out vec3 vW,vN,vA;out vec4 vL;flat out float vM;flat out vec4 vC,vI,vX;
vec3 qr(vec3 v){return v+2.*cross(iQ.xyz,cross(iQ.xyz,v)+iQ.w*v);}
void main(){float c=cos(aP.w),s=sin(aP.w);vec3 l=vec3(aP.x*iC.w+aP.y,aP.z*c,aP.z*s),w=iP.xyz+qr(l)*iP.w;vW=w;vN=qr(vec3(aN.x,aN.y*c,aN.y*s));vA=qr(vec3(1,0,0));vL=vec4(l,aP.x);vM=aN.z;vC=iC;vI=iI;vX=iX;if(uMir>.5)w.y=-w.y;gl_Position=uVP*vec4(w,1.);}`;
  const FS = LIB + `in vec3 vW,vN,vA;in vec4 vL;flat in float vM;flat in vec4 vC,vI,vX;out vec4 o;uniform float uMir;uniform sampler2DArray uLab;
void main(){vec3 E=uEye;if(uMir>.5){E.y=-E.y;if(vW.y<.0)discard;}
 vec3 N=normalize(vN),G=N,A=normalize(vA),V=normalize(E-vW);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
 float r=length(vL.yz),mm=r*225.,ax=dot(G,A),face=smoothstep(.8,.97,abs(ax));int m=int(vM+.5);vec2 rad=vL.yz/max(r,1e-4);
 vec2 uv=vec2(.5-.5*vL.z*sign(ax),.5-.5*vL.y);bool lab=vI.w>=0.&&m==0;float ink=lab?texture(uLab,vec3(uv,vI.w)).r*face*vX.x:0.,NV;
 vec3 alb=vC.rgb,F0=vec3(.045);float ro=.40,metal=0.,ao=1.,ani=0.;
 if(m==0){if(lab&&face>.5&&uMir<.5&&vX.x>.01){vec2 e=vec2(1.7/1024.,0.);float a=texture(uLab,vec3(uv+e.xy,vI.w)).r-texture(uLab,vec3(uv-e.xy,vI.w)).r,b=texture(uLab,vec3(uv+e.yx,vI.w)).r-texture(uLab,vec3(uv-e.yx,vI.w)).r;
   vec3 T=normalize(cross(A,abs(A.y)<.9?vec3(0,1,0):vec3(1,0,0)));vec3 g=dFdx(vW)*dFdx(ink)+dFdy(vW)*dFdy(ink);N=normalize(N-(T*a+cross(A,T)*b)*.0-g*.0);}
  float g=n2(vL.yz*46.+vL.x*17.),g2=n2(vL.yz*170.+vL.x*90.),wear=smoothstep(.52,.86,n2(vL.yz*5.+vC.w*37.+vI.w*3.7)*.62+g*.38);alb=mix(alb,vI.rgb,ink);ro=mix(.37+.09*g+.05*g2,.45,ink);
  float ch=wear*(smoothstep(.86,1.,r)*mix(.16,.5,face)+exp(-abs(mm-158.)*.09)*.42*face+.05);alb=mix(alb,vec3(.62,.60,.57),ch*.24);ro+=ch*.2;N=normalize(N+(vec3(g2,n2(vL.zy*170.+5.),n2(vL.yz*150.+9.))-.5)*.04);
  ao*=1.-.42*exp(-abs(mm-153.)*.14)*step(mm,154.)*face;
 }else if(m==1){metal=1.;F0=vec3(.62,.61,.59);ro=.24;ani=face;float a=atan(rad.y,rad.x),k=1.25663706;a=mod(a+k*.5,k)-k*.5;vec2 q=mm*vec2(cos(a),sin(a))-vec2(63.,0.);float bd=length(q);if(face>.5&&bd<11.){ao*=mix(.35,1.,smoothstep(8.6,7.4,bd)+smoothstep(9.,11.,bd));ani*=smoothstep(7.,9.,bd);}
  ao*=1.-.7*exp(-max(mm-25.,0.)*.11)*face;ao*=1.-.5*exp(-abs(mm-87.)*.22)*step(mm,88.)*face;if(mm<26.)ao*=.12;
 }else{metal=1.;F0=vC.rgb;ro=.13+.08*n2(vec2(vL.x*9.,atan(vL.z,vL.y)*2.));}
 /* dunkle Fuge, wo zwei Scheiben aneinanderliegen */
 ao*=1.-.93*smoothstep(.02,.8,max(ax*exp(-max(vX.z,0.)*9.),-ax*exp(-max(vX.w,0.)*9.)))*step(.2,r);
 {float e=(1.-abs(vL.w))*vC.w,gp=max(vL.w>0.?vX.z:vX.w,0.);if(m==0)ao*=1.-.62*exp(-e*26.)*exp(-gp*9.)*(1.-face);}
 NV=max(dot(N,V),.001);vec3 R=reflect(-V,N),sp;
 if(ani>.01){vec3 T=normalize(cross(A,vW-(vW-A*vL.x))+cross(A,normalize(vN*0.+vec3(0,1,0)+A*.01)));vec3 rd=normalize(vW-dot(vW,A)*A);sp=vec3(0);float W=0.;vec3 C=normalize(cross(A,cross(A,V)+1e-3));for(int i=-2;i<=2;i++){float t=float(i)*.5,w=exp(-t*t*1.4);sp+=w*studio(reflect(-V,normalize(N+C*t*.42)),.2,vW);W+=w;}sp/=W;sp*=.82+.36*n2(vec2(mm*2.1,1.));}else sp=studio(R,ro,vW);
 vec3 F=brdf(F0,ro,NV);sp*=F;float hz=smoothstep(-.02,.7,vW.y);
 vec3 di=mix(uGnd,uSky,N.y*.5+.5)*mix(.62,1.,hz)+uTopC*(.18+.82*max(N.y,0.))*.9+lamp(vW,N);
 float nl=dot(G,uKey);if(nl>0.&&dot(uKeyC,vec3(1))>0.){float at=pool(vW)*(uMir>.5?1.:shk(vW,G));if(at>.001){nl=max(dot(N,uKey),0.);di+=uKeyC*at*nl;vec3 H=normalize(uKey+V);float D=min(ggx(max(dot(N,H),0.),max(ro*ro,.03)),30.);sp+=uKeyC*at*nl*D*.8*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.))/max(NV*.7+.3,.1);}}
 sp*=mix(.5,1.,smoothstep(-.05,.35,vW.y+R.y*.4));
 vec3 c=alb*di*(1.-metal)*ao+sp*mix(ao,1.,.10);c+=vC.rgb*vX.y*(.4+.6*pow(1.-NV,2.));
 if(uMir>.5){c=min(c,vec3(24.));o=vec4(sqrt(c/(1.+c)),1.);return;}
 o=enc(c,vW);}`;
  /* Raum: Boden, Kehle und Wand; Schrift, Bahnlinien, Lampen, Spiegelung, Lichtkegel */
  const CY = LIB + `in vec2 vQ;out vec4 o;uniform vec3 uRt,uUp,uCA,uCB,uCen;uniform vec4 uWp,uCy;uniform vec2 uTn,uOf;uniform vec4 uRes,uHr,uFall;
uniform sampler2D uT0,uT1,uRef,uAO,uLut;uniform vec4 uTR0,uTR1,uTI0,uTI1,uTM0,uTM1;uniform vec4 uTrk,uTrd,uTrc,uGob;uniform vec3 uGoC;uniform float uTime,uBeam,uDust;
float tx(sampler2D t,vec4 R,vec4 M,vec3 p,float pl,float lo){if(M.x!=pl)return 0.;vec2 q=pl<.5?p.xy-R.xy:mat2(M.z,-M.w,M.w,M.z)*(p.xz-R.xy);vec2 u=vec2(q.x/R.z,pl<.5?q.y/R.w:-q.y/R.w);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return 0.;u.y=1.-u.y;return lo>0.?textureLod(t,u,lo).r:texture(t,u).r;}
vec3 paint_(vec3 p){float w=distance(p,uWp.xyz)+(fbm(p.xy*.35+p.z*.35)-.5)*2.2;return mix(uCA,uCB,smoothstep(uWp.w+.25,uWp.w-.25,w));}
/* Bahn: Abstand zur Innenkante und Strecke entlang der Runde (0..1), Start auf der Zielgeraden vorn */
vec2 oval(vec2 q){q-=uTrc.xy;float a=uTrc.z,r=uTrc.w,x=clamp(q.x,-a,a),d=length(q-vec2(x,0.)),P=4.*a+TAU*r,s;if(abs(q.x)<a)s=q.y>0.?q.x+a:2.*a+PI*r+(a-q.x);else if(q.x>=a)s=2.*a+r*atan(q.x-a,q.y);else s=4.*a+PI*r+r*(PI-atan(-(q.x+a),q.y)-0.)*1.;if(q.x<=-a)s=4.*a+PI*r+r*atan(-(q.x+a),-q.y);return vec2(d-r,fract((s-a)/P));}
vec3 track(vec3 p,float t){vec2 v=oval(p.xz);float sp=uTrk.z,k=floor(v.x/sp),N=uTrk.x,pr=uTrk.y,fw=max(length(vec2(dFdx(v.x),dFdy(v.x))),1e-4);if(k<0.||k>=N||fw>40.)return vec3(0);
 float on=k+v.y<pr?1.:0.,ag=pr-(k+v.y),l=abs(fract(v.x/sp)-.5)*sp,wd=uTrd.x,f=smoothstep(wd+fw,max(wd-fw,0.),l)*min(1.,2.*wd/max(fw,1e-4)+.0);f=mix(f,min(1.,2.*wd/sp),smoothstep(sp*.35,sp*.9,fw));
 vec3 c=texture(uLut,vec2((k+.5)/N,.5)).rgb;c*=c;float hd=exp(-max(ag,0.)*uTrd.z)*on;return (c*uTrd.y*(1.+hd*5.)*f+vec3(1.,.95,.86)*hd*f*uTrd.w)*on;}
void main(){vec3 d=normalize(uFw+uRt*(vQ.x-uOf.x)*uTn.x+uUp*(vQ.y-uOf.y)*uTn.y),E=uEye,n=vec3(0,1,0);float zw=-uZw,R=uCy.x,t=3e3;bool sk=true;
 if(d.y<-1e-4){t=min(t,-E.y/d.y);sk=false;}if(d.z<-1e-4){float w=(zw-E.z)/d.z;if(w>0.&&w<t){t=w;n=vec3(0,0,1);sk=false;}}
 vec3 p=E+d*t;if(!sk&&p.y<R&&p.z<zw+R){vec2 b=vec2(E.y-R,E.z-zw-R),e=d.yz;float a=dot(e,e),h=dot(b,e),q=dot(b,b)-R*R,D=h*h-a*q;if(D>0.){t=(-h+sqrt(D))/a;p=E+d*t;n=normalize(vec3(0,R-p.y,zw+R-p.z));}}
 if(sk){o=enc(uSky*.3,E+d*500.);return;}
 float fl=smoothstep(.75,.98,n.y),wl=smoothstep(.75,.98,n.z);vec3 al=paint_(p);
 float g=fbm(fl>.5?p.xz*.9:p.xy*.5),g2=n2(fl>.5?p.xz*9.:p.xy*6.);al*=1.+(g-.5)*uDust+(g2-.5)*uDust*.35;
 float a0=max(tx(uT0,uTR0,uTM0,p,0.,0.)*wl,tx(uT0,uTR0,uTM0,p,1.,0.)*fl)*uTI0.w,a1=max(tx(uT1,uTR1,uTM1,p,0.,0.)*wl,tx(uT1,uTR1,uTM1,p,1.,0.)*fl)*uTI1.w;
 al=mix(al,uTI0.rgb,a0*step(uTM0.y,.01));al=mix(al,uTI1.rgb,a1*step(uTM1.y,.01));
 float ao=1.;if(uHr.w>0.){vec2 q=(uHr.z>0.?p.xz:p.xy)-uHr.xy;vec2 u=q/abs(uHr.z)*.5+.5;float in_=bx(u-.5,vec2(.49),.01);ao=1.-in_*uHr.w*(uHr.z>0.?fl:wl)*(1.-texture(uAO,u).r);}
 float at=pool(p),nl=max(dot(n,uKey),0.);if(at*nl>.001&&dot(uKeyC,vec3(1))>0.)at*=shk(p,n);
 float ds=length((p-uFall.xyz)*vec3(1.,.8,1.)),fa=mix(1.,exp(-ds*ds/(uFall.w*uFall.w)),step(.001,uFall.w));
 vec3 L=uKeyC*at*nl*mix(.55,1.,ao)+(uTopC*(.30+.70*n.y)+uSky)*fa*ao+lamp(p,n);
 if(uGob.z>0.){vec2 q=p.xy-uGob.xy;L+=uGoC*bx(q,uGob.zw,.22)*wl;}
 vec3 c=al*L;c+=uTI0.rgb*a0*uTM0.y+uTI1.rgb*a1*uTM1.y;
 /* Glanz auf dem Boden: Scheiben (gespiegelt gezeichnet), Wand mit Schrift, Lampen */
 if(uCy.y>0.&&n.y>.5){float nv=max(-d.y,0.),F=(.035+.965*pow(1.-nv,5.))*uCy.y;vec3 r=reflect(d,n);vec2 sc=gl_FragCoord.xy*uRes.zw;float lo=uCy.z+g*uCy.w;vec4 a=vec4(0);
  for(int i=0;i<4;i++){vec2 j=(vec2(float(i&1),float(i>>1))-.5)*exp2(lo)*2.*uRes.zw*2.;vec4 s=textureLod(uRef,sc+j,lo);vec3 q=min(s.rgb/max(s.a,.002),vec3(.985));q*=q;a+=vec4(q/(1.-q)*s.a,s.a);}a*=.25;
  vec3 w=uSky*.6;if(r.z<-.01){vec3 q=p+r*((zw-p.z)/r.z);float ql=log2(1.+(uCy.z+1.)*.9)+1.5;vec3 al2=paint_(q);float t0=tx(uT0,uTR0,uTM0,q,0.,ql)*uTI0.w,t1=tx(uT1,uTR1,uTM1,q,0.,ql)*uTI1.w;al2=mix(al2,uTI0.rgb,t0*step(uTM0.y,.01));al2=mix(al2,uTI1.rgb,t1*step(uTM1.y,.01));
   float s2=length((q-uFall.xyz)*vec3(1.,.8,1.)),f2=mix(1.,exp(-s2*s2/(uFall.w*uFall.w)),step(.001,uFall.w));w=al2*(uKeyC*pool(q)*max(uKey.z,0.)*.8+(uTopC*.30+uSky)*f2)+uTI0.rgb*t0*uTM0.y+uTI1.rgb*t1*uTM1.y;
   for(int i=0;i<3;i++)if(uLm[i].w>0.){float e=length(q.xy-uLm[i].xy)-uLm[i].z,b=.05+.10*exp2(lo*.5)*length(q-p)*.10;w+=uLmC*uLm[i].w*smoothstep(b,-b,e);}}
  c=c*(1.-F*.6)+(w*(1.-a.a)+a.rgb)*F*fl;}
 if(fl>.5&&uTrk.w>0.)c+=track(p,t)*uTrk.w;
 for(int i=0;i<3;i++)if(uLm[i].w!=0.&&wl>.5){vec2 q=p.xy-uLm[i].xy;float e=length(q)/uLm[i].z,fw=fwidth(e),on=max(uLm[i].w,0.);if(e<1.16){float hs=smoothstep(1.16,1.16-fw*1.5,e),gl=smoothstep(1.+fw,1.-fw,e);vec3 hc=vec3(.012)*(1.+2.*smoothstep(1.02,1.12,e));
   vec3 em=uLmC*on*mix(.86,1.,smoothstep(1.,.2,e))+vec3(.05,.05,.052)*(1.-min(on,1.))*(.6+.5*q.y/uLm[i].z);em=mix(em,uTI1.rgb*em*.02,a1*step(uTM1.y,-.5));c=mix(c,mix(hc,em,gl),hs);}}
 /* Staub im Lichtkegel */
 if(uBeam>0.){float s=0.,j=ign(gl_FragCoord.xy),T=min(t,60.);for(int i=0;i<9;i++){vec3 q=E+d*T*(float(i)+j)/9.;s+=pool(q)*smoothstep(0.,2.,q.y);}float f=fbm(vQ*vec2(2.6,3.2)+vec2(uTime*.02,-uTime*.013));c+=uKeyC*uBeam*s/9.*T*.02*(.5+f);}
 o=enc(c,p);}`;
  /* Höhenfeld -> weiche Verdeckung am Boden oder an der Wand */
  const HV = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=2) in vec4 iP;layout(location=3) in vec4 iQ;layout(location=4) in vec4 iC;uniform vec4 uHr;out float vH;
vec3 qr(vec3 v){return v+2.*cross(iQ.xyz,cross(iQ.xyz,v)+iQ.w*v);}void main(){vec3 l=vec3(aP.x*iC.w+aP.y,aP.z*cos(aP.w),aP.z*sin(aP.w)),w=iP.xyz+qr(l)*iP.w;bool f=uHr.z>0.;vH=f?w.y:w.z-uHr.w;vec2 q=((f?w.xz:w.xy)-uHr.xy)/abs(uHr.z);gl_Position=vec4(q,0.,1.);}`;
  const HF = GLSL.HEAD + `in float vH;out vec4 o;void main(){o=vec4(max(vH,0.),64.-max(vH,0.),1.,1.);}`;
  const AF = GLSL.HEAD + GLSL.COM + `in vec2 vQ;out vec4 o;uniform sampler2D uT;uniform float uS;
void main(){vec2 u=vQ*.5+.5;float s=0.;for(int i=0;i<10;i++){float a=(float(i)+.5)*TAU/10.,m=0.;vec2 e=vec2(cos(a),sin(a));for(int j=0;j<5;j++){float r=.10*pow(2.1,float(j));vec4 h=textureLod(uT,u+e*r/uS*.5,min(float(j)*.8,3.));if(h.a<.02)continue;float t=max(h.x/h.a,0.),b=max(64.-h.y/h.a,0.);float st=t*t/(t*t+r*r),sb=b*b/(b*b+r*r);m=max(m,(st-sb)*min(h.a,1.)/(1.+b*b*.12));}s+=m;}o=vec4(vec3(1.-min(s/10.,1.)*.94),1.);}`;
  const SV = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=2) in vec4 iP;layout(location=3) in vec4 iQ;layout(location=4) in vec4 iC;uniform mat4 uVP;
vec3 qr(vec3 v){return v+2.*cross(iQ.xyz,cross(iQ.xyz,v)+iQ.w*v);}void main(){vec3 l=vec3(aP.x*iC.w+aP.y,aP.z*cos(aP.w),aP.z*sin(aP.w));gl_Position=uVP*vec4(iP.xyz+qr(l)*iP.w,1.);}`;
  const SF = GLSL.HEAD + `void main(){}`;
  /* Schärfentiefe und Ausgabe in den HDR-Puffer der Bühne */
  const OUT = GLSL.HEAD + GLSL.COM + `in vec2 vQ;out vec4 o;uniform sampler2D uS;uniform vec4 uP;uniform float uHD,uDim;vec3 dc(vec3 c){c=min(c,vec3(.988));c*=c;return c/(1.-c);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 u=vQ*.5+.5;vec4 s=texture(uS,u);vec3 c=dc(s.rgb);if(uP.z>.7){float c0=(s.a*2.-1.)*uP.z,w=1.,ph=TAU*ign(gl_FragCoord.xy);vec3 a=c;for(int i=0;i<26;i++){float r=sqrt((float(i)+.6)/26.),an=float(i)*2.3999632+ph;r*=uP.z;vec4 q=texture(uS,u+vec2(cos(an),sin(an))*r*uP.xy);float ci=(q.a*2.-1.)*uP.z,ri=ci>c0?min(abs(ci),abs(c0)*1.4+.4):abs(ci),m=smoothstep(r-1.2,r+.8,ri);a+=dc(q.rgb)*m;w+=m;}c=a/w;}
 c*=uDim;if(uHD<.5)c=c/(1.+c);o=vec4(c,1.);}`;
  const PV = GLSL.HEAD + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aA;uniform mat4 uVP;uniform vec2 uSc;out vec4 vC;out float vS;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=min(aP.w*uSc.x/gl_Position.w,uSc.y);vC=vec4(1.,1.,1.,aA.x);vS=aA.y;}`;
  const PF = GLSL.HEAD + GLSL.COM + `in vec4 vC;in float vS;out vec4 o;uniform vec3 uC;uniform float uHD;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),n=fbm(q*1.7+vS*9.)*1.3,a=smoothstep(1.,0.,r)*smoothstep(.15,.85,n+.25*(1.-r))*vC.a;vec3 c=uC;if(uHD<.5)c=c/(1.+c);o=vec4(c*a,a);}`;

  /* ---- Rechnen ---- */
  const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t) };
  const Q = { ax: (a, r) => { const s = Math.sin(r / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(r / 2)]; }, mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
    mix: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d *= s; let u = 1 - t, v = t * s; if (d < .995) { const o = Math.acos(d), i = 1 / Math.sin(o); u = Math.sin((1 - t) * o) * i; v = Math.sin(t * o) * i * s; } const r = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v], l = Math.hypot(...r) || 1; return r.map(x => x / l); } };
  function persp(c, asp) {/* Kamera -> Matrix und Achsen */
    const F = V.nrm(V.sub(c.t, c.e)); let R = V.nrm(V.cross(F, [0, 1, 0])), U = V.cross(R, F); if (c.roll) { const a = c.roll, co = Math.cos(a), si = Math.sin(a), r = V.add([R[0] * co, R[1] * co, R[2] * co], U, si); U = V.add([U[0] * co, U[1] * co, U[2] * co], R, -si); R = r; }
    const ty = Math.tan(c.fov * Math.PI / 360), tx = ty * asp, n = .08, f = 600, E = c.e, A = (f + n) / (n - f), B = 2 * f * n / (n - f), sx = c.sx || 0, sy = c.sy || 0, m = new Float32Array(16), fx = 1 / tx, fy = 1 / ty;
    for (let i = 0; i < 3; i++) { m[i * 4] = R[i] * fx + F[i] * sx; m[i * 4 + 1] = U[i] * fy + F[i] * sy; m[i * 4 + 2] = -F[i] * A; m[i * 4 + 3] = F[i]; }
    m[12] = -V.dot(R, E) * fx - V.dot(F, E) * sx; m[13] = -V.dot(U, E) * fy - V.dot(F, E) * sy; m[14] = V.dot(F, E) * A + B; m[15] = -V.dot(F, E); return { m, F, R, U, E, tx, ty, sx, sy };
  }
  function ortho(l, c, r, d) {/* Blick aus Lichtrichtung l auf c, Halbmaß r, Tiefe d */
    const F = [-l[0], -l[1], -l[2]], R = V.nrm(V.cross(F, Math.abs(l[1]) > .95 ? [0, 0, -1] : [0, 1, 0])), U = V.cross(R, F), m = new Float32Array(16);
    for (let i = 0; i < 3; i++) { m[i * 4] = R[i] / r; m[i * 4 + 1] = U[i] / r; m[i * 4 + 2] = F[i] / d; } m[12] = -V.dot(R, c) / r; m[13] = -V.dot(U, c) / r; m[14] = -V.dot(F, c) / d; m[15] = 1; return m;
  }

  /* ---- Netze ---- */
  const HUB = [[1, -2, 25.6, 0], [1, -2, 37, 2], [1, -11, 40, 2], [1, -11, 86, 2], [1, -4, 89, 1.5], [1, -4, 95, 1]], RUB = [[1, -4, 95, 0], [1, -9, 97, 2], [1, -12.5, 148, 3], [1, 0, 158, 4], [1, 0, 225, 9], [-1, 0, 225, 9], [-1, 0, 158, 4], [-1, 12.5, 148, 3], [-1, 9, 97, 2], [-1, 4, 95, 0]];
  const two = (f, m) => [{ p: f, m }, { p: f.map(([s, o, r, b]) => [-s, -o, r, b]).reverse(), m }], FL = 20, LT = 2048, LTH = 1024;
  let gl = null, g_ = null, P = {}, M = {}, X = {}, lab = null, labN = 0, inst = new Float32Array(FL * 64), bars = new Float32Array(FL * 8);
  function init(G) {
    gl = G.gl; g_ = G; P = {}; M = {}; X = {}; lab = null; labN = 0;
    P.pl = G.prg(VS, FS); P.cy = G.prg(GLSL.VQ, CY); P.hf = G.prg(HV, HF); P.ao = G.prg(GLSL.VQ, AF); P.sh = G.prg(SV, SF); P.out = G.prg(GLSL.VQ, OUT); P.pt = G.prg(PV, PF);
    X.ib = gl.createBuffer(); X.bb = gl.createBuffer(); X.pb = gl.createBuffer();
    const mesh = (k, cons, segs, h, buf) => { const s = G.lathe(cons, segs, h), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, s.V, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.I, gl.STATIC_DRAW); M[k] = { va, n: s.I.length, buf }; for (let i = 2; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } };
    mesh('hi', [...two(HUB, 1), { p: RUB, m: 0 }, { p: [[-1, 2, 25.6, 0], [1, -2, 25.6, 0]], m: 1 }], 112, 24, 'ib');
    mesh('lo', [...two([[1, -4, 25.6, 0], [1, -4, 95, 0]], 1), { p: [[1, -4, 95, 0], [1, -12, 148, 0], [1, 0, 158, 0], [1, 0, 225, 9], [-1, 0, 225, 9], [-1, 0, 158, 0], [-1, 12, 148, 0], [-1, 4, 95, 0]], m: 0 }], 64, 24, 'ib');
    mesh('sh', [{ p: [[1, 0, 0, 0], [1, 0, 225, 0], [-1, 0, 225, 0], [-1, 0, 0, 0]], m: 0 }], 48, 24, 'ib');
    mesh('bar', [{ p: [[1, 0, 0, 0], [1, 0, 225, 12], [-1, 0, 225, 12], [-1, 0, 0, 0]], m: 2 }], 40, 400, 'bb');
    gl.bindVertexArray(null);
    const tex = (w, h, f, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 1 + Math.floor(Math.log2(Math.max(w, h))) : 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const af = gl.getExtension('EXT_texture_filter_anisotropic'); X.t = [0, 1].map(() => { const t = tex(LT, LTH, gl.R8, 1); if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }); X.tv = [-1, -1]; X.lut = tex(256, 1, gl.RGBA8, 0); X.lv = -1;
    X.ss = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); X.sd = tex(X.ss, X.ss, gl.DEPTH_COMPONENT24, 0); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    X.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, X.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, X.sd, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    /* dieselbe Tiefenkarte zweimal: vergleichend (weicher Rand) und roh (Abstand des Schattenwerfers) */
    const smp = c => { const s = gl.createSampler(); gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, c ? gl.LINEAR : gl.NEAREST); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, c ? gl.LINEAR : gl.NEAREST); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (c) { gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } return s; }; X.s1 = smp(1); X.s0 = smp(0);
    lab = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, lab); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.R8, 1024, 1024, 14); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (af) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    X.p = gl.createVertexArray(); gl.bindVertexArray(X.p); gl.bindBuffer(gl.ARRAY_BUFFER, X.pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
  }
  /* Aufdruck der Scheiben: Liste {top,bot} oder {kg}, Platz = Schriftebene */
  let labels = [];
  function putLabels() { gl.bindTexture(gl.TEXTURE_2D_ARRAY, lab); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); labels.slice(0, 14).forEach((l, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 1024, 1024, 1, gl.RED, gl.UNSIGNED_BYTE, g_.label(l))); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); labN = 1; }
  function grow(a, n) { return a.length >= n * FL ? a : new Float32Array(Math.max(n * FL, a.length * 2)); }
  function attribs(m, off) { gl.bindVertexArray(m.va); gl.bindBuffer(gl.ARRAY_BUFFER, X[m.buf]); for (let i = 0; i < 5; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, FL * 4, off * FL * 4 + i * 16); }
  const many = (m, off, n) => { if (n > 0) { attribs(m, off); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, n); } };

  /* ---- Zeichnen: Z beschreibt das ganze Bild ----
     Z = {cam:{e,t,fov,roll,sx,sy}, n, at(i,o)->Scheibe i in o schreiben, bars:[{p,q,r,h,c}], ca,cb,wave:[x,y,z,r], zw, cove, key:{d,c,pool:[x,y,z,r],soft,view:[Mitte,Halbmaß,Tiefe]}, top, sky, gnd, box, fall, gloss:[Stärke,Unschärfe,Streuung],
          txt:[{v,cv,pl,r:[x,y,w,h],ink,a,em,rot}|null ×2], hf:{c:[x,y],r,k,wall}, trk, lamps, lampC, dof:[px,Abstand,max], beam, dim, puff:[…], dust, ex, bl, vg, sat} */
  let Z = null; const LOOK = { f: 'x', L: [], ex: 1, bl: .16, vg: .26, sat: 1.04, gr: .015, lift: [0, 0, 0] };
  const cu = (u, k, v) => { if (u[k]) gl.uniform1f(u[k], v); };
  function shared(u, C) {
    gl.uniform3fv(u.uEye, C.E); gl.uniform3fv(u.uFw, C.F); gl.uniform3fv(u.uKey, Z.key.d); gl.uniform3fv(u.uKeyC, Z.key.c); gl.uniform3fv(u.uTopC, Z.top); gl.uniform3fv(u.uGnd, Z.gnd); gl.uniform3fv(u.uSky, Z.sky); gl.uniform4fv(u.uPool, Z.key.pool); gl.uniform4fv(u.uBox, Z.box || [.1, -.25, .8, .34]);
    gl.uniformMatrix4fv(u.uSK, false, X.sm); const r = Z.key.view[1]; gl.uniform4f(u.uSh, (Z.key.soft || .07) * Z.key.view[2] / r, Math.min(.05, (Z.key.reach || .55) / r), .012 + r * .0016, .75 / X.ss); const h = gl.drawingBufferHeight, D = Z.dof || [0, 1, 0]; gl.uniform4f(u.uDof, D[0] * h, D[1], Math.max(D[2] * h, .01), 0);
    const L = new Float32Array(12); (Z.lamps || []).slice(0, 3).forEach((l, i) => L.set(l, i * 4)); gl.uniform4fv(u.uLm, L); gl.uniform3fv(u.uLmC, Z.lampC || [1, .98, .94]); gl.uniform1f(u.uZw, Z.zw);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, X.sd); gl.bindSampler(5, X.s1); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X.sd); gl.bindSampler(6, X.s0); gl.uniform1i(u.uMK, 5); gl.uniform1i(u.uMD, 6);
  }
  function draw(G, sc) {
    if (!Z || !gl) return; const w = sc.w, h = sc.h, C = persp(Z.cam, w / h), O = {}; if (!labN && labels.length) putLabels(); RK3.C = C;
    Object.assign(LOOK, { ex: Z.ex ?? 1, bl: Z.bl ?? .16, vg: Z.vg ?? .26, sat: Z.sat ?? 1.04 });
    /* Scheiben einsammeln, nahe zuerst mit feinem Netz */
    const L = []; for (let i = 0; i < Z.n; i++) { O.p = null; Z.at(i, O); if (!O.p || O.s < .004) continue; const d = V.sub(O.p, C.E), z = V.dot(d, C.F); L.push({ z: z < -1.5 ? 1e6 : Math.hypot(...d), o: { ...O } }); }
    L.sort((a, b) => a.z - b.z); const n = L.length, nh = Math.min(n, Z.fine ?? 34, L.filter(l => l.z < 1e6).length); inst = grow(inst, n);
    L.forEach(({ o }, i) => { const k = i * FL; inst.set(o.p, k); inst[k + 3] = o.s ?? 1; inst.set(o.q, k + 4); inst.set(o.c, k + 8); inst[k + 11] = o.h; inst.set(o.i || [.86, .86, .83], k + 12); inst[k + 15] = o.l ?? -1; inst[k + 16] = o.la ?? 1; inst[k + 17] = o.e || 0; inst[k + 18] = o.ga ?? 9; inst[k + 19] = o.gb ?? 9; });
    const B = Z.bars || []; bars = grow(bars, B.length); B.forEach((o, i) => { const k = i * FL; bars.set(o.p, k); bars[k + 3] = o.r; bars.set(o.q, k + 4); bars.set(o.c || [.77, .76, .74], k + 8); bars[k + 11] = o.h / o.r; bars[k + 15] = -1; bars[k + 18] = bars[k + 19] = 9; });
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, X.ib); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, Math.max(1, n) * FL), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, X.bb); gl.bufferData(gl.ARRAY_BUFFER, bars.subarray(0, Math.max(1, B.length) * FL), gl.DYNAMIC_DRAW);
    /* 1 Schattenkarte */
    X.sm = ortho(Z.key.d, Z.key.view[0], Z.key.view[1], Z.key.view[2]); gl.bindFramebuffer(gl.FRAMEBUFFER, X.sf); gl.viewport(0, 0, X.ss, X.ss); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.useProgram(P.sh.p); gl.uniformMatrix4fv(P.sh.u.uVP, false, X.sm); many(M.sh, 0, n); many(M.bar, 0, B.length); gl.disable(gl.POLYGON_OFFSET_FILL);
    /* 2 weiche Verdeckung */
    const hf = Z.hf; let ao = null; if (hf && hf.k > 0) { const r4 = [hf.c[0], hf.c[1], hf.wall ? -hf.r : hf.r, hf.wall ? -Z.zw : 0]; const a = G.rt('rkh', 256, 256, 1, 0, 0, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, 256, 256); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.hf.p); gl.uniform4fv(P.hf.u.uHr, r4); many(M.sh, 0, n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); G.bindT(0, a.t); gl.generateMipmap(gl.TEXTURE_2D);
      ao = G.rt('rka', 256, 256, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, ao.f); gl.viewport(0, 0, 256, 256); gl.useProgram(P.ao.p); G.bindT(0, a.t); gl.uniform1i(P.ao.u.uT, 0); gl.uniform1f(P.ao.u.uS, hf.r); gl.bindVertexArray(G.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    /* 3 Spiegelbild im Boden */
    const mir = Z.gloss && Z.gloss[0] > 0, rf = G.rt('rkr', w * .5, h * .5, 0, 1, 0, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, rf.f); gl.viewport(0, 0, rf.w, rf.h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = P.pl.u, plates = (m, hi) => { gl.useProgram(P.pl.p); shared(u, C); gl.uniformMatrix4fv(u.uVP, false, C.m); gl.uniform1f(u.uMir, m); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, lab); gl.uniform1i(u.uLab, 4); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(m ? gl.CW : gl.CCW); many(M.hi, 0, hi); many(M.lo, hi, n - hi); many(M.bar, 0, B.length); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); };
    if (mir) { plates(1, Math.min(nh, 6)); G.bindT(0, rf.t); gl.generateMipmap(gl.TEXTURE_2D); }
    /* 4 Raum und Scheiben mit Kantenglättung */
    const mn = G.rt('rkm', w, h, 0, 1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, mn.mf || mn.f); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    { const c = P.cy.u; gl.useProgram(P.cy.p); shared(c, C); gl.uniform3fv(c.uRt, C.R); gl.uniform3fv(c.uUp, C.U); gl.uniform2f(c.uTn, C.tx, C.ty); gl.uniform2f(c.uOf, C.sx, C.sy); gl.uniform3fv(c.uCA, Z.ca); gl.uniform3fv(c.uCB, Z.cb || Z.ca); gl.uniform4fv(c.uWp, Z.wave || [0, 0, 0, 1e4]); const gs = Z.gloss || [0, 0, 0]; gl.uniform4f(c.uCy, Z.cove ?? 5, gs[0], gs[1], gs[2]); gl.uniform4f(c.uRes, w, h, 1 / w, 1 / h); gl.uniform4fv(c.uFall, Z.fall || [0, 0, 0, 0]); gl.uniform4fv(c.uHr, hf && ao ? [hf.c[0], hf.c[1], hf.wall ? -hf.r : hf.r, hf.k] : [0, 0, 1, 0]);
      for (const i of [0, 1]) { const t = Z.txt && Z.txt[i]; if (t && t.cv && X.tv[i] !== t.v) { X.tv[i] = t.v; gl.bindTexture(gl.TEXTURE_2D, X.t[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RED, gl.UNSIGNED_BYTE, t.cv); gl.generateMipmap(gl.TEXTURE_2D); }
        gl.uniform4fv(c['uTR' + i], t ? t.r : [0, 0, 1, 1]); gl.uniform4fv(c['uTI' + i], t ? [...t.ink, t.a ?? 1] : [0, 0, 0, 0]); gl.uniform4f(c['uTM' + i], t ? t.pl || 0 : -1, t ? t.em || 0 : 0, Math.cos(t && t.rot || 0), Math.sin(t && t.rot || 0)); }
      const tk = Z.trk; if (tk && X.lv !== tk.v) { X.lv = tk.v; gl.bindTexture(gl.TEXTURE_2D, X.lut); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, tk.lut); } gl.uniform4fv(c.uTrk, tk ? [tk.n, tk.p, tk.sp, tk.k] : [0, 0, 1, 0]); gl.uniform4fv(c.uTrd, tk ? [tk.w, tk.i, tk.tail, tk.head] : [0, 0, 0, 0]); gl.uniform4fv(c.uTrc, tk ? [tk.c[0], tk.c[1], tk.a, tk.r] : [0, 0, 1, 1]);
      gl.uniform4fv(c.uGob, Z.gob ? Z.gob.r : [0, 0, 0, 0]); gl.uniform3fv(c.uGoC, Z.gob ? Z.gob.c : [0, 0, 0]); cu(c, 'uTime', G.T); cu(c, 'uBeam', Z.beam || 0); cu(c, 'uDust', Z.dust ?? .10);
      G.bindT(0, X.t[0]); G.bindT(1, X.t[1]); G.bindT(2, rf.t); G.bindT(3, ao ? ao.t : X.lut); G.bindT(7, X.lut); gl.uniform1i(c.uT0, 0); gl.uniform1i(c.uT1, 1); gl.uniform1i(c.uRef, 2); gl.uniform1i(c.uAO, 3); gl.uniform1i(c.uLut, 7); gl.bindVertexArray(G.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    plates(0, nh); gl.bindSampler(5, null); gl.bindSampler(6, null);
    if (mn.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mn.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, mn.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
    /* 5 Schärfentiefe, Magnesia */
    gl.bindFramebuffer(gl.FRAMEBUFFER, sc.f); gl.viewport(0, 0, w, h); gl.useProgram(P.out.p); G.bindT(0, mn.t); gl.uniform1i(P.out.u.uS, 0); const D = Z.dof || [0, 1, 0]; gl.uniform4f(P.out.u.uP, 1 / w, 1 / h, D[2] * h, 0); cu(P.out.u, 'uHD', G.hdr); cu(P.out.u, 'uDim', Z.dim ?? 1); gl.bindVertexArray(G.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const pf = Z.puff; if (pf && pf.length) { gl.useProgram(P.pt.p); gl.uniformMatrix4fv(P.pt.u.uVP, false, C.m); gl.uniform2f(P.pt.u.uSc, h / C.ty * .5 * 2, 420 * G.px); const c = V.add(V.add([0, 0, 0], Z.key.c, .42), V.add(Z.top, Z.sky), .5); gl.uniform3fv(P.pt.u.uC, c.map(v => v * .8 * (Z.dim ?? 1))); cu(P.pt.u, 'uHD', G.hdr); gl.bindVertexArray(X.p); gl.bindBuffer(gl.ARRAY_BUFFER, X.pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pf), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, pf.length / 8); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
  }
  /* Punkt der Welt -> Bildschirm (CSS-Pixel), für Beschriftungen im DOM */
  function project(p, W, H) { const C = RK3.C; if (!C) return null; const m = C.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * W, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * H, w]; }
  const def = { mood: { nacht: LOOK, tag: LOOK, morgen: LOOK, abend: LOOK }, init, attach(s, f, G) { g_ = G; }, step(dt, G) { return RK3.tick ? RK3.tick(dt, G) : false; }, draw, drag() { }, tap() { }, replay() { } };
  Stage.scene('rueck', Object.assign(def, { rts: ['rkm', 'rkr'] }));
  return { V, Q, LT, LTH, project, persp, wake: () => g_ && g_.wake(), get Z() { return Z; }, set Z(z) { Z = z; }, set labels(l) { labels = l; labN = 0; }, tick: null, C: null };
})();
