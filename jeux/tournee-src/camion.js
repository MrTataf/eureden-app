import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {THREE,clamp,lerp,ss,mat,toile,normale,Tas,mergeGeometries} from './util.js';
import {creerCabine} from './cabine.js';
import {peintre,volume,decouper} from './carrosserie.js';
import {M,texte} from './monde.js';
import {haut,dRoute,yard} from './carte.js';
export const EMP=3.75, REM=7.4, ATT=.25; // empattement, attelage→essieux remorque, sellette devant l'essieu arrière
const TM={};
const ext=(pts,larg,b=.07)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:larg-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8});g.translate(0,0,-(larg-2*b)/2);g.rotateY(-Math.PI/2);return g;}; // profil (z,y) extrudé en x
// pneu à rainures (photo de relief dessinée) et jante à dix trous
let pn=null;const flanc=()=>pn||=(()=>{const n=toile(512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);g.fillStyle='#202020';for(const x of[.2,.4,.6,.8])g.fillRect(w*x-9,0,18,h);g.strokeStyle='#303030';g.lineWidth=5;for(let i=0;i<8;i++){const y=i*h/8;for(const[a,b,d]of[[0,.2,16],[.2,.4,-14],[.4,.6,10],[.6,.8,-14],[.8,1,16]]){g.beginPath();g.moveTo(a*w,y+20);g.lineTo(b*w,y+20+d);g.stroke();}}},{brut:1});const c=n.image,d=c.getContext('2d').getImageData(0,0,512,512).data,H=new Float32Array(512*512);for(let i=0;i<H.length;i++)H[i]=d[i*4]/255;const nm=normale(512,(x,y)=>H[(y&511)*512+(x&511)],2.6);nm.anisotropy=8;return nm;})();
function roue(jum){const t=new Tas(),R=.52,G=new THREE.Group();
  const M1=mat(new THREE.MeshStandardMaterial({color:'#1a1b1c',roughness:.94,normalMap:flanc()}));
  const pneu=(x,l)=>{const p=[];for(const[r,q]of[[.29,-.92],[.31,-1],[.4,-1.03],[.47,-1],[.5,-.94],[.515,-.86],[R,-.7],[R,.7],[.515,.86],[.5,.94],[.47,1],[.4,1.03],[.31,1],[.29,.92]])p.push(new THREE.Vector2(r,q*l/2));const g=new THREE.LatheGeometry(p,44);g.rotateZ(-Math.PI/2);const u=g.attributes.uv,P=g.attributes.position;for(let i=0;i<u.count;i++){const r=Math.hypot(P.getY(i),P.getZ(i));u.setXY(i,r>.51?P.getX(i)/l+.5:.5,u.getX(i)*9);}const m=new THREE.Mesh(g,M1);m.position.x=x;m.castShadow=m.receiveShadow=true;G.add(m);
    for(const s of[-1,1]){t.add('pneu',new THREE.TorusGeometry(.435,.006,4,40).rotateY(Math.PI/2),'#26282a',x+s*l*.515,0,0);t.add('pneu',new THREE.TorusGeometry(.35,.008,4,40).rotateY(Math.PI/2),'#232527',x+s*l*.51,0,0);}};
  const jante=(x,l,s,creux)=>{const p=[[.295,l*.5],[.3,l*.46],[.27,l*.4],[.262,l*.1]];if(creux)p.push([.25,-l*.12],[.12,-l*.14],[.1,-l*.1]);else p.push([.24,l*.3],[.15,l*.36],[.12,l*.36]);const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),36);g.rotateZ(-Math.PI/2);t.add('jante',g,'#cfd4d1',x,0,0,0,0,0,[s,1,1]);t.add('jante',g,'#8f9693',x,0,0,0,0,0,[s*.995,1.004,1.004]);
    const f=creux?-l*.13:l*.335;for(let i=0;i<10;i++){const a=i*.6283;const y=Math.cos(a),z=Math.sin(a);t.cyl('pneu','#060708',.026,.026,.012,x+s*(f+(creux?.004:.012)),y*.205,z*.205,12,0,0,Math.PI/2);t.cyl('jante','#e4e8e5',.014,.016,.035,x+s*(f+.03),Math.cos(a+.314)*.15,Math.sin(a+.314)*.15,6,0,0,Math.PI/2);}
    t.cyl('jante','#b9c0bd',.085,.1,.1,x+s*(f+.05),0,0,20,0,0,-s*Math.PI/2);t.cyl('jante','#e4e8e5',.05,.07,.03,x+s*(f+.11),0,0,20,0,0,-s*Math.PI/2);};
  if(jum){for(const s of[-1,1])pneu(s*.165,.29);jante(.165,.29,1,1);jante(-.165,.29,-1,1);}else{pneu(0,.35);jante(0,.35,1,0);jante(0,.35,-1,0);}
  const q=t.fin(TM);G.add(q);return G;}
export function creerCamion(scene,Q){
  const cylX=(t,k,c,r,l,x,y,z,n=18)=>t.cyl(k,c,r,r,l,x,y,z,n,0,0,Math.PI/2), cylZ=(t,k,c,r,l,x,y,z,n=14)=>t.cyl(k,c,r,r,l,x,y,z,n,Math.PI/2);
  const tuyau=(t,k,c,r,p,n=24)=>t.add(k,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),n,r,8),c);
  const arrondi=(w,h,d,r=.04)=>new RoundedBoxGeometry(w,h,d,3,r);
  const std=o=>mat(new THREE.MeshStandardMaterial({vertexColors:true,...o})),phy=o=>mat(new THREE.MeshPhysicalMaterial({vertexColors:true,...o}));
  TM.vert=phy({color:'#0f5236',roughness:.42,metalness:.5,clearcoat:1,clearcoatRoughness:.05});TM.blanc=phy({color:'#eceeeb',roughness:.35,clearcoat:.9,clearcoatRoughness:.08});TM.noir=std({roughness:.62,side:THREE.DoubleSide});TM.laque=phy({roughness:.3,clearcoat:1,clearcoatRoughness:.06});
  TM.pneu=std({roughness:.93});TM.jante=std({roughness:.36,metalness:.9});TM.chrome=std({roughness:.1,metalness:1});TM.verre=phy({color:'#2b3438',roughness:.03,metalness:.7,clearcoat:1});
  TM.phare=std({color:'#fff',roughness:.12,emissive:'#fff1d2',emissiveIntensity:.3});TM.rouge=phy({color:'#b3100e',roughness:.2,clearcoat:1,emissive:'#ff1a10',emissiveIntensity:.12});TM.orange=phy({color:'#ff8a1c',roughness:.25,clearcoat:1,emissive:'#ff7a10',emissiveIntensity:.35});
  TM.clG=phy({color:'#e07a18',roughness:.2,clearcoat:1,emissive:'#ff7a10',emissiveIntensity:0});TM.clD=TM.clG.clone();TM.clD.onBeforeCompile=TM.clG.onBeforeCompile;TM.clD.customProgramCacheKey=TM.clG.customProgramCacheKey;TM.reflet=std({roughness:.35,emissive:'#ffffff',emissiveIntensity:.0});
  const kd=Q&&Q.bas?200:394, VERT='#0e4a32', PEINT={c:VERT,v:1,r:.4,m:.55}, NOIR={c:'#101314',v:.25,r:.6,m:0}, LAQUE={c:'#07090a',v:1,r:.25,m:.1}, VITRE={c:'#46555b',v:1,r:.03,m:.92};
  // ================ tracteur (origine : essieu arrière, au sol ; avant = +z)
  const c=new Tas(), E=EMP;
  // ---- côté de la cabine
  const pc=peintre(2.6,5.36,.25,4.15,kd,PEINT);
  pc.rect(2.6,.2,2.8,.92,.01,NOIR);pc.f(g=>g.arc(E,.52,.74,0,7),{c:'#0b0d0e',v:0,r:.85,m:0,h:96});pc.f(g=>g.arc(E,.52,.76,0,Math.PI),{c:'#15191a',v:.3,r:.5,m:0,h:190},.05);
  pc.joint(g=>{g.moveTo(3.63,1.24);g.lineTo(3.63,3.02);g.quadraticCurveTo(3.63,3.07,3.68,3.07);g.lineTo(4.5,3.03);g.quadraticCurveTo(4.6,3.02,4.63,2.94);g.lineTo(4.9,2.02);g.lineTo(4.9,1.22);});
  pc.joint(g=>{g.moveTo(2.6,1.12);g.lineTo(3.2,1.12);});pc.joint(g=>{g.moveTo(3.5,1.12);g.lineTo(3.5,3.3);g.quadraticCurveTo(3.5,3.42,3.62,3.42);g.lineTo(4.62,3.36);});pc.joint(g=>g.roundRect(2.95,1.22,.42,.62,.04));
  pc.poly([[3.72,1.96],[3.72,2.98],[4.5,2.94],[4.83,1.96]],.09,{...LAQUE,h:118});pc.poly([[3.76,2.0],[3.76,2.94],[4.47,2.905],[4.775,2.0]],.08,{...VITRE,h:104});pc.f(g=>{g.moveTo(4.2,2.0);g.lineTo(4.2,2.93);},LAQUE,.018);
  pc.poly([[3.02,2.2],[3.02,2.84],[3.4,2.84],[3.4,2.2]],.07,{...LAQUE,h:118});pc.poly([[3.05,2.23],[3.05,2.81],[3.37,2.81],[3.37,2.23]],.06,{...VITRE,h:104});
  pc.rect(3.7,1.66,.27,.1,.045,{c:'#06080a',v:.2,r:.5,m:0,h:70});pc.rect(3.72,1.685,.23,.045,.02,{...PEINT,h:215});pc.f(g=>g.arc(4.03,1.71,.014,0,7),{c:'#9aa3a0',v:0,r:.3,m:1});
  for(let i=0;i<13;i++)pc.rect(2.74,2.0+i*.095,.13,.05,.012,{c:'#0a0d0d',v:.1,r:.6,m:0,h:60});
  pc.f(g=>{g.moveTo(3.62,1.5);g.bezierCurveTo(4.1,1.52,4.5,1.6,5.02,1.78);},{c:'rgba(255,255,255,.05)',h:165},.03);
  pc.f(g=>{g.moveTo(2.6,1.2);g.bezierCurveTo(3.4,1.3,4.2,1.35,5.4,1.2);g.lineTo(5.4,1.08);g.bezierCurveTo(4.2,1.22,3.4,1.18,2.6,1.05);},{c:'#79ad38',v:1,r:.4,m:.3});
  pc.crasse(.5,1.75,.62);
  // ---- face avant
  const pf=peintre(-1.34,1.34,.25,4.15,kd,PEINT);
  pf.rect(-1.4,.2,2.8,.5,.01,NOIR);
  pf.poly([[-1.13,1.83],[-1.01,3.1],[1.01,3.1],[1.13,1.83]],.12,{...LAQUE,h:116});pf.poly([[-1.075,2.0],[-.965,3.05],[.965,3.05],[1.075,2.0]],.11,{...VITRE,h:104});
  pf.joint(g=>{g.moveTo(-1.34,1.24);g.lineTo(1.34,1.24);});pf.joint(g=>{g.moveTo(-1.02,1.24);g.quadraticCurveTo(-1.06,1.6,-1.16,1.86);});pf.joint(g=>{g.moveTo(1.02,1.24);g.quadraticCurveTo(1.06,1.6,1.16,1.86);});
  pf.poly([[-.8,1.27],[-.93,1.78],[.93,1.78],[.8,1.27]],.07,{...LAQUE,h:80});pf.poly([[-.74,.74],[-.8,1.2],[.8,1.2],[.74,.74]],.06,{...LAQUE,h:80});
  for(let y=.78;y<1.18;y+=.034)for(let x=-.74+(Math.round(y/.034)&1)*.022;x<.76;x+=.044)pf.f(g=>g.ellipse(x,y,.017,.012,0,0,7),{c:'#1b2122',v:0,r:.55,m:.4,h:128});
  for(const s of[-1,1]){pf.poly([[s*.84,.8],[s*.84,1.2],[s*1.26,1.24],[s*1.26,.86]],.06,{...LAQUE,h:86});pf.rect(s>0?.62:-1.02,.42,.4,.16,.05,{...LAQUE,h:90});pf.f(g=>{g.moveTo(s*1.0,1.3);g.quadraticCurveTo(s*1.12,1.6,s*1.2,1.8);},{c:'#0a0d0d',v:.3,r:.5,m:0,h:80},.03);}
  pf.f(g=>{g.moveTo(-1.34,.7);g.lineTo(1.34,.7);},{c:'#79ad38',v:1,r:.4,m:.3},.035);
  pf.crasse(.4,1.5,.5,[82,76,60]);
  const cabG=volume([[.34,5.0,1.14,.3,4.44],[.42,5.17,1.2,.32,4.42],[.62,5.24,1.24,.32,4.42],[.99,5.235,1.25,.31,4.42]]),
    hautG=volume([[.985,5.235,1.25,.31,2.77],[1.24,5.23,1.25,.31,2.77],[1.75,5.2,1.25,.31,2.77],[1.95,5.16,1.25,.31,2.77],[2.3,5.07,1.248,.32,2.77],[2.7,4.945,1.24,.33,2.77],[3.05,4.83,1.23,.34,2.77],[3.25,4.73,1.215,.36,2.77],[3.45,4.57,1.19,.4,2.78],[3.62,4.35,1.15,.44,2.79],[3.76,4.05,1.09,.46,2.8],[3.87,3.7,1.01,.44,2.82],[3.94,3.35,.92,.25,2.85]]);
  const mF=pf.fin(),mC=pc.fin();const dess={av:{p:pf,m:mF,axe:'x'},co:{p:pc,m:mC,axe:'z'},dos:{p:pf,m:TM.dos=mat(new THREE.MeshPhysicalMaterial({color:VERT,roughness:.45,metalness:.5,clearcoat:1,clearcoatRoughness:.1})),axe:'x'},choix:(n)=>n.z<-.7?'dos':Math.abs(n.x)>.74?'co':'av'};
  // ---- phares : boîtier noir, projecteurs, trait de jour
  for(const s of[-1,1]){const cl=s>0?'clG':'clD';
    for(const[x,r]of[[.955,.062],[1.1,.055]]){cylZ(c,'chrome','#dfe4e2',r+.012,.05,s*x,1.0,E+(x>1?1.375:1.44),22);cylZ(c,'phare','#fff',r,.02,s*x,1.0,E+(x>1?1.402:1.467),22);}
    c.add('phare',arrondi(.3,.022,.03,.01),'#fff',s*1.0,1.145,E+1.425,0,s*.22);c.add('phare',arrondi(.022,.2,.03,.01),'#fff',s*.868,1.05,E+1.462);c.add(cl,arrondi(.1,.06,.04,.015),'#fff',s*1.165,1.1,E+1.305,0,s*.75);
    cylZ(c,'phare','#fff',.045,.03,s*.82,.5,E+1.43,18);
    // rétroviseurs, bras, vitres
    c.add('laque',arrondi(.2,.58,.27,.07),'#0c0f10',s*1.5,2.52,E+1.03);c.add('laque',arrondi(.2,.25,.26,.06),'#0c0f10',s*1.5,2.05,E+1.02);c.add('noir',arrondi(.34,.05,.07,.02),'#14181a',s*1.32,2.8,E+1.05);c.add('noir',arrondi(.3,.05,.07,.02),'#14181a',s*1.32,2.17,E+1.05);c.box('verre','#fff',.16,.5,.01,s*1.5,2.52,E+.89);c.box('verre','#fff',.16,.19,.01,s*1.5,2.05,E+.885);c.add(cl,arrondi(.02,.03,.12,.008),'#fff',s*1.605,2.3,E+1.06);
    // marchepied, passage de roue, carénage, réservoirs
    for(const[y,w]of[[.42,.2],[.72,.17],[.98,.13]]){c.add('noir',arrondi(w,.05,.56,.02),'#1b1f20',s*(1.24-w/2),y,E-.95);c.box('jante','#a6aeab',w*.8,.012,.48,s*(1.235-w/2),y+.03,E-.95);}
    c.add('noir',new THREE.CylinderGeometry(.68,.68,.36,22,1,true,0,Math.PI).rotateZ(Math.PI/2),'#101314',s*1.05,.52,E);
    c.add('vert',arrondi(.05,.62,1.35,.02),'#fff',s*1.215,.9,1.75);c.add('noir',arrondi(.05,.16,1.35,.02),'#15191a',s*1.21,.5,1.75);c.box('noir','#050707',.006,.62,.012,s*1.242,.9,1.95);
    const r=new THREE.CapsuleGeometry(.3,.6,6,20);r.rotateX(Math.PI/2);c.add('jante',r,'#d9dddb',s*.85,.76,E-2.0);
    // garde-boue arrière et bavette
    c.add('noir',new THREE.CylinderGeometry(.62,.62,.62,22,1,true,.1,Math.PI-.2).rotateZ(Math.PI/2),'#121516',s*.92,.52,0);c.box('noir','#0f1213',.6,.42,.015,s*.92,.42,-.72,.06);
    c.add('noir',arrondi(.44,.13,.08,.02),'#14181a',s*.92,.82,-.98);for(let i=0;i<3;i++)c.add(i===2?cl:'rouge',new THREE.CylinderGeometry(.042,.042,.02,16).rotateX(Math.PI/2),'#fff',s*(.8+i*.115),.82,-1.025);
    c.box('noir','#22282a',.09,.26,E+1.4,s*.42,.82,E/2-.55);c.add('orange',arrondi(.03,.04,.1,.01),'#fff',s*1.245,1.02,1.75);
    // pare-soleil, feux de gabarit, avertisseurs
    c.add('orange',arrondi(.13,.035,.04,.012),'#fff',s*.82,3.5,E+.69,-.7);c.add('orange',arrondi(.13,.035,.04,.012),'#fff',s*.3,3.515,E+.73,-.7);cylZ(c,'chrome','#e8ecea',.03,.5,s*.62,3.9,E-.1,12);c.add('chrome',new THREE.CylinderGeometry(.075,.03,.16,16,1,true).rotateX(Math.PI/2),'#e8ecea',s*.62,3.9,E+.22);
    tuyau(c,'noir','#0b0e0f',.012,[[s*.5,1.87,E+1.44],[s*.3,1.93,E+1.43],[s*.05-.25,2.02,E+1.405]],8);}
  {const g=new RoundedBoxGeometry(2.16,.24,.03,3,.014),q=new THREE.BoxGeometry(2.16,.24,.02,24,1,1);for(const h of[q]){const p=h.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-p.getX(i)**2*.1);h.computeVertexNormals();}c.add('laque',q,'#0b0e0f',0,3.13,E+1.17,.42);for(const x of[-.7,0,.7])c.box('noir','#0b0e0f',.03,.04,.16,x,3.2,E+1.08-x*x*.1);}
  for(let i=0;i<5;i++){const y=1.33+i*.092;c.add('chrome',arrondi(1.56+i*.045,.022,.035,.01),'#aeb6b3',0,y,E+1.492-i*.006);}c.add('chrome',arrondi(.34,.11,.03,.02),'#e6ebe8',0,1.86,E+1.425,-.1);
  c.box('blanc','#fff',.52,.11,.012,0,.6,E+1.497);c.box('noir','#1c3f94',.045,.11,.014,-.238,.6,E+1.497);c.box('noir','#1c3f94',.045,.11,.014,.238,.6,E+1.497);
  // châssis, sellette, flexibles, échappement, passerelle
  c.box('noir','#1d2224',.9,.05,1.5,0,1.0,1.75);c.box('jante','#8b938f',1.7,.03,.95,0,1.02,2.2);for(let i=0;i<9;i++)c.box('jante','#6d7572',1.7,.012,.02,0,1.042,1.78+i*.105);
  c.cyl('noir','#23292b',.5,.56,.09,0,1.12,.12,30);c.box('noir','#1b2021',1.0,.14,.8,0,1.02,.1);c.box('noir','#0c0f10',.12,.1,.6,0,1.13,-.2);for(const s of[-1,1])cylX(c,'noir','#2a3032',.17,.42,s*.36,.72,.75,16);
  cylX(c,'noir','#1c2122',.1,1.7,0,.52,0,14);cylX(c,'noir','#1c2122',.08,1.8,0,.52,E,14);c.add('noir',new THREE.SphereGeometry(.24,16,12),'#1c2122',0,.52,0);cylZ(c,'noir','#30383a',.06,2.6,0,.62,1.3);
  tuyau(c,'jante','#8f9794',.075,[[.98,.6,1.1],[1.0,.9,2.55],[1.02,1.6,2.62],[1.02,3.0,2.63],[1.02,3.55,2.6],[1.02,3.7,2.42]],36);c.cyl('chrome','#cfd5d2',.115,.115,1.3,1.02,2.2,2.63,18);for(let i=0;i<7;i++)c.cyl('noir','#1a1f20',.118,.118,.03,1.02,1.7+i*.17,2.63,18);
  [['#b3241c',-.34],['#c9a21c',-.2],['#15191a',-.06],['#1d4f96',.08]].forEach(([k,x],i)=>{const p=[];for(let j=0;j<=90;j++){const u=j/90,a=u*44;p.push([x+Math.cos(a)*.045*(u<.05||u>.95?0:1),2.05-Math.sin(u*Math.PI)*.62-u*.35,2.66-u*1.05+Math.sin(a)*.045]);}tuyau(c,'noir',k,.012,p,260);});c.box('noir','#15191a',.7,.16,.08,-.12,2.08,2.72);
  const tract=new THREE.Group(),cais=c.fin(TM);cais.add(decouper(cabG,dess),decouper(hautG,dess));tract.add(cais);
  const lettre=(s,w,h,coul,p,x,y,z,ry,o={})=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(new THREE.MeshPhysicalMaterial({map:texte(s,{w:1024,h:Math.round(1024*h/w),f:`850 ${Math.round(1024*h/w*.86)}px Archivo,sans-serif`,c:coul}),transparent:true,roughness:.3,clearcoat:.8,clearcoatRoughness:.08,polygonOffset:true,polygonOffsetFactor:-2,...o})));m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;p.add(m);return m;};
  for(const s of[-1,1])lettre('EUREDEN',.86,.17,'#eef3ee',cais,s*1.256,1.47,E+.42,s*Math.PI/2);
  const caisse=cais;
  const {cab,volI,tableau,balais,uP:pareB,miroir}=creerCabine(tract,TM,E,Q);
  // ================ remorque-citerne (origine : sellette ; l'arrière est vers -z)
  const t=new Tas(), L=10.4, z0=1.35, zr=z0-L;
  const BL={c:'#e9ebe7',v:.95,r:.34,m:0}, ALU={c:'#a9b0ad',v:0,r:.42,m:.85}, kr=Q&&Q.bas?190:360;
  {const pz=peintre(zr,z0,1.08,3.98,kr,BL);
    // vagues vertes, sans marque existante
    pz.f(g=>{g.moveTo(zr-.1,1.0);g.lineTo(zr-.1,2.62);g.bezierCurveTo(zr+2.6,2.5,zr+4.6,1.95,z0+.1,1.86);g.lineTo(z0+.1,1.0);},{c:'#79ad38',v:.95,r:.34,m:0});
    pz.f(g=>{g.moveTo(zr-.1,1.0);g.lineTo(zr-.1,2.45);g.bezierCurveTo(zr+2.8,2.3,zr+5.2,1.74,z0+.1,1.76);g.lineTo(z0+.1,1.0);},{c:'#125a3c',v:.95,r:.34,m:0});
    pz.f(g=>{g.moveTo(zr-.1,1.0);g.lineTo(zr-.1,1.74);g.lineTo(z0+.1,1.74);g.lineTo(z0+.1,1.0);},{...ALU,h:120});
    for(let i=0;i<=6;i++){const z=zr+.06+i*(L-.12)/6;pz.f(g=>g.rect(z-.045,1.74,.09,2.2),{h:200});pz.joint(g=>{g.moveTo(z-.05,1.76);g.lineTo(z-.05,3.9);});pz.joint(g=>{g.moveTo(z+.05,1.76);g.lineTo(z+.05,3.9);});for(let y=1.84;y<3.8;y+=.11)for(const o of[-.028,.028])pz.f(g=>g.arc(z+o,y,.008,0,7),{c:'rgba(120,128,124,.6)',h:240});
      if(i<6)for(let k=1;k<3;k++)pz.f(g=>{g.moveTo(z+k*.577,1.2);g.lineTo(z+k*.577,1.72);},{c:'#7e8683',h:180},.03);}
    pz.f(g=>g.rect(zr,3.62,L,.09),{h:176});pz.f(g=>g.rect(zr,1.72,L,.05),{...ALU,h:210});
    for(let z=zr+.14;z<z0-.3;z+=.62)pz.rect(z,1.79,.5,.05,.004,{c:'#f4f6f2',v:0,r:.25,m:.2});
    pz.crasse(1.15,2.35,.7,[96,84,64],[...Array(16)].map((_,i)=>[zr+.3+i*.66,3.62,.5+(i*7%5)*.22,.025+(i%3)*.02]));
    const pd=pz.fin({f:1.4});
    // le même dessin de l'autre côté, avec les lettres dans le bon sens
    const cu=peintre(-1.34,1.34,1.08,3.98,kr,{...BL});
    cu.f(g=>{g.moveTo(-1.4,1);g.lineTo(-1.4,2.62);g.lineTo(1.4,2.62);g.lineTo(1.4,1);},{c:'#79ad38'});cu.rect(-1.4,1,2.8,1.47,0,{c:'#125a3c'});cu.rect(-1.4,1.0,2.8,.74,0,{...ALU,h:120});
    cu.joint(g=>g.roundRect(-1.1,1.82,2.2,1.72,.08));cu.f(g=>g.roundRect(-1.17,1.75,2.34,1.86,.1),{h:195},.05);for(const s of[-1,1])for(const y of[2.05,2.7,3.3]){cu.rect(s*1.13-.06,y,.12,.05,.01,{...ALU,h:230});}
    cu.texte('EUREDEN',.42,2.86,.27,'#125a3c',{r:.34,v:.95});for(const[x,n]of[[-.92,'80'],[-.6,'90']]){cu.f(g=>g.arc(x,2.0,.13,0,7),{c:'#f6f6f2',v:0,r:.5,m:0});cu.f(g=>g.arc(x,2.0,.122,0,7),{c:'#c01818'},.022);cu.texte(n,x,1.995,.13,'#101010');}
    for(let x=-1.2;x<1.2;x+=.3)cu.rect(x+.02,3.68,.26,.05,.004,{c:'#c3201a',v:0,r:.3,m:.1});for(const s of[-1,1])for(let y=1.8;y<3.6;y+=.3)cu.rect(s*1.2-.025,y,.05,.26,.004,{c:'#c3201a',v:0,r:.3,m:.1});
    cu.crasse(1.2,2.9,.95,[92,82,64],[...Array(9)].map((_,i)=>[-1.1+i*.27,3.6,.6+(i*5%4)*.25,.03]));const mc=cu.fin({f:1.4});
    const mt=mat(new THREE.MeshPhysicalMaterial({color:'#dcdfda',roughness:.42,clearcoat:.6,clearcoatRoughness:.15}));
    const w=1.255,s=new THREE.Shape();s.moveTo(-.5,1.12);s.lineTo(.5,1.12);s.lineTo(w,1.74);s.lineTo(w,3.45);s.bezierCurveTo(w,3.74,w-.12,3.88,w-.4,3.92);s.lineTo(-w+.4,3.92);s.bezierCurveTo(-w+.12,3.88,-w,3.74,-w,3.45);s.lineTo(-w,1.74);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:L-.2,bevelEnabled:true,bevelSize:.05,bevelOffset:-.05,bevelThickness:.1,bevelSegments:4,curveSegments:10});g.translate(0,0,zr+.1);
    var citerne=decouper(g,{cg:{p:pz,m:pd,axe:'z'},cd:{p:pz,m:pd,axe:'z'},cu:{p:cu,m:mc,axe:'-x'},to:{p:cu,m:mt,axe:'x'},choix:n=>n.z<-.6?'cu':n.y>.55||n.y<-.9||n.z>.6?'to':n.x>0?'cg':'cd'});}
  const E2=-REM;
  for(const s of[-1,1]){const cl=s>0?'clG':'clD';
    // longerons, protections latérales, béquilles, coffre
    t.box('noir','#23282a',.12,.24,L-1.4,s*.45,1.02,zr+(L-1.4)/2+.1);for(const y of[.62,.86])t.add('jante',arrondi(.03,.1,3.5,.012),'#b6bdba',s*1.2,y,-2.75);for(const z of[-1.2,-2.7,-4.3])t.box('jante','#9aa19e',.04,.55,.07,s*1.17,.86,z);
    t.box('noir','#2c3335',.13,.72,.13,s*.78,.78,-1.15);t.box('noir','#1a1f20',.32,.04,.3,s*.78,.36,-1.15);t.add('noir',arrondi(.5,.42,.62,.03),'#171b1c',s*.92,.82,-1.95);
    for(let i=0;i<5;i++)t.add('orange',arrondi(.025,.045,.1,.01),'#fff',s*1.262,1.16,z0-.7-i*2.1);
    // rampe et trappes du toit
    cylZ(t,'jante','#c3c9c6',.022,9,s*.52,4.32,z0-5.2,10);for(let i=0;i<=8;i++)t.cyl('jante','#c3c9c6',.018,.018,.42,s*.52,4.11,z0-.8-i*1.1,8);
    // ailes, bavettes, essieux
    for(let i=0;i<3;i++)t.add('noir',new THREE.CylinderGeometry(.63,.63,.46,20,1,true,.28,Math.PI-.56).rotateZ(Math.PI/2),'#14181a',s*1.02,.5,E2+(1-i)*1.32);t.box('noir','#0e1112',.5,.44,.016,s*1.02,.42,zr+.32,.05);t.box('blanc','#fff',.3,.05,.018,s*1.02,.3,zr+.31,.05);
    // feux arrière : trois lentilles rondes par côté
    t.add('laque',arrondi(.6,.19,.09,.03),'#0d1011',s*.9,.94,zr-.06);[['rouge',.72],['rouge',.88],[cl,1.05]].forEach(([k,x])=>{t.add('chrome',new THREE.CylinderGeometry(.074,.074,.02,22).rotateX(Math.PI/2),'#8d9592',s*x,.94,zr-.105);t.add(k,new THREE.CylinderGeometry(.064,.066,.025,22).rotateX(Math.PI/2),'#fff',s*x,.94,zr-.113);t.add('noir',new THREE.TorusGeometry(.036,.006,6,18),'#3a0a08',s*x,.94,zr-.127);});
    t.add('rouge',arrondi(.05,.1,.05,.015),'#fff',s*1.24,3.78,zr+.02);t.add('orange',arrondi(.04,.07,.05,.012),'#fff',s*1.17,.86,zr-.03);
    t.box('jante','#9aa19e',.06,.4,.08,s*.8,.66,zr+.02);t.box('jante','#c9cecb',.05,2.0,.05,s*1.25,2.72,zr-.015);}
  t.add('jante',arrondi(2.36,.13,.1,.03),'#aab1ae',0,.47,zr-.02);for(let i=0;i<8;i++)t.box(i%2?'blanc':'rouge','#fff',.29,.09,.012,-1.02+i*.292,.47,zr-.076);t.box('noir','#1b2021',2.44,.2,.1,0,1.12,zr-.02);
  t.box('blanc','#fff',.52,.11,.015,-.42,.68,zr-.05);t.box('noir','#1c3f94',.045,.11,.017,-.66,.68,zr-.05);t.box('noir','#1c3f94',.045,.11,.017,-.18,.68,zr-.05);t.box('noir','#1b2021',.6,.18,.02,-.42,.68,zr-.035);
  for(let i=0;i<3;i++){cylX(t,'noir','#1c2122',.075,2.0,0,.52,E2+(1-i)*1.32,12);t.cyl('noir','#23292b',.13,.13,.3,.5,.72,E2+(1-i)*1.32+.2,14);t.cyl('noir','#23292b',.13,.13,.3,-.5,.72,E2+(1-i)*1.32+.2,14);}
  cylX(t,'noir','#2a3032',.2,1.1,0,.75,-3.9,18);
  // vis du fond, sous la trémie
  cylZ(t,'jante','#aab1ae',.17,L-.3,0,1.02,z0-L/2,18);for(let i=0;i<7;i++)cylZ(t,'noir','#3a4143',.185,.05,0,1.02,z0-.6-i*1.5,18);t.add('noir',arrondi(.34,.34,.4,.05),'#1f6a47',0,1.0,z0+.02);
  // toit : passerelle et trappes à volant
  t.box('jante','#8d9592',.8,.035,9.2,0,3.945,z0-5.2);for(let i=0;i<30;i++)t.box('jante','#6f7774',.8,.012,.03,0,3.968,z0-.75-i*.305);for(let i=0;i<6;i++){const z=z0-1.2-i*1.62;t.cyl('jante','#cfd4d1',.34,.36,.1,0,3.99,z,26);t.cyl('blanc','#fff',.33,.34,.05,0,4.06,z,26);t.add('noir',new THREE.TorusGeometry(.09,.012,6,18).rotateX(Math.PI/2),'#2a3032',.12,4.12,z);}
  // colonne de vidange et échelle
  t.box('noir','#24292b',.34,.2,.1,0,4.05,z0-3.6);t.cyl('jante','#c6ccc9',.15,.15,2.75,0,2.75,zr-.2,20);for(const y of[1.75,2.5,3.3,3.9])t.cyl('noir','#24292b',.165,.165,.06,0,y,zr-.2,20);t.add('laque',arrondi(.36,.34,.34,.06),'#125a3c',0,1.36,zr-.2);cylX(t,'noir','#1a1f20',.11,.32,.3,1.36,zr-.2,18);t.cyl('noir','#24292b',.21,.21,.22,0,4.06,zr-.2,18);for(const y of[2.1,3.0])t.box('jante','#8d9592',.3,.05,.2,0,y,zr-.08);
  for(const x of[-1.0,-.62])t.cyl('jante','#c9cecb',.02,.02,2.75,x,2.68,zr-.16,8);for(let i=0;i<9;i++)cylX(t,'jante','#c9cecb',.016,.4,-.81,1.42+i*.31,zr-.16,8);for(const y of[1.6,3.7])for(const x of[-1.0,-.62])t.box('jante','#9aa19e',.03,.03,.14,x,y,zr-.09);
  tuyau(t,'noir','#101415',.03,[[.6,1.1,zr-.08],[.75,1.7,zr-.12],[.62,2.6,zr-.1],[.3,3.6,zr-.12],[.16,4.0,zr-.18]],24);
  const rem=new THREE.Group(),bac=t.fin(TM);bac.add(citerne);rem.add(bac);
  for(const s of[-1,1]){lettre('EUREDEN',5.2,.98,'#125a3c',bac,s*1.268,2.98,z0-L/2+.6,s*Math.PI/2);lettre('Nutrition animale',2.6,.3,'#eef4ea',bac,s*1.268,1.99,zr+1.75,s*Math.PI/2);}
  // la vis : un seul tube fixé à l'arrière, longueur fixe ; il se lève, puis tourne vers le silo
  const LV=10.1,HV=4.27,bras=new THREE.Group(),bec=new THREE.Group();{const a=new Tas(),d=new Tas();
    a.cyl('jante','#d3d8d5',.15,.15,LV,0,0,LV/2,18,Math.PI/2);for(let z=.4;z<LV-.6;z+=1.55)a.cyl('noir','#24292b',.172,.172,.1,0,0,z,16,Math.PI/2);a.cyl('laque','#125a3c',.165,.165,.7,0,0,LV-.6,16,Math.PI/2);
    a.box('jante','#aab1ae',.05,.05,LV*.62,0,.42,LV*.42);for(let k=0;k<7;k++)a.box('jante','#aab1ae',.035,.44,.035,0,.21,1.2+k*1.02,k%2?.7:-.7);
    a.cyl('noir','#24292b',.22,.22,.44,0,0,0,18,0,0,Math.PI/2);
    d.cyl('noir','#1d2224',.18,.16,.62,0,-.24,0,16);d.cyl('noir','#24292b',.2,.2,.1,0,.08,0,16);
    bras.add(a.fin(TM));bec.add(d.fin(TM));bec.position.z=LV;bras.add(bec);bras.position.set(0,HV,z0-L-.2);bac.add(bras);}
  const vP=new THREE.Vector3(),plie=()=>{bras.rotation.set(0,0,0);bec.rotation.x=-Math.PI/2;};plie();
  // k : 0 = couchée sur le toit, 1 = au-dessus du point visé
  const vis=(k,but)=>{if(!but||k<=0)return plie();
    bac.updateWorldMatrix(true,false);vP.set(...but);bac.worldToLocal(vP).sub(bras.position);const ho=Math.hypot(vP.x,vP.z),p=Math.max(Math.acos(clamp(ho/LV,0,1)),Math.asin(clamp((vP.y+.55)/LV,0,1))),y=Math.atan2(vP.x,vP.z);
    const up=ss(0,.62,k),to=ss(.34,1,k);bras.rotation.set(-p*up,y*to,0,'YXZ');bec.rotation.x=lerp(-Math.PI/2,p,ss(0,.7,k));};
  const bout=o=>{bec.updateWorldMatrix(true,false);return o.set(0,-.56,0).applyMatrix4(bec.matrixWorld);};
  // roues
  const R1=roue(false),R2=roue(true),roues=[];const poser=(p,m,x,z,av)=>{const pv=new THREE.Group(),g=m.clone();pv.position.set(x,.52,z);pv.add(g);p.add(pv);roues.push({pv,g,av,x,z,p});};
  for(const s of[-1,1]){poser(tract,R1,s*1.06,E,1);poser(tract,R2,s*.92,0);for(let i=0;i<3;i++)poser(rem,R1,s*1.04,-REM+(1-i)*1.32);}
  scene.add(tract,rem);
  // halo des feux
  const halo=toile(128,(g,n)=>{const d=g.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.15,'rgba(255,255,255,.55)');d.addColorStop(.4,'rgba(255,255,255,.13)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,n,n);},{fixe:1});
  const lum=(p,c,x,y,z,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));m.position.set(x,y,z);m.scale.setScalar(s);p.add(m);return m;};
  const hp=[-1,1].map(s=>lum(caisse,'#fff0cf',s*.88,1.2,E+1.6,1.7)),hr=[-1,1].map(s=>lum(bac,'#ff2418',s*1.02,1,z0-L-.3,1.1));
  const spot=new THREE.SpotLight('#ffeccb',0,140,.52,.75,1.15);spot.position.set(0,1.35,E+1.3);spot.target.position.set(-.6,-.9,E+22);tract.add(spot,spot.target);
  return {vis,bout,pareB,miroir,cab,volI,balais,tableau,tract,rem,caisse,bac,roues,hp,hr,spot,TM,halo,z0,L};
}
// ---------------- conduite
export class Conduite{
  constructor(v){this.v=v;this.raz(0,0,0);}
  raz(x,z,a){Object.assign(this,{x,z,a,at:a,v0:0,vit:0,lat:0,vol:0,om:0,ro:0,rov:0,ta:0,tav:0,rot:0,rob:0,robv:0,tr:0,rapport:1,tours:.2,choc:0,sol:0,gliss:0,frein:0,acc:0,g:0,cy:null,ty:null});this.placer(1);}
  hitch(){return[this.x+Math.sin(this.a)*ATT,this.z+Math.cos(this.a)*ATT];}
  points(){const s=Math.sin(this.a),c=Math.cos(this.a),[hx,hz]=this.hitch(),S=Math.sin(this.at),C=Math.cos(this.at),p=[[this.x+s*(EMP+.5),this.z+c*(EMP+.5),1.15,0],[this.x+s*(EMP-1.2),this.z+c*(EMP-1.2),1.15,0]];for(const d of[.2,-2.2,-4.6,-7,-8.1])p.push([hx+S*d,hz+C*d,1.2,1]);return p;}
  pas(dt,cmd,meteo){
    const {gaz,frein,dir}=cmd;this.frein=frein>0&&this.vit>.3||frein>0&&gaz===0&&Math.abs(this.vit)<.1;
    // sol sous les roues
    const d=Math.min(dRoute(this.x,this.z),yard(this.x,this.z)),hors=ss(.2,1.6,d);this.sol=hors;const haie=M.haieA(this.x+Math.sin(this.a)*4,this.z+Math.cos(this.a)*4);
    const grip=lerp(lerp(8.2,5.6,meteo),4.4,hors), ps=(haut(this.x+Math.sin(this.a)*3,this.z+Math.cos(this.a)*3)-haut(this.x-Math.sin(this.a)*3,this.z-Math.cos(this.a)*3))/6;
    // moteur : beaucoup de couple en bas, plafond vers 90 km/h
    const V=Math.abs(this.vit),charge=this.charge||0,mx=25.5;let F=0;const marche=this.vit<-.05||(this.vit<.4&&frein>0&&gaz===0);
    if(gaz>0){if(this.vit<-.2)F=6*gaz;else F=gaz*Math.min(3.2-charge*1.1,(36-charge*9)/Math.max(V,1))*(1-ss(mx-4,mx,V));}
    if(frein>0){if(this.vit>.35)F-=frein*lerp(6.8,4.4,meteo)*(1-charge*.16);else if(gaz===0)F-=frein*1.7*(1-ss(3,4.2,V));}
    F-=Math.sign(this.vit)*(.12+.0032*V*V*.42+hors*(.8+V*.13)+(haie?5:0));F-=9.81*ps*.72;if(gaz===0&&frein===0)F-=Math.sign(this.vit)*(.24+.34*ss(4,12,V));
    const av=this.vit;this.vit+=F*dt;if(av*this.vit<0&&gaz===0&&frein===0||Math.abs(this.vit)<.05&&gaz===0&&frein===0&&Math.abs(ps)<.08)this.vit=0;this.acc=lerp(this.acc,(this.vit-av)/dt,1-Math.exp(-dt*8));
    // volant : moins de braquage quand ça va vite
    const mxd=lerp(.68,.075,Math.pow(clamp(V/24,0,1),.62)), but=dir*mxd, vt=(Math.sign(but-this.vol)===Math.sign(this.vol)||Math.abs(this.vol)<.01?.95:2)*lerp(1.15,.5,clamp(V/24,0,1));this.vol+=clamp(but-this.vol,-vt*dt,vt*dt);
    let om=-this.vit*Math.tan(this.vol)/EMP;const al=Math.abs(om*this.vit);this.gliss=al>grip?1-grip/al:0;if(this.gliss){om*=1-this.gliss*.85;this.vit*=1-dt*.35*this.gliss;}this.om=lerp(this.om,om,1-Math.exp(-dt*9));this.g=this.om*this.vit;
    this.a+=this.om*dt;this.x+=Math.sin(this.a)*this.vit*dt;this.z+=Math.cos(this.a)*this.vit*dt;
    let e=this.a-this.at;this.at+=(this.vit*Math.sin(e)/REM+this.om*ATT*Math.cos(e)/REM)*dt;e=this.a-this.at;if(Math.abs(e)>1.35)this.at=this.a-Math.sign(e)*1.35;
    // chocs
    this.choc*=Math.exp(-dt*6);let coup=0;
    for(const[px,pz,r,rm]of this.points())for(const o of M.pres(px,pz)){let nx,nz,pen;if(o.r){nx=px-o.x;nz=pz-o.z;const l=Math.hypot(nx,nz)||1;pen=o.r+r-l;nx/=l;nz/=l;}else{const c=Math.cos(o.a),s=Math.sin(o.a),dx=px-o.x,dz=pz-o.z,lx=dx*c-dz*s,lz=dx*s+dz*c,qx=clamp(lx,-o.w/2,o.w/2),qz=clamp(lz,-o.d/2,o.d/2);let ex=lx-qx,ez=lz-qz,l=Math.hypot(ex,ez);if(l<.001){const a=o.w/2-Math.abs(lx),b=o.d/2-Math.abs(lz);if(a<b){ex=Math.sign(lx)||1;ez=0;pen=r+a;}else{ez=Math.sign(lz)||1;ex=0;pen=r+b;}}else{pen=r-l;ex/=l;ez/=l;}nx=ex*c+ez*s;nz=-ex*s+ez*c;}
      if(pen>0){this.x+=nx*pen;this.z+=nz*pen;const a=rm?this.at:this.a,vn=-(Math.sin(a)*nx+Math.cos(a)*nz)*this.vit;if(vn>0){coup=Math.max(coup,vn);this.vit*=1-clamp(vn/(V+.5),0,1)*.92;}else this.vit*=.98;if(rm)this.at+=(nx*Math.cos(this.at)-nz*Math.sin(this.at))*-.004;}}
    for(const k of['x','z'])if(Math.abs(this[k])>782){this[k]=Math.sign(this[k])*782;this.vit*=.9;}
    if(coup>1)this.choc=Math.max(this.choc,coup);
    // moteur : tours et rapport (pour le son)
    const P=[0,3.2,5.6,8.6,12.2,16.6,21.6,30];let r=this.rapport;if(V>P[r]*.94&&r<7)r++;else if(r>1&&V<P[r-1]*.72)r--;if(r!==this.rapport){this.rapport=r;this.passe=.32;}this.passe=Math.max(0,(this.passe||0)-dt);const tb=this.passe?.35:clamp(V/P[r],.2,1);this.tours=lerp(this.tours,Math.max(.2,tb*.8+gaz*.12),1-Math.exp(-dt*7));
    this.gaz=gaz;this.placer(dt);return coup;
  }
  placer(dt){const v=this.v;if(!v)return;const s=Math.sin(this.a),c=Math.cos(this.a);const H=(x,z,a,b,w)=>{const S=Math.sin(a),C=Math.cos(a);return[haut(x+S*b-C*w,z+C*b+S*w),haut(x+S*b+C*w,z+C*b-S*w)];};
    // tracteur : hauteur des 4 roues → assiette
    const f=H(this.x,this.z,this.a,EMP,1),r=H(this.x,this.z,this.a,0,1),hf=(f[0]+f[1])/2,hr=(r[0]+r[1])/2;const lis=this.cy==null?1:1-Math.exp(-dt*18),L=(a,b)=>a==null?b:lerp(a,b,lis);
    this.cy=L(this.cy,hr);this.cp=L(this.cp,Math.atan2(hr-hf,EMP));this.cr=L(this.cr,Math.atan2((r[1]-r[0]+f[1]-f[0])/2,2));
    v.tract.position.set(this.x,this.cy+.02,this.z);v.tract.rotation.set(this.cp,this.a,this.cr,'YXZ');
    const[hx,hz]=this.hitch(),hh=this.cy-Math.sin(this.cp)*ATT,S=Math.sin(this.at),C=Math.cos(this.at),b=H(hx-S*REM,hz-C*REM,this.at,0,1);const tp=L(this.tp,Math.atan2((b[0]+b[1])/2-hh,REM)),tr=L(this.trr,Math.atan2(b[1]-b[0],2));this.tp=tp;this.trr=tr;
    v.rem.position.set(hx,hh+.02,hz);v.rem.rotation.set(tp,this.at,tr,'YXZ');
    // suspension : roulis et tangage amortis
    if(dt<1){const ch=1+(this.charge||0)*.6,k=(p,vv,but,ra,am)=>{this[vv]+=((but-this[p])*ra-this[vv]*am)*dt;this[p]+=this[vv]*dt;};const bos=this.sol*Math.min(1,Math.abs(this.vit)/9);const br=bos*(Math.sin(this.x*2.1+this.z*1.3)*.02);
      k('ro','rov',clamp(this.g*.0062,-.07,.07)+br,60,9);k('ta','tav',clamp(-this.acc*.0075,-.035,.035)+br*.5,70,9);k('rob','robv',clamp(this.g*.0085*ch,-.1,.1)+br,26,5);}
    v.caisse.rotation.set(this.ta,0,this.ro);v.cab.rotation.copy(v.caisse.rotation);v.volI.rotation.z=this.vol/.68*4.2;v.bac.rotation.set(this.ta*.25,0,this.rob);v.bac.position.y=Math.abs(this.rob)*.1;
    this.rot+=this.vit*dt/.52;for(const q of v.roues){q.g.rotation.x=this.rot;if(q.av)q.pv.rotation.y=-this.vol;}
  }
}
