'use strict';
/* The climbers and their gear. The shapes, folds and wear were sculpted and simulated offline (models.json);
   this file unpacks them, shades them and moves them. Every garment carries two fold shapes, one for an
   outstretched limb and one for a bent limb, and blends between them as the limb moves. */
const Kit={ geo:{}, rig:null,
  async load(tell){
    const r=await fetch('models.json');if(!r.ok)throw new Error('models.json: '+r.status);const rd=r.body.getReader(),parts=[];let n=0;
    for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;tell(n);}
    const J=JSON.parse(await new Blob(parts).text());this.rig=J.rig;
    if(!window.DecompressionStream&&!window.pako)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js';s.onload=ok;s.onerror=no;document.head.append(s);});
    await Promise.all(J.models.map(async m=>{this.geo[m.name]=await this.unpack(m);}));this.poses(); },
  async unpack(m){
    const s=atob(m.data),z=new Uint8Array(s.length);for(let i=0;i<z.length;i++)z[i]=s.charCodeAt(i);m.data=null;
    const raw=window.DecompressionStream?new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):pako.ungzip(z);
    const n=m.n,A={};let o=0;
    for(const[k,c,w]of m.attrs){const a=w===1?new Uint8Array(n*c):k==='pos'?new Uint16Array(n*c):new Int16Array(n*c),N=n*c;for(let q=0;q<c;q++){let v=0;for(let i=0;i<n;i++){const p=o+q*n+i;v+=w===1?raw[p]:raw[p]|raw[p+N]<<8;a[i*c+q]=v;v&=65535;}}A[k]=a;o+=N*w;}
    const Q=m.q*4,qi=new Uint32Array(Q);{let v=0;for(let i=0;i<Q;i++){v=(v+(raw[o+i]|raw[o+Q+i]<<8|raw[o+2*Q+i]<<16|raw[o+3*Q+i]<<24))|0;qi[i]=v;}}
    const I=new Uint32Array(m.q*6);for(let i=0,j=0;i<Q;i+=4){I[j++]=qi[i];I[j++]=qi[i+1];I[j++]=qi[i+2];I[j++]=qi[i];I[j++]=qi[i+2];I[j++]=qi[i+3];}
    const P=new Float32Array(n*3),k=m.size/65535;for(let i=0;i<n*3;i++)P[i]=A.pos[i]*k+m.lo[i%3];
    const oct=(a,s)=>{const r=new Int16Array(n*4);for(let i=0;i<n;i++){let x=a[i*2]/32767,y=a[i*2+1]/32767,z=1-Math.abs(x)-Math.abs(y);if(z<0){const t=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=t;}const l=32767/Math.hypot(x,y,z);r[i*4]=x*l;r[i*4+1]=y*l;r[i*4+2]=z*l;r[i*4+3]=s?s[i*2+1]*128:0;}return r;};
    const g=new THREE.BufferGeometry(),B=(a,c,nm)=>new THREE.BufferAttribute(a,c,nm),N=oct(A.nrm);
    g.setAttribute('position',B(P,3));g.setAttribute('normal',B(N,4,true));g.setAttribute('col',B(A.col,4,true));g.setAttribute('col2',B(A.col2,4,true));g.setAttribute('srf',B(A.srf,4,true));
    if(A.da){const f=(a,w)=>{const d=new Int16Array(n*4);for(let i=0;i<n;i++){for(let c=0;c<3;c++)d[i*4+c]=a[i*3+c];d[i*4+3]=w?w[i*2]*128:0;}return B(d,4,true);};g.setAttribute('da',f(A.da,A.side));g.setAttribute('db',f(A.db));g.setAttribute('dnrm',B(oct(A.dnrm,A.side),4,true));}
    if(A.bone){g.setAttribute('skinIndex',B(A.bone,4));g.setAttribute('skinWeight',B(A.wgt,4,true));}
    g.dsize=m.dsize||0;g.lods=[1,0,0];g.lods[0]=B(I,1);const id=this.pieces(n,I);g.lods[1]=B(this.thin(P,N,I,m.size>5?.3:.0065,id,A.col),1);g.lods[2]=B(this.thin(P,N,I,m.size>5?.6:.013,id,A.col),1);g.setIndex(g.lods[0]);
    g.boundingSphere=new THREE.Sphere(V3(),1e5);return g; },
  // coarser index over the same vertices, for shadows and distance: one vertex stands for each small cell facing the same way
  thin(P,N,I,c,id,col){ const n=P.length/3,rep=new Uint32Array(n),maps=new Map();
    for(let i=0;i<n;i++){const x=N[i*4],y=N[i*4+1],z=N[i*4+2],a=Math.abs(x),b=Math.abs(y),d=Math.abs(z),f=a>b&&a>d?(x>0?0:1):b>d?(y>0?2:3):(z>0?4:5),k=((Math.floor(P[i*3]/c)+512)+(Math.floor(P[i*3+1]/c)+512)*1024+(Math.floor(P[i*3+2]/c)+512)*1048576)*6+f;
      const w=id[i]*64+(col[i*4]>>6)*16+(col[i*4+1]>>6)*4+(col[i*4+2]>>6);let map=maps.get(w);if(!map)maps.set(w,map=new Map());const r=map.get(k);if(r===undefined){map.set(k,i);rep[i]=i;}else rep[i]=r;}
    const o=new Uint32Array(I.length);let j=0;for(let i=0;i<I.length;i+=3){const a=rep[I[i]],b=rep[I[i+1]],d=rep[I[i+2]];if(a!==b&&b!==d&&a!==d){o[j++]=a;o[j++]=b;o[j++]=d;}}return o.slice(0,j); },
  // which separate piece each vertex belongs to, so a strap never melts into the shell beneath it
  pieces(n,I){ const u=new Uint32Array(n);for(let i=0;i<n;i++)u[i]=i;const f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i;};for(let i=0;i<I.length;i+=3){const a=f(I[i]),b=f(I[i+1]),c=f(I[i+2]);u[b]=a;u[f(c)]=a;}for(let i=0;i<n;i++)u[i]=f(i);return u; },
  // a separate handle on shared buffers, so each user can pick its own level of detail
  own(k){ const s=this.geo[k],g=new THREE.BufferGeometry();for(const a in s.attributes)g.setAttribute(a,s.attributes[a]);g.lods=s.lods;g.dsize=s.dsize;g.boundingSphere=s.boundingSphere;g.setIndex(s.lods[0]);return g; },
  poses(){ const R=this.rig,v=a=>V3(...a),J=o=>{const r={};for(const k in o)r[k]=[v(o[k][0]),v(o[k][1]),v(o[k][2]),v(o[k][3])];return r;};this.rest=J(R.rest);this.A=J(R.A);this.B=J(R.B);this.PEL=v(R.pel);[this.L1,this.L2,this.T1,this.T2]=R.len;
    this.inv={};for(const k in this.rest){const[a,e,w,h]=this.rest[k];this.inv[k]=[basis(a,e,h).invert(),basis(e,w,h).invert()];}
    this.fk={};for(const k in this.A)this.fk[k]=[this.bent(...this.A[k]),this.bent(...this.B[k])]; },
  bent(a,e,w){const u=e.clone().sub(a).normalize(),v=w.clone().sub(e).normalize();return[Math.acos(clamp(u.dot(v),-1,1)),u.y];},
  fold(k,a,e,w,C){ _k.copy(C).invert();const g=this.bent(a.clone().applyMatrix4(_k),e.clone().applyMatrix4(_k),w.clone().applyMatrix4(_k)),[p,q]=this.fk[k];return clamp(.6*(g[0]-p[0])/(q[0]-p[0])+.4*(g[1]-p[1])/(q[1]-p[1]),-.1,1.1); }
};
const _k=new THREE.Matrix4(),_ka=V3(),_kb=V3(),_kc=V3(),_kq=new THREE.Quaternion();
function basis(a,b,h,m=new THREE.Matrix4()){ const d=_ka.subVectors(b,a).normalize(),x=_kb.copy(h).addScaledVector(d,-h.dot(d)).normalize(),y=_kc.crossVectors(d,x);m.makeBasis(d,x,y);m.setPosition(a);return m; }
// two-bone reach: returns the joint, the end it can really get to, and the hinge axis
function reach(a,b,l1,l2,pole){ const d=b.clone().sub(a),D=Math.min(d.length(),(l1+l2)*.997),u=d.normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(l1*l1-x*x,1e-8)),p=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();
  return{e:a.clone().addScaledVector(u,x).addScaledVector(p,h),w:a.clone().addScaledVector(u,D),h:p.clone().cross(u).normalize()}; }

/* ---------- Surface: fabric, leather, rubber, metal and the frost on them ---------- */
const kitU={tC:{value:null},tH:{value:null},rime:{value:.35},hor:U.hor,ambF:U.amb,fogD:U.fogD,stormF:U.storm,mist:U.mist,sunCF:U.sunC,sunDF:U.sunD,flashF:U.flash,flap:{value:0},timeF:U.time};
// Folds are stored as offsets from the flat pattern and added in the blended rotation of the bones, so cloth that is half chest and half arm keeps its shape
const FOLD=`attribute vec4 da,db,dnrm;uniform vec4 fold;uniform float dsz,flap,timeF;
 // loose cloth shivering in the wind: a few travelling waves, in the cloth's own coordinates
 const vec3 K1=vec3(38.,54.,29.),K2=vec3(-61.,83.,47.);float ph1(vec3 p){return dot(p,K1)-timeF*23.;}float ph2(vec3 p){return dot(p,K2)-timeF*37.;}
 float fw(){return mix(mix(fold.x,fold.y,dnrm.w),mix(fold.z,fold.w,dnrm.w),da.w);}
 mat3 rigid(mat3 m){vec3 x=normalize(m[0]),y=normalize(m[1]-x*dot(x,m[1]));return mat3(x,y,cross(x,y));}\n`,
 SKN=`mat4 sm=(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;transformed=(bindMatrixInverse*vec4((sm*vec4(transformed,1.)).xyz+rigid(mat3(sm))*(mix(da.xyz,db.xyz,fw())*dsz+normal*flap*(sin(ph1(position))*.0028+sin(ph2(position))*.0012)),1.)).xyz;`;
function kitMat({skin=false,fold=false,two=false,rime=1}={}){
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1,side:two?THREE.DoubleSide:THREE.FrontSide,skinning:skin,envMapIntensity:1});m.fold={value:new THREE.Vector4()};m.dsz={value:0};m.rimeK={value:rime};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,kitU,{fold:m.fold,dsz:m.dsz,rimeK:m.rimeK});
    s.vertexShader='attribute vec4 col,col2,srf;varying vec4 vC,vC2,vS;varying vec3 vO;\n'+(fold?FOLD:'')+s.vertexShader
      .replace('#include <beginnormal_vertex>',fold?'float fk=fw();vec3 objectNormal=mix(normal,dnrm.xyz,fk);{vec3 g=(K1*cos(ph1(position))*.0028+K2*cos(ph2(position))*.0012)*flap;objectNormal-=g-objectNormal*dot(g,objectNormal);}objectNormal=normalize(objectNormal);':'vec3 objectNormal=normal;')
      .replace('#include <begin_vertex>','vec3 transformed=position'+';vC=col;vC2=col2;vS=srf;vO=position;');
    if(fold)s.vertexShader=s.vertexShader.replace('#include <skinnormal_vertex>','mat3 nm=rigid(mat3((skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix));objectNormal=mat3(bindMatrixInverse)*(nm*objectNormal);').replace('#include <skinning_vertex>',SKN);
    s.fragmentShader=`varying vec4 vC,vC2,vS;varying vec3 vO;uniform sampler2D tC,tH;uniform float rime,rimeK,fogD,stormF,mist;uniform vec3 hor,ambF,sunCF,sunDF,flashF;
      vec3 tri(sampler2D t,vec3 p,vec3 w,out float h){vec4 a=texture2D(t,p.zy),b=texture2D(t,p.xz),c=texture2D(t,p.xy);h=dot(vec3(a.a,b.a,c.a),w);vec3 A=a.xyz*2.-1.,B=b.xyz*2.-1.,C=c.xyz*2.-1.;vec2 x=-A.xy/max(A.z,.3)*w.x,y=-B.xy/max(B.z,.3)*w.y,z=-C.xy/max(C.z,.3)*w.z;return vec3(y.x+z.x,x.y+z.y,x.x+y.y);}
      float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float nz(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
      vec3 tilt(vec3 sp,vec3 N,vec2 d,float f){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1)*f;return normalize(abs(det)*N-sign(det)*(d.x*r1+d.y*r2));}
      `+s.fragmentShader
      .replace('#include <color_fragment>',`float pn=(vC2.a-.5)*.032,pw=max(fwidth(pn),1e-6);vec3 cb=mix(vC2.rgb,vC.rgb,smoothstep(-pw*.6,pw*.6,pn));cb=pow(cb,vec3(2.2));
        float sg=exp(-pn*pn/(.0009*.0009+pw*pw))*.0009/sqrt(.0009*.0009+pw*pw),near=1.-smoothstep(.6,3.2,length(vViewPosition));cb*=1.-.62*sg;
        float dash=smoothstep(.22,.34,abs(fract((vO.x+vO.y*1.21+vO.z*.83)*190.)-.5)),st=smoothstep(.0008+pw,.0003,abs(abs(pn)-.0031))*dash*near;cb=mix(cb,cb*1.5+.035,st*.75*max(vS.z,vS.w));diffuseColor.rgb=cb;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vS.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.y;')
      .replace('#include <normal_fragment_maps>',`{vec3 gx=dFdx(vO),gy=dFdy(vO);vec3 bn=abs(normalize(cross(gx,gy)));bn=pow(bn,vec3(5.));bn/=bn.x+bn.y+bn.z;float hc,hh,h2;
        vec3 G=tri(tC,vO*7.1,bn,hc)*vS.z*1.5+tri(tH,vO*11.,bn,hh)*vS.w*1.15+tri(tH,vO*2.3+.37,bn,h2)*vS.w*.35;
        float gp=exp(-pn*pn/(.0012*.0012));vec2 dh=vec2(dot(G,gx),dot(G,gy))*mix(.45,1.,near)+vec2(dFdx(pn),dFdy(pn))*(pn/.0012*gp*1.3+sign(pn)*0.)*near*max(vS.z,vS.w);
        float fc=gl_FrontFacing?1.:-1.;normal=tilt(-vViewPosition,normal,dh,fc);
        vec3 pq=vO+3.;float a1=nz(pq*10.),a2=nz(pq*45.),a3=nz(pq*280.),mot=a1*.6+a2*.4-.5,lint=a3-.5;diffuseColor.rgb*=max(.25,1.+((hc-.5)*.95*vS.z+(hh-.5)*1.1*vS.w)*mix(.4,1.,near)+(mot*.42+lint*.30*near)*max(vS.z,vS.w));roughnessFactor=clamp(roughnessFactor+(hh-.5)*.25*vS.w+mot*.3,.05,1.);
        // frost: a dusting where it can settle, and crystals driven into the weave
        vec3 nw=inverseTransformDirection(normal,viewMatrix);
        float a4=nz(pq*830.),px=length(fwidth(vO))*900.,g=clamp((mix(a3,a4,.55)-.5)*1.7+.5,.03,.97);g=mix(g,.5,smoothstep(.8,3.,px));
        float cov=clamp(nw.y*.42+(a1-.5)*1.1+(a2-.5)*.7+rime*.95-.19+(1.-vC.a)*.12,0.,1.);cov=cov*(.55+.45*cov)*(1.-.8*vS.y);
        float fr=pow(cov,1.25)*mix(.30+.95*smoothstep(g-.28,g+.28,cov*.95),1.,smoothstep(.8,3.,px)*.6);
        float sp=smoothstep(.88,.97,g)*smoothstep(.40,.62,a1*.5+a2*.5+rime*.15)*(1.-smoothstep(.8,2.6,px))*.22*(.3+.7*max(vS.z,vS.w));fr=max(fr,sp*(.2+rime))*min(rimeK,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.75,.79)*(.82+.36*g),clamp(fr,0.,.9));roughnessFactor=mix(roughnessFactor,.85,fr);metalnessFactor*=1.-fr;}`)
      .replace('#include <aomap_fragment>',`float oc=vC.a*vC.a*.4+vC.a*.6;float nv=clamp(dot(geometry.normal,geometry.viewDir),0.,1.);reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=clamp(pow(nv+oc,exp2(-16.*material.specularRoughness-1.))-1.+oc,0.,1.);
        reflectedLight.indirectDiffuse+=(reflectedLight.indirectDiffuse*1.4+reflectedLight.directDiffuse*.35)*pow(1.-nv,3.5)*vS.z;`)
      .replace('#include <fog_fragment>','{vec3 dv=inverseTransformDirection(-normalize(vViewPosition),viewMatrix),ac=mix(hor,ambF,clamp(.35*stormF+.55*mist,0.,1.))+(sunCF*(.50+.9*pow(max(dot(dv,sunDF),0.),6.))+flashF*.9)*mist;gl_FragColor.rgb=mix(ac,gl_FragColor.rgb,exp(-length(vViewPosition)*fogD));}');
    // at the edge of a triangle the interpolated values can overshoot, and pow() of a negative is undefined
    const cut=s.fragmentShader.indexOf(';')+1;s.fragmentShader=s.fragmentShader.slice(0,cut)+s.fragmentShader.slice(cut).replace(/\b(vC2|vC|vS)\b/g,'clamp($1,0.,1.)');
  };
  m.customProgramCacheKey=()=>'kit'+fold;return m; }
function kitDepth(m){ const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,skinning:true});d.onBeforeCompile=s=>{Object.assign(s.uniforms,{fold:m.fold,dsz:m.dsz,flap:kitU.flap,timeF:U.time});s.vertexShader=FOLD+s.vertexShader.replace('#include <skinning_vertex>',SKN);};d.customProgramCacheKey=()=>'kitd';return d; }
const LOD=[]; // everything whose shadow is drawn from the light version
function part(k,o={}){ const g=Kit.own(k),m=new THREE.Mesh(g,kitMat(o));m.castShadow=m.receiveShadow=true;LOD.push(m);return m; }
function boned(k,n,{mirror=false,...o}={}){ const g=Kit.own(k),fold=!!g.dsize,mt=kitMat({skin:true,fold,two:fold,...o}),bones=[...Array(n)].map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;return b;}),sk=new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4())),m=new THREE.SkinnedMesh(g,mt);
  m.bindMode='detached';m.matrixAutoUpdate=false;if(mirror)m.matrix.makeScale(-1,1,1);m.bind(sk,m.matrix);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;mt.dsz.value=g.dsize;if(fold)m.customDepthMaterial=kitDepth(mt);m.B=bones.map(b=>b.matrixWorld);m.foldV=mt.fold.value;LOD.push(m);World.scene.add(m);return m; }
const setLod=(m,k)=>{const g=m.geometry;if(g.index!==g.lods[k])g.setIndex(g.lods[k]);};

/* ---------- Limbs ---------- */
const WR=V3(.0165,-.006,.105),AX=V3(-.003,-.012,.1).normalize(),_h1=new THREE.Matrix4(),_h2=new THREE.Matrix4();
// a hand on a tool: the glove follows the tool, its gauntlet turns towards the elbow
class Hand{ constructor(s){this.s=s;this.t=part('tool',{rime:.7});this.t.matrixAutoUpdate=false;World.scene.add(this.t);this.g=boned('glove',2,{mirror:s<0});this.p=V3();this.q=new THREE.Quaternion();}
  wrist(){return V3(WR.x*this.s,WR.y,WR.z).applyQuaternion(this.q).add(this.p);}
  set(elbow){ this.t.matrix.compose(this.p,this.q,_one);this.g.B[0].copy(this.t.matrix);const w=this.wrist(),a=V3(AX.x*this.s,AX.y,AX.z),d=elbow.clone().sub(w).normalize(),x=a.clone().applyQuaternion(this.q);_kq.setFromUnitVectors(x,d).multiply(this.q);
    this.g.B[1].compose(w,_kq,_one).multiply(_h1.makeTranslation(-WR.x*this.s,-WR.y,-WR.z)); }
  show(v){this.t.visible=this.g.visible=v;} }
const _one=V3(1,1,1),_g=V3(),_t2=V3(),_u2=V3();
// set a pick at `tip` and lean the shaft off the ice until the knuckles, the shaft and the spike all clear it
const CLR=[[.27,.022],[.055,.056],[-.03,.054],[-.105,.014]];
function hang(tip,n,sx,q,lean=.07){ const f=_g.copy(n).negate().clone();for(let k=0;k<9;k++){_u2.set(sx,.46,0).addScaledVector(n,-lean);toolQ(_u2,f,q);_t2.copy(TIP).applyQuaternion(q);let need=0;_u2.set(0,1,0).applyQuaternion(q);
    for(const[y,c]of CLR){_g.copy(tip).sub(_t2).addScaledVector(_u2,y);const d=(_g.z-Wall.mz(_g.x,_g.y))*n.z;need=Math.max(need,(c-d)*.452/(.452-y));}if(need<.002)break;lean=Math.min(lean+need,1.1);}return lean; }
// how far a free tool must come off the ice for the fist, shaft, spike and pick to miss it
const TPS=[[0,.27,0,.022],[0,.055,0,.062],[0,-.03,0,.062],[0,-.105,0,.016]];
function clear(H,n,k){ let need=0;for(const[x,y,z,c]of TPS){_g.set(x,y,z).applyQuaternion(H.q).add(H.p);need=Math.max(need,c-(_g.z-Wall.mz(_g.x,_g.y))*n.z);}
  _g.copy(H.wrist());need=Math.max(need,.055-(_g.z-Wall.mz(_g.x,_g.y))*n.z);_g.copy(TIP).applyQuaternion(H.q).add(H.p);return Math.max(need,(.02-(_g.z-Wall.mz(_g.x,_g.y))*n.z)*k); }
function limbBones(k,a,e,w,h,A,B){ basis(a,e,h,A).multiply(Kit.inv[k][0]);basis(e,w,h,B).multiply(Kit.inv[k][1]); }
const SH=s=>V3(s*.178,.285,0),HP=s=>V3(s*.095,-.235,0),NECK=V3(0,.432,-.004),_m1=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_e=new THREE.Euler();
const turn=(x,y,z,q)=>q.setFromEuler(_e.set(x,y,z,'YXZ'));
// shoulder to wrist: the shoulder gives a little before the arm runs out of length
function arm(i,a,wrist,q,pole,l=.97){ const d=wrist.clone().sub(a),n=d.length(),mx=(Kit.L1+Kit.L2)*l;d.normalize();const give=.035*sstep(.36,.54,n);a=a.clone().addScaledVector(d,Math.max(give,n-mx));return Object.assign(reach(a,wrist,Kit.L1,Kit.L2,pole.applyQuaternion(q)),{a}); }

/* ---------- Dahl ---------- */
class Partner{
  constructor(){ this.y=6;this.vy=0;this.ox=0;this.last=[0,0];this.torso=new THREE.Object3D();this.torso.rotation.order='YXZ';this.pel=new THREE.Quaternion();this.look=new THREE.Quaternion();this.C=new THREE.Matrix4();
    this.suit=boned('suit',10);this.head=boned('head',2);this.pack=part('pack',{rime:1.15});this.pack.matrixAutoUpdate=false;World.scene.add(this.pack);this.hands=[-1,1].map(s=>new Hand(s));this.boots=[-1,1].map(s=>boned('boot',2,{mirror:s<0}));this.open=boned('open',2,{mirror:true});this.feet=[0,1].map(()=>({p:V3(),q:new THREE.Quaternion()}));
    const self=this;this.g={v:true,get visible(){return this.v;},set visible(v){this.v=v;self.all().forEach(m=>m.visible=v);self.open.visible=false;}}; }
  all(){return[this.suit,this.head,this.pack,...this.boots,...this.hands.flatMap(h=>[h.t,h.g])];}
  pt(y,off,out){const x=Wall.safe(clamp(y,0,1e9))+this.ox+off;return V3(x,y,Wall.mz(x,y)+out);}
  tick(dt,goal,sp,top=0){ this.ox=top?-1.35*sstep(top-7.5,top-3,this.y):0; // near the top he moves over to leave the way clear
    const d=goal-this.y;this.vy=lerp(this.vy,clamp(d*1.2,0,sp),1-Math.exp(-dt*5));
    const f=((this.y/.36)%1+1)%1;this.y+=this.vy*dt*(.45+1.1*Math.pow(Math.sin(f*Math.PI),2));this.draw(); } // weight comes on, then the pull
  draw(dy=0){ const y=this.y+dy,S=.36,u=y/S,n=Wall.normal(Wall.safe(y)+this.ox,y,V3()),b=this.pt(y,0,0),tm=U.time.value;b.z=Wall.base(b.x,b.y);const sw=Math.sin(u*Math.PI),cw=Math.cos(u*Math.PI);b.x+=sw*.035;b.addScaledVector(n,.565+.02*Math.abs(cw));
    const yaw=Math.atan2(n.x,n.z);this.torso.position.copy(b);this.torso.rotation.set(-.05+Math.atan2(n.y,n.z)*-.8+Math.sin(tm*1.7)*.008,yaw+sw*.13,sw*.075);
    turn(.05,-sw*.16,-sw*.15,this.pel);turn(.40+Math.sin(tm*.7)*.10+Math.sin(tm*.31)*.06,Math.sin(tm*.4)*.32-sw*.16,Math.sin(tm*.53)*.05,this.look);
    const fwd=n.clone().negate(),up=V3(0,.46,0).addScaledVector(n,-.06);
    for(let i=0;i<2;i++){ const s=i?1:-1,H=this.hands[i];
      const at=(off,c)=>{const a=(u+off)/2,k=Math.floor(a),q=clamp((a-k)/.34,0,1);return{y:2*S*(k-1+sstep(.05,.85,q))-off*S+c,q,k};};
      // pull the pick, cock it back over the shoulder, strike
// the swing turns about the fist: it comes away from the ice, the head goes back over the shoulder, then the pick comes round
      const h=at(i,1.20),cock=sstep(.1,.55,h.q)*sstep(1,.72,h.q),out=sstep(0,.28,h.q)*sstep(1,.70,h.q),tip=this.pt(h.y,s*(.19+.05*out),0).addScaledVector(n,-.065);tip.y-=.07;
      hang(tip,n,0,H.q);H.p.copy(tip).sub(TIP.clone().applyQuaternion(H.q));
      if(h.q<1){H.q.multiply(_q1.setFromAxisAngle(_ax.set(1,0,0),cock*.95+out*.10));H.q.multiply(_q1.setFromAxisAngle(_ax.set(0,1,0),s*out*.10));H.p.addScaledVector(n,out*.13);H.p.y-=cock*.05;H.p.addScaledVector(n,clear(H,n,out));}
      if(h.k!==this.last[i]){this.last[i]=h.k;}
      if(h.q>=.97&&this.hit!==h.k*2+i&&dy===0){this.hit=h.k*2+i;const m=this.pt(2*S*h.k-i*S+1.20,s*.19,0);if(this.vy>.1){World.decal(m,.3);World.chips(m,7,.6);if(this.onhit)this.onhit();}}
      const f=at(1-i,-.33),lift=Math.sin(Math.min(1,f.q)*Math.PI),F=this.feet[i];F.p.copy(this.pt(f.y,s*.185,0)).addScaledVector(n,.215+lift*.12);F.p.z+=Math.max(0,.10-(F.p.z-Wall.mz(F.p.x,F.p.y)));turn(.10-lift*.42,yaw-s*(.10+.05*lift),0,F.q);
    }
    this.pose(); }
  // knees point at the wall, and swing out sideways only as far as they need to stay off it
  leg(s,a,f,tq){ const go=t=>reach(a,f,Kit.T1,Kit.T2,V3(s*(.72+.35*t),.18,-.62+1.5*t).applyQuaternion(tq)),off=l=>l.e.z-Wall.mz(l.e.x,l.e.y)-.085;let l=go(0);if(off(l)>=0)return l;let lo=0,hi=1;for(let k=0;k<6;k++){const m=(lo+hi)/2;if(off(go(m))<0)lo=m;else hi=m;}return go(hi); }
  pose(){ const T=this.torso;T.updateMatrix();const C=this.C.copy(T.matrix),S=this.suit,tq=T.quaternion,J=this.J||(this.J={e:[],k:[],a:[]});
    S.B[1].copy(C);S.B[0].copy(C).multiply(_m1.compose(Kit.PEL,this.pel,_one)).multiply(_m2.makeTranslation(-Kit.PEL.x,-Kit.PEL.y,-Kit.PEL.z));
    for(let i=0;i<2;i++){ const s=i?1:-1,H=this.hands[i],r=arm(i,SH(s).applyMatrix4(C),H.wrist(),tq,this.poles&&this.poles[i]?this.poles[i].clone():V3(s*.75,-.62,.35));
      limbBones('arm'+i,r.a,r.e,r.w,r.h,S.B[2+2*i],S.B[3+2*i]);J.e[i]=r.e;H.set(r.e);S.foldV.setComponent(i,Kit.fold('arm'+i,r.a,r.e,r.w,C));
      const F=this.feet[i],a=HP(s).applyMatrix4(S.B[0]),l=this.knees?reach(a,F.p,Kit.T1,Kit.T2,V3(s*.22,.05,-.95).applyQuaternion(tq)):this.leg(s,a,F.p,tq);limbBones('leg'+i,a,l.e,l.w,l.h,S.B[6+2*i],S.B[7+2*i]);J.k[i]=l.e;J.a[i]=l.w;S.foldV.setComponent(2+i,Kit.fold('leg'+i,a,l.e,l.w,C));
      const B=this.boots[i].B;B[0].compose(l.w,F.q,_one);_q2.setFromUnitVectors(V3(0,1,0).applyQuaternion(F.q),l.e.clone().sub(l.w).normalize()).multiply(F.q);B[1].compose(l.w,_q2,_one); }
    this.pack.matrix.copy(C);const h=this.head.B;h[0].copy(C).multiply(_m1.makeTranslation(NECK.x,NECK.y,NECK.z));h[1].copy(h[0]).multiply(_m2.makeRotationFromQuaternion(this.look));
    const d=World.cam.position.distanceTo(T.position),k=World.small||World.light?(d<6?1:2):(d<3.4?0:d<9?1:2);this.all().forEach(m=>m.lod=k); }
  stand(p,yaw){ // upright on the ledge, tools hanging, getting their breath back
    const br=Math.sin(U.time.value*1.9),r=V3(1,0,0).applyAxisAngle(Y,yaw),f=V3(0,0,-1).applyAxisAngle(Y,yaw);
    this.torso.position.copy(p).addScaledVector(f,-.02).add(V3(0,1.195+br*.005,0));this.torso.rotation.set(-.07+br*.012,yaw+.05,.025);turn(.06,-.08,-.05,this.pel);turn(-.02+br*.015,Math.sin(U.time.value*.5)*.3,0,this.look);
    this.poles=[-1,1].map(s=>V3(s*.45,-.1,.9));
    for(let i=0;i<2;i++){const s=i?1:-1,H=this.hands[i],w=p.clone().addScaledVector(r,s*(.275+.01*br)).addScaledVector(f,.13-.05*i).add(V3(0,.955+br*.006,0));
      toolQ(f.clone().addScaledVector(Y,-.42).addScaledVector(r,-s*.18),V3(0,-1,0).addScaledVector(f,-.42),H.q);H.p.set(0,0,0);{const o=H.wrist();H.p.copy(w).sub(o);}
      const F=this.feet[i];F.p.copy(p).addScaledVector(r,s*(.125+.02*i)).addScaledVector(f,-.02+s*.07).add(V3(0,.150,0));turn(0,yaw-s*.22,0,F.q);}
    this.knees=true;this.pose();this.poles=null;this.knees=false; }
  reachDown(p){ // hanging off one tool, leaning out and down, open hand held out
    this.hit=-1;const T=this.torso,n=Wall.normal(p.x,p.y+.4,V3()),br=Math.sin(U.time.value*2.1)*.008,on=(x,y,d)=>V3(x,y,Wall.mz(x,y)).addScaledVector(n,d);
    T.position.copy(p).add(V3(.30,.335+br,-.02));T.rotation.set(-.10,Math.atan2(n.x,n.z)+.30,.34);turn(.08,-.18,-.22,this.pel);turn(-.50+br,.42,.10,this.look);
    const R=this.hands[1],tip=on(T.position.x+.10,T.position.y+1.03,-.065);tip.y-=.07;hang(tip,n,-.05,R.q);R.p.copy(tip).sub(TIP.clone().applyQuaternion(R.q));
    const L=this.hands[0];toolQ(V3(.62,-.10,-.78),V3(-.10,-1,.16),L.q);L.p.copy(p);
    const yaw=Math.atan2(n.x,n.z);[[.02,-1.00,.30],[.30,-.66,-.22]].forEach(([x,y,a],i)=>{const F=this.feet[i];F.p.copy(on(T.position.x+x,T.position.y+y,.215));turn(.06,yaw+a,0,F.q);});
    this.poles=[V3(-.8,-.2,.5),V3(.75,-.62,.35)];this.pose();this.poles=null;
    this.open.B[0].copy(L.g.B[0]);this.open.B[1].copy(L.g.B[1]);this.open.lod=L.g.lod;this.open.visible=true;L.t.visible=L.g.visible=false; }
}
const _ax=V3();

/* ---------- Your own arms ---------- */
class Own{ constructor(s){this.s=s;this.H=new Hand(s);this.sl=boned('sleeve',2,{mirror:s<0});}
  // the shoulder follows a long reach only as far as it can stay below the picture; the upper sleeve gives for the rest
  set(sh,c){ this.H.t.lod=this.H.g.lod=this.sl.lod=World.small||World.light?1:0; // lighter meshes for phones and slow machines
    const s=this.s,w=this.H.wrist(),d=w.clone().sub(sh),n=d.length(),R=(Kit.L1+Kit.L2)*.985,ty=Math.tan(c.fov*Math.PI/360),a=sh.clone(),t=V3();d.divideScalar(n);let g=0;
    if(n>R){for(let k=1;k<=16;k++){const q=(n-R)*k/16;t.copy(sh).addScaledVector(d,q).applyMatrix4(c.matrixWorldInverse);if(t.y+.13>-ty*Math.max(-t.z,.02)*1.04)break;g=q;}a.addScaledVector(d,g);}
    else if(n<.30)a.addScaledVector(d,n-.30);
    const st=Math.max(1,((n-g)/.985-Kit.L2)/Kit.L1),k=s>0?'arm1':'arm0',r=reach(a,w,Kit.L1*st,Kit.L2,V3(s*.62,-.72,.30).applyQuaternion(c.quaternion));
    basis(a,r.e,r.h,this.sl.B[0]).multiply(_m1.makeScale(st,1,1)).multiply(Kit.inv[k][0]);basis(r.e,r.w,r.h,this.sl.B[1]).multiply(Kit.inv[k][1]);this.st=st;this.sl.foldV.setComponent(1,Kit.fold(k,a,r.e,r.w,c.matrixWorld));this.H.set(r.e); }
  show(v){this.H.show(v);this.sl.visible=v;} }

/* ---------- Rope: one continuous tube with a braided sheath ---------- */
function braid(){ const W=64,H=128,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;},a=mk(),b=mk(),x=a.getContext('2d'),y=b.getContext('2d'),d=x.createImageData(W,H),e=y.createImageData(W,H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W*8,v=j/H*16,p=u+v,q=u-v,over=((Math.floor(p/2)+Math.floor(q/2))&1)===0,t=over?p:q,w=over?q:p,s=Math.sin((t/2%1+1)%1*Math.PI),k=Math.floor(t/2)&7,f=.5+.5*Math.sin(w*14+t*2),h=clamp(Math.pow(s,.6)*.85+f*.15,0,1),c=over&&(k===1||k===5)?[34,38,46]:!over&&k===2?[222,214,196]:[205,66,26],m=(.45+.55*h)*(.9+.1*f),o=(j*W+i)*4;for(let z=0;z<3;z++){d.data[o+z]=c[z]*m;e.data[o+z]=h*255;}d.data[o+3]=e.data[o+3]=255;}
  x.putImageData(d,0,0);y.putImageData(e,0,0);const T=(c,s)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(s)t.encoding=THREE.sRGBEncoding;return t;};return[T(a,1),T(b)]; }
class Rope{ constructor(){ this.n=26;this.k=4;const m=this.n*this.k+1,sd=9,g=this.geo=new THREE.BufferGeometry(),I=[];this.R=m;this.sd=sd;this.P=new Float32Array(m*sd*3);this.N=new Float32Array(m*sd*3);this.UV=new Float32Array(m*sd*2);
    for(let i=0;i<m-1;i++)for(let j=0;j<sd-1;j++){const a=i*sd+j,b=a+sd;I.push(a,a+1,b,b,a+1,b+1);}g.setIndex(I);for(const[k,a,c]of[['position',this.P,3],['normal',this.N,3],['uv',this.UV,2]])g.setAttribute(k,new THREE.BufferAttribute(a,c));
    Rope.tx=Rope.tx||braid();this.mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:Rope.tx[0],bumpMap:Rope.tx[1],bumpScale:.0016,roughness:.82}));this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;World.scene.add(this.mesh); }
  set(a,b,sag){const T=U.time.value,bow=clamp(Weather.wx*.021,-.3,.3),P=[];for(let i=0;i<=this.n;i++){const t=i/this.n,q=a.clone().lerp(b,t),k=Math.sin(t*Math.PI);q.y-=k*sag;q.x+=k*(Math.sin(T*1.3)*.02+bow*(.8+.2*Math.sin(T*2.3+t*5))+Math.abs(bow)*.10*Math.sin(T*9+t*21));q.f=Wall.mz(q.x,q.y)+.03;q.z=Math.max(q.z-k*.25,q.f);P.push(q);}
    for(let r=0;r<6;r++)for(let i=1;i<this.n;i++)P[i].z=Math.max((P[i-1].z+P[i+1].z)/2,P[i].f); // taut over the bulges
    const c=(k)=>P[clamp(k,0,this.n)],p=_ka,t=_kb,x=_kc,y=_ax,q=V3();let L=0;const prev=V3();
    for(let i=0;i<this.R;i++){const g=Math.min(i/this.k,this.n-1e-4),k=Math.floor(g),f=g-k,f2=f*f,f3=f2*f,A=c(k-1),B=c(k),C=c(k+1),D=c(k+2);
      for(const o of['x','y','z']){p[o]=.5*(2*B[o]+(C[o]-A[o])*f+(2*A[o]-5*B[o]+4*C[o]-D[o])*f2+(3*B[o]-A[o]-3*C[o]+D[o])*f3);t[o]=(C[o]-A[o])+2*(2*A[o]-5*B[o]+4*C[o]-D[o])*f+3*(3*B[o]-A[o]-3*C[o]+D[o])*f2;}
      if(i)L+=p.distanceTo(prev);prev.copy(p);t.normalize();x.crossVectors(t,q.set(0,0,1)).normalize();y.crossVectors(x,t);for(let j=0;j<this.sd;j++){const an=j/(this.sd-1)*6.28318,cs=Math.cos(an),sn=Math.sin(an),o=(i*this.sd+j)*3;for(const[z,e]of[['x',0],['y',1],['z',2]]){const nn=x[z]*cs+y[z]*sn;this.N[o+e]=nn;this.P[o+e]=p[z]+nn*.0049;}const u=(i*this.sd+j)*2;this.UV[u]=j/(this.sd-1);this.UV[u+1]=L/.034;}}
    for(const k in this.geo.attributes)this.geo.attributes[k].needsUpdate=true; }
  show(v){this.mesh.visible=v;} }

/* ---------- Clear ice: icicles, chips and falling blocks ---------- */
const clearIce=flat=>new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true,shaderTextureLOD:true},defines:flat?{FLAT:1}:{},
 vertexShader:`varying vec3 vP,vN,vL;varying vec2 vE;varying float vR;void main(){vE=uv;mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
   m=m*instanceMatrix;
  #endif
  vec4 w=m*vec4(position,1.);vP=w.xyz;vL=position;vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));vR=sqrt(max(s.x,1e-12));vN=mat3(m)*(normal/max(s,vec3(1e-12)));gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`#include <packing>
 `+HEAD+`uniform sampler2D shMap,tI,tD;uniform mat4 shMat;uniform float shOn;varying vec3 vP,vN,vL;varying vec2 vE;varying float vR;
 float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
 void main(){vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;
  #ifdef FLAT
   vec3 N=normalize(vN);vec2 q=vL.xy*.7+vL.z*.43;
  #else
   vec3 N=normalize(vN);vec2 q=vec2(vP.x*2.1+vP.z*1.3,vP.y*.9);
  #endif
  vec4 a=texture2D(tI,q*1.7),b=texture2D(tD,q*1.1+.3);N=normalize(N+vec3((a.gb-.5)*.34,0.)*(1.-smoothstep(3.,9.,dist)));
  float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);
  vec3 T=refract(-V,N,.763),R=reflect(-V,N);float sh=1.;if(shOn>.5){vec3 s=(shMat*vec4(vP+N*.02,1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)<.49&&s.z<1.)sh=step(s.z-.0025,unpackRGBAToDepth(texture2D(shMap,s.xy)));}sh=mix(sh,1.,.12);
  // clear blue ice with milky clouds and white fracture planes inside; every broken face is a little more or less frosted
  float open=smoothstep(-.25,.35,T.z);vec3 back=mix(wallC*vec3(.74,.97,1.06),skyAt(T,2.2).rgb,open),lit=irr(-N)*.5+irr(N)*.42+sunC*sh*(.15+.6*pow(max(dot(-V,sunD),0.),3.)+.26*max(dot(N,sunD),0.));
  float path=min(vR*1.7*(.35+nv),.42),fr=.0;
  #ifdef FLAT
   fr=pow(fract(vE.y*7.31+.17),2.)*.8;fr=max(fr,smoothstep(.25,.75,vE.x*.8+(b.r-.5)*1.3+(a.r-.5)*.5)*.85);fr=mix(fr,.35+.65*fr,1.-smoothstep(.02,.07,vR));
  #endif
  float cloud=smoothstep(.46,.80,a.r*.5+b.r*.55),crack=smoothstep(.60,.86,texture2D(tD,q*2.3+N.xy*.15).r)*smoothstep(.3,.7,a.r);
  vec3 absb=exp(-path*vec3(6.2,1.75,.95)),body=lit*mix(vec3(.90,.97,1.),vec3(.40,.80,.93),smoothstep(.0,.30,path))*1.12;
  vec3 o=mix(back*absb*1.05,body,clamp(.16+.46*cloud+.55*crack+.42*fr,0.,.94));o=mix(o,lit*vec3(.93,.985,1.02)*mix(1.35,1.,smoothstep(.02,.07,vR)),clamp(fr*.45+crack*.35,0.,.8));
  float occ=smoothstep(-.6,.2,R.z);o=mix(o,mix(wallC*.8,skyAt(R,1.6).rgb,occ),F);
  vec3 H=normalize(sunD+V);o+=sunC*3.14159*min(ggx(max(dot(N,H),0.),mix(.11,.34,fr))*.02/max(nv,.12),9.)*max(dot(N,sunD),0.)*sh;
  float lp=lamp*smoothstep(.62,.97,dot(-V,camF))/(.9+dist*dist*.22);o+=lp*vec3(1.,.95,.86)*(.20*cloud+.12*fr+.05+ggx(nv,.2)*.004);
  if(spot.w>0.){float l=length(vP.xy-spot.xy);o+=(1.-smoothstep(spot.w*.55,spot.w*1.08,l))*vec3(.95,1.,.97)*(.2+.3*cloud)/ex;}
  o=mix(airC(-V),o,exp(-dist*fogD));gl_FragColor=vec4(o,1.);}`});
// a broken block: a solid cut by random planes, so it has the flat faces and hard edges ice breaks into. uv.x rises to 1 at the edges
function chunkG(seed,cuts=13){ const P=[],U=[],N=[],pl=[],sc=V3(1,1.2,.9);for(let i=0;i<cuts;i++){const z=1-2*(i+.5)/cuts+(hash(i,seed,1)-.5)*.3,a=i*2.39996+hash(i,seed,2)*1.1,r=Math.sqrt(Math.max(0,1-z*z));pl.push([V3(r*Math.cos(a),z,r*Math.sin(a)).normalize(),.60+.34*hash(i,seed,3)]);}
  pl.forEach(([n,d],i)=>{const u=V3(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize(),w=n.clone().cross(u);let f=[[-3,-3],[3,-3],[3,3],[-3,3]].map(([a,b])=>n.clone().multiplyScalar(d).addScaledVector(u,a).addScaledVector(w,b));
    pl.forEach(([m,e],j)=>{if(i===j)return;const o=[];for(let k=0;k<f.length;k++){const a=f[k],b=f[(k+1)%f.length],p=m.dot(a)-e,q=m.dot(b)-e;if(p<=0)o.push(a);if(p<0!==q<0&&p!==q)o.push(a.clone().lerp(b,p/(p-q)));}f=o;});if(f.length<3)return;
    f=f.map(v=>v.multiply(sc));const c=f.reduce((a,v)=>a.add(v),V3()).multiplyScalar(1/f.length),g=f.map(v=>{const L=v.distanceTo(c);return c.clone().lerp(v,Math.max(.15,1-.13/L));}),nn=n.clone().divide(sc).normalize(),add=(v,e)=>{P.push(v.x,v.y,v.z);N.push(nn.x,nn.y,nn.z);U.push(e,i/cuts);};
    for(let k=0;k<f.length;k++){const l=(k+1)%f.length;add(c,0);add(g[k],0);add(g[l],0);add(g[k],0);add(f[k],1);add(f[l],1);add(g[k],0);add(f[l],1);add(g[l],0);}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g; }
