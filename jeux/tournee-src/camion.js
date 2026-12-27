import {THREE,clamp,lerp,ss,mat,toile,Tas,mergeGeometries} from './util.js';
import {M,texte} from './monde.js';
import {haut,dRoute,yard} from './carte.js';
export const EMP=3.75, REM=7.4, ATT=.25; // empattement, attelage→essieux remorque, sellette devant l'essieu arrière
const TM={};
const ext=(pts,larg,b=.07)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:larg-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8});g.translate(0,0,-(larg-2*b)/2);g.rotateY(-Math.PI/2);return g;}; // profil (z,y) extrudé en x
function roue(jum){const t=new Tas(),l=jum?.62:.34;const p=[];const R=.52;for(const[r,x]of[[.3,-1],[.46,-1],[.505,-.86],[R,-.6],[R,-.12],[.5,-.08],[.5,.08],[R,.12],[R,.6],[.505,.86],[.46,1],[.3,1]])p.push(new THREE.Vector2(r,x*l/2));const g=new THREE.LatheGeometry(p,30);g.rotateZ(Math.PI/2);t.add('pneu',g,'#191a1b');
  for(let i=0;i<30;i++)t.box('pneu','#101112',l*.94,.022,.03,0,Math.cos(i*.2094)*R,Math.sin(i*.2094)*R,i*.2094);
  for(const s of[-1,1]){t.cyl('jante','#c9cecc',.31,.31,.05,s*l*.36,0,0,24,0,0,Math.PI/2);t.cyl('jante','#8c9391',.2,.24,.1,s*l*.42,0,0,18,0,0,s*Math.PI/2);t.cyl('jante','#e3e6e4',.09,.11,.14,s*l*.46,0,0,14,0,0,s*-Math.PI/2);for(let i=0;i<10;i++){const a=i*.628;t.cyl('jante','#50585a',.018,.018,.06,s*l*.42,Math.cos(a)*.17,Math.sin(a)*.17,6,0,0,Math.PI/2);t.cyl('pneu','#23282a',.034,.034,.02,s*(l*.36+.028),Math.cos(a)*.265,Math.sin(a)*.265,8,0,0,Math.PI/2);}}
  return t.fin(TM);}
export function creerCamion(scene){
  const peint=(c,o={})=>mat(new THREE.MeshPhysicalMaterial({vertexColors:true,color:c,roughness:.38,metalness:.15,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.15,...o}));
  TM.vert=peint('#14623f',{metalness:.35});TM.blanc=peint('#f5f5f1');TM.noir=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));TM.pneu=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));TM.jante=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.9}));
  TM.verre=mat(new THREE.MeshPhysicalMaterial({vertexColors:true,color:'#1b262b',roughness:.03,metalness:.2,clearcoat:1,envMapIntensity:1.7}));TM.phare=mat(new THREE.MeshStandardMaterial({vertexColors:true,color:'#fff',roughness:.15,emissive:'#fff3d8',emissiveIntensity:.25}));TM.rouge=mat(new THREE.MeshStandardMaterial({vertexColors:true,color:'#b3141b',roughness:.25,emissive:'#ff1c1c',emissiveIntensity:.12}));TM.orange=mat(new THREE.MeshStandardMaterial({vertexColors:true,color:'#e88a1a',roughness:.3,emissive:'#ff8a14',emissiveIntensity:.25}));
  TM.bande=peint('#e23b8a');
  // ---------------- tracteur (origine : essieu arrière, au sol ; avant = +z)
  const c=new Tas(), E=EMP;
  c.add('vert',ext([[E+1.36,.98],[E+1.4,1.62],[E+1.3,2.0],[E+.98,3.02],[E+.72,3.3],[E-.9,3.52],[E-.98,3.4],[E-.98,1.02],[E-.62,.98]],2.44,.09),'#fff');
  c.add('vert',ext([[E+.55,3.3],[E+.2,3.72],[E-.55,3.92],[E-.95,3.9],[E-.98,3.35]],2.2,.09),'#fff'); // déflecteur
  c.add('noir',ext([[E+1.42,.42],[E+1.44,.98],[E+.62,.98],[E+.6,.42]],2.46,.06),'#22272a');              // pare-chocs
  c.add('vert',ext([[E+1.45,.66],[E+1.46,.92],[E+1.2,.92],[E+1.2,.66]],2.48,.04),'#fff');
  // pare-brise
  {const s=new THREE.Shape(),w=1.1,h=.56,r=.12;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w-.07,h-r);s.quadraticCurveTo(w-.08,h,w-.2,h);s.lineTo(-w+.2,h);s.quadraticCurveTo(-w+.08,h,-w+.07,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);const g=new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2});c.add('verre',g,'#fff',0,2.5,E+1.2,-Math.atan2(.32,1.02));}
  c.box('noir','#1c2022',2.2,.17,.34,0,3.2,E+1.05,.25);for(const x of[-.8,-.27,.27,.8])c.box('orange','#fff',.17,.06,.05,x,3.42,E+.72);
  // vitres et portières
  for(const s of[-1,1]){const g=new THREE.Shape([[E+.98,1.98],[E+.72,2.86],[E+.02,2.94],[E+.02,1.98]].map(p=>new THREE.Vector2(p[0],p[1])));const v=new THREE.ExtrudeGeometry(g,{depth:.02,bevelEnabled:true,bevelSize:.03,bevelThickness:.012,bevelSegments:2});v.translate(0,0,-.01);v.rotateY(-Math.PI/2);c.add('verre',v,'#fff',s*1.215);
    c.box('noir','#0f1213',.012,2.1,.02,s*1.224,1.9,E-.1);c.box('noir','#0f1213',.012,.02,1.16,s*1.224,1.05,E+.5);c.box('jante','#cfd4d2',.04,.05,.24,s*1.24,1.72,E+.12);
    // rétros
    c.box('noir','#1b1f21',.1,.62,.3,s*1.5,2.55,E+1.12);c.box('noir','#1b1f21',.3,.05,.06,s*1.34,2.82,E+1.1);c.box('verre','#fff',.08,.54,.02,s*1.5,2.55,E+.96);
    // marchepied, aile, réservoir, carénage
    c.box('noir','#2a2f31',.12,.4,.7,s*1.16,.72,E-.72);const a=new THREE.TorusGeometry(.64,.1,8,18,Math.PI);a.rotateY(Math.PI/2);c.add('noir',a,'#1d2123',s*1.08,.52,E,0,0,0,[2.6,1,1]);
    const r=new THREE.CapsuleGeometry(.34,.75,6,18);r.rotateX(Math.PI/2);c.add('jante',r,'#d9dddb',s*.92,.78,E-1.85);for(const z of[-2.15,-1.55])c.cyl('noir','#1a1d1f',.35,.35,.05,s*.92,.78,E+z,22,Math.PI/2);
    c.add('noir',new THREE.TorusGeometry(.64,.07,6,18,Math.PI).rotateY(Math.PI/2),'#1d2123',s*.92,.52,0,0,0,0,[4.6,1,1]);
    // phares
    c.box('noir','#121516',.52,.24,.06,s*.88,1.2,E+1.44);c.box('phare','#fff',.2,.17,.06,s*.98,1.2,E+1.47);c.box('phare','#fff',.16,.17,.06,s*.76,1.2,E+1.47);c.box('orange','#fff',.09,.17,.06,s*1.14,1.2,E+1.46);c.cyl('phare','#fff',.07,.07,.05,s*.85,.62,E+1.47,14,Math.PI/2);
    c.box('rouge','#fff',.3,.12,.05,s*.9,.8,-.98);c.box('noir','#26292b',.1,.24,E+1.1,s*.42,.86,E/2-.5);}
  // calandre
  c.box('noir','#101314',1.7,.52,.06,0,1.6,E+1.42,-.06);for(let i=0;i<5;i++)c.box('jante','#aeb5b2',1.62,.035,.07,0,1.42+i*.095,E+1.45-i*.008);c.box('noir','#101314',1.1,.22,.05,0,1.2,E+1.45);c.box('blanc','#fff',.5,.11,.03,0,.62,E+1.51);
  c.cyl('jante','#cfd4d2',.075,.075,2.5,.98,2.5,E-1.12,14);c.cyl('noir','#202425',.55,.6,.08,0,1.08,.1,22);c.box('noir','#202425',1.05,.1,1.1,0,1,.1);
  const tract=new THREE.Group(),caisse=c.fin(TM);tract.add(caisse);
  const eA=texte('EUREDEN',{w:512,h:96,f:'800 78px Archivo,sans-serif',c:'#f3f6f2'});for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(.98,.184),mat(new THREE.MeshStandardMaterial({map:eA,transparent:true,roughness:.4})));m.position.set(s*1.232,1.42,E+.5);m.rotation.y=s*Math.PI/2;caisse.add(m);}
  // ---------------- intérieur de la cabine
  const cab=new THREE.Group(),i=new Tas();cab.visible=false;tract.add(cab);
  i.add('tis',ext([[E+1.28,1.55],[E+1.28,1.97],[E+.98,2.05],[E+.72,1.99],[E+.62,1.86],[E+.66,1.55]],2.36,.04),'#454d50');i.add('tis',ext([[E+.95,2.02],[E+.92,2.3],[E+.74,2.31],[E+.7,2.0]],.74,.05),'#33393c',.56);
  i.box('tis','#555e61',.62,.3,.05,-.16,1.86,E+.63,-.28);i.box('jante','#9ba3a0',2.2,.012,.02,0,1.955,E+.665);for(const x of[-.92,-.55,1.0]){i.box('noir','#0d1011',.2,.09,.03,x,1.9,E+.645,-.3);for(let k=0;k<3;k++)i.box('tis','#4a5255',.19,.008,.03,x,1.875+k*.026,E+.635,-.3);}
  for(const s of[-1,1]){const g=new THREE.BoxGeometry(.07,1.32,.12);i.add('tis',g,'#4a5256',s*1.13,2.55,E+1.11,-.31);i.box('tis','#4a5256',.07,.1,1.5,s*1.18,1.96,E+.4);i.box('tis','#30363a',.07,1.05,.09,s*1.18,2.5,E-.1);i.box('tis','#3b4245',.08,.6,1.5,s*1.18,1.66,E+.4);
    i.box('noir','#15191a',.1,.66,.26,s*1.52,2.5,E+1.14);i.box('mir','#dfe8ee',.085,.6,.02,s*1.52,2.5,E+1.0);i.box('noir','#15191a',.32,.04,.05,s*1.36,2.8,E+1.13);}
  i.box('tis','#d3d0c6',2.4,.08,1.9,0,3.34,E+.1);i.box('tis','#4a5256',2.36,.16,.14,0,3.22,E+.93);for(const x of[-.56,.56])i.box('tis','#5b6367',.96,.16,.03,x,3.14,E+.82,.7);
  i.box('blanc','#e9e6dc',.26,.006,.19,-.35,2.075,E+.98,.1,.3);
  cab.add(i.fin(Object.assign(TM,{tis:mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:1.6})),mir:mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.04,metalness:1,envMapIntensity:1.2}))}),false));
  const vo=new Tas();vo.add('noir',new THREE.TorusGeometry(.235,.021,10,34),'#181c1e');vo.cyl('noir','#23292b',.075,.075,.05,0,0,0,22,Math.PI/2);for(const a of[0,Math.PI,-Math.PI/2])vo.box('jante','#8b9390',.19,.035,.018,Math.cos(a)*.14,Math.sin(a)*.14,0,0,0,a);const volI=new THREE.Group();volI.add(vo.fin(TM,false));const axe=new THREE.Group();axe.position.set(.56,2.06,E+.36);axe.rotation.x=-.42;axe.rotation.y=0;axe.add(volI);cab.add(axe);
  const cC=document.createElement('canvas');cC.width=512;cC.height=160;const cT=new THREE.CanvasTexture(cC);cT.colorSpace=THREE.SRGBColorSpace;const cadran=new THREE.Mesh(new THREE.PlaneGeometry(.62,.19),new THREE.MeshBasicMaterial({map:cT,toneMapped:false,fog:false}));cadran.position.set(.56,2.17,E+.665);cadran.rotation.set(.13,Math.PI,0,'YXZ');cab.add(cadran);
  const balais=[-.35,.55].map(x=>{const g=new THREE.Group();const m=new Tas();m.box('noir','#0c0f10',.018,.74,.018,0,.4,0);g.add(m.fin(TM,false));g.position.set(x,1.98,E+1.31);g.rotation.x=-.3;cab.add(g);return g;});
  let tC=0;const tableau=(vit,tours,rap,nuit)=>{if(++tC%3)return;const g=cC.getContext('2d');g.fillStyle='#0a0f0d';g.fillRect(0,0,512,160);const cad=(x,f,n,txt,c)=>{g.lineWidth=9;g.strokeStyle='#2a3a33';g.beginPath();g.arc(x,92,62,2.36,7.07);g.stroke();g.strokeStyle=c;g.beginPath();g.arc(x,92,62,2.36,2.36+4.71*Math.min(1,f));g.stroke();g.fillStyle='#fff';g.font='800 46px Archivo,sans-serif';g.textAlign='center';g.fillText(n,x,106);g.fillStyle='#a9beb3';g.font='600 17px Archivo,sans-serif';g.fillText(txt,x,134);};cad(120,vit/100,Math.round(vit),'km/h','#6fe0a4');cad(392,tours,rap,'rapport',tours>.85?'#ff8a5c':'#ffc93c');cT.needsUpdate=true;};
  // ---------------- remorque (origine : sellette ; l'arrière est vers -z)
  const t=new Tas(), L=10.4, z0=1.35;
  {const w=1.24,s=new THREE.Shape();s.moveTo(-.55,1.18);s.lineTo(.55,1.18);s.lineTo(w,1.72);s.lineTo(w,3.5);s.quadraticCurveTo(w,3.82,w-.32,3.86);s.lineTo(-w+.32,3.86);s.quadraticCurveTo(-w,3.82,-w,3.5);s.lineTo(-w,1.72);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:L-.16,bevelEnabled:true,bevelSize:.05,bevelThickness:.08,bevelSegments:3});g.translate(0,0,z0-L+.08);t.add('blanc',g,'#fff');}
  for(let i=0;i<=6;i++){const z=z0-.12-i*(L-.24)/6;for(const s of[-1,1]){t.box('jante','#c9cecb',.05,1.9,.07,s*1.3,2.65,z);}}
  for(const s of[-1,1]){t.box('jante','#aab1ae',.06,.09,L,s*1.3,1.74,z0-L/2);t.box('noir','#23282a',.05,.42,3.1,s*1.18,.86,-2.35);t.box('jante','#aab1ae',.05,.05,3.1,s*1.21,1.08,-2.35);for(let i=0;i<5;i++)t.box('orange','#fff',.03,.06,.12,s*1.32,1.62,z0-.6-i*2.2);
    t.box('noir','#23282a',.12,.2,L-1,s*.45,1.08,z0-L/2-.3);for(let i=0;i<=8;i++)t.box('jante','#b9bfbc',.03,.42,.03,s*.5,4.06,z0-.8-i*1.1);t.box('jante','#b9bfbc',.035,.035,8.9,s*.5,4.27,z0-5.2);t.box('noir','#33393b',.1,.7,.1,s*.75,.72,-.55);}
  t.box('jante','#8d9592',.86,.04,9.2,0,3.9,z0-5.2);for(let i=0;i<6;i++)t.cyl('jante','#d5dad7',.3,.34,.13,0,3.98,z0-1.2-i*1.62,18);
  // bras de vidange replié sur le toit
  t.box('noir','#24292b',.34,.2,.1,0,4.02,z0-3.6);
  t.cyl('jante','#c6ccc9',.15,.15,2.75,0,2.75,z0-L-.2,16);t.cyl('noir','#24292b',.2,.2,.4,0,1.4,z0-L-.2,16);t.cyl('noir','#24292b',.21,.21,.22,0,4.06,z0-L-.2,16);
  // arrière
  t.box('noir','#1f2426',2.45,.16,.14,0,.62,z0-L-.1);for(const s of[-1,1]){t.box('noir','#16191b',.62,.2,.1,s*.88,1,z0-L-.12);t.box('rouge','#fff',.26,.15,.05,s*1.02,1,z0-L-.18);t.box('orange','#fff',.12,.15,.05,s*.8,1,z0-L-.18);t.box('rouge','#fff',.1,.1,.04,s*1.12,3.72,z0-L-.1);t.box('noir','#1f2426',.1,.5,.1,s*.6,.82,z0-L+.1);
    for(let i=0;i<3;i++)t.add('noir',new THREE.TorusGeometry(.62,.06,6,16,Math.PI).rotateY(Math.PI/2),'#1d2123',s*.98,.52,-REM+(1-i)*1.32,0,0,0,[3.6,1,1]);}
  t.box('blanc','#fff',.52,.12,.02,-.62,.8,z0-L-.18);
  for(let i=0;i<8;i++)t.box(i%2?'blanc':'rouge','#fff',.3,.12,.02,-1.05+i*.3,1.2,z0-L-.09);
  t.box('bande','#fff',2.36,.52,.03,0,2.35,z0-L-.075);for(const x of[-1.18,1.18])t.box('jante','#c9cecb',.07,2.1,.06,x,2.6,z0-L-.08);t.box('jante','#c9cecb',2.4,.07,.06,0,3.5,z0-L-.08);t.box('jante','#c9cecb',2.4,.07,.06,0,1.78,z0-L-.08);
  for(const x of[.55,.95])t.box('jante','#aab1ae',.04,2.6,.04,x,2.75,z0-L-.2);for(let i=0;i<8;i++)t.box('jante','#aab1ae',.44,.035,.035,.75,1.6+i*.32,z0-L-.2);
  const rem=new THREE.Group(),bac=t.fin(TM);rem.add(bac);
  // la vis : un seul tube fixé à l'arrière, longueur fixe ; il se lève, puis tourne vers le silo
  const LV=10.1,HV=4.27,bras=new THREE.Group(),bec=new THREE.Group();{const a=new Tas(),d=new Tas();
    a.cyl('jante','#d3d8d5',.15,.15,LV,0,0,LV/2,18,Math.PI/2);for(let z=.4;z<LV-.6;z+=1.55)a.cyl('noir','#24292b',.172,.172,.1,0,0,z,16,Math.PI/2);a.cyl('bande','#fff',.165,.165,.7,0,0,LV-.6,16,Math.PI/2);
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
  const deco=toile(2048,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#e23b8a';g.beginPath();g.moveTo(0,h*.66);g.lineTo(w,h*.5);g.lineTo(w,h*.76);g.lineTo(0,h*.92);g.fill();g.fillStyle='#f58fbd';g.beginPath();g.moveTo(0,h*.945);g.lineTo(w,h*.785);g.lineTo(w,h*.82);g.lineTo(0,h*.98);g.fill();g.fillStyle='#22282a';g.font='900 190px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='18px';g.fillText('ALIMENT',w/2,h*.3);},{h:356,fixe:1,an:16});
  const deM=mat(new THREE.MeshPhysicalMaterial({map:deco,transparent:true,roughness:.35,clearcoat:.8,clearcoatRoughness:.1,polygonOffset:true,polygonOffsetFactor:-2}));for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(9.9,1.72),deM);m.position.set(s*1.296,2.64,z0-L/2);m.rotation.y=s*Math.PI/2;m.receiveShadow=true;bac.add(m);}
  // roues
  const R1=roue(false),R2=roue(true),roues=[];const poser=(p,m,x,z,av)=>{const pv=new THREE.Group(),g=m.clone();pv.position.set(x,.52,z);pv.add(g);p.add(pv);roues.push({pv,g,av,x,z,p});};
  for(const s of[-1,1]){poser(tract,R1,s*1.06,E,1);poser(tract,R2,s*.92,0);for(let i=0;i<3;i++)poser(rem,R1,s*1.04,-REM+(1-i)*1.32);}
  scene.add(tract,rem);
  // halo des feux
  const halo=toile(128,(g,n)=>{const d=g.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.15,'rgba(255,255,255,.55)');d.addColorStop(.4,'rgba(255,255,255,.13)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,n,n);},{fixe:1});
  const lum=(p,c,x,y,z,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));m.position.set(x,y,z);m.scale.setScalar(s);p.add(m);return m;};
  const hp=[-1,1].map(s=>lum(caisse,'#fff0cf',s*.88,1.2,E+1.6,1.7)),hr=[-1,1].map(s=>lum(bac,'#ff2418',s*1.02,1,z0-L-.3,1.1));
  const spot=new THREE.SpotLight('#ffeccb',0,95,.44,.7,1.25);spot.position.set(0,1.5,E+1.2);spot.target.position.set(0,-1.6,E+22);tract.add(spot,spot.target);
  return {vis,bout,cab,volI,balais,tableau,tract,rem,caisse,bac,roues,hp,hr,spot,TM,halo,z0,L};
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
    if(gaz>0){if(this.vit<-.2)F=6*gaz;else F=gaz*Math.min(3.6-charge*.9,34/Math.max(V,1))*(1-ss(mx-4,mx,V));}
    if(frein>0){if(this.vit>.35)F-=frein*lerp(6.8,4.4,meteo);else if(gaz===0)F-=frein*1.7*(1-ss(3,4.2,V));}
    F-=Math.sign(this.vit)*(.12+.0032*V*V*.42+hors*(.8+V*.13)+(haie?5:0));F-=9.81*ps*.72;if(gaz===0&&frein===0)F-=Math.sign(this.vit)*.28;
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
