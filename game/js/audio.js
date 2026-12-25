'use strict';
const Snd = {
  ctx:null, vol:.8,
  init(){
    if(this.ctx){ this.ctx.resume&&this.ctx.resume(); return; }
    const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
    const c=this.ctx=new C();
    this.out=c.createGain(); this.out.gain.value=this.vol;
    const comp=c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    const n=c.createBuffer(1,c.sampleRate*3,c.sampleRate), d=n.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    this.noise=n;
    const ir=c.createBuffer(2,c.sampleRate*2.2,c.sampleRate);
    for(let k=0;k<2;k++){const a=ir.getChannelData(k);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3.2);}
    this.rev=c.createConvolver(); this.rev.buffer=ir;
    const rg=c.createGain(); rg.gain.value=.3; this.rev.connect(rg); rg.connect(this.out);
    // wind: two noise beds
    this.wind=this.bed('bandpass',420,.7); this.howl=this.bed('bandpass',900,9); this.low=this.bed('lowpass',90,1); this.scr=this.bed('highpass',1800,.8);
    // music pad
    this.pad=c.createGain(); this.pad.gain.value=0; const f=this.padF=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420;
    this.pad.connect(f); f.connect(this.out); f.connect(this.rev);
    this.v=[0,1,2,3].map(i=>{const o=c.createOscillator();o.type=i%2?'triangle':'sawtooth';o.detune.value=(i-1.5)*7;const g=c.createGain();g.gain.value=i%2?.12:.05;o.connect(g);g.connect(this.pad);o.start();return o;});
    this.chord=0; this.beat=0;
  },
  bed(type,f,q){const c=this.ctx,s=c.createBufferSource();s.buffer=this.noise;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(this.out);s.start(0,Math.random()*2);return{g:g.gain,f:b.frequency};},
  set(p,v,t=.2){ if(this.ctx) p.setTargetAtTime(v,this.ctx.currentTime,t); },
  setVol(v){ this.vol=v; if(this.ctx) this.set(this.out.gain,v,.05); },
  burst(type,f,q,g,d,f2,pan=0,wet=.4){
    const c=this.ctx; if(!c) return; const t=c.currentTime,s=c.createBufferSource(); s.buffer=this.noise;
    const b=c.createBiquadFilter(); b.type=type; b.frequency.setValueAtTime(f,t); if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d); b.Q.value=q;
    const a=c.createGain(); a.gain.setValueAtTime(g,t); a.gain.exponentialRampToValueAtTime(.0005,t+d);
    s.connect(b); b.connect(a); this.send(a,pan,wet); s.start(t,Math.random()*2,d+.05);
  },
  tone(type,f,g,d,f2,pan=0,wet=.3,at=0){
    const c=this.ctx; if(!c) return; const t=c.currentTime+at,o=c.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    const a=c.createGain(); a.gain.setValueAtTime(.0005,t); a.gain.exponentialRampToValueAtTime(g,t+.006); a.gain.exponentialRampToValueAtTime(.0005,t+d);
    o.connect(a); this.send(a,pan,wet); o.start(t); o.stop(t+d+.05);
  },
  send(a,pan,wet){ let x=a; if(this.ctx.createStereoPanner){x=this.ctx.createStereoPanner();x.pan.value=pan;a.connect(x);} x.connect(this.out); const w=this.ctx.createGain(); w.gain.value=wet; x.connect(w); w.connect(this.rev); },
  swing(p){ this.burst('bandpass',700,1.2,.18,.16,1900,p,.1); },
  bite(p,clean){ const r=.94+Math.random()*.12; this.burst('lowpass',2600*r,.8,.75,.13,300,p); this.burst('highpass',4200,.7,.22,.3,2500,p,.6); this.tone('triangle',190*r,.5,.12,70,p); this.tone('sine',(clean?1560:1180)*r,.07,.35,0,p,.9); },
  soft(p){ this.burst('lowpass',1300,.8,.6,.2,240,p); this.burst('bandpass',3000,2,.22,.28,900,p); },
  clang(p){ this.tone('square',1870,.13,.22,1720,p,.8); this.tone('sine',3140,.2,.5,3080,p,.9); this.burst('highpass',5200,1,.3,.06,0,p); },
  boot(p){ this.burst('lowpass',900,.9,.34,.11,170,p,.2); this.burst('highpass',3600,.8,.07,.12,0,p,.2); },
  breath(v){ this.burst('bandpass',780,.9,.1*v,.75,360,0,.05); },
  crack(){ this.burst('highpass',2400,1,.7,.07,900); this.burst('bandpass',1500,3,.5,.35,280); this.tone('sawtooth',130,.2,.12,50); },
  pull(p){ this.burst('bandpass',2100,2,.14,.09,3200,p,.1); },
  thud(){ this.tone('sine',95,.95,.35,32); this.burst('lowpass',500,1,.8,.25,90); },
  rumble(d=2){ this.burst('lowpass',150,1,1,d,45); },
  jet(){ const c=this.ctx; if(!c) return; const t=c.currentTime,s=c.createBufferSource(); s.buffer=this.noise; s.loop=true; const b=c.createBiquadFilter(); b.type='bandpass'; b.Q.value=.6; b.frequency.setValueAtTime(260,t); b.frequency.linearRampToValueAtTime(2100,t+3); b.frequency.exponentialRampToValueAtTime(170,t+6); const a=c.createGain(); a.gain.setValueAtTime(.001,t); a.gain.exponentialRampToValueAtTime(1.1,t+3.1); a.gain.exponentialRampToValueAtTime(.001,t+7); s.connect(b); b.connect(a); this.send(a,0,.5); s.start(t); s.stop(t+7.2); },
  // a near strike cracks first; a far one is only the long roll
  thunder(k){ if(!this.ctx)return;if(k>.45){this.burst('highpass',1500,.7,.55*k,.16,500,0,.8);this.burst('bandpass',800,.8,.9*k,.5,160,0,.8);}
    [0,.35,.9,1.7].forEach((t,i)=>setTimeout(()=>{this.burst('lowpass',190-i*25,.8,(.95-.17*i)*(.45+.55*k),1.5+i*.7,42,(i%2?-.4:.4),.9);},t*1000*(1.2-k*.4)+Math.random()*120)); },
  radio(){ this.burst('bandpass',2300,5,.12,.09,0,.3,0); this.tone('square',1250,.018,.06,0,.3,0,.05); },
  leap(){ this.burst('bandpass',500,1,.35,.4,1500); this.tone('sawtooth',130,.09,.18,95); },
  screw(){ for(let i=0;i<5;i++) this.tone('square',300+i*22,.05,.09,260,0,.4,i*.13); },
  click(){ this.tone('triangle',820,.09,.06,540); },
  good(){ [392,523,659,784].forEach((f,i)=>this.tone('triangle',f,.17,1.3,0,0,.9,i*.13)); },
  bad(){ this.tone('sawtooth',150,.25,1.1,48,0,.7); },
  heart(){ this.tone('sine',62,.7,.14,40,0,0); this.tone('sine',56,.5,.14,36,0,0,.2); },
  tick(dt,s){ // s: wind 0..1, music 0..1, scrape, tension
    if(!this.ctx) return; const t=this.ctx.currentTime;
    this.set(this.wind.g,.05+s.wind*.38); this.set(this.wind.f,320+s.wind*520+Math.sin(t*.7)*130);
    this.set(this.howl.g,s.wind*.3*(0.6+.4*Math.sin(t*.43))); this.set(this.howl.f,650+Math.sin(t*.31)*240+s.wind*300);
    this.set(this.low.g,s.rumble,.1); this.set(this.scr.g,s.scrape?.35:0,.03);
    this.set(this.pad.gain,s.music*.7,.8); this.set(this.padF.frequency,300+s.tension*900,.6);
    this.chord-=dt; if(this.chord<0){ this.chord=8; this.ci=((this.ci||0)+1)%4; const r=[55,43.65,65.41,49][this.ci]; [1,1.5,2,this.ci%2?2.52:2.378].forEach((m,i)=>this.v[i].frequency.setTargetAtTime(r*m*(i?1:1),t,.7)); }
    if(s.pulse){ this.beat-=dt; if(this.beat<0){ this.beat=.5-.1*s.tension; this.k=(this.k||0)+1; this.tone('sine',this.k%4?58:72,.2+.2*s.tension,.2,34,0,.1); if(this.k%2) this.burst('highpass',7000,1,.025+.03*s.tension,.05,0,.2,.1); } }
  }
};
