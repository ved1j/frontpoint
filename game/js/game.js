'use strict';
{
const $=i=>document.getElementById(i), rnd=(a,b)=>a+Math.random()*(b-a);
/* ---------- Saved progress ---------- */
const KEY='frontpoint1';
let save={med:LEVELS.map(()=>[0,0,0]),best:LEVELS.map(()=>0),gear:{},solo:0,grip:'hold',hud:'full',vol:80,shake:!matchMedia('(prefers-reduced-motion:reduce)').matches};
try{save=Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
if(save.wx)for(const k in Weather.on)Weather.on[k]=!!save.wx[k];if(save.wx)Weather.story=save.wx.story!==false;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}};
const gear=i=>save.gear[i]||0, earned=()=>save.med.flat().reduce((a,b)=>a+b,0), spent=()=>GEAR.reduce((a,g)=>a+[0,1,3][gear(g.id)],0);

/* ---------- State ---------- */
const S={mode:'load',L:null,li:0,t:0,mt:0};
const B={x:0,y:0,vx:0,vy:0,air:false,leapT:0};
const hands=[0,1].map(i=>({i,s:i?1:-1,st:'idle',t:0,cool:0,held:false,latch:false,want:false,p:V3(),tgt:V3(),life:1e9,max:1,brit:false,cur:null}));
let cur={x:0,y:.27},look={x:0,y:.27},touch=false,pad=false;
let breathT=2,sway=0,grip=100,sinceBite=9,flow=0,shake=0,kick=0,roll=0,anchor={y:0,x:0},anchors=[],falls=3,screws=2,screwT=0,fellN=0,maxY=0,tut=0,tutN=0,alertV=0,slow=1,eyeZ=0,yawB=0;
let ice=[],iceT=0,wind={x:0,y:0,g:0,dir:1,st:0,t:9},jet=null,jetsLeft=[],lines=[],lamp=null,cache=null,storm=-30,fin=0,finY=0,screwsM=[],top=null,caught=false,hideT=0,tense=0,quake=0;
const reach=()=>1.22*(1+.07*gear('shaft')), gmax=()=>100*(1+.2*gear('gloves'));
let rig,pal,rope,line2,lampM,jetM,cacheM;
const tapping=()=>touch||save.grip==='latch';
const inN=()=>(hands[0].st==='in')+(hands[1].st==='in');

/* ---------- Screens ---------- */
const SCR=['title','map','options','pause','result','weather'];
function show(id){SCR.forEach(s=>$(s).hidden=s!==id);const hud=S.mode==='play'&&!id;$('hud').hidden=!hud;$('pz').hidden=!hud;$('tb').hidden=!(hud&&touch);$('c').style.cursor=hud?'none':'default';
  const f=id&&$(id).querySelector('.go');if(f&&!touch)f.focus({preventScroll:true});}
let sel=0,optBack='title',wxBack='title',peek=false;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const open=i=>i===0||save.med[i-1][0];
function drawMap(){
  const P=[[250,408],[322,345],[272,285],[348,228],[300,165],[331,103]];
  $('face').innerHTML=`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f86b4"/><stop offset="1" stop-color="#f1c5a6"/></linearGradient><linearGradient id="ic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef9fd"/><stop offset="1" stop-color="#7fbcd6"/></linearGradient><clipPath id="mc"><path id="mp" d="M0 470C60 420 92 398 130 330 158 280 196 262 222 196 246 142 290 74 330 58 352 92 380 118 398 172 420 236 470 262 500 330 528 392 566 420 600 440V470Z"/></clipPath></defs>
  <rect width="600" height="470" fill="url(#sk)"/><path d="M0 330C70 250 110 300 170 220 240 300 330 250 420 285 480 205 530 250 600 190V470H0Z" fill="#8fb4cb"/>
  <use href="#mp" fill="url(#ic)"/><g clip-path="url(#mc)"><path d="M330 58C338 130 372 170 366 240 402 300 392 380 440 470H640V0Z" fill="#3c7c9d"/><path d="M218 300 260 262 240 330 204 352ZM300 392 352 372 330 432 282 440ZM380 262 402 232 420 290 396 300ZM246 212 276 190 262 232Z" fill="#2b3f4b"/><path d="M0 470C100 420 210 452 300 440 400 420 500 460 600 430V470Z" fill="#f6fbfd"/></g>
  <path d="M322 58V40H342V56M332 40V22M332 24l9 4-9 4" fill="none" stroke="#0b2a3b" stroke-width="4"/>
  <polyline points="${P.map(p=>p.join()).join(' ')} 331,60" fill="none" stroke="#ff4a26" stroke-width="4" stroke-linejoin="round"/>
  ${P.map((p,i)=>`<g class="n ${open(i)?'':'lock'}" data-i="${i}" tabindex="${open(i)?0:-1}" role="button" aria-label="${LEVELS[i].name}"><circle cx="${p[0]}" cy="${p[1]}" r="${i===sel?20:16}" fill="${i===sel?'#ff4a26':save.med[i][0]?'#fff':'#cfe9f4'}" stroke="#0b2a3b" stroke-width="3"/><text x="${p[0]}" y="${p[1]+7}" text-anchor="middle">${i+1}</text></g>`).join('')}`;
  $('face').querySelectorAll('g.n').forEach(g=>{const f=()=>{const i=+g.dataset.i;if(open(i)){sel=i;Snd.click();drawMap();}};g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter')f();};});
  const L=LEVELS[sel],m=save.med[sel];
  $('info').innerHTML=`<h3>${L.name}</h3><p>${L.brief}</p><div class="stats"><div><b>${L.h} m</b>height</div><div><b>${L.screws+gear('rack')}</b>ice screws</div><div><b>${save.best[sel]?fmt(save.best[sel]):'none'}</b>best time</div></div><ul class="med"><li class="${m[0]?'on':''}">Reach the top in under ${fmt(L.par)}</li><li class="${m[1]?'on':''}">Never hang on the rope</li><li class="${m[2]?'on':''}">Find the survey tin</li></ul><button class="go" id="iGo">Climb</button>`
    .replace('Reach the top in under '+fmt(L.par),'Reach the top');
  $('info').querySelectorAll('.med li')[1].textContent='Beat '+fmt(L.par)+' without falling on the rope';
  $('iGo').onclick=()=>start(sel);
  const pts=earned()-spent();
  $('gear').innerHTML=`<h3>Gear, ${pts} medal${pts===1?'':'s'} to spend</h3>`+GEAR.map(g=>{const l=gear(g.id),c=[1,2][l];return`<div><span>${g.name}, level ${l} of 2<small>${g.txt}</small></span><button data-g="${g.id}" ${l>1||c>pts?'disabled':''}>${l>1?'Full':'Buy for '+c}</button></div>`;}).join('');
  $('gear').querySelectorAll('button').forEach(b=>b.onclick=()=>{save.gear[b.dataset.g]=gear(b.dataset.g)+1;store();Snd.screw();drawMap();});
}
function goMap(){menu(()=>{drawMap();show('map');$('map').scrollTop=0;});}
function sky(L,then){const need=Weather.needs(L);if(need.every(n=>Bake.cache.has(n)))return then();busy=true;$('load').textContent='Painting the sky…';$('load').hidden=false;World.prep(need,()=>{busy=false;$('load').hidden=true;then();});}
function menu(then=()=>show('title')){ if(busy)return;const L=LEVELS[0];Weather.drop();sky(L,()=>{S.mode='menu';S.L=L;Wall.use(L);World.clear();World.gustN=0;Weather.use(L);clearHaz();pal.y=24;pal.g.visible=true;rig.show(false);World.stream(20,true);then();}); }

/* ---------- Starting a climb ---------- */
function clearHaz(){ice.forEach(c=>World.scene.remove(c.m));ice=[];screwsM.forEach(m=>{World.scene.remove(m);m.userData.drop();});screwsM=[];jet=null;jetM.visible=false;lampM.visible=false;U.spot.value.w=0;cacheM.visible=false;line2.show(false);rope.show(false);}
function soloLevel(){const seed=1+Math.floor(Math.random()*9000),b=[];let y=26;for(let i=0;i<120;i++){b.push([y,rnd(1.6,2.1),rnd(-.13,.13)]);y+=rnd(15,26);}
  return{name:'Free solo',h:1e9,theme:['gold','dusk','dawn'][seed%3],seed,rock:.5,brittle:.5,bands:b,ice:9,gust:17,screws:0,solo:true,wx:['wind'],lines:[[1,'','No rope, no partner. The storm is climbing behind you. Go.']]};}
function start(i){
  Snd.init();Snd.setVol(save.vol/100);
  if(busy)return;const L=i==='solo'?soloLevel():LEVELS[i];Weather.drop();sky(L,()=>begin(i,L));
}
let busy=false;
function begin(i,L=i==='solo'?soloLevel():LEVELS[i]){
  S.L=L;S.li=i;S.t=0;Wall.use(L);World.clear();clearHaz();Weather.use(L);World.gustN=0;
  B.x=Wall.route(1);B.y=1;B.vx=B.vy=0;B.air=false;grip=gmax();sinceBite=9;flow=0;shake=0;falls=L.solo?0:3+gear('rope');screws=L.solo?0:L.screws+gear('rack');fellN=0;maxY=1;alertV=0;slow=1;fin=0;caught=false;top=null;storm=-30;tut=i===0?0:99;tutN=0;quake=0;screwT=0;
  anchor={x:B.x,y:1};anchors=[];iceT=L.ice?L.ice*1.2:1e9;wind={x:0,y:0,g:0,dir:1,st:0,t:(Weather.gust()||3)*1.3};jetsLeft=(L.jets||[]).slice();lines=L.lines.slice();
  pal.y=6.5;pal.g.visible=!L.solo;rig.show(true);rope.show(!L.solo);
  if(L.cache){const c=L.cache,x=Wall.route(c.y)+c.dx,z=Wall.surf(x,c.y);cacheM.position.set(x,c.y,z+.1);cacheM.visible=true;cache={x,y:c.y,got:false};}else cache=null;
  if(L.light){lampM.visible=true;lamp={t:0};}
  setPicks();cur={x:0,y:.27};look={x:0,y:.27};eyeZ=Wall.base(B.x,B.y);yawB=0;S.mode='play';$('sub').innerHTML='';subT=0;q.length=0;hint('',0);$('warn').textContent='';$('fall').hidden=true;$('eye').hidden=!L.light;$('alt').hidden=!!L.solo&&false;
  World.stream(B.y,true);show(null);camera(1);
}
function setPicks(){hands.forEach(h=>{h.st='in';h.latch=true;h.held=false;h.want=false;h.cool=0;h.life=1e9;h.brit=false;const x=B.x+h.s*.24,y=B.y+.78+(h.i?.12:0);h.p.set(x,y,Wall.mz(x,y));});B.air=false;B.vx=B.vy=0;}

/* ---------- Talking ---------- */
let subT=0;const q=[];
function say(who,txt){q.push([who,txt]);}
function talk(dt){subT-=dt;if(subT<0&&q.length){const[w,t]=q.shift(),e=$('sub');e.textContent='';if(w){const b=document.createElement('b');b.textContent=w;e.append(b);}e.append(t);subT=1.8+t.length*.048;Snd.radio();}else if(subT<-.2&&subT>-9){$('sub').textContent='';subT=-9;}}
let toastT=0;function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,1600);}
let warnT=0;function warn(t,hot,d=1.4){const e=$('warn');e.textContent=t;e.className=hot?'hot':'';warnT=d;}

/* ---------- Picks ---------- */
const rc=new THREE.Raycaster(),v2=new THREE.Vector2(),_t=V3(),_o={r:0,b:0};
function aimAt(h){
  const c=h.cur&&touch?h.cur:cur;v2.set(c.x,c.y);rc.setFromCamera(v2,World.cam);const o=rc.ray.origin,d=rc.ray.direction;let t=.3,hit=null;
  for(;t<7;t+=.12){_t.copy(o).addScaledVector(d,t);if(_t.z<Wall.base(_t.x,_t.y)){hit=1;break;}}
  let x=_t.x,y=_t.y; if(!hit){x=B.x+d.x*3;y=B.y+2+d.y*2;}
  if(!(h.cur&&touch))x+=h.s*.17;
  let dx=x-B.x,dy=y-(B.y+.12);dx=h.s>0?Math.max(dx,-.32):Math.min(dx,.32);const l=Math.hypot(dx,dy),R=reach();if(l>R){dx*=R/l;dy*=R/l;}
  x=B.x+dx;y=B.y+.12+dy;return h.aim=(h.aim||V3()).set(x,y,Wall.mz(x,y));
}
function press(i){const h=hands[i];h.held=true;if(S.mode!=='play'||caught)return;if(h.st==='swing')return;if(h.cool>0){h.want=true;return;}swing(h);}
function swing(h){ h.want=false;screwT=0;
  if(h.st==='in'){Snd.pull(h.s*.5);World.chips(h.p,4,.5);}
  h.st='swing';h.t=0;h.latch=false;h.brit=false;h.tgt.copy(aimAt(h));h.early=!B.air&&sinceBite<.3;h.pace=sinceBite;grip-=2.2;hideT=.45;Snd.swing(h.s*.4);kick=-.5; }
function release(i){const h=hands[i];h.held=false;h.want=false;if(h.st==='scrape')h.st='idle';if(h.st==='in'&&!h.latch&&S.mode==='play'){pop(h,0);Snd.pull(h.s*.5);}}
function pop(h,cool){h.st='idle';h.latch=false;h.cool=cool;h.brit=false;}
function impact(h){
  const L=S.L,p=h.tgt;
  if(B.air){p.x=clamp(p.x,B.x-reach(),B.x+reach());if(p.y-B.y>reach()+.12||B.y-p.y>.6){p.y=B.y+.75;}p.z=Wall.mz(p.x,p.y);}
  const m=Wall.mat(p.x,p.y,_o),pan=h.s*.5;h.p.copy(p);
  if(m.r>.5){Snd.clang(pan);World.chips(p,7,1.4,.009);shake=Math.max(shake,.3);h.st='idle';h.cool=.32;grip-=4;flow=0;kick=.8;if(tut===99&&Math.random()<.3||S.t<9e9&&!S.rockTip){S.rockTip=1;hint('Dark rock won’t hold a pick. Aim for blue ice.',3);}return;}
  if(!h.held&&!tapping()){Snd.soft(pan);World.chips(p,5,.7);World.decal(p,.25);h.st='idle';h.cool=.1;if(tut<4)hint('Keep the button held down to stay on the ice.',2.5);return;}
  if(B.air&&B.vy<-6.8){h.st='scrape';Snd.crack();return;}
  bite(h,m.b>.5);
}
function bite(h,brit){
  const pan=h.s*.5,drop=B.air;h.st='in';h.latch=tapping();h.brit=brit;h.z=Math.random();
  const clean=!h.early&&!brit;h.life=h.max=brit?1.7*(1+.4*gear('picks')):h.early?1.5:1e9;
  Snd.bite(pan,clean&&flow>3);if(brit)setTimeout(()=>Snd.soft(pan),60);World.chips(h.p,brit?16:9,1);World.decal(h.p,brit?.55:.34);
  shake=Math.max(shake,drop?.5:.13);kick=1;if(drop){B.vx*=.35;B.vy*=.3;grip-=6;if(B.leapT>.25){flow+=2;}}
  if(clean&&(h.pace<1||drop)){flow++;grip=Math.min(gmax(),grip+Math.min(flow,10)*.18);}else flow=0;
  B.air=false;sinceBite=0;tutN++;S.feet=[.2,.4];
  if(cache&&!cache.got&&Math.hypot(h.p.x-cache.x,h.p.y-cache.y)<.75)take();
}
function take(){cache.got=true;cacheM.visible=false;Snd.good();World.chips(cacheM.position,14,1.2);say('Survey',S.L.cache.log);}
function leap(){ if(S.mode!=='play'||caught||!inN()||grip<8)return;
  const c=cur;let dx=clamp(c.x*1.5,-1,1),dy=1;if(touch&&hands.some(h=>h.cur))dx=clamp(look.x*1.5,-1,1);
  const v=6.45*(1+.06*gear('boots'))*(fin===2?1.08:1);B.vx=dx*3.6;B.vy=v*dy;B.air=true;B.leapT=0;hands.forEach(h=>pop(h,0));grip-=9;hideT=.6;shake=.3;Snd.leap();sinceBite=9;
  World.chips(V3(B.x,B.y-.6,Wall.surf(B.x,B.y-.6)),14,1.2); }
function screw(){ if(S.mode!=='play'||B.air||screwT>0)return;if(S.L.solo)return;if(inN()<2)return hint('Set both picks before you place a screw.',2);if(!screws)return hint('No screws left.',1.6);if(B.y-anchor.y<2)return hint('Climb higher before placing another.',1.8);screwT=.85;Snd.screw(); }
function placeScrew(){screws--;anchor={x:B.x,y:B.y};anchors.push(B.y);const m=new THREE.Group();const a=part('screw',{rime:.2}),d=part('draw',{rime:.4});a.position.z=-.070;d.position.set(0,-.034,.014);d.rotation.set(.04,1.15,0);m.add(a,d);m.userData.drop=()=>[a,d].forEach(o=>LOD.splice(LOD.indexOf(o),1));const y=B.y+.35;m.position.set(B.x,y,Wall.surf(B.x,y));World.scene.add(m);screwsM.push(m);warn('Screw set',0,1);if(tut===5)tut=6;}

let hintT=0;function hint(t,d=99){if($('hint').textContent!==t)$('hint').textContent=t;hintT=d;}

/* ---------- Falling ---------- */
function ropeCatch(txt){ falls--;fellN++;flow=0;Snd.thud();shake=1.1;$('hurt').style.opacity=1;hurt=1;
  if(falls<0)return lose('The rope gave out','Three hard falls is all the anchor would take. Set screws more often, and sink both picks when you need to rest.');
  B.x=Wall.route(anchor.y)*.0+anchor.x;B.y=anchor.y;grip=gmax();setPicks();alertV=0;fade(.9);ice.forEach(c=>World.scene.remove(c.m));ice=[];if(fin<3)fin=0;warn(txt||'Rope caught you',1,1.6);say('Dahl',['I’ve got you. Get your picks back in.','That one hurt just to hold. Again.','Breathe. Find the blue ice.'][fellN%3]); }
let hurt=0,fadeV=0;function fade(v){fadeV=v;}
function lose(t,p){ S.mode='fail';S.mt=0;Snd.bad();hands.forEach(h=>{h.st='idle';});
  const solo=S.L.solo,m=Math.floor(maxY);let rec=false;if(solo&&m>save.solo){save.solo=m;rec=true;store();}
  $('rT').textContent=solo?`${m} metres`:t;$('rP').textContent=solo?(rec?'That’s your highest free solo yet.':`Your best is ${save.solo} metres.`):p;$('rS').innerHTML='';$('rM').innerHTML='';$('rGo').textContent='Try again';$('rGo').onclick=()=>start(S.li);$('rRe').hidden=true;setTimeout(()=>{if(S.mode==='fail')show('result');},solo?900:500); }
function win(){
  S.mode='top';S.mt=0;Snd.good();const L=S.L;Weather.won=true;const i=S.li,m=save.med[i],clean=!fellN&&S.t<=L.par,got=[1,+clean,+(cache&&cache.got)];got.forEach((g,k)=>m[k]=Math.max(m[k],g));if(!save.best[i]||S.t<save.best[i])save.best[i]=S.t;store();
  const last=i===LEVELS.length-1;$('rT').textContent=last?'Station Nine':L.name+' climbed';$('rP').textContent=last?(Weather.story?ENDING:ENDING.replace('The storm breaks as you stand up.','You stand up on the summit.')):'';
  $('rS').innerHTML=`<div><b>${fmt(S.t)}</b>time</div><div><b>${L.h} m</b>climbed</div><div><b>${fellN}</b>falls</div>`;
  $('rM').innerHTML=['Reach the top',`Beat ${fmt(L.par)} without falling on the rope`,'Find the survey tin'].map((t,k)=>`<li class="${got[k]?'on':''}">${t}</li>`).join('');
  $('rGo').textContent=last?'Back to title':'Next climb';$('rGo').onclick=()=>last?menu():start(i+1);if(!last)sel=i+1;$('rRe').hidden=false;$('hud').hidden=true;$('pz').hidden=true;$('tb').hidden=true;$('c').style.cursor='default';
  setTimeout(()=>{if(S.mode==='top')show('result');},3300);
  rope.show(false);clearHaz();
  const x=B.x,h=L.h;top={x,z0:World.cam.position.z,y0:World.cam.position.y,yaw0:World.cam.rotation.y,p0:World.cam.rotation.x};
}

/* ---------- Hazards ---------- */
const iceG=[1,2,3].map(k=>chunkG(k*11,16)),iceMat=clearIce(true);
function dropIce(x,delay=1.35,r=rnd(.22,.4)){const m=new THREE.Mesh(iceG[Math.floor(Math.random()*3)],iceMat);m.scale.setScalar(r);m.visible=false;m.castShadow=true;World.scene.add(m);ice.push({m,x,y:B.y+24,vx:rnd(-.25,.25),vy:-7,r,d:delay,hit:false});Snd.rumble(delay+.6);}
function hazards(dt){
  const L=S.L,diff=L.solo?clamp(B.y/160,0,1):0;
  // falling ice
  if((iceT-=dt)<0){iceT=L.ice*rnd(.7,1.25)*(1-.5*diff);dropIce(B.x+rnd(-.25,.25));if(Math.random()<.35+diff*.4)dropIce(B.x+(Math.random()<.5?-1:1)*rnd(1.2,2),1.7);}
  let near=null;
  for(const c of ice){ if(c.d>0){c.d-=dt;if(!near)near=c;continue;}
    c.m.visible=true;c.vy=Math.max(c.vy-9.8*dt,-17);c.y+=c.vy*dt;c.x+=c.vx*dt;const z=Wall.surf(c.x,c.y)+c.r*.8;c.z=c.z===undefined?z:Math.max(z,c.z-1.2*dt);c.m.position.set(c.x,c.y,c.z);c.m.rotation.x-=dt*6;c.m.rotation.z+=dt*3;
    if(Math.random()<dt*14)World.chips(c.m.position,1,.8,.03);if(c.y>B.y+2&&!near)near=c;
    if(!c.hit&&Math.abs(c.x-B.x)<.36+c.r&&Math.abs(c.y-B.y-.35)<.55){c.hit=true;Snd.thud();Snd.crack();World.chips(V3(B.x,B.y+.5,c.z),30,1.6,.02);shake=1;hurt=.9;grip-=26;flow=0;c.y-=1;const a=hands.filter(h=>h.st==='in');if(a.length){const h=a[Math.floor(Math.random()*a.length)];pop(h,.45);}warn('Hit',1,.8);} }
  ice=ice.filter(c=>{if(c.y<B.y-26){World.scene.remove(c.m);return false;}return true;});
  const f=$('fall');if(near){_t.set(near.x,B.y+2.2,Wall.base(near.x,B.y+2.2)).project(World.cam);f.hidden=false;f.style.left=clamp((_t.x*.5+.5)*100,5,95)+'%';f.style.opacity=.55+.45*Math.sin(U.time.value*18);}else f.hidden=true;
  // wind
  const gu=Weather.gust();if(!gu){wind.st=0;wind.t=3;}else if((wind.t-=dt)<0){if(wind.st===0){wind.st=1;wind.t=1.3;wind.dir=Math.random()<.5?-1:1;warn(wind.dir>0?'Gust from the left':'Gust from the right',0,1.6);}else if(wind.st===1){wind.st=2;wind.t=2.3;}else{wind.st=0;wind.t=gu*rnd(.7,1.3);}}
  wind.g=lerp(wind.g,wind.st===2?1:wind.st===1?.3:0,1-Math.exp(-dt*4));
  // jets
  if(jetsLeft.length&&B.y>jetsLeft[0]){jetsLeft.shift();jet={t:0,x:B.x+rnd(-15,15),y:B.y};Snd.jet();warn('Jets inbound: both picks in',1,3.2);}
  if(jet){jet.t+=dt;const k=jet.t-3.1;jetM.visible=Math.abs(k)<2.4;jetM.position.set(jet.x+k*34,jet.y+44+k*4,Wall.base(0,jet.y)+34-k*215);
    if(k>-.05&&!jet.boom){jet.boom=1;quake=1.6;Snd.rumble(2.4);Snd.crack();for(let i=0;i<3;i++)dropIce(B.x+(i-1)*1.9+rnd(-.2,.2)+(i===1?1.2:0),.9+i*.3,rnd(.12,.24));hands.forEach(h=>{if(h.brit&&h.st==='in')h.life=Math.min(h.life,.25);});}
    if(jet.t>8)jet=null;}
  if(quake>0){quake-=dt;shake=Math.max(shake,.75*clamp(quake,0,1));if(Math.random()<dt*24)World.chips(V3(B.x+rnd(-2,2),B.y+rnd(1,3),Wall.surf(B.x,B.y+2)+.1),3,.8,.03);
    if(inN()===1&&quake<1.25){const h=hands.find(h=>h.st==='in');h.life=Math.min(h.life,.4);h.max=.4;}}
  // searchlight
  if(L.light){lamp.t+=dt;const t=lamp.t,lx=Wall.route(B.y)+Math.sin(t*.47)*4.8+Math.sin(t*1.1)*.8,ly=B.y+.8+Math.sin(t*.33+1)*3.2,r=1.55;U.spot.value.set(lx,ly,0,r);
    lampM.position.set(lx*.3+6*Math.sin(t*.21),B.y+7+Math.sin(t*.9)*.4,Wall.base(0,B.y)+17);const tg=V3(lx,ly,Wall.base(lx,ly));lampM.lookAt(tg);const len=lampM.position.distanceTo(tg);lampM.userData.c.scale.set(r*1.0,r*1.0,len);for(const o of lampM.userData.r)o.rotation.y=(o.rotation.y+o.userData.d*dt*61)%6.283;
    const inside=Math.hypot(lx-B.x,ly-B.y-.3)<r+.15,moving=hideT>0||B.air||Math.hypot(B.vx,B.vy)>.45;alertV=clamp(alertV+(inside&&moving?1.0:inside?-.04:-.3)*dt,0,1);
    $('eye').hidden=!(inside||alertV>.02);$('eye').querySelector('i').style.width=alertV*100+'%';$('eye').firstChild.data=inside?(moving?'It sees you moving':'Hold still'):'Losing you';
    if(inside&&moving&&alertV>.5&&warnT<0)warn('Freeze',1,.6);if(alertV>=1){alertV=0;ropeCatch('Spotted');}}
  hideT-=dt;
  // the storm below, free solo only
  if(L.solo){storm+=dt*(.62+Math.min(B.y/260,.75));storm=Math.max(storm,B.y-34);const d=B.y-storm;Weather.deep=lerp(.16,0,clamp(d/16,0,1));if(d<7){grip-=dt*(7-d)*3.2;if(warnT<0)warn('The storm has you: climb',1,1);}}
}
function finale(dt){ const L=S.L;if(!L.finale)return;
  const k=clamp((B.y-L.finale+10)/18,0,1);const cl=Math.max(k*.55,fin===2?.7:0);if(cl>0&&Weather.story&&Weather.cur==='storm'&&!Weather.nxt&&Bake.cache.has('summit')){World.theme('storm','summit',cl);Weather.part=cl;}
  if(!fin&&B.y>L.finale&&!B.air){fin=1;finY=B.y;hands.forEach(h=>pop(h,.55));B.air=true;B.vy=-1;B.vx=0;quake=1;shake=1.3;Snd.rumble(3);Snd.crack();warn('Dig in: hold both picks',1,2.6);say('Dahl','The sheet’s going! Dig in!');slow=.55;for(let i=0;i<6;i++)World.chips(V3(B.x+rnd(-1,1),B.y+1,Wall.surf(B.x,B.y+1)),20,1.5,.05);}
  if(fin===1){slow=Math.min(1,slow+dt*.5);if(inN()&&B.y<finY-3.5){fin=2;pal.y=B.y+4.1;pal.hx=B.x-pal.ox;say('Dahl','I’m coming down to you. Jump! I’ll catch you!');}}
  if(fin===2){const h=palHand(),d=Math.hypot(h.x-B.x,h.y-B.y-.5);if(B.air&&d<3)slow=lerp(slow,.3,1-Math.exp(-dt*9));else slow=lerp(slow,1,1-Math.exp(-dt*4));
    if(!B.air)hint(touch?'Leap to Dahl':'Space: leap to Dahl',.2);
    if(d<1.05){caught=true;fin=3;S.mt=0;slow=.35;Snd.thud();Snd.good();shake=.5;hands.forEach(h=>pop(h,9));B.air=false;say('Dahl','Got you. I’ve got you.');}}
  if(fin===3){S.mt+=dt;const h=palHand();B.x=lerp(B.x,h.x-.1,1-Math.exp(-dt*6));B.y=lerp(B.y,h.y-.62,1-Math.exp(-dt*6));B.vx=B.vy=0;look.y=lerp(look.y,.55,dt*3);if(S.mt>1.1)fadeV=Math.min(1,(S.mt-1.1)*1.6);if(S.mt>1.9){B.y=L.h;caught=false;fadeV=1;slow=1;if(Weather.story)Weather.use2();World.stream(L.h,true);win();}}
}
const palHand=()=>{const x=B0x()-.12,y=pal.y-.75;return V3(x,y,Wall.base(x,y)+.55);},B0x=()=>Wall.safe(pal.y)+pal.ox;

/* ---------- Simulation ---------- */
function update(dt){
  const L=S.L;S.t+=dt;sinceBite+=dt;
  for(const h of hands){h.cool-=dt;if(h.want&&h.cool<=0&&h.held)swing(h);if(h.st==='swing'){h.t+=dt/.18;if(h.t>=1)impact(h);if(S.mode!=='play')return;}
    if(h.st==='in'&&h.life<1e8){h.life-=dt;if(Math.random()<dt*9)World.chips(h.p,1,.5);if(h.life<=0){Snd.crack();World.chips(h.p,22,1.3,.03);shake=Math.max(shake,.45);const o=hands[1-h.i];pop(h,.2);flow=0;if(o.st!=='in')warn('Slipping',1,.9);}}}
  if(S.feet)for(let i=0;i<2;i++)if(S.feet[i]>0&&(S.feet[i]-=dt)<=0&&!B.air){const s=(hands[0].p.y>hands[1].p.y)===!i?1:-1,x=B.x+s*.16,y=B.y-.75;Snd.boot(s*.3);World.chips(V3(x,y,Wall.mz(x,y)+.03),5,.6);kick+=.55;sway+=s*.5;}
  if((breathT-=dt)<0){const e=1-grip/gmax();breathT=lerp(3.4,1.25,e);Snd.breath(.25+e*.75);World.cam.getWorldDirection(_t);const m=World.cam.position.clone().addScaledVector(_t,.24);m.y-=.13;World.puff(m,3,.03,.2+e*.1,1.1+e*.4,.045+e*.05,_t.clone().multiplyScalar(.45).add(V3(0,.1,0)));}
  const n=inN();
  if(caught){}
  else if(n){
    const a=hands[0],b=hands[1];let tx,ty;if(n===2){const hi=Math.max(a.p.y,b.p.y),lo=Math.min(a.p.y,b.p.y);tx=(a.p.x+b.p.x)/2;ty=hi*.75+lo*.25-.55;}else{const h=a.st==='in'?a:b;tx=h.p.x-h.s*.2;ty=h.p.y-.71;}
    const w=wind.st===2?wind.dir*(n===2?4:12):0,k=n===2?62:52;
    B.vx+=((tx-B.x)*k-B.vx*(n===2?14:7)+w)*dt;B.vy+=((ty-B.y)*k-B.vy*13)*dt;
    grip+=dt*(n===2?(hands.some(h=>h.life<1e8)?3:15):-(6.5+(wind.st===2?8:0)+(Weather.harsh()?1:0)));B.air=false;
  }else{
    if(!B.air){B.air=true;B.leapT=9;if(fin!==1&&!hands.some(h=>h.st==='swing'))warn('Dig in',1,1);}
    B.leapT+=dt;B.vy-=9.8*dt;B.vx+=(wind.st===2?wind.dir*2.5:0)*dt;let sc=0;
    for(const h of hands){if(h.st==='idle'&&h.held&&h.cool<=0&&B.vy<-6.8)h.st='scrape';if(h.st!=='scrape')continue;const x=B.x+h.s*.27,y=B.y+.72;h.p.set(x,y,Wall.mz(x,y));const m=Wall.mat(x,y,_o);if(m.r>.5){if(Math.random()<dt*20){World.chips(h.p,2,1.5,.008);}continue;}sc++;World.chips(h.p,2,1.2);if(Math.random()<dt*12)World.decal(h.p,.35);if(B.vy>-3){bite(h,false);h.latch=tapping();}}
    if(sc&&B.air){B.vy+=sc*(fin===1?9.5:11.5)*dt;B.vy=Math.min(B.vy,-2.9);grip-=dt*16;shake=Math.max(shake,.4);}S.scr=sc;
  }
  if(!B.air)S.scr=0;
  B.x+=B.vx*dt;B.y+=B.vy*dt;B.x=clamp(B.x,-13,13);if(B.y<.5&&!L.solo&&anchor.y<=1&&B.vy<0&&n){B.y=.5;}
  grip=Math.min(grip,gmax());
  if(grip<=0){grip=0;if(n&&!caught){hands.forEach(h=>pop(h,.7));warn('Grip gone',1,1.2);grip=14;Snd.bad();}}
  if(B.air&&!caught){const lim=L.solo?maxY-26:Math.min(anchor.y-2.2,B.y+1);if(L.solo?(B.y<lim||B.vy<-21):(B.y<anchor.y-2.2)||(fin===1&&B.y<finY-24))return L.solo?lose():ropeCatch();}
  if(screwT>0){if(inN()<2)screwT=0;else if((screwT-=dt)<=0)placeScrew();}
  maxY=Math.max(maxY,B.y);
  if(cache&&!cache.got&&Math.hypot(B.x-cache.x,B.y+.4-cache.y)<.8)take();
  hazards(dt);if(S.mode!=='play')return;finale(dt);if(S.mode!=='play')return;
  while(lines.length&&B.y>=lines[0][0]){const l=lines.shift();if(!l[3]||Weather.has(l[3]))say(l[1],l[2]);}
  tutorial();
  tense=lerp(tense,clamp((1-grip/gmax())*.7+(B.air?.4:0)+(jet||wind.st||alertV>.1?.35:0)+B.y/Math.min(L.h,300)*.25,0,1),dt*2);
  if(grip<gmax()*.3&&(S.hb=(S.hb||0)-dt)<0){S.hb=.85;Snd.heart();}
  if(!L.solo&&fin<2)pal.tick(dt,Math.min(Math.max(B.y+5.6,6.5),L.h-.8),fin===1?0:3,L.finale?0:L.h);else if(fin>=2){pal.reachDown(palHand());}
  if(B.y>L.h-.9&&!B.air&&!L.finale||L.finale&&!caught&&B.y>L.h-.9)win();
}
function tutorial(){ if(tut>=99)return;const l=touch?'Tap the ice on the left':'Hold left mouse (or A)',r=touch?'Tap the ice on the right':'right mouse (or D)';const a=hands[0],b=hands[1];
  if(tut===0){hint(`${l} to swing your left pick up high.`);if(tutN>0&&!a.latch&&a.st==='in'||tapping()&&tutN>0){tut=1;tutN=0;}}
  else if(tut===1){hint(touch?`Good. ${r} to swing the other one.`:`Keep holding it. Now hold ${r} to swing the other one.`);if(tutN>0){tut=2;tutN=0;}}
  else if(tut===2){hint(tapping()?'Swing the lower pick again. Left, right, left, right.':'Let go of the lower pick and swing it higher. Always keep one in the ice.');if(tutN>3){tut=3;tutN=0;}}
  else if(tut===3){hint('Wait for the ring to fill before each swing. Rushed swings bite shallow and pop out.');if(tutN>4){tut=4;}}
  else if(tut===4){if(B.y>13){tut=5;}else hint('Hang on both picks to get your grip back.',.1);}
  else if(tut===5){hint(touch?'With both picks in, tap Screw. The rope will catch you there if you fall.':'With both picks in, press F to set an ice screw. The rope will catch you there if you fall.');if(B.y>27)tut=6;}
  else if(tut===6){if(B.y>32.5)hint(touch?'Rock belt. Tap Leap, then tap the ice above it while you’re in the air.':'Rock belt. Press Space to leap, then swing into the ice above it while you’re in the air.');else hintT=Math.min(hintT,0);if(B.y>38){tut=99;hintT=0;}} }

/* ---------- Camera and arms ---------- */
const sh=V3(),nrm=V3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v=V3(),up=V3(),f=V3();
const DN=new THREE.Vector3(0,-.07,0);
class Rig{constructor(){this.h=[-1,1].map(s=>({a:new Own(s),q:new THREE.Quaternion(),p:V3()}));}
  show(on){this.h.forEach(h=>h.a.show(on));}
  draw(dt){const c=World.cam;Wall.normal(B.x,B.y,nrm);
    hands.forEach((h,i)=>{const r=this.h[i],s=h.s,aim=(p,q)=>hang(_t.copy(p).addScaledVector(nrm,-.065).add(DN),nrm,s*-.06,q);
      const idle=v.set(s*.3,-.27+Math.sin(U.time.value*1.7+i)*.008,-.52).applyMatrix4(c.matrixWorld).clone();
      if(h.st==='in'||h.st==='scrape'){aim(h.p,q1);if(h.brit||h.life<1e8){const w=(1-h.life/h.max)*.14;q1.multiply(q2.setFromAxisAngle(Y,Math.sin(U.time.value*60)*w));}r.q.slerp(q1,1-Math.exp(-dt*40));v.copy(TIP).applyQuaternion(r.q);r.p.copy(h.p).addScaledVector(nrm,-.065).sub(v);r.p.y-=.07;}
      else{ // idle or swinging, in camera space
        const e=h.st==='swing'?h.t:0,wu=sstep(0,.4,e),hit=sstep(.4,1,e);
        q1.setFromEuler(new THREE.Euler(-.15+wu*.95,s*.12,s*-.16,'YXZ')).premultiply(c.quaternion);const ps=idle;ps.add(v.set(s*.04,.24,.1).applyQuaternion(c.quaternion).multiplyScalar(wu));
        if(hit>0){aim(h.tgt,q2);q1.slerp(q2,hit);v.copy(TIP).applyQuaternion(q2);ps.lerp(sh.copy(h.tgt).addScaledVector(nrm,-.065).sub(v).add(_t.set(0,-.07,0)),hit);}
        const k=h.st==='swing'?1:1-Math.exp(-dt*16);r.q.slerp(q1,k);r.p.lerp(ps,k);}
      r.a.H.q.copy(r.q);r.a.H.p.copy(r.p);
      sh.set(s*.25,-.40,.02).applyMatrix4(c.matrixWorld);r.a.set(sh,c);});}
}
function camera(dt){ const c=World.cam,k=x=>1-Math.exp(-dt*x);
  const tgt=touch?(hands.map(h=>h.cur).filter(Boolean)[0]||{x:look.x*.98,y:.35}):cur;look.x=lerp(look.x,tgt.x,k(touch?2:5));look.y=lerp(look.y,tgt.y,k(touch?1.5:5));
  Wall.normal(B.x,B.y+.5,nrm,.6);const by=Math.atan2(nrm.x,nrm.z);yawB=lerp(yawB,by,k(4));const zb=Wall.base(B.x,B.y+.35);eyeZ=lerp(eyeZ,zb,k(9));
  shake=Math.max(0,shake-dt*1.6);kick=lerp(kick,0,k(9));sway=lerp(sway,0,k(5));roll=lerp(roll,(hands[1].st==='in'?-1:0)+(hands[0].st==='in'?1:0),k(5));const s=save.shake?shake*shake*.05:0,t=U.time.value;
  let ez=Math.max(eyeZ,zb-.1);const x=B.x+Math.sin(yawB)*.95,y=B.y+.36;ez+=Math.cos(yawB)*.95;ez=Math.max(ez,Wall.surf(x,y)+.5,Wall.surf(x,y+.4)+.42);
  c.position.set(x+Math.sin(t*61)*s,y+Math.sin(t*73+1)*s-kick*.012+Math.sin(t*1.6)*.009*(1.6-grip/gmax()),ez+Math.sin(t*50)*s*.5);
  const wide=World.cam.aspect>1?.62:.4;c.rotation.set(.305+(look.y-.15)*(look.y>.15?.62:1.15)+kick*.012+Math.sin(t*57)*s*.5,yawB-look.x*wide,(roll*-.035+sway*.018)+Math.sin(t*47)*s*.6-wind.g*wind.dir*.03);
  const fv=World.fov+(B.air?Math.min(12,Math.abs(B.vy)*1.3):0);if(Math.abs(c.fov-fv)>.05){c.fov=lerp(c.fov,fv,k(6));c.updateProjectionMatrix();}
  c.updateMatrixWorld(); }
function topCam(dt){S.mt+=dt;const c=World.cam,h=S.L.h,x=top.x,e=sstep(0,2.6,S.mt),e2=sstep(1.1,3.6,S.mt),z=Wall.base(x,h+.5);
  c.position.set(lerp(x,x*.9,e),lerp(top.y0,h+3,sstep(0,1.5,S.mt)),lerp(top.z0,z-1.2,e));c.rotation.set(lerp(top.p0,-.2,e)+Math.sin(U.time.value*.6)*.008,lerp(top.yaw0,Math.PI-.1,e2)+Math.sin(U.time.value*.23)*.05*e2,0);if(c.fov!==World.fov){c.fov=lerp(c.fov,World.fov,.1);c.updateProjectionMatrix();}c.updateMatrixWorld();
  const px=x-1.5;pal.g.visible=true;pal.stand(V3(px,Wall.h+.35,Wall.surf(px,h+.35)),Math.PI-.15);fadeV=Math.max(0,fadeV-dt*.8);}
function menuCam(dt){const c=World.cam;pal.tick(dt,pal.y+3,.75);if(pal.y>46)pal.y=20;World.stream(pal.y,false);const y=pal.y,x=Wall.safe(y)+pal.ox,z=Wall.base(x,y),t=U.time.value,nar=c.aspect<1;
  c.position.set(x-(nar?1.9:2.5)+Math.sin(t*.1)*.3,y-.75,z+(nar?2.6:2.35));c.lookAt(x+(nar?.2:-.95),y+(nar?-.3:.05),z-.2);if(!nar)c.rotation.y-=.12;if(Math.abs(c.fov-(nar?74:58))>.1){c.fov=nar?74:58;c.updateProjectionMatrix();}c.updateMatrixWorld();}

/* ---------- HUD ---------- */
const mk=[$('m0'),$('m1')],arcs=mk.map(m=>m.querySelector('.fg'));let anN=-1;
function hud(dt){
  const ready=clamp(sinceBite/.42,0,1);
  hands.forEach((h,i)=>{const m=mk[i];const low=hands[1-i].st!=='in'||h.st!=='in'||h.p.y<=hands[1-i].p.y+.05;if(h.st==='swing'||caught||S.mode!=='play'||touch&&!B.air&&false){m.style.opacity=0;return;}
    const p=aimAt(h),a=Wall.mat(p.x,p.y,_o);m.setAttribute('class','mk'+(a.r>.5?' rock':a.b>.5?' brit':'')+(low?'':' far'));_t.copy(p).project(World.cam);m.style.opacity='';m.style.transform=`translate(${(_t.x*.5+.5)*innerWidth}px,${(-_t.y*.5+.5)*innerHeight}px) scale(${1.25-.25*ready})`;arcs[i].style.strokeDashoffset=(1-ready)*107;});
  const g=grip/gmax(),L=S.L;$('grip').querySelector('i').style.transform=`scaleX(${g})`;$('grip').className=g<.3?'low':'';
  $('frost').style.opacity=clamp(Math.max(U.storm.value*.4,Weather.v.snow*Weather.v.wind*.34)+(1-g)*.6-.15,0,1);World.cold=clamp((.45-g)*1.6,0,1);hurt=Math.max(0,hurt-dt*1.3);$('hurt').style.opacity=hurt*.8;
  $('kF').textContent=L.solo?'No rope':Math.max(falls,0);$('kF').nextSibling.data=L.solo?'one life':'falls left';$('kS').parentNode.hidden=!!L.solo;$('kS').textContent=screws;$('kT').textContent=fmt(S.t);
  const H=L.solo?Math.max(100,Math.ceil((maxY+10)/100)*100):L.h,pc=y=>clamp(y/H,0,1)*100;const me=$('alt').querySelector('.me');me.style.bottom=pc(B.y)+'%';me.firstChild.textContent=Math.max(0,Math.floor(B.y))+' m';$('alt').querySelector('.goal').textContent=H+' m';
  const list=L.solo?[storm]:anchors,key=L.solo?storm|0:anchors.length+S.li*100;if(key!==anN){anN=key;$('ans').innerHTML=list.map(y=>`<div class="an" style="bottom:${pc(y)}%${L.solo?';background:#ff4a26':''}"></div>`).join('');}
  $('flow').textContent=flow>3?`Rhythm ${flow}`:'';
  warnT-=dt;$('warn').style.opacity=clamp(warnT*4,0,1);if((hintT-=dt)<0)$('hint').textContent='';talk(dt);
}

/* ---------- Loop ---------- */
let last=0,acc=0,slowF=0;
function frame(now){ requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||.016);last=now;pads();if(busy){slowF=0;return;}step(dt);
  if(dt>.03)slowF++;else slowF=Math.max(0,slowF-.4);if(slowF>50){slowF=0;if(!World.light)World.lighter();else if(World.pr>.75){World.pr=Math.max(.75,World.pr*.8);World.resize();}} }
function step(dt,nodraw){
  if(S.mode==='play'){const d=dt*slow;let n=Math.max(1,Math.ceil(d/.009));for(let i=0;i<n&&S.mode==='play';i++)update(d/n);if(S.mode==='play'){camera(dt);World.stream(B.y);rig.draw(dt);hud(dt);
      if(!S.L.solo&&fin<3)rope.set(V3(B.x,B.y-.35,Wall.base(B.x,B.y)+.5),pal.torso.position.clone().add(V3(0,-.2,.05)),.35);fadeV=fin===3?fadeV:Math.max(0,fadeV-dt*1.4);}}
  else if(S.mode==='top')topCam(dt),rig.show(false);
  else if(S.mode==='fail'){B.vy-=9.8*dt*.6;B.y+=B.vy*dt;S.mt+=dt;if(S.mt<1.4){camera(dt);World.stream(B.y);rig.draw(dt);}fadeV=Math.min(.75,S.mt*.7);}
  else if(S.mode==='menu')menuCam(dt),fadeV=0;
  if(S.mode!=='pause'||peek){const st=U.storm.value,p=S.mode==='play',W=Weather.v,t=U.time.value,br=W.wind*(3.4+1.5*Math.sin(t*.37)+.9*Math.sin(t*1.13));World.gustN=wind.g*wind.dir;
    wind.x=wind.g*wind.dir*11+Math.max(st*5,br)+.4*(1-W.snow)+.25*Math.sin(t*.23)*W.snow;wind.y=-.6-st*3-W.snow*.45-W.wind*W.snow*.7;Weather.wx=wind.x;kitU.flap.value=clamp(Math.abs(wind.x)/8-.12,0,1.25);
    World.tick(dt*slow,wind);Weather.tick(dt);
    // powder torn off the ledges and carried past
    if((Weather.puffT-=dt*(Math.max(W.wind,st)*2.2+wind.g*5))<0){Weather.puffT=.5+Math.random();const c=World.cam.position,x=c.x-Math.sign(wind.x)*rnd(.5,4),y=c.y+rnd(-1,3.5);World.puff(V3(x,y,Wall.surf(x,y)+.12),3,.2,.75,1.7,.13,V3(wind.x*.32,-.35,.12));}
    Snd.tick(dt,{wind:clamp((Weather.story?.22:.10)+Math.max(st*.45,W.wind*.32)+wind.g*.4+(B.air&&p?Math.abs(B.vy)*.04:0),0,1)*(1-.2*W.snow),rumble:quake>0?.8:0,scrape:p&&S.scr,music:p?.35+tense*.4:.5,tension:p?tense:0,pulse:p&&(tense>.33||S.L.solo)});}
  else Snd.tick(dt,{wind:.12,rumble:0,scrape:0,music:.2,tension:0,pulse:0});
  $('fade').style.opacity=fadeV;$('fade').style.background=S.mode==='fail'||hurt>0?'#08202d':'#fff';
  if(!nodraw)World.draw();
}

/* ---------- Input ---------- */
function setCur(o,x,y){o.x=x/innerWidth*2-1;o.y=1-y/innerHeight*2;return o;}
function pause(){if(S.mode!=='play'||caught)return;S.mode='pause';hands.forEach(h=>{if(h.st==='in')h.latch=true;h.held=false;h.cur=null;});show('pause');}
function resume(){S.mode='play';show(null);}
const cv=$('c');
addEventListener('mousemove',e=>{if(pad)pad=false;setCur(cur,e.clientX,e.clientY);});
cv.addEventListener('mousedown',e=>{e.preventDefault();if(touch)setTouch(false);if(e.button===0)press(0);if(e.button===2)press(1);});
addEventListener('mouseup',e=>{if(e.button===0)release(0);if(e.button===2)release(1);});
addEventListener('contextmenu',e=>e.preventDefault());
function setTouch(v){touch=v;if(S.mode==='play')$('tb').hidden=!v;}
cv.addEventListener('touchstart',e=>{e.preventDefault();if(!touch)setTouch(true);for(const t of e.changedTouches){const i=t.clientX<innerWidth/2?0:1,h=hands[i];h.id=t.identifier;h.cur=setCur({},t.clientX,t.clientY);press(i);}},{passive:false});
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)for(const h of hands)if(h.id===t.identifier&&h.cur)setCur(h.cur,t.clientX,t.clientY);},{passive:false});
for(const n of['touchend','touchcancel'])cv.addEventListener(n,e=>{for(const t of e.changedTouches)for(const h of hands)if(h.id===t.identifier){h.id=null;h.cur=null;release(h.i);}});
const KL=['KeyA','ArrowLeft'],KR=['KeyD','ArrowRight'];
addEventListener('keydown',e=>{if(e.repeat){if(e.code==='Space'&&S.mode==='play')e.preventDefault();return;}const c=e.code;
  if(c==='Escape'||c==='KeyP'){if(S.mode==='play')pause();else if(!$('weather').hidden)$('wDone').click();else if(S.mode==='pause'&&!$('pause').hidden)resume();return;}
  if(S.mode!=='play')return;if(KL.includes(c))press(0);else if(KR.includes(c))press(1);else if(c==='Space'){e.preventDefault();leap();}else if(c==='KeyF')screw();else{const w=WX[+c.replace(/^(Digit|Numpad)/,'')-1];if(w){setWx(w.id);Snd.click();toast(`${w.name} ${Weather.has(w.id)?'on':'off'}`);}}});
addEventListener('keyup',e=>{if(KL.includes(e.code))release(0);if(KR.includes(e.code))release(1);});
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});addEventListener('resize',()=>World.r&&World.resize());
const pb={};function pads(){const g=navigator.getGamepads?[...navigator.getGamepads()].find(p=>p&&p.connected):null;if(!g)return;const d=i=>g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.35),e=(i,on,off)=>{const x=!!d(i);if(x!==!!pb[i]){pb[i]=x;x?on():off&&off();}};
  const ax=Math.abs(g.axes[0])+Math.abs(g.axes[1])>Math.abs(g.axes[2]||0)+Math.abs(g.axes[3]||0)?0:2,x=g.axes[ax]||0,y=g.axes[ax+1]||0;if(Math.hypot(x,y)>.2)pad=true;if(pad){cur.x=lerp(cur.x,x*.75,.2);cur.y=lerp(cur.y,.27-y*.75,.2);}
  e(6,()=>press(0),()=>release(0));e(7,()=>press(1),()=>release(1));e(0,()=>S.mode==='play'?leap():document.activeElement&&document.activeElement.click());e(2,screw);e(9,()=>S.mode==='play'?pause():S.mode==='pause'&&resume());}
const on=(id,f)=>$(id).onclick=()=>{Snd.init();Snd.setVol(save.vol/100);Snd.click();f();};
on('bPlay',()=>{let i=save.med.findIndex(m=>!m[0]);start(i<0?0:i);});on('bMap',()=>{let i=save.med.findIndex(m=>!m[0]);sel=i<0?5:i;goMap();});on('bSolo',()=>start('solo'));
const opts=b=>{optBack=b;$('oGrip').value=save.grip;$('oHud').value=save.hud;$('oVol').value=save.vol;$('oShake').checked=save.shake;show('options');};
on('bOpt',()=>opts('title'));on('pOpt',()=>opts('pause'));on('oDone',()=>show(optBack));on('bBack',menu);
const wxRows=()=>{for(const b of $('wxs').children){const id=b.dataset.w,v=id==='story'?Weather.story:Weather.has(id);b.setAttribute('aria-checked',v);}$('wxs').classList.toggle('auto',Weather.story);};
$('wxs').innerHTML=[{id:'story',name:'Follow the story',txt:'Each climb brings its own weather',svg:''},...WX].map(w=>`<button role="switch" class="wx" data-w="${w.id}" aria-checked="false"><i>${w.svg}</i><span><b>${w.name}</b><small>${w.txt}</small></span><u></u></button>`).join('');
function setWx(id){Weather.toggle(id);save.wx=Object.assign({story:Weather.story},Weather.on);store();wxRows();}
for(const b of $('wxs').children)b.onclick=()=>{Snd.init();Snd.setVol(save.vol/100);Snd.click();setWx(b.dataset.w);};
const weather=b=>{wxBack=b;peek=S.mode==='pause';wxRows();show('weather');$('weather').scrollTop=0;};
on('bWx',()=>weather('title'));on('pWx',()=>weather('pause'));on('mWx',()=>weather('map'));on('wDone',()=>{peek=false;show(wxBack);});
const hudMode=()=>$('hud').classList.toggle('min',save.hud==='min');hudMode();$('oHud').onchange=e=>{save.hud=e.target.value;hudMode();store();};
$('oGrip').onchange=e=>{save.grip=e.target.value;store();};$('oVol').oninput=e=>{save.vol=+e.target.value;Snd.setVol(save.vol/100);store();};$('oShake').onchange=e=>{save.shake=e.target.checked;store();};
on('pGo',resume);on('pRe',()=>start(S.li));on('pOut',()=>menu());on('rRe',()=>start(S.li));on('rMap',goMap);$('pz').onclick=pause;
$('tLeap').addEventListener('touchstart',e=>{e.preventDefault();leap();});$('tScrew').addEventListener('touchstart',e=>{e.preventDefault();screw();});$('tLeap').onclick=leap;$('tScrew').onclick=screw;

/* ---------- Boot ---------- */
function props(){
  jetM=new THREE.Group();const hot=new THREE.MeshBasicMaterial({color:new THREE.Color(9,4.2,1.7),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),fl=new THREE.SphereGeometry(1,16,12);
  for(const o of[[-9,0],[9,14]]){const g=new THREE.Group();g.add(part('jet',{rime:0}));for(const x of[-.55,.55]){const e=new THREE.Mesh(fl,hot);e.position.set(x,0,7.5);e.scale.set(.27,.27,1.5);g.add(e);}g.position.set(o[0],0,o[1]);g.rotation.z=o[0]*.012;jetM.add(g);}World.scene.add(jetM);
  // the light sits at the group's origin, with the drone hung round it
  lampM=new THREE.Group();const dr=new THREE.Group();dr.position.set(0,.1,-.41);dr.add(part('drone',{rime:.5}));const ro=lampM.userData.r=[];const disc=new THREE.CircleGeometry(.36,40).rotateX(-Math.PI/2),dm=new THREE.MeshBasicMaterial({color:0x0c0f12,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide});
  for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const r=part('rotor',{rime:0}),d=new THREE.Mesh(disc,dm);r.position.set(x*.75,.176,z*.75);d.position.copy(r.position);r.userData.d=x*z;ro.push(r);dr.add(r,d);}
  const lens=new THREE.Mesh(fl,new THREE.MeshBasicMaterial({color:new THREE.Color(14,15,15)}));lens.scale.set(.094,.094,.02);lampM.add(dr,lens);
  const cg=new THREE.CylinderGeometry(1,.05,1,28,1,true).rotateX(Math.PI/2).translate(0,0,.5),cone=new THREE.Mesh(cg,new THREE.ShaderMaterial({uniforms:{ex:U.ex},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying vec3 n,v;varying float l;void main(){l=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float ex;varying vec3 n,v;varying float l;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(.85,.94,1.)*pow(f,2.5)*(.05/(1.+l*7.)+.006)/ex*smoothstep(1.5,7.,length(v)),1.);}'}));lampM.add(cone);lampM.userData.c=cone;World.scene.add(lampM);
  cacheM=new THREE.Group();cacheM.add(part('cache',{rime:.8}));cacheM.scale.setScalar(1.15);World.scene.add(cacheM);
}
function frostTex(){const c=$('frost'),x=c.getContext('2d'),w=640,h=400,d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=Math.abs(i/w*2-1),t=Math.abs(j/h*2-1),e=Math.pow(Math.pow(u,3.5)+Math.pow(t,3.5),1/3.5),X=i*.8+j*.6,Z=j*.8-i*.6,n=fbm(X*.035,Z*.035,7)*.5+fbm(X*.16+Z*.05,Z*.09,9)*.24,a=sstep(.92,1.32,e+n*.5-.12),k=(j*w+i)*4;d.data[k]=225;d.data[k+1]=242;d.data[k+2]=250;d.data[k+3]=a*225;}x.putImageData(d,0,0);}
setTimeout(()=>{ if(!window.THREE){$('load').textContent='The 3D library didn’t load. Check your connection and reload.';return;}
  try{World.init(cv);}catch(e){console.error(e);$('load').textContent='This game needs WebGL, which this browser has turned off.';return;}
  Kit.load(n=>{$('load').textContent=`Packing the gear, ${(n/1048576).toFixed(1)} MB`;}).then(()=>{
  props();frostTex();pal=new Partner();rope=new Rope();line2=new Rope();rig=new Rig();S.L=LEVELS[0];requestAnimationFrame(frame);menu();
  if(location.hostname==='localhost')window.__fp={dbg:{screws:()=>screwsM,get cache(){return cacheM;},get lamp(){return lampM;},get jet(){return jetM;},get ice(){return ice;},levels:LEVELS,dropIce},S,B,hands,pal,rig,rope,start:begin,press,release,leap,screw,step,save,World,Wall,U,set:o=>{if('cur'in o)cur=o.cur;},get:()=>({grip,flow,falls,screws,fin,tut,n:inN(),storm,mode:S.mode,t:S.t,y:B.y,x:B.x,jet:jet&&jet.t,wind:wind.st,ice:ice.map(c=>[+(c.x-B.x).toFixed(2),+(c.y-B.y).toFixed(1),c.r])})}; // test hook, local only
  }).catch(e=>{console.error(e);$('load').textContent='The models didn’t load. Check your connection and reload.';});
},30);
}
