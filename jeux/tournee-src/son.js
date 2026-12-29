// Tout le son est fabriqué ici, sans fichier.
let C,S={},ok=false;const bruit=(s=2)=>{const b=C.createBuffer(1,C.sampleRate*s,C.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){d[i]=Math.random()*2-1;}return b;};
export const Son={muet:false,noeuds(){return ok?{C,S}:null;},
  demarrer(){if(ok){C.resume();return;}try{C=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}ok=true;S.m=C.createGain();S.m.gain.value=this.muet?0:.75;const co=C.createDynamicsCompressor();S.m.connect(co).connect(C.destination);S.b=bruit();
    const f=(t,fr,q=.7)=>{const x=C.createBiquadFilter();x.type=t;x.frequency.value=fr;x.Q.value=q;return x;},g=v=>{const x=C.createGain();x.gain.value=v;return x;};
    // moteur : 3 voix + bruit cadencé
    S.eg=g(0);S.ef=f('lowpass',420,1.2);S.o=[[.5,'sawtooth',.5],[1,'sawtooth',.32],[1.505,'square',.1],[.25,'triangle',.55]].map(([k,t,v])=>{const o=C.createOscillator();o.type=t;o.connect(g(v)).connect(S.ef);o.start();o.k=k;return o;});
    S.am=g(.8);const lfo=C.createOscillator();lfo.type='sine';S.lfo=lfo;const lg=g(.28);lfo.connect(lg).connect(S.am.gain);lfo.start();S.ef.connect(S.am).connect(S.eg).connect(S.m);
    const n=(t,fr,q)=>{const s=C.createBufferSource();s.buffer=S.b;s.loop=true;const x=f(t,fr,q),y=g(0);s.connect(x).connect(y).connect(S.m);s.start();return{x,y};};
    S.vent=n('bandpass',520,.5);S.route=n('lowpass',210,.8);S.grav=n('bandpass',1500,.6);S.pluie=n('highpass',2400,.3);S.turbo=n('bandpass',3200,9);S.grain=n('bandpass',2600,.7);S.crisse=n('bandpass',900,6);
    const nap=g(.0);S.nap=nap;nap.connect(S.m);},
  mute(v){this.muet=v;if(ok)S.m.gain.setTargetAtTime(v?0:.75,C.currentTime,.05);},
  pause(v){if(ok)v?C.suspend():C.resume();},
  maj(c,pl,grain,on){if(!ok)return;const t=C.currentTime,s=(p,v,k=.06)=>p.setTargetAtTime(v,t,k),f=34+c.tours*92,V=Math.abs(c.vit);S.o.forEach(o=>s(o.frequency,f*o.k*2,.04));s(S.lfo.frequency,f*.5);s(S.ef.frequency,240+c.tours*620+(c.gaz||0)*620);s(S.eg.gain,on?.13+.1*(c.gaz||0)+c.tours*.05:0,.1);
    s(S.vent.y.gain,on?Math.min(.16,V*V*.00026):0,.2);s(S.vent.x.frequency,380+V*22);s(S.route.y.gain,on?Math.min(.3,V*.016):0,.1);s(S.grav.y.gain,on?c.sol*Math.min(.2,V*.024):0,.08);s(S.pluie.y.gain,pl&&on?.085:0,.4);s(S.turbo.y.gain,on?(c.gaz||0)*c.tours*.035:0,.18);s(S.turbo.x.frequency,2200+c.tours*2400,.2);s(S.grain.y.gain,grain?.16:0,.1);s(S.crisse.y.gain,on?Math.min(.3,(c.gliss||0)*.7):0,.05);},
  note(fr,d=.2,v=.12,t='sine',q=0){if(!ok)return;const n=C.currentTime+q,o=C.createOscillator(),g=C.createGain();o.type=t;o.frequency.value=fr;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.012);g.gain.exponentialRampToValueAtTime(.0006,n+d);o.connect(g).connect(S.m);o.start(n);o.stop(n+d+.05);},
  souffle(v=.2,fr=2600,d=.5,q=0){if(!ok)return;const n=C.currentTime+q,s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=S.b;f.type='bandpass';f.frequency.setValueAtTime(fr,n);f.frequency.exponentialRampToValueAtTime(fr*.35,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0006,n+d);s.connect(f).connect(g).connect(S.m);s.start(n,Math.random());s.stop(n+d);},
  choc(v){this.souffle(Math.min(.8,.15+v*.06),420,.45);this.note(62,.35,Math.min(.5,.12+v*.04),'triangle');},
  frein(){this.souffle(.16,3600,.55);}, klaxon(on){if(!ok)return;if(on&&!S.kl){S.kl=[185,233,277].map(f=>{const o=C.createOscillator(),g=C.createGain(),q=C.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;q.type='lowpass';q.frequency.value=1500;g.gain.value=0;g.gain.linearRampToValueAtTime(.075,C.currentTime+.04);o.connect(q).connect(g).connect(S.m);o.start();return{o,g};});}else if(!on&&S.kl){S.kl.forEach(k=>{k.g.gain.setTargetAtTime(0,C.currentTime,.05);k.o.stop(C.currentTime+.4);});S.kl=null;}},
  tic(a){this.note(a?1900:1500,.03,.035,'square');},
  bip(){this.note(1080,.32,.05,'square');}, clic(){this.note(660,.07,.08,'triangle');}, bon(){[523,659,784,1047].forEach((f,i)=>this.note(f,.55,.11,'triangle',i*.09));}, etoile(i){this.note([784,988,1319][i],.7,.15,'triangle');this.souffle(.05,6000,.4);}, rate(){[330,262].forEach((f,i)=>this.note(f,.5,.12,'triangle',i*.16));},
  tonnerre(d){this.souffle(.75,240,3.2,d);this.souffle(.4,900,.7,d);},
  accord(l,d=3.6,v=.03){l.forEach((f,i)=>{this.note(f,d,v,'triangle',i*.07);this.note(f*2.003,d*.7,v*.3,'sine',i*.07);});}
};
