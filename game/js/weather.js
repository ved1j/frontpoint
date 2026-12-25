'use strict';
/* Weather: five switches that mix freely and change while you watch, or the weather the story wrote for each climb.
   Snow, wind and fog ease in over a second or two. Heavy cloud needs its own painted sky, so that one is baked a
   few tiles per frame in the background and then cross-faded. */
const ico=d=>`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const WX=[
 {id:'snow',name:'Snowfall',txt:'Settles on ledges, clothes and gear',svg:ico('M16 4v24M5.6 10l20.8 12M5.6 22l20.8-12M12.5 5.5 16 9l3.5-3.5M12.5 26.5 16 23l3.5 3.5')},
 {id:'wind',name:'Wind',txt:'Gusts push you sideways',svg:ico('M4 12h15a4 4 0 1 0-4-4M4 17h21a4 4 0 1 1-4 4M4 22h9a3 3 0 1 1-3 3')},
 {id:'fog',name:'Fog',txt:'Hides the wall above you',svg:ico('M4 9h17M26 9h2M4 15h4M13 15h15M4 21h19M4 27h7M16 27h12')},
 {id:'cloud',name:'Heavy cloud',txt:'Shuts out the sun',svg:ico('M9 25h14a6 6 0 0 0 .8-11.95A8 8 0 0 0 8.3 14.5 5.3 5.3 0 0 0 9 25Z')},
 {id:'bolt',name:'Lightning',txt:'Thunder, with bright flashes',svg:ico('M18 3 7 18h8l-2 11 12-16h-8z')}
];
for(const k of Object.keys(THEMES)){const t=THEMES[k];t.over=0;THEMES[k+'~']=Object.assign({},t,{over:1,cov:1.5,key:t.key*.88});} // the same hour under heavy cloud

const Weather={
  story:true,on:{snow:false,wind:false,fog:false,cloud:false,bolt:false},
  v:{snow:0,wind:0,fog:0,cloud:0,bolt:0},settle:0,flash:0,deep:0,won:false,L:null,cur:null,nxt:null,k:0,gen:null,
  calm:matchMedia('(prefers-reduced-motion:reduce)').matches,next:3,hit:null,wx:0,puffT:0,part:0,
  has(id){return this.story?!!(this.L&&this.L.wx&&this.L.wx.includes(id)):!!this.on[id];},
  // how much to add to what the sky already brings: the story's whiteout has its snow and fog painted in
  goal(id){return this.story?(id==='wind'&&this.has('wind')?.55:0):this.on[id]?1:0;},
  gust(){return this.has('wind')?(this.L.gust||13):0;},
  harsh(){return U.storm.value>.5||this.v.snow*this.v.wind>.5;},
  skyFor(L){return this.story?(L.finale&&this.won?'summit':L.theme):(L.finale?'summit':L.theme)+(this.on.cloud?'~':'');},
  needs(L){return this.story&&L.finale?['storm','summit']:[this.skyFor(L)];},
  toggle(id){
    if(id==='story')this.story=!this.story;
    else{if(this.story){for(const w of WX)this.on[w.id]=this.has(w.id);this.story=false;}this.on[id]=!this.on[id];}
    if(id==='bolt'&&this.has('bolt'))this.next=.9; // show it straight away
  },
  // a climb begins, or the title comes up: no fading, just be there
  use(L){this.drop();this.L=L;this.won=false;this.deep=this.part=0;for(const k in this.v)this.v[k]=this.goal(k);this.settle=this.v.snow*.55;this.flash=0;this.hit=null;U.bolt.value.z=0;this.next=4;this.nxt=null;this.cur=this.skyFor(L);World.theme(this.cur);},
  // the finale has already blended to the clear summit, so carry on from there
  use2(){this.drop();this.nxt=null;this.cur='summit';World.theme('summit');},
  drop(){if(this.gen){this.gen.return();this.gen=null;}},
  sky(dt){
    const want=this.skyFor(this.L);
    if(!this.nxt){
      if(want===this.cur){ // nothing to change; make sure the story's clear summit is ready before it is needed
        if(this.story&&this.L.finale&&!this.won&&!Bake.cache.has('summit')){World.using=['storm','summit'];if(!this.gen)this.gen=Bake.sky('summit',true);this.paint('summit');}else if(this.gen)this.drop();
        return;}
      this.drop();this.nxt=want;this.k=want==='summit'&&this.part?.5-Math.sin(Math.asin(1-2*this.part)/3):0;this.part=0; // the finale may have half cleared the sky already
      World.using=[this.cur,want];if(!Bake.cache.has(want))this.gen=Bake.sky(want,true);
    }
    if(this.gen){if(want===this.cur){this.drop();this.nxt=null;return;}this.paint(this.nxt);return;}
    this.k=Math.min(1,this.k+dt/2.4);World.theme(this.cur,this.nxt,sstep(0,1,this.k));
    if(this.k===1){this.cur=this.nxt;this.nxt=null;World.theme(this.cur);}
  },
  paint(n){for(let i=0;i<2&&this.gen;i++)if(this.gen.next().done){this.gen=null;World.sky(n);}},
  strike(){const c=U.camF.value,far=Math.random();this.hit={t:0,far,thunder:.25+far*3.2,p:(1-far*.55)*(this.calm?.35:1)};
    U.bolt.value.set(Math.atan2(c.x,c.z)+(Math.random()<.5?-1:1)*(.35+Math.random()*.5),Math.random()*90,this.calm?0:1-far*.4,.42+Math.random()*.3);},
  tick(dt,mode){
    if(!this.L)return;const v=this.v;
    for(const k in v){const g=this.goal(k);v[k]+=(g-v[k])*(1-Math.exp(-dt*(k==='fog'?1.1:1.7)));if(Math.abs(g-v[k])<.002)v[k]=g;}
    const s=Math.max(v.snow,U.storm.value*.8);this.settle=clamp(this.settle+(s>.3?dt*(.022+.10*Math.max(0,.45-this.settle))*s:-dt*.05),0,1);
    this.sky(dt);
    // at most two strokes per strike and seconds between strikes, so it never strobes
    if(v.bolt>.5){if((this.next-=dt)<0){this.next=7+Math.random()*10;this.strike();}}
    const h=this.hit;this.flash=0;
    if(h){h.t+=dt;const e=t=>t<0?0:Math.min(1,t/.02)*Math.exp(-t*7.5);this.flash=h.p*(e(h.t)*.8+e(h.t-.42)*.55);U.bolt.value.z=this.calm?0:(h.t<.62?Math.min(1,this.flash*1.8):0);
      if(h.thunder>0&&(h.thunder-=dt)<=0)Snd.thunder(1-h.far);if(h.t>5)this.hit=null;}
    this.light();
  },
  // everything the shaders need, worked out from the painted sky plus the weather in front of it
  light(){
    const b=World.bs;if(!b)return;const v=this.v,f=v.fog,lum=c=>c.r*.25+c.g*.65+c.b*.1,st=U.storm.value,t=U.time.value;
    U.sunC.value.copy(b.sunC).multiplyScalar(1-.62*f);U.amb.value.copy(b.amb).multiplyScalar(1+.12*f);U.wallC.value.copy(b.wall).multiplyScalar(1-.22*f);U.hor.value.copy(b.hor);
    const e0=lum(b.amb)*.62+lum(b.sunC)*.34,e1=lum(U.amb.value)*.62+lum(U.sunC.value)*.34,ex=World.ex=U.ex.value=b.ex*Math.pow(e0/e1,.75);
    for(let i=0;i<9;i++)U.sh.value[i].copy(b.sh[i]).multiplyScalar(i?1-.3*f:1+.12*f);
    const F=this.flash*(.5+1.1*U.night.value)/ex;U.flash.value.set(.74*F,.84*F,1.04*F);const q=U.sh.value[0];q.x+=.74*F*1.5;q.y+=.84*F*1.5;q.z+=1.04*F*1.5;
    U.fogD.value=Math.max(b.fog+f*.078*(.86+.14*Math.sin(t*.21)+.08*Math.sin(t*.53)),this.deep);U.mist.value=f;U.settle.value=this.settle;U.gale.value=clamp(Math.max(v.wind*.55,st*.8)+Math.abs(World.gustN||0)*.6*Math.max(v.wind,st),0,1);
    U.lamp.value=(U.night.value*.62+st*.05+f*.03)/ex;World.lampL.intensity=U.night.value*.5/ex;World.sun.color.copy(U.sunC.value);
    World.flashL.intensity=this.flash>.003?1:0;World.flashL.color.setRGB(U.flash.value.x*1.6,U.flash.value.y*1.6,U.flash.value.z*1.6);
    const az=U.bolt.value.x;U.boltD.value.set(Math.sin(az)*.75,.62,Math.abs(Math.cos(az))*.55).normalize();World.flashL.position.copy(World.flashL.target.position).addScaledVector(U.boltD.value,30);
  }
};
