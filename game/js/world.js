'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function hash(x,y,s){let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function vn(x,y,s){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const fbm=(x,y,s)=>vn(x,y,s)*.55+vn(x*2.1,y*2.1,s+1)*.3+vn(x*4.3,y*4.3,s+2)*.15;

const CELL=.125,_snG=new THREE.Color();
/* ---------- The wall: one function for shape, one for what it's made of ---------- */
const Wall={
  L:null,h:0,bk:null,
  use(L){ this.L=L; this.h=L.h; this.bk=new Map();
    for(const b of L.bands){const o={y:b[0],h:b[1],k:b[2],x:this.route(b[0])},c=Math.floor(b[0]/8);for(let i=c-1;i<=c+1;i++){if(!this.bk.has(i))this.bk.set(i,[]);this.bk.get(i).push(o);}} },
  route(y){const s=this.L.seed;return Math.sin(y*.052+s)*3+Math.sin(y*.117+s*2.3)*1.4;},
  safe(y){return this.route(y)+.95*Math.sin(y*.38+this.L.seed);}, // a lane of sound ice that weaves up the route
  mat(x,y,o){ const L=this.L,s=L.seed,rx=this.route(y),d=Math.abs(x-rx);
    let r=sstep(.6-L.rock*.17,.66-L.rock*.17,fbm(x*.33,y*.2,s))*sstep(1.3,2.1,d);
    let b=L.brittle?sstep(.66-L.brittle*.2,.7-L.brittle*.2,fbm(x*.55+40,y*.42,s+9)):0;
    b*=sstep(.5,.85,Math.abs(x-this.safe(y)));
    const c=L.cache; if(c){const cx=this.route(c.y)+c.dx;if(Math.abs(y-c.y)<1.5&&x>Math.min(rx,cx)-1.3&&x<Math.max(rx,cx)+1.3){r=0;b*=.4;}}
    if(y<2.2||y>this.h-1){r*=.2;b=0;}
    const bs=this.bk.get(Math.floor(y/8)); if(bs)for(const q of bs){const e=Math.abs(y-(q.y+q.k*(x-q.x)))-q.h/2;if(e<.1)r=Math.max(r,sstep(.1,-.1,e));if(e<1)b*=clamp(e,0,1);}
    o.r=r;o.b=b*(1-r);return o; },
  base(x,y){ const s=this.L.seed; let z=-.075*x*x-.2*y-1.3*Math.sin(y*.13+s)+(fbm(x*.2,y*.15,s+20)-.5)*2.2;
    if(y>this.h)z-=(y-this.h)*4.5; return z; },
  _m:{r:0,b:0},
  surf(x,y){ const s=this.L.seed,m=this.mat(x,y,this._m),i=1-m.r;let d=0;
    if(i>.01){const w=(vn(x*.6,y*.35,s+33)-.5)*1.3,c=1-Math.abs(vn(x*1.5+w,y*.1,s+30)*2-1); // frozen flow: columns, drips and knuckles
      d+=i*((c*c-.4)*.3+(vn(x*2.9,y*.8,s+31)-.5)*.16+(vn(x*6,y*3.2,s+34)-.5)*.06-m.b*.05*vn(x*5,y*5,s+35));}
    if(m.r>.01){const q=y*1.5+x*.35+vn(x*.7,y*.6,s+36)*1.5,f=q-Math.floor(q); // rock: tilted beds broken into blocks
      d+=m.r*(.1+.2*(1-Math.pow(f,3))*vn(Math.floor(q)*3.1,x*.55,s+37)*1.5+.16*Math.floor(vn(x*1.3+Math.floor(q)*.7,q*.4,s+32)*5)/5+(vn(x*5,y*7,s+38)-.5)*.05);}
    return this.base(x,y)+d; },
  mz(x,y){ // height of the drawn mesh, so picks meet the ice you see
    const c=CELL,i=Math.floor(x/c),j=Math.floor(y/c),u=x/c-i,v=y/c-j,f=(a,b)=>this.surf(a*c,b*c),a=f(i,j),d=f(i+1,j+1);
    return u>v?a+(f(i+1,j)-a)*u+(d-f(i+1,j))*v:a+(d-f(i,j+1))*u+(f(i,j+1)-a)*v; },
  normal(x,y,out,e=.25){ return out.set(this.base(x-e,y)-this.base(x+e,y),this.base(x,y-e)-this.base(x,y+e),2*e).normalize(); }
};

/* ---------- Shared shader inputs. All lighting is in linear light; the final pass tone-maps. ---------- */
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const HITS=20;
const U={tN:{value:null},tI:{value:null},tD:{value:null},tR:{value:null},tS:{value:null},skyA:{value:null},skyB:{value:null},skyT:{value:0},sh:{value:[...Array(9)].map(()=>V3())},pxA:{value:2},wb:{value:V3(1,1,1)},ex:{value:1},
  hits:{value:[...Array(HITS)].map(()=>new THREE.Vector4(0,-99,0,0))},time:{value:0},sunD:{value:V3(0,1,0)},sunC:{value:new THREE.Color()},amb:{value:new THREE.Color()},top:{value:new THREE.Color()},hor:{value:new THREE.Color()},wallC:{value:new THREE.Color()},
  fogD:{value:.01},lamp:{value:0},camF:{value:V3(0,0,-1)},spot:{value:new THREE.Vector4(0,0,0,0)},night:{value:0},storm:{value:0},shMap:{value:null},shMat:{value:new THREE.Matrix4()},shOn:{value:0},
  mist:{value:0},settle:{value:0},gale:{value:0},blow:{value:new THREE.Vector2()},flash:{value:V3()},bolt:{value:new THREE.Vector4(0,0,0,.5)},boltD:{value:V3(0,1,0)}};
function noiseTex(){ const n=256,d=new Uint8Array(n*n*4);
  const tv=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=i%p,b=(i+1)%p,c=j%p,e=(j+1)%p;return lerp(lerp(hash(a,c,s),hash(b,c,s),u),lerp(hash(a,e,s),hash(b,e,s),u),v);};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=.5,t=0,p=6;for(let o=5;o--;){t+=a*tv(x/n*p,y/n*p,p,3+o);p*=2;a*=.5;}const i=(y*n+x)*4;d[i]=d[i+1]=d[i+2]=d[i+3]=clamp(t,0,1)*255;}
  const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t; }

const HEAD=`uniform vec3 sunD,sunC,amb,top,hor,camF,wallC,sh[9];uniform float time,fogD,lamp,night,storm,skyT,ex;uniform vec4 spot;uniform sampler2D skyA,skyB;uniform float mist,settle,gale;uniform vec2 blow;uniform vec3 flash,boltD;
 vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))/1.5707963;return vec2(atan(d.x,d.z)/6.2831853,sign(e)*pow(abs(e),.6666667)*.5+.5);}
 vec4 skyAt(vec3 d,float l){vec2 q=skyUV(d);vec4 c=texture2DLodEXT(skyA,q,l);if(skyT>.001)c=mix(c,texture2DLodEXT(skyB,q,l),skyT);return c;}
 vec3 irr(vec3 n){return max(sh[0]*.282095+sh[1]*.488603*n.y+sh[2]*.488603*n.z+sh[3]*.488603*n.x+sh[4]*1.092548*n.x*n.y+sh[5]*1.092548*n.y*n.z+sh[6]*.315392*(3.*n.z*n.z-1.)+sh[7]*1.092548*n.x*n.z+sh[8]*.546274*(n.x*n.x-n.y*n.y),vec3(0.));}
 // what you see where the air has swallowed everything else, looking along d
 vec3 airC(vec3 d){return mix(hor,amb,clamp(.35*storm+.55*mist,0.,1.))+(sunC*(.50+.9*pow(max(dot(d,sunD),0.),6.))+flash*.9+lamp*vec3(.028,.027,.024)*smoothstep(.55,1.,dot(d,camF)))*mist;}
`;
const wallMat=small=>new THREE.ShaderMaterial({uniforms:U,shadowSide:THREE.FrontSide,defines:{STEPS:small?7:18,SSTEPS:small?3:8},
 vertexShader:`attribute vec3 aM;varying vec3 vP,vN,vM;void main(){vP=position;vN=normal;vM=aM;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`#include <packing>
 `+HEAD+`uniform sampler2D tI,tD,tR,tS,tN,shMap;uniform mat4 shMat;uniform float shOn,pxA;uniform vec4 hits[${HITS}];varying vec3 vP,vN,vM;
 const vec2 SI=vec2(.37,.29),SR=vec2(.27,.31);
 float ign(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
 vec2 ng(vec2 t){vec2 v=t*2.-1.;return v/max(1.-length(v),.06);}
 float shadow(vec3 p){ if(shOn<.5)return 1.;vec3 q=(shMat*vec4(p,1.)).xyz;vec2 e=abs(q.xy-.5);float ed=max(e.x,e.y);if(ed>.49||q.z>1.)return 1.;
  float a=ign(gl_FragCoord.xy)*6.283,s=0.;
  float bd=0.,bn=0.;for(int i=0;i<9;i++){float t=a+float(i)*2.4;float z=unpackRGBAToDepth(texture2D(shMap,q.xy+.0022*sqrt((float(i)+.5)/9.)*vec2(cos(t),sin(t))));if(z<q.z-.003){bd+=q.z-z;bn+=1.;}}
  if(bn<.5)return 1.;float w=clamp(bd/bn*.03,.0005,.0035); // the further the blocker, the softer its edge
  for(int i=0;i<20;i++){float f=float(i)+.5;float r=sqrt(f/20.)*w;float t=a+f*2.4;s+=step(q.z-.003,unpackRGBAToDepth(texture2D(shMap,q.xy+r*vec2(cos(t),sin(t)))));}
  return mix(s/20.,1.,smoothstep(.4,.49,ed)); }
 float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
 float lodI,lodR,rw;
 float hgt(vec2 q){float a=texture2DLodEXT(tI,q*SI,lodI).r;if(rw<.01)return a;float b=texture2DLodEXT(tR,q*SR,lodR).r;return rw>.99?b:mix(a,b,rw);}
 void main(){
  vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;vec3 N0=normalize(vN);
  vec2 uv=vec2(vP.x*(1.+.02*abs(vP.x)),vP.y+.5*vP.z);float near=1.-smoothstep(5.,18.,dist);
  float lb=log2(max(dist*pxA/max(dot(V,N0),.35),.01));lodI=max(0.,lb-1.6);lodR=max(0.,lb-1.8);
  float m0=vM.x+(texture2D(tS,uv*.31).r-.5)*.5;rw=smoothstep(.38,.62,m0);
  // --- relief: step the eye ray down into the height map, then step towards the sun for its own shadow
  vec3 T=V-N0*dot(V,N0);float D=mix(.11,.18,rw)*near;vec2 sp=-T.xy/max(dot(V,N0),.22);float selfS=1.;vec2 u0=uv;
  if(near>.01){float ds=D/float(STEPS),d=-.5*D,hh=hgt(uv+sp*d),pd=d,ph=(.5-hh)*D;
   for(int i=0;i<STEPS;i++){if((.5-hh)*D<=d)break;pd=d;ph=(.5-hh)*D;d+=ds;hh=hgt(uv+sp*d);}
   float a1=d-(.5-hh)*D,b1=ph-pd;d=mix(d,pd,clamp(a1/max(a1+b1,1e-5),0.,1.));uv+=sp*d;
   float ns=dot(N0,sunD);if(ns>.02){vec3 S=sunD-N0*ns;vec2 su=S.xy/max(ns,.18);float z=d-.004;for(int i=1;i<=SSTEPS;i++){float up=D*.62*(float(i)-.7*ign(gl_FragCoord.yx))/float(SSTEPS);float hs=(.5-hgt(uv+su*up))*D;selfS=min(selfS,1.-smoothstep(0.,.03,(z-up)-hs));}selfS=mix(1.,selfS,near);}}
  vec4 I=texture2D(tI,uv*SI),I2=texture2D(tI,uv*vec2(.083,.061)+.31),I3=texture2D(tI,uv*vec2(1.63,1.31)+.17),R=texture2D(tR,uv*SR),R2=texture2D(tR,uv*vec2(1.27,1.43)+.4),S1=texture2D(tS,uv*.62),S2=texture2D(tS,uv*3.1+.2),D2=texture2D(tD,uv*.11+.6),I4=texture2D(tI,uv*vec2(5.9,4.3)+.63);float nr=1.-smoothstep(1.,4.5,dist);
  float rock=smoothstep(.42,.58,m0+(R.r-.5)*.3-(I.r-.5)*.22),brit=smoothstep(.38,.62,vM.y+(D2.r-.5)*.5+(I3.r-.5)*.25)*(1.-rock);
  // --- fractures left by the picks
  float bru=0.,slot=0.,star=0.;vec2 hg=vec2(0.);
  if(dist<9.)for(int i=0;i<${HITS};i++){vec2 q=vP.xy-hits[i].xy;float r=hits[i].z;float l=length(q);if(l<r){float a=atan(q.y,q.x)+hits[i].w;float w=texture2DLodEXT(tR,q*1.9+hits[i].w,1.).r*.55+texture2DLodEXT(tI,q*1.1-hits[i].w,1.).r*.75-.1;float k=l/r;
    float e=1.-smoothstep(.02+w*.75,.2+w*.95,k);bru=max(bru,e*(1.-k*.7));float ry=abs(fract(a*1.43+w*.35)-.5);star=max(star,(1.-smoothstep(0.,.012+.03*k,ry*k))*(1.-smoothstep(.3,.75,k+w*.5))*.4);
    slot=max(slot,1.-smoothstep(.7,1.15,length(q*vec2(300.,95.))));hg+=q/r*e*2.2*(1.-smoothstep(0.,.3,k));}}
  bru*=1.-rock;star*=1.-rock;slot*=1.-rock*.8;
  // --- ice body: buried layers seen at their own depths
  vec2 dv=-T.xy/max(dot(V,N0),.4)*.75;vec4 d1=texture2D(tD,(uv+dv*.05)*.41),d2=texture2D(tD,(uv+dv*.16)*.29+.37),d3=texture2D(tD,(uv+dv*.38)*.17+.71);
  float milk=clamp(.18+(d2.r-.42)*1.5+(d3.r-.45)*1.1+(I.r-.5)*.75+(I2.r-.5)*.9,0.,1.);
  vec3 body=mix(vec3(.04,.1,.15),vec3(.19,.325,.415),smoothstep(.0,.42,milk));body=mix(body,vec3(.5,.61,.655),smoothstep(.35,.95,milk));
  body+=(d1.g*d1.g*.4*vec3(.45,.55,.6)+d2.g*.26*vec3(.3,.44,.5)+d3.g*.26*vec3(.16,.3,.36))*(1.-milk*.6)*mix(.35,1.,near)+d1.b*near*smoothstep(.6,.8,d2.a+d3.r*.4)*vec3(.12,.15,.17);
  float frost=smoothstep(.50,.66,I.a*.62+I2.a*.3+(I.r-.45)*.34+(I3.a-.5)*.2);frost=max(frost*.92,star);
  vec3 rime=mix(vec3(.63,.70,.74),vec3(.83,.865,.885),smoothstep(.3,.7,S2.r*.6+S1.r*.4));vec3 ice=mix(body,rime,frost);
  // rotten ice: aerated, granular, split into plates with dirty voids between
  float pe=smoothstep(.12,.5,I3.r*.7+R2.r*.3);vec3 rot=mix(vec3(.46,.47,.45),vec3(.74,.745,.72),smoothstep(.25,.75,S2.r*.5+R2.r*.5+.1))*mix(.5,1.,pe)*mix(vec3(1.),vec3(.93,.9,.82),D2.g*.6+.3*D2.r);ice=mix(ice,rot,brit*.92);
  ice=mix(ice,vec3(.8,.86,.89)*(.78+.4*S2.r),bru*.8);
  ice*=mix(1.,.72+.56*I3.r,.75*near)*mix(1.,.8+.4*I4.r,nr)*mix(1.,.88+.24*S2.r,nr);ice+=smoothstep(.56,.72,I3.a*.5+I4.a*.5)*near*vec3(.10,.115,.12)*(1.-brit);
  // --- broken rock: tone, iron stain, wet film, verglas
  float str=texture2D(tR,uv*vec2(.06,.21)+.7).a;vec3 rk=mix(vec3(.05,.049,.05),vec3(.225,.215,.205),smoothstep(.28,.72,R.a*.55+R2.a*.2+str*.3));rk=mix(rk,rk*vec3(1.16,1.,.85),smoothstep(.52,.68,str)*.8);rk*=.55+.75*smoothstep(.2,.65,R2.r)*1.1;rk*=.82+.36*S2.b;
  float glaze=smoothstep(.56,.68,D2.a*.6+I2.a*.45)*rock;rk=mix(rk,rk*.55+vec3(.02,.03,.035),glaze);
  vec3 col=mix(ice,rk,rock);
  // --- normals
  vec2 g=ng(I.gb)*1.9+ng(I2.gb)*.8+ng(I3.gb)*mix(.75,1.,frost)*near+ng(I4.gb)*.55*nr;g=mix(g,ng(I3.gb)*1.5+ng(R2.gb)*.35+ng(S2.gb)*.8+ng(I2.gb)*.6,brit*.85);g=mix(g,ng(R.gb)*1.25+ng(R2.gb)*.6*near+ng(S2.gb)*.18*near,rock);
  g+=ng(S2.gb)*.35*near*frost*(1.-rock)+hg+ng(R2.gb)*bru*1.1;
  vec3 Nb=normalize(N0+vec3(g*.8,0.));
  // --- snow settles on what faces up and in the hollows
  float up=Nb.y*.62+N0.y*.75;float sn=smoothstep(.0,.16,up-mix(.6,.5,rock)+(S1.r-.5)*.55+(.5-mix(I.r,R.r,rock))*.42+(D2.a-.5)*.5+rock*.06+settle*(.05+.17*smoothstep(.38,.66,texture2D(tN,vP.xy*vec2(.05,.035)+.2).r)+.10*rock))*(1.-bru*.8);
  vec3 N=normalize(mix(Nb,normalize(N0+vec3((ng(S1.gb)*.55+ng(S2.gb)*.3*near)*.7,0.)+vec3(0.,.16,0.)),sn));
  col=mix(col,vec3(.86,.885,.905),sn);
  col=mix(col,vec3(.03,.055,.07),slot*.85);
  // --- light
  float h1=mix(I.r,R.r,rock),cav=mix(smoothstep(.1,.62,h1),1.,sn*.7),ao=clamp(vM.z,0.,1.1)*mix(1.,mix(.5,1.06,cav),near)*(1.-slot*.7);
  float shd=mix(shadow(vP+N0*.03),1.,storm*.8)*selfS;float nl=dot(N,sunD),n0=dot(N0,sunD);
  float tl=(1.-rock)*mix(.55,.38,max(sn,brit));float dif=max(nl,0.);dif=mix(dif,clamp((nl+.45)/1.45,0.,1.)*.86,tl);
  float shT=mix(shd,1.,tl*.12);vec3 L=sunC*dif*shT+irr(N)*ao;
  // light bounced back from the lit wall around, warm or cool as the wall is
  L+=wallC*(1.-ao)*.55+flash*(.25+.75*max(dot(N,boltD),0.))*ao;
  vec3 o=col*L;
  float thin=(1.-rock)*(1.-sn);
  o+=thin*mix(vec3(.05,.115,.135),vec3(.10,.125,.13),max(frost,brit))*(sunC*clamp(n0*.5+.5,0.,1.)*mix(shd,1.,.3)+irr(-N0)*.6)*smoothstep(.1,.75,h1)*.8;
  float ro=mix(mix(.13+.22*I3.a*S1.r*2.,.6,max(frost,max(brit,bru))),mix(.72,.2,glaze),rock);ro=mix(ro,.8,sn);
  // widen the highlight where the normal map is finer than a pixel
  vec3 dn=fwidth(N);ro=sqrt(min(1.,ro*ro+min(dot(dn,dn)*.35,.18)));
  vec3 H=normalize(sunD+V);float nv=max(dot(N,V),.001);float F=.02+.98*pow(1.-nv,5.);float FH=.02+.98*pow(1.-max(dot(H,V),0.),5.);
  o+=sunC*3.14159*min(ggx(max(dot(N,H),0.),ro)*FH*.25/max(nv*max(nl,.1),.12),6.)*max(nl,0.)*shd;
  vec3 Rf=reflect(-V,N);float occ=clamp(ao,0.,1.)*smoothstep(-.5,.25,Rf.z);vec3 rf=mix(wallC*.8,skyAt(Rf,1.5+ro*6.).rgb,occ);if(mist>.01)rf=mix(rf,airC(Rf),mist*.8);
  o=mix(o,rf,F*(1.-ro*.82)*(1.-sn));
  float gl=texture2D(tS,uv*2.3+V.xy*.12).b;o+=step(.986,gl)*pow(texture2D(tS,uv*2.3-V.yx*.1).b,3.)*max(sn,frost*.5)*near*(1.-smoothstep(1.5,6.,dist))*sunC*shd*3.;
  float cone=smoothstep(.62,.97,dot(-V,camF)),lp=lamp*cone/(.9+dist*dist*.22);
  o+=col*lp*vec3(1.,.95,.86)*mix(max(dot(N,V),0.),1.,tl*.4)*ao+thin*(1.-frost)*lp*vec3(.02,.05,.06)+lp*ggx(nv,max(ro,.2))*.004;
  if(spot.w>0.){float q=length(vP.xy-spot.xy);float sl=1.-smoothstep(spot.w*.55,spot.w*1.08,q);o+=(col*2.+thin*vec3(.03,.07,.08))*sl*vec3(.95,1.,.97)*(.25+.75*max(N.z,0.))*ao*.42/ex;}
  // spindrift: loose powder running over the face in low, broken streams
  if(gale>.01){vec2 w=vec2(vP.x-blow.x,vP.y*1.0+vP.x*.16-blow.y);float a=texture2D(tN,w*vec2(.085,.46)).r*.55+texture2D(tN,(w-vec2(blow.x*.6,0.))*vec2(.21,1.25)+.37).r*.45;
   float dr=smoothstep(.50,.78,a+(gale-.5)*.12)*gale*(.55+.45*smoothstep(.35,.65,texture2D(tN,w*vec2(.03,.06)+.6).r));o=mix(o,(irr(N0)*.95+sunC*(.30*shd+.05))*.82,dr*.62);}
  float bank=mist>.01?mix(1.,.45+1.1*texture2D(tN,vP.xy*vec2(.028,.040)-blow*.010-vec2(time*.006,time*.003)).r,mist):1.;
  o=mix(airC(-V),o,exp(-dist*fogD*bank));
  gl_FragColor=vec4(o,1.);}`});
const skyMat=env=>new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:false,defines:env?{ENV:1}:{},
 vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`,
 fragmentShader:HEAD+`varying vec3 vD;uniform vec4 bolt;
 float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float jag(float y,float s){float a=0.,k=.15,f=9.;for(int i=0;i<4;i++){float q=y*f,j=floor(q);a+=k*(mix(hs(vec3(j,s,f)),hs(vec3(j+1.,s,f)),q-j)-.5);k*=.46;f*=2.35;}return a;}
 float arc(float x,float y,float s,float top,float bot,float w){float l=abs(x-jag(y,s))*cos(y);return (smoothstep(w*1.9,w*.5,l)*22.+exp(-l*95.)*1.3+exp(-l*22.)*.22)*smoothstep(top,top-.05,y)*smoothstep(bot-.02,bot+.03,y);}
 void main(){vec3 d=normalize(vD);
 #ifdef ENV
  vec4 s=skyAt(d,3.);gl_FragColor=vec4(mix(s.rgb,wallC,smoothstep(.05,.45,-d.z)*smoothstep(.8,.35,d.y)),1.);
 #else
  vec4 s=skyAt(d,0.);vec3 c=s.rgb;float mu=dot(d,sunD);
  float tr=s.a*(1.-storm);c+=tr*sunC/max(max(sunC.r,sunC.g),1e-4)*(smoothstep(.999965,.99998,mu)*mix(55.,3.2,night)+pow(max(mu,0.),700.)*mix(1.4,.05,night))/ex;
  if(night>.1){vec3 a=abs(d);vec3 q=d/max(a.x,max(a.y,a.z))*150.;vec3 i=floor(q);float r=hs(i);if(r>.974){vec3 o=q-i-.5;float m=pow(hs(i+7.),7.);float w=length(o-(vec3(hs(i+3.),hs(i+5.),hs(i+9.))-.5)*.4);c+=s.a*smoothstep(.0,.35,d.y+.04)*exp(-w*w*26.)*(.05+m*3.5)*mix(vec3(1.,.82,.66),vec3(.72,.84,1.),hs(i+11.))*night/ex;}
   float b=exp(-pow(dot(d,normalize(vec3(.5,.35,-.6)))*4.,2.));c+=s.a*b*vec3(.8,.85,1.)*.02*night/ex*smoothstep(0.,.3,d.y);}
  if(flash.z>1e-5){float x=atan(d.x,d.z)-bolt.x;x=mod(x+3.14159,6.28318)-3.14159;float y=asin(clamp(d.y,-1.,1.));
   c+=flash*(s.rgb*ex*.8+.05+.75*exp(-(x*x*2.4+(y-.4)*(y-.4)*4.))*smoothstep(-.05,.2,y));
   if(bolt.z>.01&&abs(x)<.5&&y>0.&&y<bolt.w){float a=arc(x,y,bolt.y,bolt.w,.03,.0016),m=bolt.w*(.35+.4*fract(bolt.y*.37)),jx=jag(m,bolt.y);
    a+=arc(x-jx-(m-y)*.55*sign(fract(bolt.y*.71)-.5)+jag(m,bolt.y+7.),y,bolt.y+7.,m,m*.35,.0008)*.45;c+=flash*a*bolt.z;}}
  if(mist>.001)c=mix(airC(d),c,exp(-mist*2.1/(max(d.y,0.)*1.7+.07)));
  gl_FragColor=vec4(c,1.);
 #endif
 #include <encodings_fragment>
 }`});

/* ---------- Film: contact shadows, bloom, tone curve, grain ---------- */
const Film={
  init(r,small){ this.r=r;this.small=small;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(un,fs)=>new THREE.ShaderMaterial({uniforms:un,vertexShader:vs,fragmentShader:fs,depthTest:false,depthWrite:false});
    this.hdr=r.capabilities.isWebGL2&&(r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float'));
    this.ao=M({t:{value:null},pr:{value:new THREE.Vector4()},px:{value:new THREE.Vector2()}},`uniform highp sampler2D t;uniform vec4 pr;uniform vec2 px;varying vec2 u;
      float z(vec2 q){float d=texture2D(t,q).r*2.-1.;return pr.w/(d+pr.z);} vec3 P(vec2 q){q=(floor(q/px+.01)+.5)*px;float d=z(q);return vec3((q*2.-1.)*pr.xy*d,-d);}
      void main(){vec3 p=P(u);float d=-p.z;if(d>14.){gl_FragColor=vec4(1.);return;}vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t1=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t1.z)<abs(b.z)?t1:b));
       float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,s=0.,w=0.;
       for(int i=0;i<16;i++){float f=(float(i)+.5)/16.;float R=(i<8?.035:.14)*sqrt(fract(f*2.));float t2=a+float(i)*2.4;vec2 o=vec2(cos(t2),sin(t2))*R/(d*pr.xy)*.5;vec3 v=P(u+o)-p;float L=length(v)+1e-4;s+=max(dot(n,v)/L-.12,0.)*smoothstep(.3,.08,L);}
       gl_FragColor=vec4(clamp(1.-s/16.*2.6,0.,1.),d/14.,0.,1.);}`);
    this.ab=M({t:{value:null},d:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec2 c=texture2D(t,u).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(t,u+d*float(i)).rg;float k=exp(-abs(q.g-c.g)*260.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.br=M({t:{value:null},px:{value:new THREE.Vector2()},ex:{value:1}},`uniform sampler2D t;uniform vec2 px;uniform float ex;varying vec2 u;void main(){vec3 c=vec3(0.);float W=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 q=min(texture2D(t,u+o*px).rgb*ex,vec3(40.));float w=1./(1.+max(q.r,max(q.g,q.b)));c+=q*w;W+=w;}c/=W;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.9,2.6,l),1.);}`);
    this.bl=M({t:{value:null},d:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*.2;float w[4];w[0]=.17;w[1]=.12;w[2]=.07;w[3]=.04;for(int i=0;i<4;i++){vec2 o=d*(float(i)*1.6+1.3);c+=(texture2D(t,u+o).rgb+texture2D(t,u-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}`);
    this.fin=M({t:{value:null},b1:{value:null},b2:{value:null},ao:{value:null},ex:{value:1},time:U.time,cold:{value:0},px:{value:new THREE.Vector2()},wb:U.wb},`uniform sampler2D t,b1,b2,ao;uniform float ex,time,cold;uniform vec2 px;uniform vec3 wb;varying vec2 u;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 tone(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=rrt(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 k=u-.5;float r=dot(k,k);vec2 ca=k*r*.0035;vec3 c=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);
       vec3 bl=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;vec3 df=(c-bl)*ex;c+=clamp(df,-.12,.12)/ex*.35; // the light sharpening a camera applies
       float A=texture2D(ao,u).r;c*=mix(vec3(A),vec3(1.),.12*A);
       c=c*ex+texture2D(b1,u).rgb*.05+texture2D(b2,u).rgb*.07;c*=1.-r*.62;c=tone(max(c,0.)*wb*1.12);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.97-.45*cold);
       c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
       vec2 gp=gl_FragCoord.xy;float g=(h(floor(gp/1.4)+fract(time)*61.)+h(gp+fract(time)*37.)-1.);c+=g*.016*(1.15-l);gl_FragColor=vec4(c,1.);}`); },
  size(w,h){ [this.a,this.b,this.c,this.d,this.e,this.f,this.g].forEach(t=>t&&t.dispose());if(this.dt)this.dt.dispose();const o={type:this.hdr?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat},T=(d,db)=>new THREE.WebGLRenderTarget(Math.max(1,w/d|0),Math.max(1,h/d|0),Object.assign({depthBuffer:!!db},o));
    this.a=new THREE.WebGLMultisampleRenderTarget(w,h,o);this.a.samples=4;const dt=this.dt=new THREE.DepthTexture(w,h);dt.type=THREE.FloatType;dt.minFilter=dt.magFilter=THREE.NearestFilter;this.a.depthTexture=dt;
    this.b=T(4);this.c=T(4);this.d=T(12);this.e=T(12);this.f=T(2);this.g=T(2); },
  pass(m,out){this.q.material=m;this.r.setRenderTarget(out);this.r.render(this.sc,this.cam);},
  draw(scene,cam,ex,cold){ const r=this.r,B=this.bl.uniforms;r.setRenderTarget(this.a);r.render(scene,cam);const sh=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;
    const n=cam.near,f0=cam.far,ty=Math.tan(cam.fov*Math.PI/360),A=this.ao.uniforms;A.t.value=this.dt;A.pr.value.set(ty*cam.aspect,ty,-(f0+n)/(f0-n),-2*f0*n/(f0-n));A.px.value.set(1/this.a.width,1/this.a.height);this.pass(this.ao,this.f);
    const D=this.ab.uniforms;D.t.value=this.f.texture;D.d.value.set(1/this.f.width,0);this.pass(this.ab,this.g);D.t.value=this.g.texture;D.d.value.set(0,1/this.f.height);this.pass(this.ab,this.f);
    this.br.uniforms.t.value=this.a.texture;this.br.uniforms.ex.value=ex;this.br.uniforms.px.value.set(1/this.a.width,1/this.a.height);this.pass(this.br,this.b);
    const bl=(s,t,x,y)=>{B.t.value=s.texture;B.d.value.set(x/s.width,y/s.height);this.pass(this.bl,t);};
    bl(this.b,this.c,1,0);bl(this.c,this.b,0,1);bl(this.b,this.d,1,0);bl(this.d,this.e,0,1);bl(this.e,this.d,1,0);bl(this.d,this.e,0,1);
    const f=this.fin.uniforms;f.t.value=this.a.texture;f.b1.value=this.b.texture;f.b2.value=this.e.texture;f.ao.value=this.f.texture;f.ex.value=ex;f.cold.value=cold;f.px.value.set(1/this.a.width,1/this.a.height);this.pass(this.fin,null);r.shadowMap.autoUpdate=sh; }
};

/* ---------- Scene ---------- */
const CH=4,CX=256,CY=32; // chunk height in metres, cells across and up
const World={
  chunks:new Map(),cold:0,ex:1,
  init(canvas){
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
    const small=matchMedia('(pointer:coarse)').matches;this.pr=Math.min(devicePixelRatio||1,small?1.1:1.5);this.small=small;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(66,1,.05,420);this.cam.rotation.order='YXZ';this.scene.add(this.cam);
    Bake.init(r);Film.init(r,small);const T=this.maps=Bake.maps();U.tN.value=noiseTex();U.tI.value=T.ice;U.tD.value=T.deep;U.tR.value=T.rock;U.tS.value=T.snow;this.wm=wallMat(small);kitU.tC.value=T.cloth;kitU.tH.value=T.hide;
    const sky=new THREE.Mesh(new THREE.SphereGeometry(100,48,32),skyMat());sky.frustumCulled=false;sky.renderOrder=-10;this.scene.add(sky);
    sky.onBeforeRender=()=>{for(const m of LOD)setLod(m,m.lod||0);}; // the shadow pass is over by now, so bring back the fine meshes
    this.envS=new THREE.Scene();const s2=new THREE.Mesh(sky.geometry,skyMat(true));s2.frustumCulled=false;this.envS.add(s2);this.pm=new THREE.PMREMGenerator(r);
    const S=this.sun=new THREE.DirectionalLight(0xffffff,1);S.castShadow=true;S.shadow.mapSize.set(small?1536:4096,small?1536:4096);const c=S.shadow.camera;c.left=c.bottom=-8;c.right=c.top=8;c.near=5;c.far=70;S.shadow.bias=-.0015;S.shadow.normalBias=.02;S.shadow.radius=2.5;
    U.shMat.value=S.shadow.matrix;this.scene.add(S,S.target);
    const fl=this.flashL=new THREE.DirectionalLight(0xffffff,0);this.scene.add(fl,fl.target);
    this.bs={sunC:new THREE.Color(),amb:new THREE.Color(),hor:new THREE.Color(),wall:new THREE.Color(),sh:[...Array(9)].map(()=>V3()),fog:.005,ex:1};
    this.lampL=new THREE.PointLight(0xffeccc,0,12,2);this.cam.add(this.lampL);this.lampL.position.set(0,.15,.1);
    this.makeSnow();this.makeChips();this.makePuffs();this.hi=0;this.resize();
  },
  // for slower machines: fewer relief steps and a smaller shadow map
  lighter(){ if(this.light)return;this.light=true;this.wm.defines.STEPS=7;this.wm.defines.SSTEPS=3;this.wm.needsUpdate=true;const S=this.sun.shadow;S.mapSize.set(1536,1536);if(S.map){S.map.dispose();S.map=null;} },
  resize(){ const w=innerWidth,h=innerHeight;this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);Film.size(Math.max(2,w*this.pr|0),Math.max(2,h*this.pr|0));this.cam.aspect=w/h;this.cam.fov=this.fov=w<h?80:66;U.pxA.value=2048*2*Math.tan(this.fov*Math.PI/360)/(h*this.pr);this.cam.updateProjectionMatrix(); },
  // Bake the skies a climb needs, a few tiles per frame, then carry on.
  prep(names,done,tell){ const it=names.map(n=>Bake.sky(n));let i=0;const go=()=>{for(let k=0;k<(Bake.small?4:8);k++){while(i<it.length){const s=it[i].next();if(!s.done){tell&&tell((i+s.value)/it.length);break;}i++;}}if(i<it.length)requestAnimationFrame(go);else done();};this.using=names;go(); },
  sky(n){ const g=Bake.sky(n);let s;do s=g.next();while(!s.done);s=s.value;if(!s.env){const k=[U.skyA.value,U.skyT.value,U.wallC.value.clone()];U.skyA.value=s.tex;U.skyT.value=0;U.wallC.value.copy(s.wall);s.env=this.pm.fromScene(this.envS,.01);U.skyA.value=k[0];U.skyT.value=k[1];U.wallC.value.copy(k[2]);}return s; },
  theme(a,b=a,t=0){ this.using=[a,b];const A=this.sky(a),B=b===a?A:this.sky(b),x=THEMES[a],y=THEMES[b],n=k=>lerp(x[k],y[k],t);
    U.skyA.value=A.tex;U.skyB.value=B.tex;U.skyT.value=b===a?0:t;const o=this.bs;for(let i=0;i<9;i++)o.sh[i].lerpVectors(A.sh[i],B.sh[i],t);
    for(const k of['sunC','amb','hor','wall'])o[k].copy(A[k]).lerp(B[k],t);U.top.value.copy(A.top).lerp(B.top,t);
    U.sunD.value.lerpVectors(A.sd,B.sd,t).normalize();o.fog=n('fog');U.night.value=n('night');U.storm.value=n('storm');o.ex=A.ex*Math.pow(B.ex/A.ex,t);
    {const c=o.sunC.clone().multiplyScalar(.4).add(o.amb),l=c.r*.25+c.g*.65+c.b*.1,q=v=>Math.pow(l/v,.5);U.wb.value.set(q(c.r),q(c.g),q(c.b));}
    Weather.light();
    this.scene.environment=(t>.5?B:A).env.texture; },
  chunk(i){ const X=CX,Y=CY,c=CELL,m=4,y0=i*CH,W=X+1+2*m,hh=new Float32Array(W*(Y+1+2*m)),n=(X+1)*(Y+1),P=new Float32Array(n*3),N=new Float32Array(n*3),M=new Float32Array(n*3),o={r:0,b:0},tips=[];
    const ms=new Float32Array(W*(Y+1+2*m)*2);
    for(let j=0;j<Y+1+2*m;j++)for(let k=0;k<W;k++){const I=j*W+k;hh[I]=Wall.surf((k-m)*c-16,y0+(j-m)*c);ms[I*2]=Wall._m.r;ms[I*2+1]=Wall._m.b;}
    let q=0;for(let j=0;j<=Y;j++)for(let k=0;k<=X;k++,q++){const x=k*c-16,y=y0+j*c,I=(j+m)*W+k+m;P[q*3]=x;P[q*3+1]=y;P[q*3+2]=hh[I];
      const a=hh[I-1]-hh[I+1],b=hh[I-W]-hh[I+W],d=2*c,l=Math.hypot(a,b,d);N[q*3]=a/l;N[q*3+1]=b/l;N[q*3+2]=d/l;M[q*3]=ms[I*2];M[q*3+1]=ms[I*2+1];
      const cv=(hh[I-4]+hh[I+4]+hh[I-4*W]+hh[I+4*W])/4-hh[I]+((hh[I-1]+hh[I+1]+hh[I-W]+hh[I+W])/4-hh[I])*2;M[q*3+2]=clamp(1-cv*3.2,.3,1.12);
      if(j<Y&&Math.abs(x)<13&&ms[I*2]<.5&&ms[(I+W)*2]>=.5){const r=hash(k,j+i*Y,9);if(r<.62)for(let e=0;e<4;e++){const a=hash(k*4+e,j+i*Y,19),b=hash(k*4+e,j+i*Y,29),big=vn(x*1.7+60,y*.8+60,Wall.L.seed);tips.push([x+(a-.5)*.15,y+c*(.7+b*.3),hh[I+W]+.015+a*.05,.05+Math.pow(b,3)*(.12+Math.pow(big,2)*1.1)]);}} }
    if(!this.idx){const a=[];for(let j=0;j<Y;j++)for(let k=0;k<X;k++){const o=j*(X+1)+k;a.push(o,o+1,o+X+2,o,o+X+2,o+X+1);}this.idx=new THREE.BufferAttribute(new Uint16Array(a),1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('aM',new THREE.BufferAttribute(M,3));g.setIndex(this.idx);
    const s=new THREE.Mesh(g,this.wm);s.castShadow=true;
    if(tips.length){if(!this.icG){const t=this.icG=new THREE.CylinderGeometry(1,.05,1,14,26,true).translate(0,-.5,0),p=t.attributes.position;for(let v=0;v<p.count;v++){const y=p.getY(v),k=(1+.11*Math.sin(y*31)*(1.1+y)+.1*Math.sin(y*11+2))*(1+.75*Math.pow(1+y,9))*Math.sqrt(Math.max(0,1-Math.pow(clamp((y+.05)/.05,0,1),2.6)));p.setX(v,p.getX(v)*k+.35*Math.sin(y*3)*-y);p.setZ(v,p.getZ(v)*k);}t.computeVertexNormals();this.icM=clearIce();}
      const im=new THREE.InstancedMesh(this.icG,this.icM,tips.length),O=new THREE.Object3D();tips.forEach((t,k)=>{const w=.0055+t[3]*(.02+.016*hash(k,i,6));O.position.set(t[0],t[1]+t[3]*.045,t[2]);O.rotation.set((hash(k,i,3)-.5)*.12,hash(k,i,4)*6,(hash(k,i,5)-.5)*.1);O.scale.set(w,t[3],w);O.updateMatrix();im.setMatrixAt(k,O.matrix);});im.frustumCulled=false;im.castShadow=true;s.add(im);}
    this.scene.add(s);this.chunks.set(i,s); },
  drop(i,s){this.scene.remove(s);s.geometry.dispose();s.children.forEach(c=>c.dispose&&c.dispose());this.chunks.delete(i);},
  clear(){ for(const [i,s] of [...this.chunks])this.drop(i,s);U.hits.value.forEach(h=>h.set(0,-99,0,0));this.ch.forEach(c=>c.l=0);this.pf.forEach(c=>c.l=0); },
  stream(y,all){ const a=Math.floor((y-22)/CH),b=Math.floor(Math.min(y+42,Wall.h+7)/CH);
    for(const [i,s] of this.chunks)if(i<a-1||i>b+1)this.drop(i,s);
    const mid=Math.floor(y/CH);for(let d=0;d<=b-a;d++)for(const i of [mid+d,mid-d])if(i>=a&&i<=b&&!this.chunks.has(i)){this.chunk(i);if(!all)return;} },
  makeSnow(){ const mk=(n,box,o)=>{const p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random()*box;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
      const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:Object.assign({box:{value:box},amt:{value:0},rg:{value:new THREE.Vector4(...o.rg)},size:{value:o.size}},this.su),transparent:true,depthWrite:false,
       vertexShader:`uniform vec3 off,vel,camF;uniform float px,amt,box,size,t,lamp;uniform vec4 rg;varying float a,st,lb,lp;varying vec2 dir;void main(){float r1=fract(position.x*7.31),r2=fract(position.y*3.7),r3=fract(position.z*5.3);
      vec2 v=(mat3(viewMatrix)*vel).xy;float gust=min(length(v)*.12,1.);vec3 o=off;o.y*=floor(75.+r2*50.)*.01; // every flake falls at its own pace
      vec3 p=position+o+vec3(sin(t*(1.1+r1*1.7)+r3*40.),0.,cos(t*(.9+r3*1.6)+r1*40.))*.16*(1.-gust*.7);p=mod(p-cameraPosition,box)-box*.5+cameraPosition;vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;lp=lamp*smoothstep(.72,.97,dot(normalize(p-cameraPosition),camF))/(.7+d*d*.4);st=min(length(v)*.36,5.);dir=normalize(v+1e-4);
      float big=size*(.55+1.1*r2*r2);lb=1.-smoothstep(.35,1.3,d);a=smoothstep(rg.x,rg.y,d)*smoothstep(rg.w,rg.z,d)*step(r1,amt)/(1.+st*.42)*mix(1.,.32,lb);
      float s=px*big*(1.+lb*1.6)*(1.+st)/max(d,.3);a*=min(1.,s/1.6);gl_PointSize=clamp(s,1.6,64.*px);gl_Position=projectionMatrix*m;}`,
       fragmentShader:`uniform vec3 col;varying float a,st,lb,lp;varying vec2 dir;void main(){vec2 q=gl_PointCoord-.5;q.y=-q.y;vec2 r=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x))*(1.+st));float l=length(r);gl_FragColor=vec4(col+lp*vec3(.80,.86,.92),a*.85*smoothstep(.5,mix(.10,.24,lb),l));}`}));
      m.frustumCulled=false;m.renderOrder=8;this.scene.add(m);return m;};
    this.su={off:{value:V3()},vel:{value:V3()},px:{value:1},t:U.time,lamp:U.lamp,camF:U.camF,col:{value:new THREE.Color(1,1,1)}};
    this.snow=mk(this.small?5000:15000,10,{rg:[.3,1.0,3.4,5],size:13});this.snowN=mk(this.small?900:2600,3.2,{rg:[.22,.5,1.2,1.6],size:6.5});this.snowF=mk(this.small?9000:34000,28,{rg:[3,4.8,9,14],size:20}); },
  makeChips(){ this.ch=[];const n=260,g=chunkG(3,9);
    this.chM=new THREE.InstancedMesh(g,clearIce(true),n);this.chM.frustumCulled=false;this.chM.castShadow=true;this.scene.add(this.chM);
    for(let i=0;i<n;i++)this.ch.push({p:V3(),v:V3(),s:0,l:0,r:Math.random()*9,q:[.5+Math.random(),.25+Math.random()*.5,.5+Math.random()]});this.ci=0;this.o3=new THREE.Object3D(); },
  chips(p,n,pow=1,sz=.016){ const nn=Math.round(n*1.6);for(let i=0;i<nn;i++){const c=this.ch[this.ci=(this.ci+1)%this.ch.length];c.p.copy(p);c.v.set((Math.random()-.5)*2.4*pow,(Math.random()-.25)*2*pow,(.3+Math.random()*1.5)*pow);c.s=sz*(.2+Math.pow(Math.random(),3)*1.6);c.l=1.3+Math.random()*.7;}
    if(n>6)this.puff(p,Math.min(5,n/5|0)+1,.12*pow,.32,.7); },
  // soft drifting particles: ice dust, spindrift and breath
  makePuffs(){ const n=90;this.pf=[];for(let i=0;i<n;i++)this.pf.push({p:V3(),v:V3(),l:0,m:1,s:0,a:0});this.pi=0;const g=this.pg=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('d',new THREE.BufferAttribute(new Float32Array(n*3),3));
    this.pu={px:this.su.px,h:{value:900},tN:U.tN,col:{value:new THREE.Color()}};const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:this.pu,transparent:true,depthWrite:false,vertexShader:`attribute vec3 d;uniform float h;varying vec2 k;void main(){vec4 m=viewMatrix*vec4(position,1.);k=d.yz;gl_PointSize=min(d.x*h/max(-m.z,.15),900.);gl_Position=projectionMatrix*m;}`,
      fragmentShader:`uniform sampler2D tN;uniform vec3 col;varying vec2 k;void main(){vec2 q=gl_PointCoord-.5;float n=texture2D(tN,gl_PointCoord*.3+k.y).r;float a=smoothstep(.5,.05,length(q)+(n-.5)*.5);gl_FragColor=vec4(col,a*k.x);}`}));m.frustumCulled=false;m.renderOrder=7;this.scene.add(m); },
  puff(p,n,sp,size,life,a=.2,dir){ for(let i=0;i<n;i++){const c=this.pf[this.pi=(this.pi+1)%this.pf.length];c.p.copy(p);c.v.set((Math.random()-.5)*sp*4,(Math.random()-.3)*sp*3,Math.random()*sp*3);if(dir)c.v.multiplyScalar(.4).add(dir);c.l=c.m=life*(.7+Math.random()*.6);c.s=size*(.6+Math.random()*.8);c.a=a;} },
  // the wall shader draws the fractures itself, in the ice instead of on it
  decal(p,s=.4){ U.hits.value[this.hi=(this.hi+1)%HITS].set(p.x,p.y,s*(.42+Math.random()*.2),Math.random()*6.28); },
  tick(dt,wind){ U.time.value+=dt;const c=this.cam;c.getWorldDirection(U.camF.value);
    const t=this.sun.target.position;t.set(Math.round(c.position.x*2)/2,Math.round((c.position.y+2)*2)/2,Math.round(c.position.z*2)/2);this.sun.position.copy(t).addScaledVector(U.sunD.value,35);this.flashL.target.position.copy(t);
    if(this.sun.shadow.map){U.shMap.value=this.sun.shadow.map.texture;U.shOn.value=1;}
    const o=this.su.off.value;o.x+=wind.x*dt;o.y+=wind.y*dt;o.z+=.3*dt;o.set(o.x%28000,o.y%28000,o.z%28000);this.su.vel.value.set(wind.x,wind.y,.3);const st=U.storm.value,W=Weather.v;this.snow.material.uniforms.amt.value=clamp(Math.max((Weather.story?.03:0)+st*.8+wind.g*(Weather.story?.12:0),W.snow),0,1);this.snowF.material.uniforms.amt.value=clamp(Math.max(st*.7,W.snow),0,1);
    this.snowN.material.uniforms.amt.value=clamp(Math.max(st*.75,W.snow),0,1);this.snowN.visible=this.snowN.material.uniforms.amt.value>.004;this.snow.visible=this.snow.material.uniforms.amt.value>.004;this.snowF.visible=this.snowF.material.uniforms.amt.value>.004;U.blow.value.x+=wind.x*dt*.8;U.blow.value.y+=wind.y*dt*.35;this.su.px.value=this.pr;
    const lit=this.su.col.value;lit.copy(U.sunC.value).multiplyScalar(.42).add(U.amb.value);const gy=lit.r*.25+lit.g*.6+lit.b*.15;const wb=U.wb.value;lit.lerp(_snG.setRGB(gy*.96/wb.x,gy/wb.y,gy*1.05/wb.z),.65);const lk=U.night.value*.04/this.ex;const fl=U.flash.value;lit.r+=lk*.9+fl.x*.8;lit.g+=lk*.96+fl.y*.8;lit.b+=lk+fl.z*.8;this.pu.col.value.copy(lit).multiplyScalar(.9);this.pu.h.value=innerHeight*this.pr*.8;
    const pa=this.pg.attributes.position,pd=this.pg.attributes.d;this.pf.forEach((q,i)=>{if(q.l>0){q.l-=dt;q.v.multiplyScalar(1-dt*1.6);q.v.x+=wind.x*.25*dt;q.v.y-=.12*dt;q.p.addScaledVector(q.v,dt);const k=1-q.l/q.m;pa.setXYZ(i,q.p.x,q.p.y,q.p.z);pd.setXYZ(i,q.s*(.35+k*1.3),q.a*Math.min(1,k*7)*(1-k)*(1-k),i*.137);}else pd.setXYZ(i,0,0,0);});pa.needsUpdate=pd.needsUpdate=true;
    for(let i=0;i<this.ch.length;i++){const q=this.ch[i];if(q.l>0){q.l-=dt;q.v.y-=9.8*dt;q.v.x+=wind.x*.2*dt;q.p.addScaledVector(q.v,dt);const f=Wall.base(q.p.x,q.p.y)+.02;if(q.p.z<f){q.p.z=f;q.v.z=Math.abs(q.v.z)*.35+.25;q.v.x*=.7;}this.o3.position.copy(q.p);this.o3.rotation.set(q.r+q.l*9,q.r*2,q.l*7);const s=q.s*clamp(q.l*3,0,1);this.o3.scale.set(s*q.q[0],s*q.q[1],s*q.q[2]);}else{this.o3.scale.setScalar(0);this.o3.position.set(0,-999,0);}this.o3.updateMatrix();this.chM.setMatrixAt(i,this.o3.matrix);}this.chM.instanceMatrix.needsUpdate=true; },
  draw(){ for(const m of LOD)setLod(m,2);kitU.rime.value=.16+Math.max(U.storm.value*.42,Weather.settle*.38);Film.draw(this.scene,this.cam,this.ex,this.cold); }
};

/* ---------- Small helpers for solid things ---------- */
const Y=new THREE.Vector3(0,1,0),TIP=new THREE.Vector3(0,.452,-.2);
const std=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:lin(c),roughness:r,metalness:m});
const _m4=new THREE.Matrix4(),_x=V3(),_y=V3(),_z=V3();
// quaternion for a tool whose shaft runs along `up` with the pick facing `fwd`
function toolQ(up,fwd,q){ _y.copy(up).normalize();_z.copy(fwd).negate();_x.crossVectors(_y,_z).normalize();_z.crossVectors(_x,_y);return q.setFromRotationMatrix(_m4.makeBasis(_x,_y,_z)); }
