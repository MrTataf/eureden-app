// Toutes les matières du décor, à partir de photos : sol, routes, murs, toits, écorces, feuillages.
import {THREE,mat,pixels,fbm,bruit,U,image} from './util.js';
import AR from './arbres.json';
import {V} from './util.js';
export const TX={};
export async function charger(Q,av){
  const mx=Q.bas?512:1024,L=[];const p=(k,o={})=>L.push(image(k,{max:mx,...o}).then(t=>{TX[k]=t;av();}));
  for(const k of['herbe','terre','grav','asph','pierre','ard','tole','beton','brique','crepi','ecorce']){p(k,{an:k==='asph'||k==='herbe'?12:6});p(k+'_n',{brut:1,max:Q.bas?512:k==='herbe'||k==='asph'?1024:512,an:6});}
  for(const k of['oak','ash','aspen','pine'])p('f_'+k,{fixe:1,an:2,max:512});
  L.push(fetch('jeux/tn/arbres.bin'+V).then(r=>r.arrayBuffer()).then(b=>{TX.arbres=b;av();}));
  await Promise.all(L);
}
export const NT=38;
// géométrie d'un arbre rangée dans arbres.bin
export function arbre(k){const a=AR[k],b=TX.arbres,g=q=>{const G=new THREE.BufferGeometry(),P=new Int16Array(b,q.p,q.n*3),f=new Float32Array(q.n*3);for(let i=0;i<f.length;i++)f[i]=P[i]/32767*q.m;G.setAttribute('position',new THREE.BufferAttribute(f,3));G.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,q.u,q.n*2),2));const N=new Int8Array(b,q.no,q.n*4),n=new Float32Array(q.n*3);for(let i=0;i<q.n;i++)for(let j=0;j<3;j++)n[i*3+j]=N[i*4+j]/127;G.setAttribute('normal',new THREE.BufferAttribute(n,3));G.setIndex(new THREE.BufferAttribute(new Uint16Array(b,q.id,q.i),1));return G;};return{h:a.h,r:a.r,f:g(a.f),b:g(a.b)};}
const MONDE=s=>{s.vertexShader='varying vec3 vMonde;varying vec3 vNM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMonde=(modelMatrix*vec4(position,1.)).xyz;vNM=mat3(modelMatrix)*normal;');};
export function matieres(M,Q,macro,masque){
  const nt=256,br=pixels(nt,(x,y)=>{const a=fbm(x/16,y/16,5,16),b=fbm(x/7+40,y/7,4,37),c=fbm(x/32+9,y/32+3,3,8);return[a*255,b*255,c*255];},{brut:1,an:4});M.br=br;
  const G=1/.2159; // moyenne des photos neutralisées
  // ---- la terre et l'herbe, mélangées selon les parcelles
  M.sol=mat(new THREE.MeshStandardMaterial({map:macro,normalMap:TX.herbe_n,roughness:.93,envMapIntensity:1}),s=>{Object.assign(s.uniforms,{uB:{value:br},uH:{value:TX.herbe},uE:{value:TX.terre},uEn:{value:TX.terre_n},uMa:{value:masque}});MONDE(s);
    s.fragmentShader='varying vec3 vMonde,vNM;uniform sampler2D uB,uH,uE,uEn,uMa;float gTe;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pM=vMonde.xz;float dI=length(vVue),lo=smoothstep(14.,70.,dI);vec3 b1=texture2D(uB,pM*.021).rgb,b2=texture2D(uB,pM*.0043).rgb;
      vec3 ma=texture2D(map,vMapUv).rgb;float te=texture2D(uMa,vMapUv).r;
      vec3 h1=texture2D(uH,pM*.42).rgb,h2=texture2D(uH,pM.yx*.083+.3).rgb;vec3 gh=mix(h1,h2,.35+.5*lo)*${G.toFixed(3)};
      vec3 e1=texture2D(uE,pM*.36).rgb,e2=texture2D(uE,pM.yx*.071).rgb;vec3 ge=mix(e1,e2,.35+.5*lo)*${G.toFixed(3)};
      float k=te+(b1.r-.5)*1.1+(b2.g-.5)*.5+(ge.r-gh.g)*.16;gTe=smoothstep(.32,.62,k)*step(.02,te);
      vec3 vh=ma*mix(vec3(1.),gh,.9),vt=mix(ma,vec3(.155,.105,.066),.55)*mix(vec3(1.),ge,.95);
      vh*=mix(vec3(1.12,1.02,.8),vec3(.86,.97,1.02),smoothstep(.3,.7,b2.r));vec3 cS=mix(vh,vt,gTe);cS*=(.72+.56*b1.g)*(.8+.4*b2.b);
      diffuseColor.rgb=cS*(1.-.34*uM);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.55,uM*gTe*b1.r);')
     .replace('#include <normal_fragment_maps>',`{vec3 q1=texture2D(normalMap,pM*.42).xyz*2.-1.,q2=texture2D(uEn,pM*.36).xyz*2.-1.;vec2 q=mix(q1.xy*1.1,q2.xy*1.5,gTe)*(1.-lo*.75);normal=normalize(normal+(viewMatrix*vec4(q.x,0.,-q.y,0.)).xyz*.8);}`);});
  // ---- goudron : traces de roues, reprises, fissures, bords mangés par la terre
  // couleur du sommet : r = position en travers (0..1), g = demi-largeur/8, b = 1 route, 0 cour
  const pol={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2};
  M.asph=mat(new THREE.MeshStandardMaterial({map:TX.asph,normalMap:TX.asph_n,normalScale:new THREE.Vector2(.8,.8),vertexColors:true,roughness:.88,...pol}),s=>{s.uniforms.uB={value:br};s.uniforms.uE={value:TX.terre};MONDE(s);
    s.fragmentShader='varying vec3 vMonde,vNM;uniform sampler2D uB,uE;float gFl,gRo;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pM=vMonde.xz;vec3 b1=texture2D(uB,pM*.027).rgb,b2=texture2D(uB,pM*.0061).rgb,b3=texture2D(uB,pM*.19).rgb;
      float hw=vColor.g*8.,x=(vColor.r*2.-1.)*hw,ro=vColor.b,bo=hw-abs(x)-(b3.g-.35)*.55*ro-(b3.g-.3)*1.3*(1.-ro);if(bo<0.)discard;
      vec3 a1=texture2D(map,vMapUv).rgb*${G.toFixed(3)},a2=texture2D(map,vMapUv.yx*.23).rgb*${G.toFixed(3)};vec3 cA=mix(a1,a2,.3)*mix(vec3(.105,.105,.108),vec3(.165,.16,.152),clamp(b2.r*1.5-.25+(b1.g-.5)*.7,0.,1.));
      float ax=abs(abs(x)-hw*.5),rl=exp(-pow((ax-.93)/.3,2.));float hu=exp(-pow(ax/.32,2.));
      cA*=1.-ro*(.17*rl+.2*hu*b1.r);gRo=ro*rl;
      vec2 cl=vec2(floor(vMapUv.y*2.381/6.5),floor(x>0.?1.:0.));float hs=fract(sin(dot(cl,vec2(41.3,289.1)))*4375.5);vec2 lc=vec2(fract(vMapUv.y*2.381/6.5),abs(x)/hw);
      float pa=ro*step(hs,.13)*smoothstep(.08,.1,lc.x)*smoothstep(.8,.78,lc.x)*smoothstep(.12+hs,.14+hs,lc.y)*smoothstep(.93,.91,lc.y);cA=mix(cA,cA*.52,pa);
      vec2 pf=pM*.055+(b3.rg-.5)*.05;float fi=abs(texture2D(uB,pf).r-.5);float cr=(1.-smoothstep(.0,.018,fi))*smoothstep(.45,.62,b2.g)*(1.-smoothstep(9.,24.,length(vVue)));cA*=1.-.4*cr*(1.-pa);
      float ta=smoothstep(.6,.78,b1.b)*smoothstep(.55,.72,b3.b)*(1.-ro);cA*=1.-.45*ta;
      vec3 cT=texture2D(uE,pM*.36).rgb*vec3(.72,.56,.4);float so=1.-smoothstep(0.,.3+.8*b1.r,bo);cA=mix(cA,cT,so*.8);cA=mix(cA,cT*1.1,.16*smoothstep(.5,.8,b1.g)*(1.-rl*ro));
      gFl=smoothstep(.5,.6,b1.r*.65+b3.r*.35+.1*rl*ro);cA*=1.-uM*(.42+.24*gFl);diffuseColor.rgb=cA;`).replace('#include <color_fragment>','')
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor-.14*gRo,mix(.36,.03,gFl),uM);')
     .replace('#include <normal_fragment_maps>','vec3 nG=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG,uM*gFl*.97));');});
  // ---- chemins et cours de ferme
  M.grav=mat(new THREE.MeshStandardMaterial({map:TX.grav,normalMap:TX.grav_n,vertexColors:true,roughness:.95,...pol}),s=>{s.uniforms.uB={value:br};s.uniforms.uH={value:TX.herbe};MONDE(s);
    s.fragmentShader='varying vec3 vMonde,vNM;uniform sampler2D uB,uH;float gFl;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pM=vMonde.xz;vec3 b1=texture2D(uB,pM*.027).rgb,b3=texture2D(uB,pM*.17).rgb;float hw=vColor.g*8.,x=(vColor.r*2.-1.)*hw,ro=vColor.b,bo=hw-abs(x)-(b3.g-.3)*1.5;if(bo<0.)discard;
      vec3 g1=texture2D(map,vMapUv*.8).rgb,g2=texture2D(map,vMapUv.yx*.17).rgb;vec3 cA=mix(g1,g2,.4)*.74*(.72+.5*b1.r);float rl=exp(-pow((abs(x)-.98)/.34,2.));cA*=1.-.2*rl*ro;
      vec3 hh=texture2D(uH,pM*.42).rgb*vec3(.55,.68,.25)*2.;float mi=ro*exp(-pow(x/.42,2.))*smoothstep(.36,.5,b3.r)+smoothstep(.7,.0,bo)*smoothstep(.3,.6,b3.b);cA=mix(cA,hh*.8,clamp(mi,0.,.9));
      gFl=smoothstep(.56,.64,b1.r*.7+b3.r*.3+.12*rl*ro);cA*=1.-uM*(.35+.25*gFl);diffuseColor.rgb=cA;`).replace('#include <color_fragment>','')
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.6,.04,gFl),uM);')
     .replace('#include <normal_fragment_maps>','vec3 nG=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nG,uM*gFl*.97));');});
  M.blanc=mat(new THREE.MeshStandardMaterial({color:'#cfcfc8',roughness:.75,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}),s=>{s.uniforms.uB={value:br};MONDE(s);s.fragmentShader='varying vec3 vMonde,vNM;uniform sampler2D uB;\n'+s.fragmentShader.replace('#include <map_fragment>','float us=texture2D(uB,vMonde.xz*.9).g*.6+texture2D(uB,vMonde.xz*.05).r*.4;if(us<.4)discard;diffuseColor.rgb*=.62+.5*us;diffuseColor.rgb*=1.-.3*uM;');});
  // ---- bâtiments : photo + coulures et salissures en bas des murs
  const sale=(k,m)=>s=>{s.uniforms.uB={value:br};MONDE(s);s.fragmentShader='varying vec3 vMonde,vNM;uniform sampler2D uB;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 nA=normalize(vNM);vec2 tA=normalize(vec2(nA.z,-nA.x)+1e-4);float hA=dot(vMonde.xz,tA),mu=1.-smoothstep(.5,.8,abs(nA.y));vec2 qA=mix(vMonde.xz*.06,vec2(hA*.35,vMonde.y*.022),mu);float c1=texture2D(uB,qA).g,c2=texture2D(uB,qA*vec2(.13,.6)+.37).r;
      float sA=smoothstep(.42,.75,c1)*.55+smoothstep(.45,.75,c2)*.6;diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.49,.42),clamp(sA*${k.toFixed(2)},0.,.85));${m||''}}`);};
  const ph=(n,r,o={},k=.6)=>{for(const q of[TX[n],TX[n+'_n']])q.repeat.set(r,r);return mat(new THREE.MeshStandardMaterial({vertexColors:true,map:TX[n],normalMap:TX[n+'_n'],...o}),sale(k));};
  M.pierre=ph('pierre',.42,{roughness:.92},.5);M.ard=ph('ard',.55,{roughness:.62},.35);M.tole=ph('tole',.7,{roughness:.48,metalness:.15,normalScale:new THREE.Vector2(1.6,1.6)},.62);M.beton=ph('beton',.3,{roughness:.88},.75);M.brique=ph('brique',.62,{roughness:.9},.5);M.crepi=ph('crepi',.5,{roughness:.93},.7);
  const std=(o,f)=>mat(new THREE.MeshStandardMaterial({vertexColors:true,...o}),f);
  M.mat=std({roughness:.8});M.metal=std({roughness:.36,metalness:.85},sale(.4));M.lisse=std({roughness:.3,metalness:.05},sale(.32));
  M.vitre=std({roughness:.04,metalness:.6,envMapIntensity:1.2});M.fen=std({roughness:.06,metalness:.35,emissive:'#ffb65c',emissiveIntensity:0},s=>{MONDE(s);s.fragmentShader='varying vec3 vMonde,vNM;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','vec3 cF=floor(vMonde/2.2);totalEmissiveRadiance*=step(.45,fract(sin(dot(cF,vec3(12.9,78.2,37.7)))*4375.5));');});
  M.peint=mat(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.38,metalness:.35,clearcoat:1,clearcoatRoughness:.05}));M.feuR=std({roughness:.2,emissive:'#ff1a10',emissiveIntensity:.25});
  M.orange2=std({roughness:.3,emissive:'#ff8a10',emissiveIntensity:1.6});M.mat.side=THREE.DoubleSide;M.peint.side=THREE.DoubleSide;
  M.volet=std({roughness:.5,metalness:.2},s=>{MONDE(s);s.fragmentShader='varying vec3 vMonde,vNM;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat yv=fract(vMonde.y*7.);diffuseColor.rgb*=.55+.5*smoothstep(0.,.18,yv)*(1.-.35*smoothstep(.55,1.,yv));');});
  M.lampe=std({roughness:.4,emissive:'#ffd9a0',emissiveIntensity:0});
  M.trot=mat(new THREE.MeshStandardMaterial({map:TX.beton,normalMap:TX.beton_n,vertexColors:true,roughness:.9}),sale(.8));
}
