import {THREE,clamp,lerp,ss,rng,bruit,fbm,mat,toile,pixels,normale,Tas,U,mergeGeometries} from './util.js';
import * as C from './carte.js';
const {T,D,N,PAS,haut,dRoute,yard,LIEUX,ROUTES,ETANG}=C, r=rng(7);
export const obstacles=[]; // cercles {x,z,r} et boîtes {x,z,w,d,a}
export const animes=[];
const bloque=[]; const libre=(x,z,m)=>{for(const b of bloque)if(Math.hypot(x-b[0],z-b[1])<b[2]+m)return false;return true;};
export let carteCouleur;
export const M={}; export const feuGroupe=new THREE.Group();
export async function creerMonde(scene,rend,Q,avance){
  const pause=async t=>{avance(t);await new Promise(f=>setTimeout(f,0));};
  await pause(.08);
  // ---------- lieux d'abord (pour réserver la place)
  const maisons=[];
  for(const k in LIEUX)bloque.push([...LIEUX[k].c,LIEUX[k].R+(k==='usine'?46:32)]); bloque.push([...ETANG.c,54]);
  for(const e of ROUTES){if(e.terre)continue;for(let i=5;i<e.pts.length-5;i+=5){const[x,z]=e.pts[i],db=Math.hypot(x-C.BOURG[0],z-C.BOURG[1]);const nb=db<125&&db>38, isole=!nb&&r()<.035;if(!nb&&!isole)continue;
    const[a,b]=e.pts[i+1],dx=a-x,dz=b-z,l=Math.hypot(dx,dz);for(const s of nb?[-1,1]:[r()<.5?-1:1]){const o=e.w/2+(nb?6.5:14)+r()*2,px=x-dz/l*o*s,pz=z+dx/l*o*s;if(dRoute(px,pz)<4.6||!libre(px,pz,8))continue;bloque.push([px,pz,nb?8:13]);maisons.push([px,pz,Math.atan2(dz/l*s,-dx/l*s),r()]);}}}
  const egl=[-34,58];bloque.push([...egl,20]);
  // ---------- la grande image vue du ciel (couleurs du sol + carte)
  const nC=Q.bas?2048:3072,ech=nC/T,X=x=>(x+D)*ech;
  const teinte={herbe:['#6f8f3c','#7d9a45','#5f8436'],ble:['#cfae58','#d8b965','#c4a24b'],mais:['#4c7a2e','#578536','#436f2b'],colza:['#d9c22f','#e2cd3e','#cdb728'],chaume:['#d2b46c','#dcc07c','#c5a65e'],labour:['#8a6a4b','#7d5f43','#94745a'],bois:['#4d6630','#475f2c','#52693a']};
  carteCouleur=toile(nC,g=>{g.fillStyle='#6d8a3e';g.fillRect(0,0,nC,nC);
    for(const c of C.CULT){const q=c.q.map(p=>[X(p[0]),X(p[1])]);g.save();g.beginPath();q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();const t=teinte[c.t];g.fillStyle=t[0];g.fill();g.clip();
      const mx=(q[0][0]+q[2][0])/2,my=(q[0][1]+q[2][1])/2;g.translate(mx,my);
      if(c.t!=='herbe'&&c.t!=='bois'){g.rotate(c.a);g.lineWidth=ech*.9;for(let y=-90;y<90;y+=2.4){g.strokeStyle=t[1+((y/2.4|0)&1)];g.globalAlpha=.8;g.beginPath();g.moveTo(-90*ech,y*ech);g.lineTo(90*ech,y*ech);g.stroke();}
        g.globalAlpha=.45;g.strokeStyle='#5b4a30';g.lineWidth=ech*.6;for(let y=-84;y<90;y+=24)for(const o of[-1,1]){g.beginPath();g.moveTo(-90*ech,(y+o)*ech);g.lineTo(90*ech,(y+o)*ech);g.stroke();}}
      else for(let i=0;i<60;i++){g.globalAlpha=.16;g.fillStyle=t[1+(i&1)];g.beginPath();g.ellipse((r()-.5)*130*ech,(r()-.5)*130*ech,(4+r()*16)*ech,(3+r()*8)*ech,r()*3,0,7);g.fill();}
      g.restore();}
    g.globalAlpha=1;g.lineJoin=g.lineCap='round';g.strokeStyle='#58783a';g.lineWidth=5*ech;for(const c of C.CULT){g.beginPath();c.q.forEach((p,i)=>i?g.lineTo(X(p[0]),X(p[1])):g.moveTo(X(p[0]),X(p[1])));g.closePath();g.stroke();}
    const trait=(e,w,c)=>{g.strokeStyle=c;g.lineWidth=w*ech;g.beginPath();e.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),X(p[1])):g.moveTo(X(p[0]),X(p[1])));g.stroke();};
    for(const e of ROUTES)trait(e,e.w+7,'#5f8038');for(const e of ROUTES)trait(e,e.w+2.4,'#7c8250');for(const e of ROUTES)trait(e,e.w,e.terre?'#a08d70':'#63625f');
    for(const k in LIEUX){const l=LIEUX[k];g.fillStyle='#75834a';g.beginPath();g.arc(X(l.c[0]),X(l.c[1]),(l.R+4)*ech,0,7);g.fill();g.fillStyle=k==='usine'?'#6b6a67':'#a08d70';g.beginPath();g.arc(X(l.c[0]),X(l.c[1]),l.R*ech,0,7);g.fill();}
    g.fillStyle='#8b7d58';g.beginPath();g.arc(X(ETANG.c[0]),X(ETANG.c[1]),50*ech,0,7);g.fill();
  },{fixe:1,an:8});carteCouleur.flipY=false;carteCouleur.needsUpdate=true;
  await pause(.25);
  // ---------- matières
  const nt=256,sol=pixels(nt,(x,y)=>{const a=fbm(x/8,y/8,4,32),b=bruit(x/1.6,y/1.6,160),v=150+70*(a-.5)*1.6+46*(b-.5);return[v,v,v];},{brut:1,an:8});
  const solN=normale(nt,(x,y)=>fbm(x/6,y/6,4,43)*3+bruit(x/2,y/2,128)*.8,1.1);
  M.sol=mat(new THREE.MeshStandardMaterial({map:carteCouleur,normalMap:solN,roughness:.95,envMapIntensity:.45}),s=>{s.uniforms.uSol={value:sol};
    s.vertexShader='varying vec3 vMonde;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMonde=position;');
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_NORMALMAP\nvNormalMapUv=position.xz*.22;\n#endif');
    s.fragmentShader='varying vec3 vMonde;uniform sampler2D uSol;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float dA=texture2D(uSol,vMonde.xz*.31).r,dB=texture2D(uSol,vMonde.zx*.043).r,dC=texture2D(uSol,vMonde.xz*.0061).r;
      diffuseColor.rgb*=(.55+.75*dA)*(.62+.66*dB)*(.7+.5*dC); diffuseColor.rgb*=1.-.28*uM;`);});
  const gravier=pixels(nt,(x,y)=>{const a=bruit(x/3.1,y/3.1,0),b=fbm(x/20,y/20,3,0),v=.72+.36*(a-.5)+.5*(b-.5);return[178*v+20,160*v+18,132*v+16];});
  const asph=pixels(nt,(x,y)=>{const a=bruit(x/1.3,y/1.3),b=fbm(x/32,y/32,3,8),c=bruit(x*7.3,y*7.3);let v=128+22*(a-.5)+30*(b-.5)+(c>.95?20:0);return[v,v*.985,v*.96];},{an:16});
  const asphN=normale(nt,(x,y)=>bruit(x/1.5,y/1.5)+bruit(x/3,y/3),1.1);
  M.asph=mat(new THREE.MeshStandardMaterial({map:asph,normalMap:asphN,vertexColors:true,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),s=>{s.uniforms.uSol={value:sol};s.vertexShader='varying vec3 vMonde;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMonde=position;');
    s.fragmentShader='varying vec3 vMonde;uniform sampler2D uSol;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat fl=smoothstep(.56,.66,texture2D(uSol,vMonde.xz*.035).r);roughnessFactor=mix(roughnessFactor,mix(.42,.04,fl),uM);diffuseColor.rgb*=1.-uM*(.42+.2*fl);').replace('#include <normal_fragment_maps>','vec3 nG=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG,uM*fl));');});
  M.grav=mat(new THREE.MeshStandardMaterial({map:gravier,normalMap:solN,vertexColors:true,roughness:.96,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  M.blanc=mat(new THREE.MeshStandardMaterial({color:'#dcdcd4',roughness:.7,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}));
  const std=(o,f)=>mat(new THREE.MeshStandardMaterial({vertexColors:true,...o}),f);
  const pierre=toile(256,(g,n)=>{g.fillStyle='#8f887c';g.fillRect(0,0,n,n);const q=rng(3);for(let y=0;y<16;y++){let x=-(q()*30);while(x<n){const w=14+q()*26,v=150+q()*62|0;g.fillStyle=`rgb(${v},${v*.95|0},${v*.86|0})`;for(const o of[0,n,-n]){g.beginPath();g.roundRect(x+o+1,y*16+1.2,w-2,13.6,3.5);g.fill();}x+=w;}}
    const d=g.getImageData(0,0,n,n);for(let i=0;i<d.data.length;i+=4){const e=(q()-.5)*26;d.data[i]+=e;d.data[i+1]+=e;d.data[i+2]+=e;}g.putImageData(d,0,0);});pierre.repeat.set(.3,.3);
  M.pierre=std({map:pierre,roughness:.93});
  const ard=toile(256,(g,n)=>{g.fillStyle='#262c33';g.fillRect(0,0,n,n);const q=rng(5);for(let y=0;y<16;y++)for(let x=-1;x<13;x++){const v=60+q()*34|0;g.fillStyle=`rgb(${v},${v*1.08|0},${v*1.2|0})`;g.fillRect(x*21.33+(y&1?10.6:0)+.8,y*16+.8,19.8,15);}});ard.repeat.set(.45,.45);
  M.ard=std({map:ard,roughness:.55});
  const tole=normale(128,(x)=>Math.sin(x/128*Math.PI*2*8)*.5+.5,3.2);tole.repeat.set(.5,.5);
  M.tole=std({normalMap:tole,roughness:.5,metalness:.25});
  const bet=pixels(256,(x,y)=>{const v=205+60*(fbm(x/40,y/22,4)-.5)+14*(bruit(x*3.1,y*3.1)-.5)-(y%64<1.5||x%128<1.5?34:0);return[v,v*.985,v*.955];});bet.repeat.set(.12,.12);
  M.beton=std({map:bet,roughness:.9}); M.mat=std({roughness:.8}); M.metal=std({roughness:.32,metalness:.75}); M.lisse=std({roughness:.28,metalness:.05});
  M.vitre=std({roughness:.06,metalness:.4,envMapIntensity:1.5}); M.fen=std({roughness:.15,emissive:'#ffb65c',emissiveIntensity:0}); M.lampe=std({roughness:.4,emissive:'#ffd9a0',emissiveIntensity:0});
  await pause(.36);
  // ---------- relief
  const nb=Q.bas?10:10,cs=T/nb,sg=Q.bas?24:32;
  const nrm=(x,z,e=2.5)=>{const a=haut(x-e,z)-haut(x+e,z),b=haut(x,z-e)-haut(x,z+e),l=Math.hypot(a,2*e,b);return[a/l,2*e/l,b/l];};
  for(let j=0;j<nb;j++)for(let i=0;i<nb;i++){const g=new THREE.BufferGeometry(),p=[],n=[],u=[],id=[];for(let b=0;b<=sg;b++)for(let a=0;a<=sg;a++){const x=-D+(i+a/sg)*cs,z=-D+(j+b/sg)*cs;p.push(x,haut(x,z),z);n.push(...nrm(x,z));u.push((x+D)/T,(z+D)/T);if(a<sg&&b<sg){const k=b*(sg+1)+a;id.push(k,k+sg+1,k+1,k+1,k+sg+1,k+sg+2);}}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(id);const m=new THREE.Mesh(g,M.sol);m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);}
  // au loin : des collines, pour que l'horizon ne soit jamais vide
  { const g=new THREE.PlaneGeometry(6400,6400,64,64);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),m=Math.max(Math.abs(x),Math.abs(z));p.setY(i,m<750?-60:C.loin(x,z)-1.2+ss(900,2600,m)*(22+44*fbm(x/600,z/600,2)));const k=new THREE.Color(['#6d8a3e','#5f8436','#c4a24b','#4c7a2e','#7d9a45'][(bruit(x/140,z/140)*5)|0]);c.push(k.r,k.g,k.b);}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();
    M.loin=mat(new THREE.MeshLambertMaterial({vertexColors:true}));scene.add(new THREE.Mesh(g,M.loin)); }
  // ---------- routes
  const ruban=(pts,o1,o2,dy,cs1=1,jupe=0)=>{const p=[],n=[],u=[],c=[],id=[];let L=0;pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;if(i)L+=Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1]);
      const K=jupe?[o1,o1,lerp(o1,o2,.3),lerp(o1,o2,.5),lerp(o1,o2,.7),o2,o2]:[o1,lerp(o1,o2,.17),lerp(o1,o2,.34),lerp(o1,o2,.5),lerp(o1,o2,.66),lerp(o1,o2,.83),o2],S=[.72,1.05,.86,1.06,.86,1.05,.72];K.forEach((o,k)=>{const x=q[0]+nx*o,z=q[1]+nz*o;p.push(x,haut(x,z)+dy-(k%6?0:jupe?.4:.02),z);n.push(...nrm(q[0],q[1]));u.push(o*.42,L*.42);const s=cs1?S[k]:1;c.push(s,s,s);if(i&&k){const e=i*7+k;id.push(e-8,e-7,e-1,e-1,e-7,e);}});});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(id);return g;};
  const marques=[];const quad=(pts,o,w)=>{const g=ruban(pts,o-w/2,o+w/2,.035,0);g.deleteAttribute('color');marques.push(g);};
  ROUTES.forEach((e,i)=>{const m=new THREE.Mesh(ruban(e.pts,-e.w/2,e.w/2,.02+i*.0006),e.terre?M.grav:M.asph);m.receiveShadow=true;scene.add(m);
    if(!e.terre)for(let k=3;k<e.pts.length-3;k+=3){quad([e.pts[k],[(e.pts[k][0]*.35+e.pts[k+1][0]*.65),(e.pts[k][1]*.35+e.pts[k+1][1]*.65)]],0,.13);}});
  for(const e of ROUTES)if(!e.terre&&e.pts.length>12){const s=e.pts.slice(3,-3);quad(s,-e.w/2+.3,.11);quad(s,e.w/2-.3,.11);}
  {const m=new THREE.Mesh(mergeGeometries(marques),M.blanc);m.receiveShadow=true;scene.add(m);}
  for(const k in LIEUX){const l=LIEUX[k],g=new THREE.CircleGeometry(l.R,48,0,6.2832);g.rotateX(-Math.PI/2);const u=g.attributes.uv,p=g.attributes.position,c=new Float32Array(p.count*3).fill(.95);for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.42,p.getZ(i)*.42);g.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(g,k==='usine'?M.asph:M.grav);m.position.set(l.c[0],l.h+.012,l.c[1]);m.receiveShadow=true;scene.add(m);}
  M.trot=mat(new THREE.MeshStandardMaterial({map:bet2(),vertexColors:true,roughness:.86}));
  const pres=p=>Math.hypot(p[0]-C.BOURG[0],p[1]-C.BOURG[1])<122;M.murets=[];
  for(const e of ROUTES){if(e.terre)continue;for(const s of[-1,1]){let l=[];const fin=()=>{if(l.length>2){const a=e.w/2+.03,g=ruban(l,s<0?-a-1.75:a,s<0?-a:a+1.75,.13,0,1);g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.92),3));const m=new THREE.Mesh(g,M.trot);m.receiveShadow=true;scene.add(m);const h=ruban(l,s*(a+.08)-.08,s*(a+.08)+.08,.15,0,1);h.setAttribute('color',new THREE.BufferAttribute(new Float32Array(h.attributes.position.count*3).fill(1.15),3));const b=new THREE.Mesh(h,M.trot);b.receiveShadow=true;scene.add(b);}l=[];};
    for(let i=4;i<e.pts.length-4;i++){if(pres(e.pts[i]))l.push(e.pts[i]);else fin();}fin();
    for(let i=5;i<e.pts.length-6;i++){const p=e.pts[i],q=e.pts[i+1];if(!pres(p)||bruit(i/3,e.L+s*7)<.42)continue;const dx=q[0]-p[0],dz=q[1]-p[1],m=Math.hypot(dx,dz),o=(e.w/2+2.05)*s,x=(p[0]+q[0])/2-dz/m*o,z=(p[1]+q[1])/2+dx/m*o;if(dRoute(x,z)<1.7)continue;M.murets.push([x,z,Math.atan2(-dz,dx),m]);}}}
  await pause(.46);
  // ---------- étang
  {const nE=normale(256,(x,y)=>fbm(x/18,y/18,4,14)*4,1.4);nE.repeat.set(14,14);M.eau=mat(new THREE.MeshStandardMaterial({color:'#2c4a4a',roughness:.08,metalness:.1,normalMap:nE,normalScale:new THREE.Vector2(.35,.35),transparent:true,opacity:.93,envMapIntensity:1.3}));const m=new THREE.Mesh(new THREE.CircleGeometry(60,40),M.eau);m.rotation.x=-Math.PI/2;m.position.set(ETANG.c[0],ETANG.y-1.1,ETANG.c[1]);scene.add(m);animes.push(t=>nE.offset.set(t*.012,t*.02));}
  // ---------- feuillages
  const feuille=toile(512,(g,n)=>{g.clearRect(0,0,n,n);const q=rng(9);g.strokeStyle='#4f4a30';g.lineWidth=5;for(let i=0;i<9;i++){const a=i*.7+q();g.beginPath();g.moveTo(256,256);g.lineTo(256+Math.cos(a)*190,256+Math.sin(a)*190);g.stroke();}for(let i=0;i<430;i++){const a=q()*6.28,d=Math.pow(q(),.62)*228,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d,v=.5+.62*q()*(1-.22*d/228);g.save();g.translate(x,y);g.rotate(q()*6.28);g.fillStyle=`rgb(${150*v|0},${176*v|0},${84*v|0})`;g.beginPath();g.ellipse(0,0,17,8,0,0,7);g.fill();g.strokeStyle=`rgba(210,225,150,${.28*v})`;g.lineWidth=1.4;g.beginPath();g.moveTo(-15,0);g.lineTo(15,0);g.stroke();g.restore();}},{fixe:1});
  const touffe=(l,nbC,t,graine)=>{const q=rng(graine),p=[],n=[],u=[],id=[];for(let i=0;i<nbC;i++){const b=l[i%l.length],a=q()*6.28,c=q()*2-1,s=Math.sqrt(1-c*c),k=.55+.45*Math.cbrt(q()),dir=new THREE.Vector3(Math.cos(a)*s,c,Math.sin(a)*s),o=new THREE.Vector3(b[0]+dir.x*b[3]*k,b[1]+dir.y*b[3]*b[4]*k,b[2]+dir.z*b[3]*k),e=new THREE.Euler(q()*6.28,q()*6.28,q()*6.28),z=t*(.75+q()*.5);
      const c0=new THREE.Vector3(0,b[1]*.75,0);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y])=>{const v=new THREE.Vector3(x*z,y*z,0).applyEuler(e).add(o);p.push(v.x,v.y,v.z);const m=v.clone().sub(c0).normalize();m.y+=.25;m.normalize();n.push(m.x,m.y,m.z);u.push((x+1)/2,(y+1)/2);});const k0=i*4;id.push(k0,k0+1,k0+2,k0,k0+2,k0+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(id);return g;};
  const plante=(o={})=>mat(new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.42,...o}),s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 pI=instanceMatrix[3].xyz;float bV=max(position.y-.4,0.)*.018*uV;transformed.x+=sin(uT*1.7+pI.x*.3+position.y*.6+position.x)*bV;transformed.z+=cos(uT*1.3+pI.z*.3+position.y*.5+position.z)*bV;\n#endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\ndiffuseColor.rgb/=max(sampledDiffuseColor.a,.08);\n#endif').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>','float cj=pow(max(dot(normalize(vVue),uSD),0.),5.);outgoingLight+=diffuseColor.rgb*uSC*cj*.55;outgoingLight*=mix(.62,1.,smoothstep(-.6,.5,normalize(vVue).y*-.3+normal.y*.5+.25));\n#include <opaque_fragment>');});
  M.feuille=plante({map:feuille}); M.tronc=mat(new THREE.MeshLambertMaterial({color:'#4d463c'}));
  const kq=Q.bas?.6:1;
  const tronc=(h,a,b,br)=>{const l=[];const g=new THREE.CylinderGeometry(a,b,h,7,3,true);g.translate(0,h/2-.3,0);l.push(g);(br||[]).forEach(([x,y,z,q])=>{const v=new THREE.Vector3(x,y-h*.55,z),L=v.length(),c=new THREE.CylinderGeometry(q*.4,q,L,5,1,true);c.translate(0,L/2,0);c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));c.translate(0,h*.55,0);l.push(c);});return mergeGeometries(l);};
  const ESP={
    chene:{f:touffe([[0,8.2,0,3.4,.8],[2.6,6.6,.6,2.5,.8],[-2.4,6.9,-.8,2.6,.8],[.4,6.2,2.6,2.4,.8],[-.6,6.4,-2.6,2.4,.8]],190*kq|0,1.0,1),t:tronc(6,.24,.46,[[2.4,6.4,.5,.17],[-2.2,6.6,-.7,.17],[.3,6.2,2.3,.15]]),h:12.6,w:11.5},
    peuplier:{f:touffe([[0,4,0,1.3,1.7],[0,7,0,1.5,1.7],[0,10,0,1.2,1.7],[0,12.4,0,.7,1.7]],130*kq|0,.7,2),t:tronc(8,.12,.26),h:15,w:5},
    pin:{f:touffe([[0,9.2,0,2.8,.42],[1.6,8,.8,1.9,.42],[-1.7,8.3,-.6,1.9,.42],[0,10.4,-.2,1.8,.42]],120*kq|0,.8,3),t:tronc(9,.16,.33,[[1.5,8,.7,.1],[-1.6,8.2,-.6,.1]]),h:12.5,w:9,c:'#7f9a72'},
    haie:{f:touffe([[0,.85,0,1.0,.9],[1.1,.8,.1,.95,.9],[-1.1,.8,-.1,.95,.9]],46*kq|0,.56,4),h:2.5,w:4.4},
    hort:{f:touffe([[0,.55,0,.62,.8]],18,.4,5),h:1.3,w:1.7}};
  // image plate de chaque arbre, pour les lointains
  {const cam=new THREE.OrthographicCamera(),sc=new THREE.Scene();for(const k in ESP){const e=ESP[k],S=k==='haie'||k==='hort'?128:256;const rt=new THREE.WebGLRenderTarget(S,S,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});cam.left=-e.w/2;cam.right=e.w/2;cam.top=e.h;cam.bottom=-.4;cam.near=.1;cam.far=60;cam.position.set(0,0,30);cam.updateProjectionMatrix();
      sc.clear();sc.add(new THREE.Mesh(e.f,new THREE.MeshBasicMaterial({map:feuille,alphaTest:.4,side:2,toneMapped:false})));if(e.t)sc.add(new THREE.Mesh(e.t,new THREE.MeshBasicMaterial({color:'#4b4138',toneMapped:false})));
      rend.setRenderTarget(rt);rend.setClearColor(0x4b5a2a,0);rend.clear();rend.render(sc,cam);rend.setRenderTarget(null);
      e.m=plante({map:rt.texture,alphaTest:.3});const p=[];for(const a of[0,Math.PI/2]){const g=new THREE.PlaneGeometry(e.w,e.h+.4);g.translate(0,(e.h-.4)/2,0);g.rotateY(a);const n=g.attributes.normal,q=g.attributes.position;for(let i=0;i<4;i++){const v=new THREE.Vector3(q.getX(i)*.8,q.getY(i)-e.h*.4,q.getZ(i)*.8).normalize();v.y+=.35;v.normalize();n.setXYZ(i,v.x,v.y,v.z);}p.push(g);}e.l=mergeGeometries(p);}}
  await pause(.56);
  const semis={};for(const k in ESP)semis[k]=[];
  const carref=Object.keys(C.VOISINS).map(k=>k.split(',').map(Number));
  const planter=(k,x,z,s,c)=>{if(k!=='haie'&&k!=='hort'&&carref.some(q=>Math.hypot(q[0]-x,q[1]-z)<27))return;semis[k].push([x,haut(x,z)-.12,z,s,r()*6.28,c]);if(k!=='haie'&&k!=='hort')obstacles.push({x,z,r:.5*s,dur:1});};
  const ok=(x,z,m,b=1)=>Math.abs(x)<D-6&&Math.abs(z)<D-6&&dRoute(x,z)>m&&libre(x,z,b);
  const vert=()=>{const v=.78+r()*.4;return[v*(.92+r()*.22),v,v*(.82+r()*.2)];};
  {const l=[];for(const c of C.CULT)if(c.t==='chaume')for(let i=0;i<9;i++){const u=.12+r()*.76,v=.12+r()*.76,x=lerp(lerp(c.q[0][0],c.q[1][0],u),lerp(c.q[3][0],c.q[2][0],u),v),z=lerp(lerp(c.q[0][1],c.q[1][1],u),lerp(c.q[3][1],c.q[2][1],u),v);if(ok(x,z,7,3)){l.push([x,z,c.a+(r()-.5)*.3]);obstacles.push({x,z,r:.75,dur:1});}}
    const b=new Tas();b.cyl('mat','#c9a552',.78,.78,1.3,0,0,0,20,0,0,Math.PI/2);for(const s of[-1,1]){b.cyl('mat','#b18d40',.6,.6,.02,s*.655,0,0,18,0,0,Math.PI/2);b.cyl('mat','#d8b767',.38,.38,.02,s*.66,0,0,16,0,0,Math.PI/2);b.cyl('mat','#a88438',.16,.16,.02,s*.67,0,0,12,0,0,Math.PI/2);}const im=new THREE.InstancedMesh(mergeGeometries(b.g.mat),M.mat,l.length),o=new THREE.Object3D();l.forEach((p,i)=>{o.position.set(p[0],haut(p[0],p[1])+.7,p[1]);o.rotation.set(0,p[2],0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);}
  const S=C.SOMMETS,ligne=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=L/2.7|0,tr=r()<.12;let g=4+r()*8;if(tr)return;for(let i=0;i<=n;i++){const x=lerp(a[0],b[0],i/n)+(r()-.5)*.7,z=lerp(a[1],b[1],i/n)+(r()-.5)*.7;if(!ok(x,z,4.2))continue;if(r()<.96)planter('haie',x,z,.85+r()*.5,r()<.09?[1.65,1.25,.3]:vert());g-=2.7;if(g<0&&ok(x,z,5.5)){planter(r()<.88?'chene':'peuplier',x,z,.62+r()*.55,vert());g=9+r()*24;}}};
  for(let j=0;j<=C.NGR;j++)for(let i=0;i<=C.NGR;i++){if(i<C.NGR)ligne(S[j][i],S[j][i+1]);if(j<C.NGR)ligne(S[j][i],S[j+1][i]);}
  for(const c of C.CULT)if(c.t==='bois'){const n=52;for(let i=0;i<n;i++){const u=r(),v=r(),x=lerp(lerp(c.q[0][0],c.q[1][0],u),lerp(c.q[3][0],c.q[2][0],u),v),z=lerp(lerp(c.q[0][1],c.q[1][1],u),lerp(c.q[3][1],c.q[2][1],u),v);if(ok(x,z,6,3))planter(c.v<.5?'pin':'chene',x,z,.8+r()*.5,vert());}}
  // bords de route : talus boisés par morceaux
  for(const e of ROUTES)for(const s of[-1,1])for(let i=5;i<e.pts.length-5;i++){const[x,z]=e.pts[i],q=bruit(i/14+s*9,e.L);if(q<.5||e.terre&&q<.62)continue;const[a,b]=e.pts[i+1],dx=a-x,dz=b-z,l=Math.hypot(dx,dz),o=e.w/2+4.9+r()*.8,px=x-dz/l*o*s,pz=z+dx/l*o*s;if(ok(px,pz,4)){planter('haie',px,pz,.9+r()*.45,vert());if(r()<.17&&ok(px,pz,4.6))planter('chene',px-dz/l*s,pz+dx/l*s,.7+r()*.45,vert());}}
  for(let i=0;i<34;i++){const a=i/34*6.28+r()*.1,x=ETANG.c[0]+Math.cos(a)*(56+r()*5),z=ETANG.c[1]+Math.sin(a)*(56+r()*5);if(dRoute(x,z)>6)planter(r()<.5?'peuplier':'chene',x,z,.7+r()*.4,vert());}
  // ---------- bâtiments
  const t=new Tas(), fenetre=(x,y,z,ry,w=1,h=1.35)=>t.dans(x,y,z,ry,()=>{t.box('mat','#e9e6dc',w+.26,h+.26,.1,0,0,.02);t.box('fen','#39424a',w,h,.06,0,0,.07);t.box('mat','#e9e6dc',.06,h,.05,0,0,.1);t.box('mat','#e9e6dc',w,.06,.05,0,0,.1);for(const s of[-1,1])t.box('mat',vol,.42,h+.1,.07,s*(w/2+.36),0,.04);});let vol='#3f6f8c';
  const maison=(x,z,a,q,ferme)=>{const y=haut(x,z)-.4,L=ferme?17:9+q*4,l=6.6,h=3.4+(q>.6?2.3:.6);vol=['#3f6f8c','#8d3b34','#4d7a56','#e2ded2','#35536e'][q*5|0];const cr=q>.35&&q<.62,k=cr?'mat':'pierre',c=cr?'#e8e0cf':'#fff';
    t.dans(x,y,z,a,()=>{t.box(k,c,L,h+.4,l,0,h/2,0);t.dans(0,h+.2,0,Math.PI/2,()=>{t.pignon(k,c,l,3.3,L,0,0,0);t.toit('ard','#fff',l,3.3,L,0,.05,0,0,.35);});
      for(const s of[-1,1]){t.box('pierre','#fff',.9,2,.8,s*(L/2-.5),h+3.5,0);t.box('mat','#8c5a42',.35,.5,.35,s*(L/2-.5),h+4.7,0);}
      t.box('mat',vol,1.05,2.2,.12,0,1.5,l/2+.02);t.box('pierre','#ddd6c8',1.5,.3,.3,0,2.75,l/2);for(let i=-1;i<=1;i+=2)for(let j=0;j<(L>12?2:1);j++)fenetre(i*(2.6+j*2.9),1.85,l/2,0);if(h>5)for(const i of[-1,0,1])fenetre(i*2.6,4.5,l/2,0,.9,1.1);for(const i of[-1,1])fenetre(i*2.2,1.85,-l/2,Math.PI);
      for(const i of[-1,1])t.box('ard','#fff',1.5,1.5,1.6,i*2.4,h+1.2,l/2-1);});
    obstacles.push({x,z,w:L,d:l,a});if(q>.2)for(const s of[-1,1])for(let i=0;i<2;i++){const u=s*(1.4+i*1.1),v=l/2+.8,px=x+Math.cos(a)*u+Math.sin(a)*v,pz=z-Math.sin(a)*u+Math.cos(a)*v;if(dRoute(px,pz)>.8)planter('hort',px,pz,.8+r()*.5,[[.62,.72,1.5],[1.5,.7,1.1],[1.05,.75,1.45]][r()*3|0]);}};
  for(const[x,z,a,l]of M.murets){const y=haut(x,z);t.box('pierre','#f0ebe0',l+.12,1.1,.34,x,y+.28,z,0,a);t.box('beton','#e6e2d8',l+.16,.1,.44,x,y+.86,z,0,a);}
  M.chem=maisons.map(m=>[m[0],haut(m[0],m[1])+9,m[1]]);
  maisons.forEach(m=>maison(m[0],m[1],m[2],m[3]));
  // église
  t.dans(egl[0],haut(...egl)-.5,egl[1],.5,()=>{t.box('pierre','#fff',9,8,22,0,4,0);t.toit('ard','#fff',9,6,22,0,8,0);t.pignon('pierre','#fff',9,6,22,0,8,0);t.box('pierre','#f4efe6',6,19,6,0,9.5,13);t.cyl('ard','#fff',.05,4.4,15,0,26.4,13,4,0,Math.PI/4);t.box('mat','#3a3a3a',.1,1.8,.1,0,34.5,13);t.box('mat','#3a3a3a',.9,.1,.1,0,34.7,13);for(const s of[-1,1])for(let i=-2;i<3;i++)t.box('fen','#39424a',.1,3.4,1.1,s*4.52,4.6,i*3.9);for(const s of[-1,1])for(let i=-2;i<3;i++)t.box('pierre','#e8e2d6',1,5.4,.9,s*4.8,2.7,i*3.9+1.95);t.box('mat','#5a3b2b',2,3.4,.2,0,2.2,16.05);t.box('fen','#39424a',1.3,3,.1,0,13,16.05);});obstacles.push({x:egl[0],z:egl[1],w:10,d:34,a:.5});
  // fermes
  for(const k in LIEUX){if(k==='usine')continue;const l=LIEUX[k],[cx,cz]=l.c,a0=Math.atan2(l.dir[0],l.dir[1]),R=l.R;const pos=(a,d)=>[cx+Math.sin(a0+a)*d,cz+Math.cos(a0+a)*d];
    const[hx,hz]=pos(2.02,R+9);maison(hx,hz,a0+2.02+Math.PI,.75+.2*r(),1);
    const[bx,bz]=pos(-1.25,R+10.5),ba=a0-1.25+Math.PI/2,by=l.h-.2;t.dans(bx,by,bz,ba,()=>{const c=['#5f7f5a','#7d4b3c','#4f6d7e'][Object.keys(LIEUX).indexOf(k)%3];t.box('beton','#e8e4da',15,1.6,38,0,.8,0);t.box('tole',c,14.8,2.6,37.8,0,2.7,0);t.pignon('tole',c,14.8,3.2,37.6,0,3.95,0);t.toit('tole','#b9bcb8',14.8,3.2,38,0,4,0,0,.7,.12);for(let i=-4;i<5;i++){t.box('metal','#c8ccc9',.9,.9,.9,0,7.4,i*4.2);t.box('fen','#454d50',.08,.8,2.2,7.44,3,i*4.1);t.box('fen','#454d50',.08,.8,2.2,-7.44,3,i*4.1);}t.box('mat','#d9d5ca',4.4,3.4,.12,0,1.8,19);t.box('mat','#d9d5ca',4.4,3.4,.12,0,1.8,-19);});obstacles.push({x:bx,z:bz,w:16,d:38,a:ba});
    // silos de la ferme + zone de livraison
    l.silos=[];const lo=(x,z)=>[cx+Math.cos(a0)*x+Math.sin(a0)*z,cz-Math.sin(a0)*x+Math.cos(a0)*z];{const[bx2,bz2]=lo(14.6,2);t.box('beton','#e4e0d6',5,.3,16,bx2,l.h+.05,bz2,0,a0);}for(const o of[-3,7]){const[sx,sz]=lo(14,o);t.dans(sx,l.h,sz,a0,()=>{t.cyl('lisse','#f1efe6',1.5,1.5,4.6,0,5.4,0,24);t.cyl('lisse','#e7e5dc',1.5,.28,2.4,0,1.9,0,24);t.cyl('lisse','#f7f5ec',.72,1.5,.8,0,8.1,0,24);t.cyl('metal','#aab0ae',.76,.76,.22,0,8.55,0,24,0,0,0,true);t.cyl('mat','#15181a',.72,.72,.04,0,8.56,0,24);for(let i=0;i<4;i++)t.cyl('metal','#aab0ae',.07,.07,3.4,Math.cos(i*1.57+.78)*1.45,1.6,Math.sin(i*1.57+.78)*1.45,6);for(let i=0;i<3;i++)t.cyl('metal','#b9bfbc',1.53,1.53,.07,0,3.6+i*1.7,0,24,0,0,0,true);t.cyl('metal','#8f9694',.06,.06,8.4,1.62,4.2,0,6);});obstacles.push({x:sx,z:sz,r:1.8,dur:1});l.silos.push([sx,l.h+8.7,sz]);}
    const[tx,tz]=lo(6,2);l.zone={x:tx,z:tz,a:a0};
    for(let i=0;i<5;i++){const[qx,qz]=pos(-2.5+i*.06,R+3+i*.4);t.cyl('mat','#e4e8df',.62,.62,1.2,qx,l.h+.62,qz,14,0,r()*3,Math.PI/2);}
    // panneau de la ferme
    const e=ROUTES.find(e=>e.lieu===k),p=e.pts[4],q=e.pts[6],dx=q[0]-p[0],dz=q[1]-p[1],m=Math.hypot(dx,dz);panneau(scene,l.nom,p[0]-dz/m*(e.w/2+1.6),p[1]+dx/m*(e.w/2+1.6),Math.atan2(-dx,-dz),'#fff','#23412f',4.2);
  }
  // l'usine : tour, silos, deux ponts de chargement
  {const l=LIEUX.usine,[cx,cz]=l.c,a0=Math.atan2(l.dir[0],l.dir[1]);l.a0=a0;const loc=(x,z)=>[cx+Math.cos(a0)*x+Math.sin(a0)*z,cz-Math.sin(a0)*x+Math.cos(a0)*z];l.loc=loc;
    t.dans(cx,l.h,cz,a0,()=>{const V='#2f7a55',B='#eceade';
      // pont de chargement (on roule dessous, sens z)
      for(const x of[-10.6,-3.4,3.8])t.box('beton','#fff',1.4,6.4,26,x,3.2,14);t.box('tole',B,17,9,26,-3.4,10.8,14);t.box('tole',V,17.1,1.1,26.1,-3.4,14.6,14);t.box('tole',V,17.1,.7,26.1,-3.4,6.7,14);
      for(const x of[-7,.2])for(const z of[7,11,15,19]){t.cyl('metal','#c5cac7',.55,.3,1.3,x,5.8,z,14);}
      for(const x of[-7,.2])for(const z of[4,14,24])t.box('lampe','#fff2d8',.3,.08,1.4,x+2.2,6.33,z);
      // tour de fabrication
      t.box('beton','#fff',20,34,18,17,17,9.5);t.box('tole',B,20.3,14,18.3,17,27,9.5);t.box('tole',V,20.4,1.6,18.4,17,34,9.5);t.box('beton','#fff',7,6,7,21,37,11);
      for(let i=0;i<5;i++)for(const x of[10.5,17,23.5])t.box('fen','#4a545a',1.7,1.2,.1,x,5+i*4.6,.46);
      // silos béton
      for(let i=0;i<2;i++)for(let j=0;j<3;j++){t.cyl('beton','#fff',4.4,4.4,27,13+i*9,13.5,24+j*9,28);t.cyl('mat','#c9c6bb',4.55,4.55,.6,13+i*9,27.2,24+j*9,28);}
      t.box('tole',B,5,3,28,17.5,29.6,32);t.box('metal','#9fa6a3',9,1.4,1.4,3,16,20,0,0,-.35);t.cyl('metal','#b5bab7',.4,.4,33,6.2,16.5,5,10);t.cyl('metal','#b5bab7',.4,.4,33,6.2,16.5,6.4,10);
      // silos métal
      for(let i=0;i<4;i++){const x=-35-i*7.4,z=36;t.cyl('metal','#d3d8d5',3.3,3.3,12,x,7.4,z,26);t.cyl('metal','#c4c9c6',.3,3.3,1.9,x,14.3,z,26);for(let q=0;q<8;q++)t.cyl('metal','#a9afac',3.34,3.34,.08,x,2.4+q*1.5,z,26,0,0,0,true);t.cyl('beton','#fff',3.5,3.5,1.5,x,.75,z,20);}
      t.box('metal','#a9afac',30,.5,1,-46,15.8,36);
      // atelier et bureaux
      t.box('tole',B,24,7,16,-45,3.5,6);t.box('tole',V,24.1,.9,16.1,-45,6.9,6);for(const x of[-53,-45,-37])t.box('mat','#c9cfcb',4.6,4.6,.1,x,2.3,-2.05);
      t.box('beton','#fff',16,5,8,30,2.5,-18);t.box('vitre','#33464f',15,1.5,.1,30,3.1,-13.95);t.box('tole',V,16.3,.7,8.3,30,5.2,-18);});
    const bo=(x,z,w,d)=>{const p=loc(x,z);obstacles.push({x:p[0],z:p[1],w,d,a:a0});};bo(-10.6,14,1.4,26);bo(-3.4,14,1.4,26);bo(3.8,14,1.4,26);bo(17,9.5,20,18);bo(17.5,33,18,27);bo(-46,36,30,8);bo(-45,6,24,16);bo(30,-18,16,8);
    const e=texte('EUREDEN',{w:1024,h:200,f:'800 150px Archivo,sans-serif',c:'#1f6a47'});const s=new THREE.Mesh(new THREE.PlaneGeometry(15,2.93),mat(new THREE.MeshStandardMaterial({map:e,transparent:true,roughness:.5,emissive:'#fff',emissiveMap:e,emissiveIntensity:0})));M.enseigne=s.material;const q=loc(-3.4,.93);s.position.set(q[0],l.h+10.7,q[1]);s.rotation.y=a0+Math.PI;scene.add(s);
    const s2=s.clone();const q2=loc(17,.2);s2.position.set(q2[0],l.h+29,q2[1]);scene.add(s2);
    l.pont=loc(-7,14);l.ponts=[loc(-7,14),loc(.2,14)];}
  // éoliennes
  for(const[x,z]of[[-330,-330],[-250,-390],[430,560],[340,610],[-690,-210]]){const y=haut(x,z);t.cyl('lisse','#eef0ee',.7,1.7,52,x,y+26,z,16);t.box('lisse','#eef0ee',2,2,5,x,y+53,z);const b=new Tas();for(let i=0;i<3;i++)b.add('lisse',new THREE.BoxGeometry(1.1,24,.24).translate(0,12.6,0),'#f4f5f3',0,0,0,0,0,i*2.094);b.cyl('lisse','#e8eae8',.9,.9,1.6,0,0,0,14,Math.PI/2);const g=b.fin(M);g.position.set(x,y+53,z+3.4);scene.add(g);animes.push(q=>g.rotation.z=q*.9+x);obstacles.push({x,z,r:2,dur:1});}
  // poteaux et fils le long de la route de l'est, bornes, panneaux du bourg
  const fils=[];for(const e of ROUTES){if(e.terre||e.w>7)continue;let av=null;for(let i=6;i<e.pts.length-6;i+=9){const[x,z]=e.pts[i],[a,b]=e.pts[i+1],dx=a-x,dz=b-z,m=Math.hypot(dx,dz),o=e.w/2+2.6,px=x-dz/m*o,pz=z+dx/m*o,h=haut(px,pz);if(dRoute(px,pz)<1.8){av=null;continue;}t.cyl('mat','#6f5b49',.11,.16,7.6,px,h+3.6,pz,7);t.box('mat','#6f5b49',1.5,.12,.12,px,h+7,pz,0,Math.atan2(-dz,dx)+Math.PI/2);obstacles.push({x:px,z:pz,r:.3,dur:1});
      if(av)for(let k=0;k<10;k++){const f=(u)=>[lerp(av[0],px,u),lerp(av[1],h+7.05,u)-Math.sin(u*Math.PI)*1.1,lerp(av[2],pz,u)];fils.push(...f(k/10),...f((k+1)/10));}av=[px,h+7.05,pz];}}
  {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(fils,3));M.fil=mat(new THREE.LineBasicMaterial({color:'#2b2f30'}));scene.add(new THREE.LineSegments(g,M.fil));}
  // lampadaires du bourg
  M.lumieres=[];for(const e of ROUTES)if(!e.terre)for(let i=5;i<e.pts.length-5;i+=6){const[x,z]=e.pts[i];if(Math.hypot(x,z-20)>125)continue;const[a,b]=e.pts[i+1],dx=a-x,dz=b-z,m=Math.hypot(dx,dz),s=i%2?1:-1,o=(e.w/2+1.1)*s,px=x-dz/m*o,pz=z+dx/m*o;if(dRoute(px,pz)<.7)continue;const h=haut(px,pz),ra=Math.atan2(dz/m*s,-dx/m*s);t.dans(px,h,pz,ra,()=>{t.cyl('mat','#2f3a38',.06,.1,5.6,0,2.8,0,8);t.box('mat','#2f3a38',.08,.08,1.3,0,5.5,.6);t.box('lampe','#fff0d2',.3,.14,.5,0,5.42,1.15);});M.lumieres.push([px+Math.sin(ra)*1.15,h+5.3,pz+Math.cos(ra)*1.15]);obstacles.push({x:px,z:pz,r:.25,dur:1});}
  {const l=LIEUX.usine;for(const x of[-7,.2])for(const z of[4,14,24]){const p=l.loc(x+2.2,z);M.lumieres.push([p[0],l.h+6.1,p[1]]);}for(const[x,z]of[[-24,-8],[14,-6],[34,8],[-26,30]]){const p=l.loc(x,z);t.cyl('mat','#59615e',.1,.16,9,p[0],l.h+4.5,p[1],8);t.box('lampe','#fff',.9,.2,.5,p[0],l.h+9,p[1]);M.lumieres.push([p[0],l.h+8.9,p[1]]);obstacles.push({x:p[0],z:p[1],r:.3,dur:1});}}
  for(const e of ROUTES)if(!e.terre)for(const[i,j]of[[0,1],[e.pts.length-1,-1]]){let k=i;while(e.pts[k]&&Math.hypot(e.pts[k][0],e.pts[k][1]-20)<130)k+=j;if(k===i||!e.pts[k+j])continue;if(Math.hypot(e.pts[i][0],e.pts[i][1]-20)>5)continue;const p=e.pts[k],q=e.pts[k-j],dx=q[0]-p[0],dz=q[1]-p[1],m=Math.hypot(dx,dz);panneau(scene,'Saint-Allouestre',p[0]-dz/m*(e.w/2+1.5),p[1]+dx/m*(e.w/2+1.5),Math.atan2(-dx,-dz),'#fff','#111',3.2,'#c8202a');}
  await pause(.7);
  const bat=t.fin(M);scene.add(bat);
  // bétail
  const betes={vache:[['#f4f1ea','#1e1c1b',1],26],cochon:[['#e8b3a2','#d99a88',.62],16],poule:[['#b5652f','#8c4a22',.26],40]};
  for(const k in LIEUX){const l=LIEUX[k];if(!l.an)continue;const[[c1,c2,s],n]=betes[l.an],b=new Tas();
    if(l.an==='poule'){b.add('mat',new THREE.SphereGeometry(.5,9,7),c1,0,.8,0,0,0,0,[.8,.8,1.1]).add('mat',new THREE.SphereGeometry(.24,7,6),c1,0,1.4,.5).box('mat','#c62f2a',.08,.24,.3,0,1.65,.5).box('mat','#e2a33a',.1,.1,.24,0,1.36,.76).box('mat',c2,.3,.5,.4,0,1.15,-.6).cyl('mat','#e2a33a',.05,.05,.5,.15,.25,0,5).cyl('mat','#e2a33a',.05,.05,.5,-.15,.25,0,5);}
    else{const co=l.an==='cochon';const g=new THREE.CapsuleGeometry(.46,1.15,5,12);g.rotateX(Math.PI/2);b.add('mat',g,c1,0,1.05,0,0,0,0,[1,1.08,1]);if(!co)for(const[x,y,z,q]of[[.36,1.2,.4,.3],[-.4,1.15,-.3,.36],[.38,1.1,-.6,.26],[-.34,1.3,.5,.24],[0,1.5,-.1,.26]])b.add('mat',new THREE.SphereGeometry(q,8,6),c2,x*.86,y,z);
      b.add('mat',new THREE.BoxGeometry(.34,.38,.62),co?c1:c2,0,co?1:1.05,1.25,co?.1:.5).box('mat','#d9a79a',.28,.22,.14,0,co?.93:.84,co?1.6:1.5);for(const s of[-1,1]){b.box('mat',co?c2:c2,.24,.06,.16,s*.27,co?1.24:1.26,1.08);for(const z of[-.62,.62])b.box('mat',co?c2:c1,.17,.72,.18,s*.27,.36,z);}b.box('mat',c2,.05,.7,.05,0,1,-1.05);if(!co)b.add('mat',new THREE.SphereGeometry(.2,8,6),'#e5a79c',0,.62,-.42);}
    const g=mergeGeometries(b.g.mat),im=new THREE.InstancedMesh(g,M.mat,n),o=new THREE.Object3D();let i=0,e=0;while(i<n&&e++<900){const a=r()*6.28,d=l.R+(l.an==='vache'?26:7)+r()*(l.an==='vache'?52:14),x=l.c[0]+Math.cos(a)*d,z=l.c[1]+Math.sin(a)*d;if(dRoute(x,z)<5||obstacles.some(q=>Math.hypot(q.x-x,q.z-z)<(q.r||Math.hypot(q.w,q.d)/2)+1))continue;o.position.set(x,haut(x,z)-.02,z);o.rotation.set(0,r()*6.28,0);o.scale.setScalar(s*(.9+r()*.2)*1.12);o.updateMatrix();im.setMatrixAt(i++,o.matrix);}im.count=i;im.castShadow=true;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);}
  await pause(.78);
  // ---------- mise en place des plantes, par carrés
  const blocs=[],o=new THREE.Object3D(),col=new THREE.Color(),cz=80,nz=T/cz;
  for(const k in semis){const cases={};for(const p of semis[k]){const i=(clamp((p[0]+D)/cz|0,0,nz-1))+nz*clamp((p[2]+D)/cz|0,0,nz-1);(cases[i]||=[]).push(p);}
    for(const i in cases){const l=cases[i],e=ESP[k],pr=new THREE.InstancedMesh(e.f,M.feuille,l.length),lo=new THREE.InstancedMesh(e.l,e.m,l.length),tr=e.t?new THREE.InstancedMesh(e.t,M.tronc,l.length):null;l.forEach((p,j)=>{o.position.set(p[0],p[1],p[2]);o.rotation.y=p[4];o.scale.setScalar(p[3]);o.updateMatrix();const c=p[5],q=e.c?[.62,.78,.86]:[1,1,1];col.setRGB(c[0]*q[0],c[1]*q[1],c[2]*q[2]);pr.setMatrixAt(j,o.matrix);pr.setColorAt(j,col);lo.setMatrixAt(j,o.matrix);lo.setColorAt(j,col);tr&&tr.setMatrixAt(j,o.matrix);});
      for(const m of[pr,lo,tr])if(m){m.computeBoundingSphere();m.matrixAutoUpdate=false;scene.add(m);}pr.castShadow=true;if(tr)tr.castShadow=true;pr.receiveShadow=false;
      blocs.push({x:((i%nz)+.5)*cz-D,z:((i/nz|0)+.5)*cz-D,pr,lo,tr,p:k==='haie'||k==='hort'?.75:1});}}
  M.portee=Q.bas?70:125;
  animes.push((t,cam)=>{for(const b of blocs){const d=Math.hypot(b.x-cam.x,b.z-cam.z),n=d<M.portee*b.p+30;b.pr.visible=n;if(b.tr)b.tr.visible=n;b.lo.visible=!n&&d<(b.p<1?620:1500);}});
  await pause(.84);
  // ---------- herbe et cultures autour du camion
  herbe(scene,Q);
  {const n=16,g=new THREE.BufferGeometry(),p=new Float32Array(n*18);g.setAttribute('position',new THREE.BufferAttribute(p,3));M.ois=mat(new THREE.MeshBasicMaterial({color:'#1d2326',side:THREE.DoubleSide}));const m=new THREE.Mesh(g,M.ois);m.frustumCulled=false;scene.add(m);let cx=0,cz=0;animes.push((t,cam)=>{if(Math.hypot(cx-cam.x,cz-cam.z)>420){cx=cam.x+120;cz=cam.z+90;}for(let i=0;i<n;i++){const a=t*.16+i*.09+Math.sin(i*5)*.25,R=80+Math.sin(i*3.1)*14+Math.sin(t*.2+i)*6,x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R,y=haut(cx,cz)+34+Math.sin(i*2.3)*6+Math.sin(t*.5+i)*2,dx=-Math.sin(a),dz=Math.cos(a),b=Math.sin(t*9+i*1.7)*.42,s=.75;p.set([x+dx*.3,y,z+dz*.3,x-dx*.25,y,z-dz*.25,x+dz*s,y+b,z-dx*s,x+dx*.3,y,z+dz*.3,x-dz*s,y+b,z+dx*s,x-dx*.25,y,z-dz*.25],i*18);}g.attributes.position.needsUpdate=true;});}
  // grille des obstacles
  const gr={};for(const q of obstacles){const R=q.r||Math.hypot(q.w,q.d)/2;for(let a=Math.floor((q.x-R)/20);a<=Math.floor((q.x+R)/20);a++)for(let b=Math.floor((q.z-R)/20);b<=Math.floor((q.z+R)/20);b++)(gr[a+','+b]||=[]).push(q);}
  M.pres=(x,z)=>gr[Math.floor(x/20)+','+Math.floor(z/20)]||[];
  const hg={};for(const h of semis.haie){(hg[Math.floor(h[0]/8)+','+Math.floor(h[2]/8)]||=[]).push(h);}M.haieA=(x,z)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const h of hg[(Math.floor(x/8)+a)+','+(Math.floor(z/8)+b)]||[])if(Math.hypot(h[0]-x,h[2]-z)<1.3)return true;return false;};
}
const bet2=()=>{const t=pixels(256,(x,y)=>{const j=x%64<2||y%64<2?-36:0,v=176+34*(bruit(x/2,y/2)-.5)+26*(fbm(x/30,y/30,3)-.5)+j+(((x>>6)*7+(y>>6)*13)%5)*4;return[v,v*.975,v*.93];},{an:8});return t;};
export function texte(s,o){return toile(o.w,(g,w,h)=>{if(o.b){g.fillStyle=o.b;g.beginPath();g.roundRect(4,4,w-8,h-8,o.r??24);g.fill();if(o.l){g.lineWidth=12;g.strokeStyle=o.l;g.stroke();}}g.fillStyle=o.c;g.textAlign='center';g.textBaseline='middle';let f=o.f;g.font=f;while(g.measureText(s).width>w-50){const z=parseInt(f.match(/(\d+)px/)[1])-4;f=f.replace(/\d+px/,z+'px');g.font=f;}g.fillText(s,w/2,h/2+4);},{h:o.h,fixe:1,an:8});}
function panneau(scene,s,x,z,a,b,c,w,bord){const y=haut(x,z),g=new THREE.Group(),t=texte(s,{w:512,h:128,b,c,l:bord||c,r:18,f:'700 66px Archivo,sans-serif'}),m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),mat(new THREE.MeshStandardMaterial({map:t,roughness:.45,transparent:true})));m.position.set(0,1.9,.06);g.add(m);const f=new THREE.Mesh(new THREE.BoxGeometry(w*.94,w/4*.8,.05),mat(new THREE.MeshStandardMaterial({color:'#8d9391',roughness:.5,metalness:.4})));f.position.y=1.9;g.add(f);for(const q of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.09,2,.07),f.material);p.position.set(q*w*.36,.95,-.02);g.add(p);}g.position.set(x,y-.1,z);g.rotation.y=a;g.traverse(o=>{o.castShadow=true;});scene.add(g);}
function herbe(scene,Q){
  const h=new Uint16Array((N+1)*(N+1)),f=new Uint8Array((N+1)*(N+1)*4),DU=THREE.DataUtils;
  for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){const k=y*(N+1)+x,px=x*PAS-D,pz=y*PAS-D,c=C.parcelle(px,pz),d=Math.min(dRoute(px,pz),yard(px,pz)),e=Math.hypot(px-ETANG.c[0],pz-ETANG.c[1]);h[k]=DU.toHalfFloat(C.HA[k]);
    let H=({herbe:.42,ble:.85,mais:1.9,colza:1.05,chaume:.13,labour:.05,bois:.5})[c.t],cu=c.t==='ble'?1:c.t==='colza'?.6:c.t==='mais'?.3:0;if(d<5.5){H=.5;cu=0;}if(dRoute(px,pz)<2.6&&Math.hypot(px-C.BOURG[0],pz-C.BOURG[1])<126)H=0;H*=ss(.15,1.1,d)*ss(49,53,e);f[k*4]=H/2.2*255;f[k*4+1]=cu*255;f[k*4+3]=255;}
  const tH=new THREE.DataTexture(h,N+1,N+1,THREE.RedFormat,THREE.HalfFloatType),tF=new THREE.DataTexture(f,N+1,N+1);for(const t of[tH,tF]){t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;}
  const n=Q.bas?14000:42000,R=Q.bas?34:52,q=rng(5),b=new THREE.InstancedBufferGeometry(),w=.036;
  b.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0, w,0,0, -w*.8,.5,0, w*.8,.5,0, 0,1,0],3));b.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));b.setIndex([0,1,2,2,1,3,2,3,4]);
  const a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=q()*R*2;a[i*4+1]=q()*R*2;a[i*4+2]=q()*6.28;a[i*4+3]=q();}b.setAttribute('aB',new THREE.InstancedBufferAttribute(a,4));b.instanceCount=n;
  const cen={value:new THREE.Vector2()};
  M.herbe=mat(new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),s=>{Object.assign(s.uniforms,{tH:{value:tH},tF:{value:tF},tC:{value:carteCouleur},uC:cen});
    s.vertexShader='attribute vec4 aB;uniform sampler2D tH,tF,tC;uniform vec2 uC;varying vec3 vCoul;varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec2 g=mod(aB.xy-uC,${(R*2).toFixed(1)})-${R.toFixed(1)}+uC; vec2 uvT=((g+${D.toFixed(1)})/${PAS.toFixed(4)}+.5)/${(N+1).toFixed(1)};
      vec4 F=texture2D(tF,uvT); float dd=length(g-uC),H=F.r*2.2*(.55+.75*aB.w)*(1.-smoothstep(${(R*.6).toFixed(1)},${R.toFixed(1)},dd));
      float la=(1.+dd*.09+F.g*.8)*(1.+step(.986,aB.w)*step(F.g,.5)*step(.45,position.y)*step(position.y,.55)*.9); vec3 transformed=vec3(position.x*la,0.,0.); float cs=cos(aB.z),sn=sin(aB.z); transformed=vec3(transformed.x*cs,position.y*H,transformed.x*sn);
      float vt=sin(uT*1.6+g.x*.16+g.y*.11)+.5*sin(uT*3.7+g.x*.5); float pl=position.y*position.y*H; transformed.xz+=pl*(vec2(.22,.12)*vt*uV+vec2(cs,-sn)*.35*(aB.w-.3));
      transformed+=vec3(g.x,texture2D(tH,uvT).r-.1,g.y); if(H<.06) transformed.y-=50.;
      float fl=step(.986,aB.w)*step(F.g,.5)+step(.994,aB.w)*step(.9,F.g);fl*=step(.12,H);
      vCoul=texture2D(tC,(g+${D.toFixed(1)})/${T.toFixed(1)}).rgb*(.78+.5*aB.w); vCoul=mix(vCoul,vCoul*vec3(1.16,1.1,.9),F.g*position.y); float hF=fract(aB.x*7.31+aB.y*3.17);vec3 cF=F.g>.5?vec3(.85,.06,.03):hF<.4?vec3(.8,.79,.7):hF<.7?vec3(.95,.72,.08):hF<.86?vec3(.7,.12,.07):vec3(.42,.36,.62);vCoul=mix(vCoul,cF,fl*step(.45,position.y));vH=position.y;`);
    s.fragmentShader='varying vec3 vCoul;varying float vH;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vCoul*mix(.42,1.25,vH);').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*uSC*pow(max(dot(normalize(vVue),uSD),0.),4.)*.7*vH;\n#include <opaque_fragment>');});
  const m=new THREE.Mesh(b,M.herbe);m.frustumCulled=false;m.receiveShadow=true;scene.add(m);M.brins=b;M.nBrins=n;
  animes.push((t,cam,foc)=>cen.value.set(foc.x,foc.z));
}
