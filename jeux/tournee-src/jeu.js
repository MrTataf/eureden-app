import {THREE,clamp,lerp,ss,rng,U,mat,Tas,mergeGeometries,toile} from './util.js';
import * as C from './carte.js';
import {creerMonde,M,animes,texte} from './monde.js';
import {creerCamion,Conduite,EMP,REM,ATT} from './camion.js';
import {creerCiel} from './ciel.js';
import {Son} from './son.js';
const $=i=>document.getElementById(i), LX=C.LIEUX;
const TOURS=[
 {n:'Premier départ',m:'Au petit matin',a:['matin'],f:['chene'],t:22},
 {n:'Plein soleil',m:'À midi',a:['midi'],f:['hortensias'],t:25},
 {n:'Dans le brouillard',m:"À l'aube",a:['brume'],f:['moulin'],t:24},
 {n:'Sous la pluie',m:'Averse',a:['pluie'],f:['puits'],t:26},
 {n:'Double livraison',m:'Coucher de soleil',a:['soir'],f:['lande','genets'],t:27},
 {n:'Équipe de nuit',m:'Nuit claire',a:['nuit'],f:['ruisseau'],t:25},
 {n:"L'orage",m:'Nuit, orage',a:['orage'],f:['hortensias','moulin'],t:28},
 {n:'La grande tournée',m:'Du soir au matin',a:['soir','nuit','matin'],f:['chene','puits','genets'],t:28},
 {n:'Balade',m:'Sans chrono',a:['matin'],f:[],t:0,libre:1}];
const ICO={matin:'<path d="M3 18h18M6 14a6 6 0 0 1 12 0M12 3v3M4.500 7l2 2M19.500 7l-2 2"/>',midi:'<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',brume:'<path d="M4 7h16M2 12h14M19 12h3M5 17h15"/>',pluie:'<path d="M7 14a4.500 4.500 0 0 1 .5-9 6 6 0 0 1 11 2.500A3.500 3.500 0 0 1 17.500 14ZM8 17l-1 4M13 17l-1 4M18 17l-1 4"/>',soir:'<path d="M3 18h18M6 14a6 6 0 0 1 12 0M7 22h10"/>',nuit:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z"/>',orage:'<path d="M7 13a4.500 4.500 0 0 1 .5-9 6 6 0 0 1 11 2.500A3.500 3.500 0 0 1 17.500 13M13 11l-4 6h5l-3 5"/>'};
const svg=(d,c='')=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ETO='<svg viewBox="0 0 24 24"><path d="m12 2 3 6.700 7.300.8-5.400 5 1.500 7.200L12 18l-6.400 3.700 1.500-7.200-5.400-5 7.300-.8Z"/></svg>';
let sv={e:{},t:{}};try{sv=Object.assign(sv,JSON.parse(localStorage.getItem('tournee1')||'{}'));}catch(_){}
const garder=()=>{try{localStorage.setItem('tournee1',JSON.stringify(sv));}catch(_){}};
const fmt=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const params=new URLSearchParams(location.search), Q={bas:params.has('bas')||(navigator.deviceMemory||8)<4};
let etat='charge', sel=0, tour=null, etape=0, chrono=0, soin=100, fig=0, cam=0, rend,scene,camera,ciel,v,co,trafic=[],part,cible,horloge=0,zone=null,route=null,tR=0,tonnes=0,debit=0,vise=0,appui=false,pleinA=0,tIntro=0,tFin=0,orb=0,dpr=1,propre=true,trop=0,fondu=0;
const cmd={gaz:0,frein:0,dir:0}, tc={gaz:0,frein:0,dir:0,on:false}, kb={};
const cp=new THREE.Vector3(), cl=new THREE.Vector3(), cv=new THREE.Vector3(), foc=new THREE.Vector3(), vt=new THREE.Vector3();
// ============================================================ démarrage
async function go(){
  await (document.fonts?.load('800 40px Archivo').catch(()=>{}));
  rend=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
  rend.shadowMap.enabled=true;rend.shadowMap.type=THREE.PCFShadowMap;rend.toneMapping=THREE.ACESFilmicToneMapping;rend.info.autoReset=true;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(55,1,.4,3600);dpr=Math.min(devicePixelRatio||1,Q.bas?1:1.6);taille();
  const av=t=>$('barre').style.transform=`scaleX(${t})`;
  await creerMonde(scene,rend,Q,av);
  v=creerCamion(scene);co=new Conduite(v);faireTrafic();fairePart();faireCible();fairePlan();av(.92);await new Promise(f=>setTimeout(f));
  ciel=creerCiel(scene,rend,Q);
  const dem=TOURS.findIndex((t,i)=>!t.libre&&ouvert(i)&&!(sv.e[i]>0));sel=dem<0?0:dem;
  menu();$('charge').classList.add('parti');setTimeout(()=>$('charge').remove(),900);
  let av0=performance.now();const boucle=n=>{requestAnimationFrame(boucle);if(window.__stop)return;const dt=Math.min(.05,(n-av0)/1000);mesure(n-av0);av0=n;trame(dt);};requestAnimationFrame(boucle);
}
function taille(){const w=innerWidth,h=innerHeight;rend.setPixelRatio(dpr);rend.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();document.body.classList.toggle('debout',h>w);}
// qualité qui s'adapte au téléphone
let mS=0,mN=0,niv=0,rep=0;function mesure(ms){if(etat==='charge'||document.hidden||ms>400)return;mS+=ms;if(++mN<75)return;const m=mS/mN;mS=mN=0;const mx=Math.min(devicePixelRatio||1,Q.bas?1:1.6);
  if(m>24){rep=0;if(dpr>1.01){dpr=Math.max(1,dpr-.2);taille();}else if(niv<1){niv=1;M.brins.instanceCount=M.nBrins*.5|0;M.portee=80;}else if(dpr>.75){dpr-=.12;taille();}else if(niv<2){niv=2;ciel.so.shadow.camera.right=30;ciel.so.shadow.camera.left=ciel.so.shadow.camera.bottom=-30;ciel.so.shadow.camera.top=30;ciel.so.shadow.camera.updateProjectionMatrix();M.brins.instanceCount=M.nBrins*.22|0;M.portee=55;}}
  else if(m<17.6&&niv<1&&dpr<mx&&++rep>4){rep=0;dpr=Math.min(mx,dpr+.1);taille();}}
// ============================================================ circulation
function faireTrafic(){const b=new Tas();const prof=(pts,l)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:l-.16,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:2});g.translate(0,0,-(l-.16)/2);g.rotateY(-Math.PI/2);return g;};
  const auto=c=>{const t=new Tas();t.add('lisse',prof([[-1.95,.34],[-2,.8],[-1.75,1.0],[1.0,.98],[1.95,.78],[2,.36]],1.74),c);t.add('vitre',prof([[-1.72,.96],[-1.35,1.44],[.1,1.46],[.98,.96]],1.5),'#1a2429');t.add('lisse',prof([[-1.3,1.42],[-1.2,1.5],[.02,1.51],[.1,1.44]],1.42),c);for(const s of[-1,1]){t.box('lampe','#fffbe8',.36,.14,.08,s*.62,.74,2.0);t.box('mat','#b0161c',.32,.16,.06,s*.66,.84,-2.02);for(const z of[-1.25,1.28]){t.cyl('mat','#17191a',.33,.33,.2,s*.82,.33,z,16,0,0,Math.PI/2);t.cyl('metal','#b9bfbc',.2,.2,.21,s*.825,.33,z,12,0,0,Math.PI/2);}}return t.fin(M);};
  const tracteur=()=>{const t=new Tas();t.box('lisse','#2f7d3b',.8,.75,1.9,0,1.25,1);t.box('vitre','#1a2429',1.35,1.2,1.3,0,2.2,-.35);t.box('lisse','#2f7d3b',1.5,.12,1.5,0,2.86,-.35);t.box('lisse','#2f7d3b',1.5,.5,1.3,0,1.4,-.4);t.cyl('mat','#25292a',.05,.05,1.2,.5,2.1,1.2,8);for(const s of[-1,1]){t.cyl('mat','#17191a',.85,.85,.5,s*.95,.85,-.5,22,0,0,Math.PI/2);t.cyl('lisse','#e2c14a',.48,.48,.52,s*.95,.85,-.5,18,0,0,Math.PI/2);t.cyl('mat','#17191a',.52,.52,.36,s*.85,.52,1.5,18,0,0,Math.PI/2);t.cyl('lisse','#e2c14a',.28,.28,.38,s*.85,.52,1.5,14,0,0,Math.PI/2);t.box('lampe','#fffbe8',.16,.14,.06,s*.26,1.35,1.97);t.cyl('mat','#17191a',.42,.42,.3,s*1,.42,-4.6,16,0,0,Math.PI/2);}t.box('lisse','#a33a2a',2,1.1,4,0,1.4,-4.4);t.box('mat','#c9a957',1.8,.3,3.8,0,2,-4.4);t.box('mat','#25292a',.12,.12,1.4,0,.7,-1.9);return t.fin(M);};
  const R=C.ROUTES.filter(e=>!e.terre&&!e.lieu),q=rng(11);['#b7bcc0','#ece9e2','#28435f','#9c2b2a','#ece9e2','#3d4a45','#5d7d95','#c98a2c',0,0].forEach((c,i)=>{const e=R[(i*3+1)%R.length],m=c?auto(c):tracteur();scene.add(m);trafic.push({m,e,s:q()*e.L,d:q()<.5?1:-1,vit:c?13+q()*4:7,v:8,a:null,ar:0,lent:!c});});}
function ptRoute(e,s){let i=1;while(i<e.cum.length-1&&e.cum[i]<s)i++;const a=e.pts[i-1],b=e.pts[i],t=clamp((s-e.cum[i-1])/(e.cum[i]-e.cum[i-1]||1),0,1);return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),Math.atan2(b[0]-a[0],b[1]-a[1])];}
function majTrafic(dt){const P=co.points();for(const k of trafic){
    if(k.ar>0){k.ar-=dt;k.v=0;if(k.ar<=0&&Math.hypot(k.x-co.x,k.z-co.z)<45)k.ar=.5;}
    const sx=Math.sin(k.a||0),sz=Math.cos(k.a||0);let bu=k.vit;for(const p of P){const dx=p[0]-k.x,dz=p[1]-k.z,av=dx*sx+dz*sz,la=Math.abs(dx*sz-dz*sx);if(av>0&&av<7+k.v*1.5&&la<2.6)bu=0;}
    k.att=bu===0&&k.v<.3?(k.att||0)+dt:0;if(k.att>9){const L=C.ROUTES.filter(e=>!e.lieu&&Math.hypot(e.pts[e.pts.length>>1][0]-co.x,e.pts[e.pts.length>>1][1]-co.z)>330);k.e=L[Math.random()*L.length|0];k.s=k.e.L/2;k.a=null;k.att=0;k.ar=0;}for(const o of trafic)if(o!==k&&o.x!=null){const dx=o.x-k.x,dz=o.z-k.z,av=dx*sx+dz*sz,la=Math.abs(dx*sz-dz*sx);if(av>0&&av<8+k.v&&la<1.6)bu=Math.min(bu,av<7?0:o.v);}
    if(k.a!=null&&Math.hypot(k.x,k.z-20)<130)bu=Math.min(bu,9);if(k.ar<=0)k.v+=clamp(bu-k.v,-9*dt,2.6*dt);k.s+=k.v*dt*k.d;
    if(k.s>k.e.L-.5||k.s<.5){const n=k.d>0?k.e.b:k.e.a,l=C.VOISINS[n].filter(([e])=>!e.lieu&&e!==k.e);if(l.length){const[e]=l[Math.random()*l.length|0];k.e=e;k.d=e.a===n?1:-1;k.s=k.d>0?.6:e.L-.6;}else{k.d*=-1;k.s=clamp(k.s,1,k.e.L-1);}}
    const[x,z,a0]=ptRoute(k.e,k.s),a=a0+(k.d<0?Math.PI:0),o=k.e.w*.25,tx=x-Math.cos(a)*o,tz=z+Math.sin(a)*o,l=k.a==null?1:1-Math.exp(-dt*7);if(k.a==null){k.x=tx;k.z=tz;k.a=a;}k.x=lerp(k.x,tx,l);k.z=lerp(k.z,tz,l);k.a+=Math.atan2(Math.sin(a-k.a),Math.cos(a-k.a))*l*.8;
    const h=C.haut(k.x,k.z),hf=C.haut(k.x+Math.sin(k.a)*1.4,k.z+Math.cos(k.a)*1.4),hb=C.haut(k.x-Math.sin(k.a)*1.4,k.z-Math.cos(k.a)*1.4);k.m.position.set(k.x,(hf+hb)/2+.02,k.z);k.m.rotation.set(Math.atan2(hb-hf,2.8),k.a,0,'YXZ');const di=Math.hypot(k.x-camera.position.x,k.z-camera.position.z);k.m.visible=di<520;
    if(k.ar<=0&&etat==='jeu')for(const p of P)if(Math.hypot(p[0]-k.x,p[1]-k.z)<2.1){k.ar=4;const c=Math.max(3,Math.abs(co.vit)*.7);co.vit*=.4;heurt(c);break;}
  }}
// ============================================================ particules
function fairePart(){const n=420,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('co',new THREE.BufferAttribute(c,4));g.setAttribute('ta',new THREE.BufferAttribute(s,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},l:{value:1}},vertexShader:'attribute vec4 co;attribute float ta;uniform float h;varying vec4 k;void main(){k=co;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(ta*h/-q.z,220.);}',fragmentShader:'varying vec4 k;uniform float l;void main(){float d=length(gl_PointCoord-.5)*2.;float a=k.a*(1.-smoothstep(.15,1.,d));if(a<.004)discard;gl_FragColor=vec4(k.rgb*l,a);\n#include <colorspace_fragment>\n}'});
  const o=new THREE.Points(g,m);o.frustumCulled=false;scene.add(o);part={o,p,c,s,n,i:0,l:Array.from({length:n},()=>({v:0})),
    jet(x,y,z,vx,vy,vz,t,ta,cr,a,gr=0,ga=1.6){const q=this.l[this.i];Object.assign(q,{x,y,z,vx,vy,vz,v:t,t,ta,cr,a,gr,ga});this.i=(this.i+1)%this.n;},
    maj(dt){for(let i=0;i<n;i++){const q=this.l[i];if(q.v<=0){s[i]=0;c[i*4+3]=0;continue;}q.v-=dt;q.vy-=q.gr*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vx*=1-dt*.9;q.vz*=1-dt*.9;const u=1-q.v/q.t;p.set([q.x,q.y,q.z],i*3);c.set([...q.cr,q.a*Math.min(1,u*9)*(1-u)],i*4);s[i]=q.ta*(1+u*q.ga);}for(const k in g.attributes)g.attributes[k].needsUpdate=true;}};}
function poussieres(){const V=Math.abs(co.vit),R=Math.random;if(V<2)return;const pl=ciel.a.pl;for(const q of v.roues){if(q.av&&!pl)continue;if(!(pl?R()<V*.018:co.sol>.4||C.yard(co.x,co.z)<0&&!zUsine()?R()<V*.03:0))continue;q.pv.getWorldPosition(vt);const s=.8;part.jet(vt.x+(R()-.5)*s,vt.y-.35,vt.z+(R()-.5)*s,(R()-.5)*1.6,pl?1.3+R():.7+R()*.8,(R()-.5)*1.6,pl?.55:1.5,pl?.7:1,pl?[.62,.68,.72]:[.60,.52,.38],pl?.17:.24,pl?2.5:0,pl?1.4:2.4);}}
const zUsine=()=>Math.hypot(co.x-LX.usine.c[0],co.z-LX.usine.c[1])<LX.usine.R;
// ============================================================ la zone où s'arrêter
function faireCible(){const g=new THREE.Group(),t=toile(256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='rgba(255,208,84,.16)';c.fillRect(0,0,w,h);c.strokeStyle='#ffd054';c.lineWidth=11;c.strokeRect(6,6,w-12,h-12);c.lineWidth=20;const q=54;for(const[x,y,a,b]of[[10,10,1,1],[w-10,10,-1,1],[10,h-10,1,-1],[w-10,h-10,-1,-1]]){c.beginPath();c.moveTo(x+a*q,y);c.lineTo(x,y);c.lineTo(x,y+b*q);c.stroke();}},{h:1024,fixe:1});
  const s=new THREE.Mesh(new THREE.PlaneGeometry(3.7,14.5),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-8}));s.rotation.x=-Math.PI/2;s.position.y=.09;g.add(s);
  const f=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,70,20,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{o:{value:1}},vertexShader:'varying float y;varying vec3 n,w;void main(){y=uv.y;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);w=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float o;varying float y;varying vec3 n,w;void main(){float e=pow(abs(dot(n,w)),2.);gl_FragColor=vec4(1.,.76,.26,1.)*(1.-y)*(1.-y)*e*.62*o;}'}));f.position.y=35;g.add(f);g.visible=false;scene.add(g);cible={g,s,f};}
function viser(){zone=null;cible.g.visible=false;if(tour.libre){route=null;return;}let y;
  if(etape===0){const u=LX.usine,p=u.loc(-7,13);zone={x:p[0],z:p[1],a:u.a0,h:u.h,id:u.id,nom:'Chargement, pont 1',r:2};}
  else if(etape<=tour.f.length){const l=LX[tour.f[etape-1]];zone={x:l.zone.x,z:l.zone.z,a:l.zone.a,h:l.h,id:l.id,nom:l.nom,l,r:3};}
  if(zone){cible.g.position.set(zone.x,zone.h,zone.z);cible.g.rotation.y=zone.a;cible.g.visible=true;}tR=0;$('but').textContent=zone?zone.nom:'';}
const centreRem=()=>{const[h,k]=co.hitch();return[h-Math.sin(co.at)*3.85,k-Math.cos(co.at)*3.85];};
// ============================================================ carte et direction
let plan,pc;function fairePlan(){const n=1600,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),X=x=>(x+C.D);g.fillStyle='#24382f';g.fillRect(0,0,n,n);g.fillStyle='#2b4438';for(const k of C.CULT)if((k.i+k.j)%2){g.beginPath();k.q.forEach((p,i)=>i?g.lineTo(X(p[0]),X(p[1])):g.moveTo(X(p[0]),X(p[1])));g.fill();}g.fillStyle='#3d7083';g.beginPath();g.arc(X(C.ETANG.c[0]),X(C.ETANG.c[1]),50,0,7);g.fill();g.lineJoin=g.lineCap='round';for(const[w,s]of[[15,'#17251f'],[10,'#e9ede6']])for(const e of C.ROUTES){g.strokeStyle=s;g.lineWidth=e.terre?w-3:w;g.beginPath();e.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),X(p[1])):g.moveTo(X(p[0]),X(p[1])));g.stroke();}for(const k in LX){g.fillStyle=k==='usine'?'#6fce9c':'#d9c9a4';g.beginPath();g.arc(X(LX[k].c[0]),X(LX[k].c[1]),k==='usine'?40:26,0,7);g.fill();}plan=c;pc=$('plan').getContext('2d');}
function dessinPlan(){const c=$('plan'),w=c.width,g=pc,k=w/330;g.save();g.clearRect(0,0,w,w);g.beginPath();g.arc(w/2,w/2,w/2-3,0,7);g.clip();g.fillStyle='#24382f';g.fillRect(0,0,w,w);g.translate(w/2,w*.64);g.rotate(co.a+Math.PI);g.scale(k,k);g.translate(-co.x,-co.z);g.drawImage(plan,-C.D,-C.D);
  if(route){g.strokeStyle='#ffc93c';g.lineWidth=9;g.lineJoin=g.lineCap='round';g.beginPath();route.pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));zone&&g.lineTo(zone.x,zone.z);g.stroke();}for(const t of trafic){g.fillStyle='#101714';g.beginPath();g.arc(t.x,t.z,5,0,7);g.fill();}g.restore();
  if(zone){const dx=zone.x-co.x,dz=zone.z-co.z,a=co.a+Math.PI;let x=(dx*Math.cos(a)-dz*Math.sin(a))*k,y=(dx*Math.sin(a)+dz*Math.cos(a))*k;const cx=0,cy=-w*.14,l=Math.hypot(x-cx,y-cy),m=w/2-14;if(l>m){x=cx+(x-cx)/l*m;y=cy+(y-cy)/l*m;}g.fillStyle='#ffc93c';g.strokeStyle='#17251f';g.lineWidth=4;g.beginPath();g.arc(w/2+x,w*.64+y,9,0,7);g.fill();g.stroke();}
  g.fillStyle='#fff';g.strokeStyle='#14623f';g.lineWidth=4;g.beginPath();g.moveTo(w/2,w*.64-15);g.lineTo(w/2+10,w*.64+11);g.lineTo(w/2,w*.64+5);g.lineTo(w/2-10,w*.64+11);g.closePath();g.stroke();g.fill();}
function direction(){if(!zone){$('gps').classList.add('non');return;}const l=route;let s=0,rep=null,p=l.pts;for(let i=1;i<p.length;i++){const d=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);s+=d;if(d<.01&&i>1&&i<p.length-2){const a=Math.atan2(p[i-1][0]-p[Math.max(0,i-4)][0],p[i-1][1]-p[Math.max(0,i-4)][1]),j=Math.min(p.length-1,i+4),b=Math.atan2(p[j][0]-p[i][0],p[j][1]-p[i][1]),e=Math.atan2(Math.sin(b-a),Math.cos(b-a));if(Math.abs(e)>.42&&s>6){rep=[e,s];break;}}}
  const tot=l.L+Math.hypot(zone.x-p[p.length-1][0],zone.z-p[p.length-1][1]);const f=n=>n>=1000?(n/1000).toFixed(1).replace('.',',')+' km':Math.max(0,Math.round(n/10)*10)+' m';
  // demi-tour si on part dans le mauvais sens
  let dt=false;if(p.length>4){const q=p[4],a=Math.atan2(q[0]-co.x,q[1]-co.z),e=Math.atan2(Math.sin(a-co.a),Math.cos(a-co.a));dt=Math.abs(e)>2.2&&tot>70;}
  $('gps').classList.remove('non');$('fl').innerHTML=svg(dt?'<path d="M7 21V9a5 5 0 0 1 10 0v7M13 13l4 4 4-4"/>':rep&&rep[1]<260?(rep[0]>0?'<path d="M18 21v-7a4 4 0 0 0-4-4H5M10 5l-5 5 5 5"/>':'<path d="M6 21v-7a4 4 0 0 1 4-4h9M14 5l5 5-5 5"/>'):'<path d="M12 21V4M6 10l6-6 6 6"/>');$('dv').textContent=dt?'Demi-tour':f(rep&&rep[1]<260?rep[1]:tot);}
// ============================================================ déroulé
function ouvert(i){return TOURS[i].libre||i===0||(sv.e[i-1]||0)>0||params.has('tout');}
function menu(){etat='menu';const u=LX.usine,p=u.loc(-20,-22);co.raz(p[0],p[1],u.a0+.5);co.charge=0;soin=100;cible.g.visible=false;orb=.6;amb(TOURS[sel].a[0]);liste();vue('menu');}
function amb(a){ciel.regler(a);const n=ciel.nuit||a==='brume'||a==='pluie'||a==='soir';v.spot.intensity=ciel.nuit?460:0;v.spot.visible=!!ciel.nuit;v.TM.phare.emissiveIntensity=n?6:.3;v.TM.rouge.emissiveIntensity=n?1.6:.12;v.hp.forEach(h=>{h.visible=n;h.material.opacity=ciel.nuit?.9:.45;});part.o.material.uniforms.l.value=ciel.nuit?.12:a==='soir'?.7:1;
  if(!M.halos){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(M.lumieres.flat(),3));M.halos=new THREE.Points(g,new THREE.PointsMaterial({map:v.halo,color:'#ffcf8a',size:4.2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,opacity:.75}));scene.add(M.halos);
    const q=new THREE.InstancedMesh(new THREE.CircleGeometry(6.5,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:v.halo,color:'#ffb660',transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-6}),M.lumieres.length),o=new THREE.Object3D();M.lumieres.forEach((p,i)=>{const e=2,h=(x,z)=>C.haut(x,z);o.position.set(p[0],h(p[0],p[2])+.12,p[2]);o.up.set(0,1,0);o.rotation.set(Math.atan2(h(p[0],p[2]-e)-h(p[0],p[2]+e),2*e),0,Math.atan2(h(p[0]+e,p[2])-h(p[0]-e,p[2]),2*e));o.updateMatrix();q.setMatrixAt(i,o.matrix);});M.flaques=q;q.frustumCulled=false;scene.add(q);}
  M.halos.visible=M.flaques.visible=ciel.nuit||a==='soir';}
function vue(n){document.body.dataset.v=n;}
function liste(){$('liste').innerHTML=TOURS.map((t,i)=>{const o=ouvert(i);return`<button data-i="${i}" class="${i===sel?'on':''} ${o?'':'ferme'}" ${o?'':'disabled'}>${svg(ICO[t.a[0]],'ic')}<b>${t.n}</b><small>${o?t.m:'À débloquer'}</small>${t.libre?'<i class="et"></i>':`<i class="et">${[0,1,2].map(k=>`<s class="${(sv.e[i]||0)>k?'a':''}">${ETO}</s>`).join('')}</i>`}</button>`;}).join('');
  $('liste').querySelector('.on')?.scrollIntoView({inline:'center',block:'nearest'});const t=TOURS[sel];$('resume').textContent=t.libre?'La Bretagne à toi, sans chrono.':t.f.map(k=>LX[k].nom).join(', puis ')+(sv.t[sel]?` · ${fmt(sv.t[sel])}`:'');}
function noir(f){$('noir').classList.add('on');setTimeout(()=>{f();setTimeout(()=>$('noir').classList.remove('on'),160);},380);}
function lancer(i){Son.demarrer();plein();sel=i;noir(()=>{tour=TOURS[i];etape=0;chrono=0;soin=100;tonnes=0;propre=true;trop=0;const u=LX.usine,p=u.loc(-7,tour.libre?-46:-34);co.raz(p[0],p[1],tour.libre?u.a0+Math.PI:u.a0);co.charge=tour.libre?.6:0;amb(tour.a[0]);
    let L=0,x=u.c[0],z=u.c[1];for(const k of tour.f){const c=C.chemin(x,z,LX[k].id);L+=c.L;[x,z]=LX[k].c;}tour.par=Math.round((L/12.5+42*tour.f.length+36)/5)*5;
    viser();etat='intro';tIntro=0;cam=0;vue('intro');$('ti').textContent=tour.n;$('tm').textContent=tour.m;majHud(true);Son.accord([196,293.7,392,493.9],3.4,.035);});}
function plein(){const e=document.documentElement;if(params.has('test')||!('ontouchstart'in window)||document.fullscreenElement)return;try{e.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{});}catch(_){}}
function heurt(c){if(c<1)return;Son.choc(c);fig=Math.min(1,fig+c*.09);if(navigator.vibrate)navigator.vibrate(Math.min(180,30+c*14));if(etape>0&&!tour.libre&&c>1.6){const p=Math.round(clamp(c*1.5,1,18));soin=Math.max(0,soin-p);alerte('-'+p+' %');for(let i=0;i<16;i++){v.bac.getWorldPosition(vt);const a=Math.random()*6.28;part.jet(vt.x-Math.sin(co.at)*4,vt.y+4,vt.z-Math.cos(co.at)*4,Math.cos(a)*3,2+Math.random()*2,Math.sin(a)*3,1,.35,[.78,.62,.36],.8,7,.6);}}}
let tAl;function alerte(s,c=''){const a=$('alerte');a.textContent=s;a.className='';void a.offsetWidth;a.className='on '+c;clearTimeout(tAl);tAl=setTimeout(()=>a.className='',1500);}
function arrive(){if(!zone||etat!=='jeu')return;const[x,z]=centreRem(),d=Math.hypot(x-zone.x,z-zone.z);cible.s.material.color.set(d<zone.r?'#8dffb8':'#ffffff');if(d<zone.r&&Math.abs(co.vit)<.35){co.vit=0;co.vol=0;if(!etape){etat='plein';tonnes=0;debit=0;vise=tour.t;pleinA=0;cible.g.visible=false;vue('plein');const w=1/(vise*1.18)*100;$('jv').style.left=(vise-.5)*w+'%';$('jv').style.width=w+'%';$('jt').textContent=vise+' t';}else{etat='vide';tFin=0;cible.g.visible=false;orb=co.a+.9;vue('vide');$('nf').textContent=zone.nom;Son.frein();}}}
function remplir(dt){debit=lerp(debit,appui?1:0,1-Math.exp(-dt*(appui?2.2:4.5)));if(debit<.01&&!appui)debit=0;tonnes+=debit*dt*4.6;co.charge=clamp(tonnes/28,0,1);co.rob=Math.sin(horloge*21)*.0012*debit;
  $('jb').style.transform=`scaleX(${clamp(tonnes/(vise*1.18),0,1)})`;$('jn').textContent=tonnes.toFixed(1).replace('.',',')+' t';
  if(debit>.05){const u=LX.usine;for(const k of[7,11,15,19])if(Math.random()<debit*.8){const p=u.loc(-7+(Math.random()-.5)*.4,k);part.jet(p[0],u.h+5.2,p[1],(Math.random()-.5)*.5,-3,(Math.random()-.5)*.5,.42,.42,[.80,.64,.38],.75,6,.3);if(Math.random()<.3)part.jet(p[0],u.h+4.5,p[1],(Math.random()-.5)*2,.5,(Math.random()-.5)*2,1.6,1,[.82,.72,.54],.16,0,2.4);}}
  if(tonnes>vise*1.18){tonnes=vise*1.18;appui=false;}
  if(!appui&&debit===0&&tonnes>vise-.5){pleinA+=dt;if(pleinA>.35){const e=tonnes-vise;trop=e>.5?Math.min(20,Math.round((e-.5)*8)):0;soin=100-trop;if(trop)Son.rate();else Son.bon();alerte(trop?`${e.toFixed(1).replace('.',',')} t de trop`:'Pile poil !',trop?'':'v');etape=1;co.charge=tonnes/28;etat='jeu';vue('jeu');viser();majHud(true);}}}
function vider(dt){tFin+=dt;const k=clamp(tFin/5,0,1);co.charge=lerp(tonnes/28,0,etape>=tour.f.length?k:k/tour.f.length);if(k<1&&tFin>.5){const s=zone.l.silos[0];for(let i=0;i<2;i++)part.jet(s[0]+(Math.random()-.5)*.6,s[1]+.1,s[2]+(Math.random()-.5)*.6,(Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2,1.7,.9,[.82,.72,.52],.24,0,2.2);co.rob=Math.sin(horloge*24)*.0016;}
  if(tFin>5.6){if(etape>=tour.f.length)finir();else{etat='attente';const a=tour.a[Math.min(etape,tour.a.length-1)];Son.bon();const suite=()=>{etape++;etat='jeu';vue('jeu');viser();majHud(true);};if(a!==tour.a[etape-1]&&tour.a[etape])noir(()=>{amb(a);suite();});else suite();}}}
function finir(){etat='fin';const e=1+(soin>=90?1:0)+(chrono<=tour.par?1:0);const av=sv.e[sel]||0;sv.e[sel]=Math.max(av,e);if(!sv.t[sel]||chrono<sv.t[sel])sv.t[sel]=Math.round(chrono);garder();orb=co.a+2.4;vue('fin');$('fn').textContent=tour.n;
  const L=[['Livré',tour.f.length>1?tour.f.length+' fermes':LX[tour.f[0]].nom,1],['Chargement',Math.round(soin)+' %',soin>=90],['Chrono',fmt(chrono)+' / '+fmt(tour.par),chrono<=tour.par]];$('fl2').innerHTML=L.map(([a,b,c],i)=>`<li class="${c?'a':''}" style="--i:${i}"><s>${ETO}</s><span>${a}</span><b>${b}</b></li>`).join('');L.forEach((l,i)=>l[2]&&setTimeout(()=>etat==='fin'&&Son.etoile(i),500+i*420));
  $('bs').style.display=TOURS[sel+1]&&!TOURS[sel+1].libre?'':'none';}
// ============================================================ une image
function entrees(){let g=tc.gaz,f=tc.frein,d=tc.dir;if(kb.ArrowUp||kb.KeyW)g=1;if(kb.ArrowDown||kb.KeyS||kb.Space)f=1;if(kb.ArrowLeft||kb.KeyA)d=-1;if(kb.ArrowRight||kb.KeyD)d=1;
  const pads=navigator.getGamepads?.()||[];for(const p of pads)if(p&&p.connected){const x=p.axes[0]||0;if(Math.abs(x)>.1)d=Math.sign(x)*Math.pow((Math.abs(x)-.1)/.9,1.5);g=Math.max(g,p.buttons[7]?.value||0);f=Math.max(f,p.buttons[6]?.value||0);const on=(i,fn)=>{const b=p.buttons[i]?.pressed;if(b&&!p.__&&!on.a[i])fn();on.a[i]=b;};on.a=entrees.a||=({});on(3,()=>changerVue());on(9,()=>etat==='jeu'?pause(true):etat==='pause'&&pause(false));Son.klaxon(!!p.buttons[1]?.pressed||klax);if(etat==='plein')appui=!!p.buttons[0]?.pressed||appT;on(0,()=>{if(etat==='menu')lancer(sel);else if(etat==='fin')$('bs').style.display!=='none'?lancer(sel+1):noir(menu);});}
  cmd.gaz=g;cmd.frein=f;cmd.dir=clamp(d,-1,1);}
let klax=false,appT=false,fr=false,bipT=0,pf=0;
function trame(dt){
  horloge+=dt;U.t.value=horloge;if(etat==='charge')return;entrees();const joue=etat==='jeu'||etat==='intro';
  if(etat!=='pause'){
    if(etat==='intro'){tIntro+=dt;if(tIntro>3.1||(tIntro>.8&&(cmd.gaz||cmd.dir))){etat='jeu';vue('jeu');cv.set(0,0,0);}cmd.gaz=cmd.frein=cmd.dir=0;}
    if(etat==='jeu'){const n=2;let c=0;for(let i=0;i<n;i++)c=Math.max(c,co.pas(dt/n,cmd,ciel.a.pl?1:0));if(c>1)heurt(c);if(!tour.libre)chrono+=dt;if(co.gliss>.12&&etape>0&&!tour.libre)soin=Math.max(0,soin-co.gliss*dt*9);poussieres();arrive();
      if(fr&&!co.frein&&Math.abs(co.vit)<1)Son.frein();fr=co.frein;if(co.vit<-.4){bipT-=dt;if(bipT<0){Son.bip();bipT=.75;}}
      tR-=dt;if(tR<0){tR=.45;route=zone?C.chemin(co.x,co.z,zone.id):null;direction();majHud();}if((pf=(pf+1)%2)===0)dessinPlan();}
    else if(etat==='plein')remplir(dt);else if(etat==='vide')vider(dt);
    if(etat!=='jeu'){co.vit*=Math.exp(-dt*6);co.gaz=0;co.tours=lerp(co.tours,.2,dt*3);co.placer(dt);if(Math.abs(co.rob)>.004)co.rob*=.95;}
    majTrafic(dt);part.maj(dt);fig*=Math.exp(-dt*5);
    v.hr.forEach(h=>{h.material.opacity=co.frein?1:ciel.nuit?.42:0;h.scale.setScalar(co.frein?1.7:1.1);});v.TM.rouge.emissiveIntensity=co.frein?4:ciel.nuit?1.4:.15;
    if(cible.g.visible){cible.f.material.uniforms.o.value=(.75+.25*Math.sin(horloge*2.4))*ss(14,45,Math.hypot(co.x-zone.x,co.z-zone.z));}
    const s=etat==='jeu'?Math.round(Math.abs(co.vit)*3.6):0;if(s!==trame.s){trame.s=s;$('vit').textContent=s;}
    $('volant').style.transform=`rotate(${co.vol/.68*150*(1+Math.abs(co.vit)*.12)}deg)`;}
  ciel.pluieVue(etat!=='plein');Son.maj(co,ciel.a.pl,etat==='plein'&&debit>.1||etat==='vide'&&tFin<5,etat!=='menu'&&etat!=='pause');
  cadrer(dt);ciel.suivre(foc,camera,cv,dt,d=>Son.tonnerre(d));for(const f of animes)f(horloge,camera.position,herbeFoc);part.o.material.uniforms.h.value=innerHeight*dpr*.9;if(!window.__rapide)rend.render(scene,camera);
}
const herbeFoc=new THREE.Vector3();
function cadrer(dt){const deb=innerHeight>innerWidth,[hx,hz]=co.hitch(),mx=(co.x+hx)/2-Math.sin(co.at)*1.5,mz=(co.z+hz)/2-Math.cos(co.at)*1.5,my=v.tract.position.y;foc.set(mx+Math.sin(co.a)*(etat==='jeu'?14:0),my,mz+Math.cos(co.a)*(etat==='jeu'?14:0));let fov=52,k=1;const o=cadrer.p||new THREE.Vector3(),av=camera.position.clone();
  if(etat==='menu'){orb+=dt*.055;const d=deb?22:12.5,a=co.a+Math.sin(orb)*.55+.62;cp.set(co.x+Math.sin(co.a)*0+Math.sin(a)*d,my+1.7+Math.sin(orb*.7)*.4,co.z+Math.cos(a)*d);cl.set(co.x+(deb?0:Math.cos(co.a+.62)*2.2),my+(deb?.6:1.5),co.z-(deb?0:Math.sin(co.a+.62)*2.2));fov=deb?58:44;k=1;camera.position.copy(cp);}
  else if(etat==='intro'){const u=ss(0,3,tIntro),a=co.a+lerp(.95,Math.PI,u),d=lerp(9.5,deb?21:16.5,u);cp.set(co.x+Math.sin(a)*d,my+lerp(1.3,5.6,u),co.z+Math.cos(a)*d);cl.set(co.x+Math.sin(co.a)*lerp(1.5,8,u),my+lerp(1.9,2.1,u),co.z+Math.cos(co.a)*lerp(1.5,8,u));camera.position.copy(cp);}
  else if(etat==='plein'){const u=LX.usine,p=u.loc(-4.5,33.5),q=u.loc(-7,14);cp.set(p[0],u.h+4.6,p[1]);cl.set(q[0],u.h+(deb?2.2:2.3),q[1]);fov=deb?62:50;k=1-Math.exp(-dt*3);if(camera.position.distanceTo(cp)>70)k=1;camera.position.lerp(cp,k);cl.copy(o.lerp(cl,k));}
  else if(etat==='vide'||etat==='fin'||etat==='attente'){orb+=dt*.12;const z=etat==='fin',d=deb?25:z?20:17;cp.set(mx+Math.sin(orb)*d,my+(z?3.4:5.2),mz+Math.cos(orb)*d);cp.y=Math.max(cp.y,C.haut(cp.x,cp.z)+1.6);cl.set(mx,my+2.2,mz);if(z&&!deb){const r=camera.getWorldDirection(vt);cl.x+=r.z*6.8;cl.z-=r.x*6.8;}k=1-Math.exp(-dt*2.2);camera.position.lerp(cp,k);cl.copy(o.lerp(cl,k));}
  else{const V=Math.abs(co.vit),V1=clamp(V/25,0,1);
    if(cam===1){const s=Math.sin(co.a),c=Math.cos(co.a);v.caisse.updateWorldMatrix(true,false);vt.set(0,2.62,EMP+1.32).applyMatrix4(v.caisse.matrixWorld);camera.position.copy(vt);vt.set(-co.vol*7,2.3,EMP+18).applyMatrix4(v.caisse.matrixWorld);cl.copy(vt);fov=lerp(66,76,V1);k=1;}
    else{const e=co.a-co.at,b=co.at+e*.45-(co.vol*V1*.5),D=(cam===2?25:deb?20:17)+V1*2.6,H=(cam===2?11.5:deb?7.4:5.7);cp.set(co.x-Math.sin(b)*D+0,my+H,co.z-Math.cos(b)*D);const m=C.haut(cp.x,cp.z)+1.8;if(cp.y<m)cp.y=m;const kp=1-Math.exp(-dt*(4.2+V1*4)),ky=1-Math.exp(-dt*3.2);camera.position.x=lerp(camera.position.x,cp.x,kp);camera.position.z=lerp(camera.position.z,cp.z,kp);camera.position.y=lerp(camera.position.y,cp.y,ky);if(camera.position.distanceTo(cp)>40)camera.position.copy(cp);
      cl.set(co.x+Math.sin(co.a)*(7+V1*5),my+(deb?.6:1.1),co.z+Math.cos(co.a)*(7+V1*5));cl.copy(o.lerp(cl,1-Math.exp(-dt*9)));fov=lerp(cam===2?50:54,68,V1*V1)+(deb?10:0);}
    const t=fig*.5+V1*V1*.012+co.sol*Math.min(1,V/10)*.05;camera.position.x+=(Math.random()-.5)*t;camera.position.y+=(Math.random()-.5)*t;}
  if(etat!=='pause'){cadrer.p=(cadrer.p||new THREE.Vector3()).copy(cl);camera.fov=lerp(camera.fov,fov,etat==='jeu'?1-Math.exp(-dt*3):1);camera.updateProjectionMatrix();camera.lookAt(cl);if(etat==='jeu')camera.rotateZ(clamp(co.g*.0022,-.02,.02));if(dt>0)cv.lerp(av.sub(camera.position).divideScalar(-dt).clampLength(0,30),.2);}
  camera.getWorldDirection(vt);herbeFoc.copy(camera.position).addScaledVector(vt,Q.bas?17:27);
}
function majHud(t){$('soin').textContent=Math.round(soin)+' %';$('soin').parentNode.classList.toggle('mal',soin<90);$('ch').textContent=fmt(chrono);$('ch').parentNode.classList.toggle('mal',tour&&chrono>tour.par);document.body.classList.toggle('libre',!!tour?.libre);document.body.classList.toggle('vide0',etape===0);$('rp').textContent=co.vit<-.3?'R':co.rapport;}
function changerVue(){cam=(cam+1)%3;Son.clic();if(cam!==1)camera.position.copy(cp);}
function pause(o){if(o&&etat==='jeu'){etat='pause';vue('pause');Son.klaxon(false);Son.pause(true);}else if(!o&&etat==='pause'){etat='jeu';vue('jeu');Son.pause(false);}}
function secours(){let m=1e9,R;for(const e of C.ROUTES)for(let i=1;i<e.pts.length-1;i++){const d=Math.hypot(e.pts[i][0]-co.x,e.pts[i][1]-co.z);if(d<m){m=d;R=[e,i];}}const[e,i]=R,p=e.pts[i],q=e.pts[i+1];let a=Math.atan2(q[0]-p[0],q[1]-p[1]);if(Math.cos(a-co.a)<0)a+=Math.PI;const c=co.charge;co.raz(p[0]-Math.cos(a)*e.w*.2,p[1]+Math.sin(a)*e.w*.2,a);co.charge=c;pause(false);}
// ============================================================ commandes
const tenir=(el,on,off)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch(_){}el.classList.add('ap');on(e);});for(const k of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,e=>{el.classList.remove('ap');off(e);});};
tenir($('gaz'),()=>tc.gaz=1,()=>tc.gaz=0);tenir($('frein'),()=>tc.frein=1,()=>tc.frein=0);tenir($('kl'),()=>{klax=true;Son.klaxon(true);},()=>{klax=false;Son.klaxon(false);});tenir($('verser'),()=>{appui=appT=true;},()=>{appui=appT=false;});
{let x0=0,id=null;const z=$('dir');z.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;x0=e.clientX;try{z.setPointerCapture(id);}catch(_){}z.classList.add('ap');});z.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const d=e.clientX-x0,m=Math.min(86,innerWidth*.2);if(Math.abs(d)>m)x0=e.clientX-Math.sign(d)*m;const u=clamp(d/m,-1,1);tc.dir=Math.sign(u)*Math.pow(Math.abs(u),1.25);});for(const k of['pointerup','pointercancel'])z.addEventListener(k,e=>{if(e.pointerId===id){id=null;tc.dir=0;z.classList.remove('ap');}});}
addEventListener('keydown',e=>{if(e.repeat)return;kb[e.code]=1;if(e.code==='KeyC')changerVue();if(e.code==='KeyH')Son.klaxon(true);if(e.code==='Escape')etat==='pause'?pause(false):pause(true);if(e.code==='Space'){if(etat==='plein')appui=true;}if(e.code==='Enter'&&etat==='menu')lancer(sel);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>{kb[e.code]=0;if(e.code==='KeyH')Son.klaxon(false);if(e.code==='Space')appui=false;});
$('liste').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Son.demarrer();Son.clic();const i=+b.dataset.i;if(i===sel)return;const a=TOURS[sel].a[0];sel=i;if(TOURS[i].a[0]!==a)noir(()=>{amb(TOURS[i].a[0]);});liste();});
$('go').onclick=()=>lancer(sel);$('bp').onclick=()=>pause(true);$('br').onclick=()=>pause(false);$('bm').onclick=$('fm').onclick=()=>{Son.pause(false);noir(menu);};$('rj').onclick=$('fr').onclick=()=>{Son.pause(false);lancer(sel);};$('bs').onclick=()=>lancer(sel+1);$('bsec').onclick=secours;$('vu').onclick=changerVue;
$('retour').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();if(history.length>1&&document.referrer.startsWith(location.origin))history.back();else location.href='./';};
$('sonb').onclick=()=>{Son.demarrer();Son.mute(!Son.muet);$('sonb').classList.toggle('muet',Son.muet);};
addEventListener('resize',()=>rend&&taille());document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);Son.pause(true);}else if(etat!=='pause')Son.pause(false);});addEventListener('contextmenu',e=>e.preventDefault());
if(params.has('test'))window.J={get etat(){return etat;},get co(){return co;},get tour(){return tour;},get zone(){return zone;},get soin(){return soin;},get route(){return route;},get tonnes(){return tonnes;},get chrono(){return chrono;},TOURS,LX,C,M,trame,lancer,tc,verser:x=>appui=x,rend:()=>rend,trafic,set cam(x){cam=x;},sel:i=>{sel=i;amb(TOURS[i].a[0]);liste();}};
go().catch(e=>{console.error(e);$('cht').textContent="Ton téléphone n'arrive pas à lancer le jeu.";});
