// « Panne de nuit » : l'intérieur de l'usine (inventé), sa lumière calculée d'avance, ses machines.
import {THREE,clamp,lerp,ss,rng,bruit,fbm,toile,pixels,normale,Tas,mergeGeometries,texte} from './util.js';
export const LX=48,LZ=28,HT=16.5; // largeur, profondeur, hauteur
export const NIV=[0,5,10];
export const PX=[7,14,21,28,35,42]; // les 6 lignes
export const W=[],SOL=[],OC=[],anim=[],V={jour:{value:1},sec:{value:0},ecl:{value:0},t:{value:0}};
const mur=(x0,z0,x1,z1,y0=0,y1=99)=>W.push([x0,z0,x1,z1,y0,y1]);
export const M={};
export const LAMPES=[];
// ------------------------------------------------------------ matières : lumière cuite par sommet (aL = lampes, aS = secours)
let nm=0;function mb(m,f){const id='pn'+nm++;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uJ:V.jour,uSe:V.sec,uEc:V.ecl,uT:V.t});
    s.vertexShader='attribute vec3 aL;attribute vec2 aS;varying vec3 vL;varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aL;vS=aS;');
    s.fragmentShader='varying vec3 vL;varying vec2 vS;uniform float uJ,uSe,uEc,uT;\n'+s.fragmentShader.replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\nirradiance*=.03+.97*uJ;\nirradiance+=vL*uJ*2.1+vec3(1.,.09,.05)*vS.x*uSe+vec3(.35,.45,.75)*vS.y*(.5+uEc*9.);\n#endif\n#if defined( RE_IndirectSpecular )\nradiance*=clamp(dot(vL,vec3(.75))*uJ+vS.x*uSe*.3,.02,1.6);\n#endif');f&&f(s);};m.customProgramCacheKey=()=>id;return m;}
export async function creerLieu(scene,rend,Q,avance){
  const pause=async t=>{avance(t);await new Promise(f=>setTimeout(f,0));};
  // textures
  const bet=pixels(256,(x,y)=>{const a=.5+(fbm(x/32,y/32,5,8)-.5)*.55,b=bruit(x*2.3,y*2.3),t=fbm(x/64+9,y/64,3,4);let v=150+70*(a-.5)+18*(b-.5)-(t>.6?(t-.6)*90:0);return[v,v*.985,v*.955];},{an:8});
  const betN=normale(256,(x,y)=>fbm(x/16,y/16,4,16)*2+bruit(x/2,y/2,128)*.5,1),toleN=normale(128,x=>Math.sin(x/128*Math.PI*2*6)*.5+.5,3);
  const parp=toile(256,(g,n)=>{g.fillStyle='#8e8b84';g.fillRect(0,0,n,n);const q=rng(4);for(let y=0;y<8;y++)for(let x=-1;x<4;x++){const v=158+q()*26|0;g.fillStyle=`rgb(${v},${v*.985|0},${v*.95|0})`;g.fillRect(x*64+(y&1?32:0)+1.5,y*32+1.5,61,29);}});
  const cail=toile(128,(g,n)=>{g.clearRect(0,0,n,n);g.strokeStyle='#c4cac8';g.lineWidth=7;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,n);g.stroke();}g.lineWidth=4;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(0,i*16);g.lineTo(n,i*16);g.stroke();}},{an:8});
  const S=o=>mb(new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:.7,...o}));
  M.beton=S({map:bet,normalMap:betN,normalScale:new THREE.Vector2(.5,.5),roughness:.62});M.parp=S({map:parp,roughness:.92});M.tole=S({normalMap:toleN,roughness:.5,metalness:.35});M.peint=S({roughness:.36,metalness:.1});M.metal=S({roughness:.34,metalness:.5,envMapIntensity:1.1});M.noir=S({roughness:.75});M.cail=S({map:cail,alphaTest:.45,side:THREE.DoubleSide,roughness:.4,metalness:.7});M.marq=S({roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const em=(c,i,j=1)=>{const m=new THREE.MeshBasicMaterial({color:c});const b=new THREE.Color(c).multiplyScalar(i);m.maj=k=>m.color.copy(b).multiplyScalar(j?lerp(.015,1,k):1);m.maj(1);return m;};
  M.lampe=em('#ffe2b8',5);M.lampeB=em('#dcecff',5);M.ecran=em('#7fd8a6',1.4);M.vertE=em('#38f08a',2.2,0);M.nuit=new THREE.MeshBasicMaterial({color:'#0f1a30'});
  const G={},T=new Tas();
  // boîte découpée finement : la lumière se pose sur les sommets
  const box=(k,c,w,h,d,x,y,z,rx=0,ry=0,rz=0,uv=1)=>{const f=v=>clamp(Math.ceil(v/.95),1,60),g=new THREE.BoxGeometry(w,h,d,f(w),f(h),f(d)),u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));u.setXY(i,u.getX(i)*(nx>.5?d:w)*uv,u.getY(i)*(ny>.5?d:h)*uv);}T.add(k,g,c,x,y,z,rx,ry,rz);};
  const cyl=(k,c,a,b,h,x,y,z,n=18,rx=0,ry=0,rz=0,o)=>{const g=new THREE.CylinderGeometry(a,b,h,n,clamp(Math.ceil(h/1),1,20),!!o);T.add(k,g,c,x,y,z,rx,ry,rz);};
  const oc=(w,h,d,x,y,z)=>OC.push([x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2]);
  const bloc=(w,h,d,x,y,z)=>{oc(w,h,d,x,y,z);mur(x-w/2,z-d/2,x+w/2,z+d/2,y-h/2,y+h/2);};
  // ------------------------------------------------------------ bâtiment
  box('beton','#e2ded4',LX,.3,LZ,LX/2,-.15,LZ/2,0,0,0,.28);SOL.push([0,0,LX,LZ,0,0]);
  const pal=['#c9cdc8','#d3d2cb'];
  box('parp','#e8e3d8',LX,5,.3,LX/2,2.5,LZ+.15,0,0,0,.4);box('tole',pal[0],LX,HT-5,.3,LX/2,5+(HT-5)/2,LZ+.15,0,0,0,.5);
  for(const x of[-.15,LX+.15]){box('parp','#e8e3d8',.3,5,LZ,x,2.5,LZ/2,0,0,0,.4);box('tole',pal[1],.3,HT-5,LZ,x,5+(HT-5)/2,LZ/2,0,0,0,.5);}
  box('parp','#e8e3d8',LX,3.2,.3,LX/2,1.6,-.15,0,0,0,.4);box('tole',pal[0],LX,HT-12.4,.3,LX/2,12.4+(HT-12.4)/2,-.15,0,0,0,.5);for(let i=0;i<=6;i++)box('tole',pal[0],1.6,9.2,.3,clamp(i*8,.8,LX-.8),7.8,-.15,0,0,0,.5);
  // grandes baies en losange sur la nuit
  for(let i=0;i<6;i++){const x=4+i*8;T.add('nuit',new THREE.PlaneGeometry(6.4,9.2),'#fff',x,7.8,-.28);for(let k=-3;k<=3;k++){box('noir','#30383c',.09,9.2,.12,x+k*1.6,7.8,-.12);}for(const s of[-1,1])for(let k=-2;k<=2;k++)box('noir','#30383c',.08,9.05,.08,x,7.8+k*3.2,-.1,0,0,s*Math.PI/4);}
  box('tole','#8d9593',LX,.25,LZ,LX/2,HT+.12,LZ/2,0,0,0,.5);
  for(let i=0;i<=6;i++){const x=clamp(i*8,.35,LX-.35);box('metal','#8a4f34',.32,.5,LZ,x,HT-.35,LZ/2);for(const z of[.3,9.8,15.8,LZ-.3]){const h=z<1||z>LZ-1?HT:z<10?HT:HT;box('peint','#a05a3a',.3,h,.3,x,h/2,z);if(z>1&&z<LZ-1)mur(x-.18,z-.18,x+.18,z+.18);}}
  // planchers
  const plancher=(z0,y,trous)=>{const d=LZ-z0;box('beton','#d8d4ca',LX,.28,d,LX/2,y-.14,z0+d/2,0,0,0,.28);oc(LX,.28,d,LX/2,y-.14,z0+d/2);SOL.push([0,z0,LX,LZ,y,y]);box('peint','#e3b41f',LX,.3,.1,LX/2,y-.12,z0-.04);for(let i=0;i<=6;i++)box('metal','#8a4f34',.24,.34,d,clamp(i*8,.4,LX-.4),y-.45,z0+d/2);};
  plancher(10,5);plancher(17,10);
  const ESC=[[2.2,3,10,0,5],[45.8,3,10,0,5],[45.8,11.4,17,5,10],[2.2,11.4,17,5,10]];
  for(const[x,z0,z1,y0,y1]of ESC){const n=22,dz=(z1-z0)/n,dy=(y1-y0)/n,L=Math.hypot(z1-z0,y1-y0),a=Math.atan2(y1-y0,z1-z0);SOL.push([x-.95,z0,x+.95,z1,y0,y1]);for(let i=0;i<n;i++)box('cail','#fff',1.8,.03,dz+.06,x,y0+dy*(i+1)-.03,z0+dz*(i+.5),0,0,0,1.6);
    for(const s of[-1,1]){box('peint','#e3b41f',.07,.3,L,x+s*.95,(y0+y1)/2-.05,(z0+z1)/2,-a);for(const h of[.55,1.05])box('peint','#e3b41f',.05,.05,L,x+s*.95,(y0+y1)/2+h,(z0+z1)/2,-a);for(let i=0;i<=4;i++)box('peint','#e3b41f',.05,1.05,.05,x+s*.95,lerp(y0,y1,i/4)+.52,lerp(z0,z1,i/4));mur(x+s*.95-.05,z0,x+s*.95+.05,z1,y0-1,y1+1);}
    mur(x-.9,z0+3.2,x+.9,z1,y0-.1,y0+.9);} // dessous de l'escalier
  const rampe=(z,y,tr)=>{let p=0;for(const[a,b]of[...tr,[LX,LX]]){if(a-p>.2){for(const h of[.5,1.05])box('peint','#e3b41f',a-p,.05,.05,(p+a)/2,y+h,z);box('peint','#e3b41f',a-p,.12,.03,(p+a)/2,y+.06,z);for(let x=p;x<=a+.01;x+=Math.min(1.6,(a-p)))box('peint','#e3b41f',.05,1.05,.05,clamp(x,p+.03,a-.03),y+.52,z);mur(p,z-.08,a,z+.08,y-.1,y+1.5);}p=b;}};
  rampe(10.05,5,[[1.25,3.15],[44.85,46.75]]);rampe(17.05,10,[[1.25,3.15],[44.85,46.75]]);
  await pause(.12);
  // ------------------------------------------------------------ marquages au sol, panneaux
  const bande=(x0,z0,x1,z1,y,c='#e3b41f')=>box('marq',c,x1-x0,.012,z1-z0,(x0+x1)/2,y+.008,(z0+z1)/2);
  for(const[z,y]of[[13.4,0],[11.2,5],[16.9,5],[17.7,10]])bande(4.2,z-.06,LX-4.2,z+.06,y);bande(4.2,14.9,LX-4.2,15.02,0);bande(1,1,LX-1,1.12,0);
  const pan=(s,x,y,z,w,h,o={},ry=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mb(new THREE.MeshStandardMaterial({map:texte(s,{w:512,h:Math.round(512*h/w),f:`800 ${Math.round(400*h/w)}px Archivo,sans-serif`,c:'#fff',b:'#14623f',r:20,...o}),roughness:.5,transparent:true})));m.position.set(x,y,z);m.rotation.y=ry;cuire(m);scene.add(m);};
  const panos=[];
  // ------------------------------------------------------------ machines
  // élévateurs : deux grandes jambes du sol au toit
  const godets=toile(64,(g,w,h)=>{g.fillStyle='#161b1c';g.fillRect(0,0,w,h);g.fillStyle='#c9924a';g.fillRect(8,20,48,20);g.fillStyle='#9ca5a2';g.fillRect(6,38,52,10);g.fillStyle='#5f6866';g.fillRect(28,0,8,h);},{h:96});
  M.godets=mb(new THREE.MeshStandardMaterial({map:godets,roughness:.5}));
  for(const[i,x]of[[0,20],[1,28]]){for(const s of[-1,1]){box('peint','#dfe3df',.62,HT-.8,.62,x+s*.5,(HT-.8)/2,7.4);}box('peint','#14623f',2.2,1.5,1.1,x,.75,7.4);box('peint','#14623f',2.3,1.2,1.2,x,HT-1.1,7.4);cyl('metal','#c5cbc8',.34,.34,.9,x+1.5,HT-1.1,7.4,16,0,0,Math.PI/2);for(let y=2.4;y<HT-2;y+=1.9)box('metal','#98a19e',1.8,.08,.72,x,y,7.4);bloc(2,HT,1,x,HT/2,7.4);
    const v=new THREE.Mesh(new THREE.PlaneGeometry(.34,9),M.godets.clone());v.material=mb(new THREE.MeshStandardMaterial({map:godets.clone(),roughness:.4}));v.material.map.repeat.set(1,15);v.material.map.needsUpdate=true;v.position.set(x-.5,7,7.08);v.rotation.y=Math.PI;cuire(v);scene.add(v);anim.push((dt,E)=>{if(E.elev[i])v.material.map.offset.y-=dt*1.6;});
    panos.push(['EL4'+i,x+.5,1.9+.6,7.07,.6,.26,{},Math.PI]);box('noir','#2a3134',.5,.7,.2,x+1.35,1.35,6.95);
    // descente vers les boisseaux
    cyl('metal','#b5bcb9',.22,.22,11,x+(i?4.6:-4.6),HT-2.5,12,14,0,0,i?1.15:-1.15);}
  // lignes : boisseau (niv. 2) → presse (niv. 1) → refroidisseur (niv. 0)
  const VR='#1b7a50',tour=[],rouleaux=[];
  PX.forEach((x,i)=>{
    // boisseau qui traverse le plancher
    T.add('metal',new THREE.CylinderGeometry(1.5,1.5,3.2,4,4,true).rotateY(Math.PI/4),'#cdd3d0',x,11.6,25);T.add('metal',new THREE.CylinderGeometry(1.5,.35,2.2,4,3,true).rotateY(Math.PI/4),'#bfc6c3',x,8.7,20.9);cyl('metal','#c5cbc8',.3,.3,1.6,x,9.4,20.9);bloc(2.2,3.4,2.2,x,11.7,25);cyl('metal','#c5cbc8',.26,.26,4.6,x,9.8,23,14,1.05);
    // presse
    box('peint','#59625f',3.2,.3,3.4,x,5.15,20.4);box('peint',VR,2.1,1.9,1.5,x,6.25,19.7);cyl('peint',VR,.98,.98,.5,x,6.3,18.85,28,Math.PI/2);cyl('metal','#d9dedb',.8,.8,.1,x,6.3,18.58,28,Math.PI/2);box('peint','#2c5fa3',1.3,1.2,1.5,x,5.95,21.2);cyl('metal','#8f9896',.56,.56,.3,x,5.95,22.05,20,Math.PI/2);for(let k=0;k<6;k++)box('peint','#234f8a',1.34,.05,1.4,x,5.45+k*.2,21.2);
    cyl('metal','#d3d8d5',.36,.36,2.6,x,7.85,20.2,20,Math.PI/2);cyl('metal','#8f9896',.4,.4,.12,x,7.85,19.2,20,Math.PI/2);cyl('metal','#8f9896',.4,.4,.12,x,7.85,21.2,20,Math.PI/2);cyl('metal','#c5cbc8',.22,.3,.8,x,7.4,19.3);box('peint','#14623f',.5,.4,.5,x,7.85,21.75);
    box('peint','#d9ddd9',.7,1.5,.35,x+1.75,5.75,18.6);T.add('ecran',new THREE.PlaneGeometry(.46,.3).rotateY(Math.PI),'#fff',x+1.75,6.2,18.41);for(let k=0;k<3;k++)cyl('peint',['#2fae5d','#d7352c','#e3b41f'][k],.045,.045,.04,x+1.6+k*.15,5.85,18.41,10,Math.PI/2);mur(x+1.35,18.35,x+2.15,18.85,4.9,7);
    box('peint','#e3b41f',.06,1.0,.06,x-1.5,5.5,18.2);box('peint','#e3b41f',.06,1.0,.06,x+1.25,5.5,18.2);
    bloc(2.4,2.4,4.2,x,6.2,20.4);panos.push([String(i+1),x-.001,7.0,18.92,.01,.01]);
    const g=new Tas();for(let k=0;k<2;k++)g.add('metal',new THREE.CylinderGeometry(.3,.3,.1,20).rotateX(Math.PI/2),'#4d5552',(k?-1:1)*.36,0,0);for(let k=0;k<16;k++)g.add('metal',new THREE.BoxGeometry(.05,.14,.06),'#6f7875',Math.cos(k*.3927)*.72,Math.sin(k*.3927)*.72,.0,0,0,k*.3927);const r=grp(g);r.position.set(x,6.3,18.5);cuire(r);scene.add(r);rouleaux.push(r);
    // colonne lumineuse
    cyl('metal','#8f9896',.03,.03,.5,x+1.75,6.75,18.7,8);const tl=['#2bff7e','#ff9a1f','#ff2a1c'].map((c,k)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.13,14),new THREE.MeshBasicMaterial({color:c}));m.position.set(x+1.75,7.33-k*.14,18.7);m.c=new THREE.Color(c);scene.add(m);return m;});tour.push(tl);
    // refroidisseur
    box('metal','#cfd5d2',2.3,1.7,2.3,x,2.65,20);box('peint','#59625f',2.4,.14,2.4,x,1.78,20);T.add('metal',new THREE.CylinderGeometry(1.55,.5,1,4,2,true).rotateY(Math.PI/4),'#b9c0bd',x,1.25,20);for(const a of[-1,1])for(const b of[-1,1])box('peint','#59625f',.12,1.8,.12,x+a*1.1,.9,20+b*1.1);cyl('metal','#c5cbc8',.3,.3,1.6,x,4.1,19.6);box('noir','#23282a',1.2,.62,.04,x,2.7,18.83);T.add('grain',new THREE.PlaneGeometry(1.08,.34).rotateY(Math.PI),'#b98445',x,2.58,18.8);cyl('metal','#b5bcb9',.32,.32,2.2,x+.6,3.9,21.6,16);cyl('metal','#b5bcb9',.32,.32,5.4,x+.6,4.6,24.2,16,Math.PI/2);bloc(2.4,3.5,2.4,x,1.75,20);
  });
  // tapis sous les refroidisseurs
  box('noir','#1e2426',LX-9,.06,.7,LX/2,.55,20);for(const s of[-1,1])box('peint','#59625f',LX-9,.18,.06,LX/2,.52,20+s*.4);
  M.grain=S({roughness:.9,map:pixels(64,(x,y)=>{const v=bruit(x/2.2,y/5)*.7+.45;return[230*v,200*v,150*v];})});
  await pause(.3);
  // broyeurs
  const BRX=[10.5,17.5,31.5,38.5],portes=[];BRX.forEach((x,i)=>{box('peint','#59625f',2.2,.4,1.8,x,.2,25.6);box('peint','#b5482c',1.7,1.6,1.4,x,1.2,25.6);box('peint','#2c5fa3',.9,.8,.9,x+1.15,.8,25.8);cyl('metal','#c5cbc8',.34,.34,2.6,x,3.3,25.6);box('metal','#d3d8d5',1.1,.5,1,x,2.2,25.6);box('metal','#aab1ae',1.05,.95,.06,x,1.2,24.87);cyl('noir','#1b2022',.05,.05,.3,x+.35,1.2,24.8,10);bloc(2.4,2.5,2,x+.2,1.25,25.7);panos.push(['BR'+(i+1),x,2.2,25.08,.62,.27,{},Math.PI]);});
  // armoire électrique
  box('peint','#d3d7d3',3.6,2.3,.6,24.5,1.15,27.6);for(let k=0;k<4;k++){box('noir','#8b928f',.02,2.1,.02,23.15+k*.9,1.15,27.29);box('noir','#2a3134',.05,.3,.06,23.0+k*.9,1.2,27.27);}bloc(3.6,2.4,.7,24.5,1.2,27.6);T.add('marq',new THREE.CircleGeometry(.24,3).rotateZ(Math.PI/2).rotateY(Math.PI),'#e3b41f',23.6,1.8,27.28);
  // mélangeuses, tamis rotatifs et bacs à refus (niveau 2)
  const pales=[];for(const[i,x]of[[0,11],[1,37]]){box('peint',VR,5,1.9,2.2,x,11.6,20.8);cyl('peint',VR,1.1,1.1,5,x,10.95,20.8,24,0,0,Math.PI/2);for(const a of[-2,2])box('peint','#59625f',.3,1,2,x+a,10.4,20.8);box('metal','#cfd5d2',4.4,.12,1.8,x,12.6,20.8);cyl('metal','#c5cbc8',.4,.4,3.4,x-1.2,14.2,20.8);cyl('metal','#c5cbc8',.28,.28,3.4,x+1.2,14.2,20.8);box('peint','#2c5fa3',1,.9,.9,x+3.1,11,20.8);bloc(5.4,3,2.4,x,11.5,20.8);panos.push(['MEL'+(i+1),x,11.7,19.66,1.5,.55,{b:'#ffffff',c:'#14623f'},Math.PI]);
    const g=new Tas();g.add('metal',new THREE.CylinderGeometry(.5,.5,.12,22).rotateZ(Math.PI/2),'#aab1ae',0,0,0);for(let k=0;k<4;k++)g.add('metal',new THREE.BoxGeometry(.14,.86,.14),'#7d8784',.08,0,0,k*.785);const r=grp(g);r.position.set(x-2.65,10.95,20.8);cuire(r);scene.add(r);pales.push(r);}
  const bacs=[];for(const[i,x]of[[0,21],[1,27]]){cyl('metal','#d3d8d5',.62,.62,3.4,x,12.5,21.6,24,.12,0,Math.PI/2);for(const a of[-1.3,1.3]){box('peint','#59625f',.14,2.1,.9,x+a,11.05,21.6);}cyl('metal','#c5cbc8',.26,.26,3,x+.9,14.4,21.6);box('peint','#14623f',.6,.6,.8,x-1.95,12.5,21.6);cyl('metal','#b5bcb9',.2,.26,1.1,x-.8,11.5,20.9,14,-.35);bloc(4,3.4,1.2,x,11.7,21.7);panos.push(['BLT'+(i+1),x+.5,12.55,20.96,.95,.3,{},Math.PI]);
    box('peint','#d9742b',1.3,.08,1.1,x-.8,10.2,20.3);for(const s of[-1,1]){box('peint','#d9742b',1.3,.9,.06,x-.8,10.6,20.3+s*.55);box('peint','#d9742b',.06,.9,1.1,x-.8+s*.65,10.6,20.3);}mur(x-1.5,19.7,x-.1,20.9,9.9,11.4);const m=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,1),M.grain);m.position.set(x-.8,10.3,20.3);cuire(m);scene.add(m);const tas=new THREE.Mesh(new THREE.ConeGeometry(.5,.35,14),M.grain);cuire(tas,[x-.8,11.1,20.3]);tas.position.set(0,.22,0);m.add(tas);bacs.push(m);}
  // vapeur : tuyaux isolés le long du mur du fond, 3 vannes
  const VX=[10.5,24.5,38.5],volants=[];for(const[y,c,r]of[[8.9,'#d9dcd8',.19],[8.4,'#4a7fb5',.09],[8.15,'#3a9a5a',.09]])cyl('metal',c,r,r,LX-1,LX/2,y,27.4,14,0,0,Math.PI/2);for(const x of VX){cyl('metal','#d9dcd8',.15,.15,2.6,x,7.5,27.4,14);cyl('metal','#8f9896',.22,.22,.36,x,6.25,27.4,16);cyl('metal','#d9dcd8',.15,.15,1.2,x,5.6,27.4,14);const g=new Tas();g.add('peint',new THREE.TorusGeometry(.32,.035,10,28),'#d7352c');for(let k=0;k<3;k++)g.add('peint',new THREE.BoxGeometry(.6,.04,.03),'#d7352c',0,0,0,0,0,k*1.047);g.add('metal',new THREE.CylinderGeometry(.05,.05,.3,10).rotateX(Math.PI/2),'#8f9896',0,0,.12);const v=grp(g);v.position.set(x,6.25,27.0);cuire(v);scene.add(v);volants.push(v);panos.push(['Vapeur '+(VX.indexOf(x)+1),x,7.15,27.17,1,.3,{b:'#e9ebe8',c:'#b3231b'},Math.PI]);}
  for(const y of[4.3,4.05])cyl('metal',y>4.2?'#d9dcd8':'#4a7fb5',.12,.12,LX-1,LX/2,y,16.5,12,0,0,Math.PI/2);box('metal','#7f8886',LX-2,.08,.5,LX/2,4.55,12);box('metal','#7f8886',LX-2,.08,.5,LX/2,9.5,18.2);
  // pupitre
  box('peint','#39434a',3.4,.9,.8,24,5.45,12.4);box('peint','#56626a',3.5,.06,1,24,5.93,12.35);for(let k=0;k<3;k++){box('noir','#101416',.95,.6,.06,23+k*1,6.4,12.6,.12);}bloc(3.5,1.1,.9,24,5.5,12.4);cyl('noir','#23282b',.26,.3,.08,22.6,5.55,13.5,16);
  const synop=toile(512,()=>{},{h:288,fixe:1});M.synop=new THREE.MeshBasicMaterial({map:synop});for(let k=0;k<3;k++){const e=new THREE.Mesh(new THREE.PlaneGeometry(.88,.52),M.synop);e.position.set(23+k,6.405,12.66);e.rotation.x=.12;scene.add(e);}
  // sécurité : extincteurs, sorties, armoire à pharmacie, palettes, fûts
  for(const[x,y,z]of[[4.3,0,27.7],[33.5,0,27.7],[18,5,27.7],[31,5,27.7],[30.8,10,27.7]]){cyl('peint','#d11f1a',.1,.1,.5,x,y+1.1,z,14);cyl('noir','#15191a',.04,.06,.12,x,y+1.4,z,8);T.add('peint',new THREE.BoxGeometry(.34,.34,.02),'#d11f1a',x,y+1.95,z+.13);}
  const sort=[];for(const[x,y,z,r]of[[2.2,4.2,.05,0],[45.8,4.2,.05,0],[2.2,8.6,27.95,Math.PI],[45.8,8.6,27.95,Math.PI],[24,14.4,27.95,Math.PI]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.42),new THREE.MeshBasicMaterial({map:toile(256,(g,w,h)=>{g.fillStyle='#0f9a4f';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='800 58px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SORTIE',w/2,h/2+3);},{h:98,fixe:1}),color:'#c9ffe0'}));m.position.set(x,y,z);m.rotation.y=r;scene.add(m);}
  const q=rng(7);for(const[x,z,h]of[[8,2.6,3],[10,2.4,2],[12,2.6,4],[34,2.4,3],[36.2,2.6,2],[38.2,2.5,4]]){box('peint','#a57a45',1.25,.14,1.05,x,.08,z);for(let k=0;k<h;k++)for(let a=0;a<2;a++)box('peint',['#e8e2d2','#dcd4c0'][k&1],.58,.2,.96,x-.3+a*.6,.27+k*.21,z,0,(q()-.5)*.06);bloc(1.3,.3+h*.21,1.1,x,(.3+h*.21)/2,z);}
  for(const[x,z]of[[31,3],[31.8,2.5]]){cyl('peint','#2c5fa3',.3,.3,.9,x,.45,z,20);bloc(.6,.9,.6,x,.45,z);}
  // chariot élévateur
  {const x=17,z=3.2;box('peint','#e3a21f',1.1,.7,1.7,x,.75,z);box('noir','#1d2224',1,.12,1.1,x,1.18,z-.1);for(const a of[-.5,.5])for(const b of[-.6,.65])cyl('noir','#15191a',.26,.26,.2,x+a,.26,z+b,16,0,0,Math.PI/2);for(const a of[-.45,.45]){box('noir','#2a3134',.06,1.4,.06,x+a,1.6,z+.6);box('noir','#2a3134',.06,1.4,.06,x+a,1.6,z-.6);box('metal','#8f9896',.1,2.3,.1,x+a*.7,1.2,z+1);box('metal','#8f9896',.12,.05,1.1,x+a*.6,.12,z+1.6);}box('noir','#2a3134',1,.06,1.3,x,2.3,z);bloc(1.2,2,2.4,x,1,z+.2);}
  // grands numéros peints
  for(const[s,x,y,z,w]of[['NIVEAU 0',24,3.6,27.98,5],['NIVEAU 1',24,7.6,27.98,0],['NIVEAU 2',33,12.6,27.98,5]])if(w)panos.push([s,x,y,z,w,w*.2,{b:null,c:'#14623f'},Math.PI]);
  panos.push(['EUREDEN',24,14.2,.02,9,1.7,{b:null,c:'#e9efe9'}]);
  // ------------------------------------------------------------ lampes (chaudes en bas, blanches au milieu, froides en haut)
  const lamp=(x,y,z,c,I,R)=>LAMPES.push({x,y,z,c:new THREE.Color(c),I,R});
  for(const x of PX){lamp(x+3.5>LX?x-3.5:x+3.5,4.3,13.8,'#ffc68a',5.2,9);lamp(x,4.35,23,'#ffbb78',4,7.5);lamp(x,9.25,15.6,'#fff1da',6,9);if(x%2)lamp(x,9.3,24.6,'#ffe2bd',3.8,8);}
  for(const x of[5,13,21,29,37,44]){lamp(x,15.6,18.6,'#dfeaff',7,10);lamp(x,15.6,25,'#dfeaff',4.5,8);}
  for(const x of[6,16,32,42])lamp(x,15.4,4.6,'#ffd9a6',26,19);
  for(const l of LAMPES){box('noir','#2a3134',1.5,.12,.34,l.x,l.y+.12,l.z);T.add(l.y>15&&l.z>10?'lampeB':'lampe',new THREE.BoxGeometry(1.36,.05,.22),'#fff',l.x,l.y+.04,l.z);cyl('noir','#2a3134',.02,.02,.5,l.x-.5,l.y+.4,l.z,5);cyl('noir','#2a3134',.02,.02,.5,l.x+.5,l.y+.4,l.z,5);}
  const SEC=[[2.2,4.4,4],[45.8,4.4,4],[24,4,14],[10,4.2,16.4],[38,4.2,16.4],[24.5,3.4,26.4],[8,9,16],[24,9,16],[40,9,16],[12,14.5,18],[36,14.5,18],[24,14.5,18]];for(const s of SEC){const m=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),M.secE||=new THREE.MeshBasicMaterial({color:'#ff2a1c'}));m.position.set(...s);scene.add(m);}
  await pause(.42);
  // ------------------------------------------------------------ cuisson de la lumière
  const cel=4,gr={};OC.forEach(b=>{for(let i=Math.floor(b[0]/cel);i<=Math.floor(b[3]/cel);i++)for(let k=Math.floor(b[2]/cel);k<=Math.floor(b[5]/cel);k++)(gr[i+k*100]||=[]).push(b);});
  const coupe=(L,x,y,z,dx,dy,dz)=>{for(const b of L){if(x>b[0]&&x<b[3]&&y>b[1]&&y<b[4]&&z>b[2]&&z<b[5])continue;let t0=0,t1=1,a,c;if(dx){a=(b[0]-x)/dx;c=(b[3]-x)/dx;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;}else if(x<b[0]||x>b[3])continue;if(dy){a=(b[1]-y)/dy;c=(b[4]-y)/dy;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;}else if(y<b[1]||y>b[4])continue;if(dz){a=(b[2]-z)/dz;c=(b[5]-z)/dz;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;}else if(z<b[2]||z>b[5])continue;if(t0<t1)return true;}return false;};
  for(const l of LAMPES)l.oc=OC.filter(b=>{const dx=Math.max(b[0]-l.x,0,l.x-b[3]),dy=Math.max(b[1]-l.y,0,l.y-b[4]),dz=Math.max(b[2]-l.z,0,l.z-b[5]);return dx*dx+dy*dy+dz*dz<l.R*l.R;});
  const DIR=[[0,1,0],[.8,.6,0],[-.8,.6,0],[0,.6,.8],[0,.6,-.8],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
  const point=(x,y,z,nx,ny,nz)=>{x+=nx*.07;y+=ny*.07;z+=nz*.07;let r=0,g=0,b=0;for(const l of LAMPES){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>l.R*l.R)continue;const d=Math.sqrt(d2),n=(dx*nx+dy*ny+dz*nz)/d,e=Math.max(0,n)*.88+.1*Math.max(0,.4+n);if(e<=0)continue;const w=1-(d2/(l.R*l.R));const E=e*l.I*w*w/(1+d2*.32);if(E<.004)continue;const o=coupe(l.oc,x,y,z,dx,dy,dz)?.1:1;r+=l.c.r*E*o;g+=l.c.g*E*o;b+=l.c.b*E*o;}
    let ao=0,na=0;const G0=gr[Math.floor(x/cel)+Math.floor(z/cel)*100]||[];for(const q of DIR){const c=q[0]*nx+q[1]*ny+q[2]*nz;if(c<.05)continue;na++;if(coupe(G0,x,y,z,q[0]*1.5,q[1]*1.5,q[2]*1.5)||z+q[2]*1.5>LZ||z+q[2]*1.5<0||x+q[0]*1.5<0||x+q[0]*1.5>LX)ao++;}const A=na?1-ao/na*.72:1;
    const am=.13*A;r=r*(.55+.45*A)+am*1.02;g=g*(.55+.45*A)+am;b=b*(.55+.45*A)+am*.98;let s=.012;for(const q of SEC){const dx=q[0]-x,dy=q[1]-y,dz=q[2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2<90)s+=Math.max(0,.25+(dx*nx+dy*ny+dz*nz)/Math.sqrt(d2))*1.1/(1+d2*.5);}
    const lu=.03*A+Math.max(0,-nz*.8+ny*.25+.1)*.34*Math.exp(-z*.11)*A;return[r,g,b,s,lu];};
  function cuire(o,fixe){o.updateWorldMatrix(true,true);(cuire.f||=[]).push([o,fixe]);}
  const faire=(o,fixe)=>{o.updateWorldMatrix(true,true);o.traverse(m=>{if(!m.isMesh||!m.material||m.material.isMeshBasicMaterial)return;if(m.geometry.attributes.aL&&!fixe&&o!==m)return;const g=m.geometry=m.geometry.clone(),n=g.attributes.position.count,aL=new Float32Array(n*3),aS=new Float32Array(n*2),p=new THREE.Vector3();fixe?p.set(...fixe):m.getWorldPosition(p);const c=new THREE.Vector3(0,0,1).transformDirection(m.matrixWorld),l=m.geometry.type==='PlaneGeometry'?point(p.x,p.y,p.z,c.x,c.y,c.z):(()=>{const s=[0,0,0,0,0];for(const d of[[0,1,0],[0,0,-1],[1,0,0],[-1,0,0]])point(p.x+d[0]*.3,p.y+d[1]*.3,p.z+d[2]*.6,...d).forEach((v,i)=>s[i]+=v/4);return s;})();for(let i=0;i<n;i++){aL.set(l.slice(0,3),i*3);aS.set(l.slice(3),i*2);}g.setAttribute('aL',new THREE.BufferAttribute(aL,3));g.setAttribute('aS',new THREE.BufferAttribute(aS,2));});};
  function grp(t){return t.fin(M,false);}
  const LG=T.fin(M,false);let nv=0,tot=0;LG.traverse(m=>m.isMesh&&(tot+=m.geometry.attributes.position.count));
  for(const m of LG.children){const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,n=P.count;m.castShadow=m.receiveShadow=false;if(m.material.isMeshBasicMaterial)continue;const aL=new Float32Array(n*3),aS=new Float32Array(n*2),cache=new Map();for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),c=N.getZ(i),k=((x*20+.5|0)*4096+(z*20+.5|0))*4096+(y*20+.5|0)*8+(Math.abs(a)>.7?(a>0?1:2):Math.abs(b)>.7?(b>0?3:4):c>0?5:6)+(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))<.98?.25+a*.1+b*.03:0);let l=cache.get(k);if(!l){l=point(x,y,z,a,b,c);cache.set(k,l);}aL[i*3]=l[0];aL[i*3+1]=l[1];aL[i*3+2]=l[2];aS[i*2]=l[3];aS[i*2+1]=l[4];if((++nv&8191)===0)await pause(.42+.5*nv/tot);}
    g.setAttribute('aL',new THREE.BufferAttribute(aL,3));g.setAttribute('aS',new THREE.BufferAttribute(aS,2));}
  scene.add(LG);
  panos.forEach(p=>p[4]>.02&&pan(...p));
  PX.forEach((x,i)=>pan('Ligne '+(i+1),x,7.6,18.5,1.7,.42,{},Math.PI));PX.forEach((x,i)=>pan(String(i+1),x,3.2,18.8,.5,.5,{f:'850 380px Archivo,sans-serif'},Math.PI));
  (cuire.f||[]).forEach(f=>faire(...f));
  // cônes de lumière
  {const g=new THREE.CylinderGeometry(.35,2.3,3.6,18,1,true);g.translate(0,-1.8,0);const m=M.cone=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{j:V.jour},vertexShader:'varying float h;varying vec3 n,w,c;void main(){h=uv.y;c=instanceColor;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);w=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float j;varying float h;varying vec3 n,w,c;void main(){float e=pow(abs(dot(normalize(n),normalize(w))),2.2);gl_FragColor=vec4(c*e*h*h*.085*j,1.);}'});const im=new THREE.InstancedMesh(g,m,LAMPES.length),o=new THREE.Object3D();LAMPES.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);const k=l.y>15&&l.z<10?2.4:1;o.scale.set(k,k,k);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,l.c);});im.frustumCulled=false;scene.add(im);}
  anim.push((dt,E)=>{rouleaux.forEach((r,i)=>r.rotation.z+=dt*4.2*(E.v[i]||0));pales.forEach(p=>p.rotation.x+=dt*2.4*E.jour);});
  return{tour,volants,bacs,synop,BRX,VX};
}
