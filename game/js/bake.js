'use strict';
/* Everything here is rendered once, on the graphics card, while a climb loads:
   tiling material maps, and a full HDR panorama of sky, cloud sea and mountains. */
const GN=`
uint uh(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float H3(ivec3 p){return float(uh(uvec3(p)))*2.3283064e-10;}
vec2 H2(ivec3 p){uint h=uh(uvec3(p));return vec2(float(h&65535u),float(h>>16u))/65535.;}
`;
/* ---------- Tiling materials ---------- */
const TILE=GN+`
varying vec2 u;uniform int mode;
int im(int a,int b){int m=a%b;return m<0?m+b:m;}
float n2(vec2 p,ivec2 per,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float a=H3(ivec3(im(i.x,per.x),im(i.y,per.y),s)),b=H3(ivec3(im(i.x+1,per.x),im(i.y,per.y),s)),c=H3(ivec3(im(i.x,per.x),im(i.y+1,per.y),s)),d=H3(ivec3(im(i.x+1,per.x),im(i.y+1,per.y),s));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 q,ivec2 per,int o,int s,float g){float a=1.,t=0.,w=0.;for(int i=0;i<o;i++){t+=a*n2(q*vec2(per),per,s+i);w+=a;a*=g;per*=2;}return t/w;}
// cells: distance to nearest and second nearest, plus the offset and identity of the nearest
void wo(vec2 q,ivec2 per,int s,out vec2 F,out vec2 off,out float id){vec2 p=q*vec2(per);ivec2 i=ivec2(floor(p));vec2 f=fract(p);F=vec2(9.);off=vec2(0.);id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=i+ivec2(x,y);ivec3 k=ivec3(im(c.x,per.x),im(c.y,per.y),s);vec2 r=vec2(x,y)+H2(k)-f;float d=dot(r,r);if(d<F.x){F.y=F.x;F.x=d;off=r;id=H3(k+ivec3(0,0,91));}else if(d<F.y)F.y=d;}F=sqrt(F);}
vec4 ice(vec2 q){ // rgba: height, frost, fine, gloss
 vec2 w=vec2(fb(q,ivec2(5,3),4,11,.5),fb(q,ivec2(5,3),4,21,.5))-.5;vec2 p=q+w*.05;vec2 F,o;float id;
 wo(p,ivec2(9,5),31,F,o,id);float a=1.-smoothstep(0.,.95,F.x);a=mix(a,1.-F.x*F.x,.5);
 wo(p+w*.03,ivec2(23,13),41,F,o,id);float b=1.-F.x*F.x;
 wo(p,ivec2(61,43),51,F,o,id);float c=1.-F.x*F.x;
 float r=fb(p+vec2(w.y*.05,0.),ivec2(15,2),4,61,.5);float f=fb(q,ivec2(32,32),5,71,.55);
 float rg=1.-abs(fb(p+w*.02,ivec2(13,9),5,65,.55)*2.-1.);float r2=1.-abs(fb(q+w*.05,ivec2(47,37),4,68,.55)*2.-1.);
 float h=a*.36+b*.2+c*.055+r*.24+f*.12+pow(rg,3.)*.13+pow(r2,4.)*.045-.05;
 float fr=fb(q+w*.12,ivec2(4,2),7,81,.6);float st=fb(q+w*.04,ivec2(26,3),5,91,.55);
 return vec4(h,fr*.84+st*.16,f,c*.4+f*.6);}
vec4 deep(vec2 q){ // milky bands, fracture planes, bubbles, large tone
 vec2 w=vec2(fb(q,ivec2(3,3),5,111,.5),fb(q,ivec2(3,3),5,121,.5))-.5;
 float m=fb(q+w*.3,ivec2(4,3),7,131,.55);vec2 F,o;float id;
 wo(q+w*.16,ivec2(4,3),141,F,o,id);float e=F.y-F.x;float cr=(1.-smoothstep(0.,.035,e))*smoothstep(.45,.62,fb(q,ivec2(7,7),4,151,.5));
 float sheet=pow(1.-smoothstep(0.,.32,e),3.)*smoothstep(.4,.65,fb(q,ivec2(5,6),4,161,.5));
 wo(q,ivec2(80,36),171,F,o,id);float bu=(1.-smoothstep(.0,.05+.2*fract(id*37.),F.x))*step(.8,id)*smoothstep(.45,.6,fb(q+w*.1,ivec2(6,3),4,181,.5));
 return vec4(m,clamp(cr*.7+sheet*.55,0.,1.),bu,fb(q,ivec2(2,2),5,191,.5));}
vec4 rock(vec2 q){ // stacked tilted facets give broken, angular stone
 vec2 w=vec2(fb(q,ivec2(6,6),5,211,.5),fb(q,ivec2(6,6),5,221,.5))-.5;vec2 p=q+w*.045;float h=0.,a=1.,edge=1.;ivec2 per=ivec2(3,5);vec2 F,o;float id;
 for(int i=0;i<5;i++){wo(p,per,231+i*7,F,o,id);vec2 t=(H2(ivec3(int(id*9999.),i,5))-.5)*2.;h+=a*(id*.55+dot(t,o)*.5);edge*=1.-(1.-smoothstep(0.,.06,F.y-F.x))*.55*float(i<4)*a;a*=.52;per=per*2+1;}
 float g=fb(q,ivec2(48,48),5,301,.6);h+=g*.12;
 float tone=fb(q+w*.1,ivec2(4,7),6,311,.55);float grain=fb(q,ivec2(160,160),3,321,.6);
 return vec4(h*.4+.12-(1.-edge)*.1,tone,edge,grain);}
vec4 snow(vec2 q){float a=fb(q,ivec2(5,7),6,401,.5),b=fb(q,ivec2(40,40),4,411,.6);vec2 F,o;float id;wo(q,ivec2(120,120),421,F,o,id);float r=fb(q+vec2(a*.06,0.),ivec2(3,14),4,431,.5);
 return vec4(a*.5+r*.25+b*.13+(1.-F.x)*.05,b,id,a);}
vec4 cloth(vec2 q){ // plain weave with uneven yarn, slightly rumpled
 vec2 p=q*128.*3.14159;float wv=max(abs(sin(p.x))*step(0.,sin((p.x+p.y)*.5)),abs(sin(p.y))*step(sin((p.x+p.y)*.5),0.)),yarn=fb(q,ivec2(128,9),2,541,.5)*.5+fb(q,ivec2(9,128),2,547,.5)*.5;
 return vec4(fb(q,ivec2(9,8),4,531,.5)*.22+wv*.045+yarn*.05,wv*.6+yarn*.4,0.,1.);}
vec4 hide(vec2 q){vec2 F,o;float id;vec2 w=vec2(fb(q,ivec2(9,9),4,601,.5),fb(q,ivec2(9,9),4,611,.5))-.5;wo(q+w*.04,ivec2(46,46),621,F,o,id);float c=smoothstep(0.,.3,F.y-F.x);float cr=1.-abs(fb(q+w*.2,ivec2(4,7),4,631,.5)*2.-1.);
 return vec4(c*.1+fb(q,ivec2(8,8),4,641,.5)*.3-pow(cr,12.)*.3+.3,c,fb(q,ivec2(5,5),5,651,.55),1.);}
void main(){vec4 c=mode==0?ice(u):mode==1?deep(u):mode==2?rock(u):mode==3?snow(u):mode==4?cloth(u):hide(u);gl_FragColor=c;}`;
const FIN=`uniform sampler2D t;uniform float px,k;uniform int mode;varying vec2 u;
void main(){vec4 c=texture2D(t,u);float l=texture2D(t,u-vec2(px,0.)).r,r=texture2D(t,u+vec2(px,0.)).r,d=texture2D(t,u-vec2(0.,px)).r,p=texture2D(t,u+vec2(0.,px)).r;vec2 g=vec2(l-r,d-p)*k;
 if(mode==1){gl_FragColor=c;return;}
 if(mode>=4){gl_FragColor=vec4(normalize(vec3(g,1.))*.5+.5,c.r);return;}
 g=g/(1.+length(g))*.5+.5;gl_FragColor=vec4(c.r,g,c.g);}`;

/* ---------- Panorama ---------- */
const PANO=GN+`
varying vec2 u;uniform vec3 sd;uniform float cov,seaY,alt,night,storm,haze,E,over;
const float PI=3.14159265;
vec3 dirOf(vec2 q){float s=q.y*2.-1.;float e=sign(s)*pow(abs(s),1.5)*PI*.5;float a=q.x*2.*PI;return vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));}
float v2(vec2 p,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H3(ivec3(i,s)),H3(ivec3(i+ivec2(1,0),s)),f.x),mix(H3(ivec3(i+ivec2(0,1),s)),H3(ivec3(i+ivec2(1,1),s)),f.x),f.y);}
float v3(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(H3(i),H3(i+ivec3(1,0,0)),f.x),mix(H3(i+ivec3(0,1,0)),H3(i+ivec3(1,1,0)),f.x),f.y),mix(mix(H3(i+ivec3(0,0,1)),H3(i+ivec3(1,0,1)),f.x),mix(H3(i+ivec3(0,1,1)),H3(i+ivec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p,int o){float a=.5,t=0.;for(int i=0;i<o;i++){t+=a*v3(p);p=p*2.03+vec3(7.1,3.3,5.7);a*=.5;}return t;}
// --- mountains, metres
float terr(vec2 p,int oct){vec2 q=p*.00026;q+=(vec2(v2(q*1.7,71),v2(q*1.7,72))-.5)*.55;float a=1.,t=0.,w=1.,n=0.;mat2 m=mat2(.8,-.6,.6,.8);
 for(int i=0;i<oct;i++){float v=1.-abs(v2(q,80+i)*2.-1.);v*=v;v=mix(v,v*(1.4-.4*v),.5);t+=v*a*w;n+=a;w=clamp(v*1.7,0.,1.);q=m*q*2.07+3.1;a*=.47;}
 t/=n;float r=length(p)+(v2(p*.0009,61)-.5)*2600.+(v2(p*.003,62)-.5)*700.;float big=.55+.75*v2(p*.00017+4.,60);return (pow(t*1.55,1.25)*1020.*big-60.)*smoothstep(900.,4200.,r)-560.;}
// --- air
vec2 sph(vec3 o,vec3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
const float RP=6371e3;const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);
vec3 trans(vec3 o,vec3 d){float L=sph(o,d,RP+9e4).y/12.;vec3 od=vec3(0.);for(int i=0;i<12;i++){float h=max(length(o+d*(float(i)+.5)*L)-RP,0.);od+=vec3(exp(-h/vec2(8000.,1200.)),max(0.,1.-abs(h-25000.)/15000.))*L;}return exp(-(BR*od.x+vec3(4e-6*haze*1.1)*od.y+vec3(.65,1.88,.085)*1e-6*od.z));}
vec3 air(vec3 d,float maxd){vec3 o=vec3(0.,RP+3200.+alt,0.);float L=min(sph(o,d,RP+9e4).y,maxd);vec2 g=sph(o,d,RP);if(g.x>0.)L=min(L,g.x);
 float mu=dot(d,sd),pr=.0597*(1.+mu*mu),g1=.78,pm=.1194*((1.-g1*g1)*(1.+mu*mu))/((2.+g1*g1)*pow(1.+g1*g1-2.*g1*mu,1.5));vec2 od=vec2(0.);vec3 R=vec3(0.),M=vec3(0.);float prev=0.;
 for(int i=0;i<18;i++){float t1=L*pow(float(i+1)/18.,2.);float ds=t1-prev;vec3 p=o+d*(prev+ds*.5);prev=t1;float h=max(length(p)-RP,0.);vec2 de=exp(-h/vec2(8000.,1200.))*ds;od+=de;vec3 T=trans(p,sd)*exp(-(BR*od.x+vec3(4e-6*haze*1.1)*od.y));
  float vis=smoothstep(-.02,.02,sd.y+.05);R+=T*de.x*vis;M+=T*de.y*vis;}
 vec3 L0=E*(R*BR*pr+M*4e-6*haze*pm);return L0*1.25+E*R*BR*.026;} // small lift for light scattered more than once
float bil(vec3 p,int o){float a=.5,t=0.;for(int i=0;i<o;i++){t+=a*abs(v3(p)*2.-1.);p=p*2.07+vec3(7.1,3.3,5.7);a*=.5;}return t*1.5;}
float phase(float mu){float a=.72,b=-.18;return mix((1.-b*b)/pow(1.+b*b-2.*b*mu,1.5),(1.-a*a)/pow(1.+a*a-2.*a*mu,1.5),.55)*.0796;}
// --- cloud sea below, broken cloud above
float sea(vec3 p,int o){vec3 q=p*vec3(.0011,.0022,.0011);float b=f3(q,2)*1.33;float tp=seaY+(b-.45)*210.;float d=(tp-p.y)/70.;if(d<-1.2||d>2.2)return clamp(d,0.,1.);d+=(bil(p*vec3(.0043,.0062,.0043),o)-.5)*2.6;return clamp(d,0.,1.);}
float cum(vec3 p,int o){float h=(p.y-2300.)/900.;if(h<0.||h>1.)return 0.;float b=v3(p*vec3(.00022,.0002,.00022)+3.)*.6+v3(p*.00052)*.4;float d=b+bil(p*vec3(.0009,.0013,.0009),o)*.62-(1.23-cov*.62);d-=abs(h-.3)*.3;return clamp(d*3.2,0.,1.);}
void main(){
 vec3 d=dirOf(u);vec3 ro=vec3(0.,alt,0.);float jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 float mu=dot(d,sd);vec3 sT=trans(vec3(0.,RP+3200.,0.),sd)*E*smoothstep(-.06,.02,sd.y);
 vec3 zen=air(normalize(vec3(.1,1.,.1)),1e9),hz=air(normalize(vec3(d.x,.04,d.z)),1e9),amb=mix(zen,hz,.45)*1.6;
 // under heavy cloud the light is what leaks through the deck: soft, grey, from everywhere
 vec3 oL=(sT*max(sd.y,.10)*.55+amb)*.40;oL=mix(oL,vec3(dot(oL,vec3(.25,.6,.15)))*vec3(.93,1.,1.09),.72);sT=mix(sT,(sT*.25+.75*dot(sT,vec3(.25,.6,.15)))*.045,over);hz=mix(hz,oL*.92,over*.9);amb=mix(amb,oL*1.25,over);
 vec3 col=mix(air(normalize(vec3(d.x,max(d.y,.004),d.z)),1e9),hz,over);float tr=1.;
 // terrain
 float t=350.,hit=0.,ps=1.;if(d.y<.62){for(int i=0;i<230;i++){vec3 p=ro+d*t;float h=p.y-terr(p.xz,7);if(h<t*.0004){hit=1.;float lo=t-ps,hi=t;for(int j=0;j<9;j++){float m=(lo+hi)*.5;vec3 q=ro+d*m;if(q.y-terr(q.xz,9)<0.)hi=m;else lo=m;}t=hi;break;}ps=max(h*.36,t*.0035);t+=ps;if(t>26000.||(p.y>1700.&&d.y>0.))break;}}
 if(hit>.5){vec3 p=ro+d*t;float e=max(t*.0009,1.2);float h0=terr(p.xz,12);vec3 n=normalize(vec3(h0-terr(p.xz+vec2(e,0.),12),e,h0-terr(p.xz+vec2(0.,e),12)));
  float e2=e*14.;float hb=terr(p.xz,6);vec3 nb=normalize(vec3(hb-terr(p.xz+vec2(e2,0.),6),e2,hb-terr(p.xz+vec2(0.,e2),6)));
  float s=1.,k=30.+t*.004;for(int i=0;i<34;i++){vec3 q=p+sd*k;float h=q.y-terr(q.xz,7);s=min(s,.5+h/(k*.03));if(s<0.)break;k+=clamp(h*.6,22.,320.);}s=smoothstep(0.,1.,s);
  float nz=f3(vec3(p.xz*.018,p.y*.03),4),nz2=f3(vec3(p.xz*.0032,p.y*.012),4);float sn=smoothstep(.40,.50,n.y*.66+nb.y*.26+(nz-.47)*.34+(nz2-.47)*.22+clamp((p.y-100.)*.0001,-.05,.06));
  vec3 rk=mix(vec3(.07,.066,.068),vec3(.2,.185,.175),nz2*1.3)*(.6+nz);vec3 al=mix(rk,vec3(.86,.89,.93),sn);
  float ao=.45+.55*clamp((p.y-hb)*.012+.65+nb.y*.2,0.,1.);
  vec3 L=sT/PI*max(dot(n,sd),0.)*s+amb*(.55+.45*n.y)*ao+sT/PI*.09*max(dot(n,normalize(vec3(-sd.x,.2,-sd.z))),0.)+(sT*max(sd.y,.05)*.85/PI*.8+amb*.5)*.32*(1.-.5*n.y);
  col=al*L;vec3 ax=exp(-(vec3(.55,.8,1.3)*1.6e-5*t+3.2e-5*haze*t*exp(-max(p.y-seaY,0.)*.0016)));
  vec3 ins=mix(hz,mix(air(normalize(vec3(d.x,.012,d.z)),1e9),hz,over),.5);col=col*ax+ins*(1.-ax);tr=0.;
 }else t=1e9;
 // cloud sea
 float yT=seaY+190.,yB=seaY-120.;
 if(d.y<0.){float a=(yT-ro.y)/d.y,b=(yB-ro.y)/d.y;a=max(a,0.);b=min(b,min(t,16000.));if(b>a){float T=1.;vec3 C=vec3(0.);float ph=phase(mu)*1.2+.06;float N=84.,avg=0.,aw=0.;float len=b-a;
   for(float i=0.;i<N&&T>.01;i++){float x=(i+jit)/N;float tt=a+len*x*(.35+.65*x);float ds=len/N*(.35+1.3*x);vec3 p=ro+d*tt;float de=sea(p,tt<5000.?7:5);if(de>.01){float od=0.;float st=14.;for(int j=0;j<6;j++){vec3 q=p+sd*st;od+=sea(q,3)*st*.62;st*=1.75;}
     float be=exp(-od*.03)+.24*exp(-od*.0055);float hh=clamp((p.y-yB)/(yT-yB),0.,1.);vec3 S=sT*be*ph*2.3+amb*mix(.22,.62,hh);float a1=1.-exp(-de*ds*.035);C+=T*a1*S;avg+=T*a1*tt;aw+=T*a1;T*=1.-a1;}}
   float dd=avg/max(aw,1e-3);vec3 ax=exp(-(vec3(.55,.8,1.3)*1.6e-5+vec3(2.6e-5*haze))*dd);C=C*ax+(1.-T)*hz*(1.-ax);col=col*T+C;tr*=T;}
  float fr=smoothstep(-.035,-.006,d.y)*step(1e8,t);col=mix(col,hz,fr*.85);}
 // broken cloud overhead
 if(d.y>.015&&cov>.01&&t>1e8){float a=(2300.-ro.y)/d.y,b=(3200.-ro.y)/d.y;if(a<60000.){b=min(b,a+9000.);float T=1.;vec3 C=vec3(0.);float ph=phase(mu)*1.5+.045;float N=56.;for(float i=0.;i<N&&T>.01;i++){float tt=a+(b-a)*(i+jit)/N;vec3 p=ro+d*tt;float de=cum(p,7);if(de>.005){float od=0.;float st=40.;for(int j=0;j<5;j++){od+=cum(p+sd*st,3)*st;st*=1.8;}
    float be=exp(-od*.0085)+.25*exp(-od*.0016);vec3 S=sT*be*ph*2.4+amb*(.35+.4*clamp((p.y-2300.)/900.,0.,1.));if(over>.5){float g=bil(p*vec3(.00034,.0002,.00034)+5.,5),g2=v3(p*vec3(.00011,.0001,.00011)+9.);S=mix(S,oL*(.42+.75*g+.75*g2*g2),.94);}float a1=1.-exp(-de*(b-a)/N*.0062);C+=T*a1*S;T*=1.-a1;}}
   float ax=exp(-a*.000035*haze);C=C*ax+(1.-T)*hz*(1.-ax);col=col*T+C;tr*=T;}}
 if(night>.5){float h=max(d.y,0.);vec2 dn=normalize(d.xz);float w=v2(dn*2.6+9.,5)*.32+v2(dn*6.+3.,6)*.09;float b=.1+w;float ry=v2(dn*46.,7)*.6+v2(dn*130.,8)*.4;float A=smoothstep(b-.025,b+.012,h)*exp(-max(h-b,0.)*mix(13.,4.5,ry))*(.35+.65*ry);
  A*=smoothstep(.25,.65,v2(dn*1.4+7.,9));col+=tr*A*mix(vec3(.02,.42,.17),vec3(.16,.06,.3),smoothstep(0.,.3,h-b))*.11;}
 if(storm>.5){float n=f3(d*3.+vec3(4.),5);col=mix(col,amb*(.62+.45*n)*mix(.8,1.15,clamp(d.y+.4,0.,1.)),.93);tr=0.;}
 gl_FragColor=vec4(col*.3,tr);}`;
const DOWN=`uniform sampler2D t;varying vec2 u;void main(){float e=(u.y-.5)*3.14159265;float s=sign(e)*pow(abs(e)/1.5707963,1./1.5);vec3 c=max(texture2DLodEXT(t,vec2(u.x,s*.5+.5),5.).rgb,vec3(1e-7));float m=ceil(log2(max(c.r,max(c.g,c.b))));gl_FragColor=vec4(c/exp2(m),(m+128.)/255.);}`;

const Bake={
  cache:new Map(),
  init(r){ this.r=r;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const M=(un,fs)=>new THREE.ShaderMaterial({uniforms:un,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:fs,depthTest:false,depthWrite:false});
    this.tile=M({mode:{value:0}},TILE);this.fin=M({t:{value:null},px:{value:0},k:{value:1},mode:{value:0}},FIN);
    this.pano=M({sd:{value:V3()},cov:{value:0},seaY:{value:0},alt:{value:0},night:{value:0},storm:{value:0},haze:{value:1},E:{value:22},over:{value:0}},PANO);this.down=M({t:{value:null}},DOWN);
    this.small=matchMedia('(pointer:coarse)').matches; },
  pass(m,rt){this.q.material=m;const sh=this.r.shadowMap.autoUpdate;this.r.shadowMap.autoUpdate=false;this.r.setRenderTarget(rt);this.r.render(this.sc,this.cam);this.r.setRenderTarget(null);this.r.shadowMap.autoUpdate=sh;},
  maps(){ const out={},n0=this.small?1024:2048;[['ice',n0,9],['deep',n0,1],['rock',n0,11],['snow',1024,7],['cloth',1024,5],['hide',1024,6]].forEach(([k,n,s],i)=>{
      const a=new THREE.WebGLRenderTarget(n,n,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping}),b=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:this.small?4:8});
      this.tile.uniforms.mode.value=i;this.pass(this.tile,a);const f=this.fin.uniforms;f.t.value=a.texture;f.px.value=1/n;f.k.value=s*n/1024*.5;f.mode.value=i;this.pass(this.fin,b);a.dispose();out[k]=b.texture;});return out; },
  /* Paint one panorama in tiles so no single draw is long enough to stall the machine. */
  *sky(name,fine){ if(this.cache.has(name))return this.cache.get(name);const T=THEMES[name],W=this.small?2048:4096,Hh=W/2;
    const rt=new THREE.WebGLRenderTarget(W,Hh,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true});rt.texture.generateMipmaps=false;
    const p=this.pano.uniforms,sd=V3(...T.dir).normalize();p.sd.value.copy(sd);p.cov.value=T.cov;p.seaY.value=T.sea;p.alt.value=T.alt;p.night.value=T.night;p.storm.value=T.storm;p.haze.value=T.haze;p.E.value=22*T.E;p.over.value=T.over||0;
    const nx=fine?16:8,ny=fine?16:8;let ok=false;try{rt.scissorTest=true;for(let i=0;i<nx*ny;i++){rt.scissor.set((i%nx)*W/nx,(i/nx|0)*Hh/ny,W/nx,Hh/ny);if(i===nx*ny-1)rt.texture.generateMipmaps=true;this.pass(this.pano,rt);yield i/(nx*ny);}ok=true;}finally{if(!ok)rt.dispose();} // painting was called off
    rt.scissorTest=false;
    // measure the finished sky so the scene is lit by exactly what you see
    const d=new THREE.WebGLRenderTarget(32,16,{depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.down.uniforms.t.value=rt.texture;this.pass(this.down,d);const by=new Uint8Array(32*16*4),px=new Float32Array(by.length);this.r.readRenderTargetPixels(d,0,0,32,16,by);d.dispose();for(let i=0;i<by.length;i+=4){const k=Math.pow(2,by[i+3]-128)/255;for(let c=0;c<3;c++)px[i+c]=by[i+c]*k;}
    const RP=6371e3,BR=[5.8e-6,13.5e-6,33.1e-6],o=V3(0,RP+3200,0),b=o.dot(sd),L=(-b+Math.sqrt(b*b-o.dot(o)+Math.pow(RP+9e4,2)))/40;let oR=0,oM=0,oZ=0;for(let i=0;i<40;i++){const h=Math.max(o.clone().addScaledVector(sd,(i+.5)*L).length()-RP,0);oR+=Math.exp(-h/8000)*L;oM+=Math.exp(-h/1200)*L;oZ+=Math.max(0,1-Math.abs(h-25000)/15000)*L;}
    const tr=BR.map((x,i)=>Math.exp(-(x*oR+4.4e-6*T.haze*oM+[.65,1.88,.085][i]*1e-6*oZ))),k=22*T.E/Math.PI*.3*(1-T.storm*.97)*(1-(T.over||0)*.94),sunC=new THREE.Color(tr[0]*k,tr[1]*k,tr[2]*k),sc=[sunC.r,sunC.g,sunC.b];
    const sh=[...Array(9)].map(()=>[0,0,0]),hor=[0,0,0,0],top=[0,0,0,0];
    const wallR=[0,1,2].map(c=>{let s=0,w=0;for(let j=8;j<16;j++){const cs=Math.cos(((j+.5)/16-.5)*Math.PI);for(let i=0;i<32;i++){s+=px[(j*32+i)*4+c]*cs;w+=cs;}}return .55*(s/w*.75+sc[c]*Math.max(sd.z,0)*.4);});
    for(let j=0;j<16;j++){const e=((j+.5)/16-.5)*Math.PI,dw=(Math.PI/16)*(2*Math.PI/32)*Math.cos(e);for(let i=0;i<32;i++){const a=(i+.5)/32*2*Math.PI,x=Math.sin(a)*Math.cos(e),y=Math.sin(e),z=Math.cos(a)*Math.cos(e),q=(j*32+i)*4,Yb=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
      const into=sstep(.05,.5,-z)*sstep(-.75,-.3,-y);for(let c=0;c<3;c++){const v=lerp(px[q+c],wallR[c],into);for(let n=0;n<9;n++)sh[n][c]+=v*Yb[n]*dw*(n?n<4?2/3:.25:1);if(j>=8&&j<10)hor[c]+=px[q+c];if(j>=13)top[c]+=px[q+c];}if(j>=8&&j<10)hor[3]++;if(j>=13)top[3]++;}}
    const C=a=>new THREE.Color(a[0]/a[3],a[1]/a[3],a[2]/a[3]),amb=new THREE.Color(sh[0][0]*.282095,sh[0][1]*.282095,sh[0][2]*.282095),lum=c=>c.r*.25+c.g*.65+c.b*.1;
    const res={rt,tex:rt.texture,sd,sunC,sh:sh.map(v=>V3(...v)),amb,hor:C(hor),top:C(top),wall:new THREE.Color(...wallR),ex:T.key/(lum(amb)*.62+lum(sunC)*.34)};
    this.cache.set(name,res);const old=[...this.cache.keys()].filter(k=>k!==name&&!(World.using||[]).includes(k));while(this.cache.size>2&&old.length){const k0=old.shift();{const q=this.cache.get(k0);q.rt.dispose();if(q.env)q.env.dispose();}this.cache.delete(k0);}
    return res; }
};

