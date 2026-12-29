import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
export function bruit(x,y,p=0){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),w=p?(k=>((k%p)+p)%p):(k=>k);
  return lerp(lerp(h2(w(i),w(j)),h2(w(i+1),w(j)),u),lerp(h2(w(i),w(j+1)),h2(w(i+1),w(j+1)),u),v);}
export const fbm=(x,y,o=4,p=0)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*bruit(x,y,p);t+=a;x*=2;y*=2;p*=2;a*=.5;}return s/t;};
// --- uniformes communs : brume teintée par le soleil, vent
export const U={sd:{value:new THREE.Vector3(0,1,0)},sc:{value:new THREE.Color()},fk:{value:0},t:{value:0},vent:{value:1},mouille:{value:0},nua:{value:null},om:{value:0},ha:{value:new THREE.Color()},hb:{value:new THREE.Color()},bas:{value:new THREE.Vector2(0,0)},br:{value:null}};
// couleur de l'horizon : claire vers le soleil, plus froide à l'opposé (la même formule sert au ciel et à la brume)
export const HORIZON='vec3 horizon(vec3 d){float q=dot(normalize(d.xz+1e-4),normalize(uSD.xz))*.5+.5;return mix(uHB,uHA,q*q*q);}\n';
let nm=0;
export function mat(m,f,cle){const id=cle||('m'+nm++);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uSD:U.sd,uSC:U.sc,uFK:U.fk,uT:U.t,uTf:U.t,uV:U.vent,uM:U.mouille,uNua:U.nua,uOm:U.om,uHA:U.ha,uHB:U.hb,uBas:U.bas});
    s.vertexShader='varying vec3 vVue;uniform float uT,uV;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvVue=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;');
    s.fragmentShader='varying vec3 vVue;uniform float uTf;uniform vec3 uSD,uSC,uHA,uHB;uniform vec2 uBas;uniform float uFK,uM,uOm;uniform sampler2D uNua;\n'+HORIZON+s.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
      if(uOm>.01){vec2 pN=(cameraPosition+vVue).xz*.00125+uSD.xz*.1;gl_FragColor.rgb*=1.-uOm*smoothstep(.47,.6,texture2D(uNua,pN+uTf*.0011).r);}
      float dF=vFogDepth*fogDensity*(1.+uBas.x*exp(-max(cameraPosition.y+vVue.y*.6-uBas.y,0.)*.085)),fF=1.-exp(-dF*dF);float sF=pow(max(dot(normalize(vVue),uSD),0.),8.);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,horizon(vVue)+uSC*sF*uFK,fF);
    #endif`).replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','').replace(/\}\s*$/,'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}');
    f&&f(s);};
  m.customProgramCacheKey=()=>id; return m;}
// --- matières photographiées
const chT=new THREE.TextureLoader();export const V='?v=99';
export async function image(n,o={}){const t=await chT.loadAsync('jeux/tn/'+n+'.webp'+V);if(!o.brut)t.colorSpace=THREE.SRGBColorSpace;if(!o.fixe)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an||8;
  if(o.max&&t.image.width>o.max){const c=document.createElement('canvas');c.width=o.max;c.height=o.max*t.image.height/t.image.width;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image=c;}if(o.r)t.repeat.set(o.r,o.r);return t;}
// --- textures dessinées
export function toile(n,f,o={}){const c=document.createElement('canvas');c.width=n;c.height=o.h||n;f(c.getContext('2d'),n,c.height);const t=new THREE.CanvasTexture(c);
  if(!o.brut)t.colorSpace=THREE.SRGBColorSpace;if(!o.fixe)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an||4;return t;}
export function pixels(n,f,o={}){return toile(n,(g)=>{const d=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=f(x,y),i=(y*n+x)*4;d.data[i]=r[0];d.data[i+1]=r[1];d.data[i+2]=r[2];d.data[i+3]=r[3]??255;}g.putImageData(d,0,0);},o);}
export function normale(n,h,k=2){const H=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=h(x,y);const g=(x,y)=>H[((y+n)%n)*n+(x+n)%n];
  return pixels(n,(x,y)=>{const dx=(g(x-1,y)-g(x+1,y))*k,dy=(g(x,y+1)-g(x,y-1))*k,l=Math.hypot(dx,dy,1);return[127.5+127.5*dx/l,127.5+127.5*dy/l,127.5+127.5/l];},{brut:1});}
// --- assembleur : beaucoup de formes, un seul objet par matière
export class Tas{constructor(){this.g={};this.pile=[new THREE.Matrix4()];}
  get m(){return this.pile[this.pile.length-1];}
  dans(x,y,z,ry,f){const a=new THREE.Matrix4().makeRotationY(ry||0).setPosition(x,y,z);this.pile.push(this.m.clone().multiply(a));f();this.pile.pop();}
  add(k,geo,c='#fff',x=0,y=0,z=0,rx=0,ry=0,rz=0,s){let g=geo.index?geo.toNonIndexed():geo.clone();const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);
    for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
    for(const q in g.attributes)if(!['position','normal','uv','color'].includes(q))g.deleteAttribute(q);g.morphAttributes={};
    const M=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),s?new THREE.Vector3(...s):new THREE.Vector3(1,1,1));
    g.applyMatrix4(this.m.clone().multiply(M));(this.g[k]||=[]).push(g);return this;}
  box(k,c,w,h,d,x,y,z,rx,ry,rz){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=D[i>>2];u.setXY(i,u.getX(i)*q[0],u.getY(i)*q[1]);}return this.add(k,g,c,x,y,z,rx,ry,rz);}
  cyl(k,c,r1,r2,h,x,y,z,n=16,rx,ry,rz,ouvert){const g=new THREE.CylinderGeometry(r1,r2,h,n,1,!!ouvert),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6.28*r2,u.getY(i)*h);return this.add(k,g,c,x,y,z,rx,ry,rz);}
  // toit à deux pentes (prisme) : faîtage dans l'axe z
  pignon(k,c,w,h,d,x,y,z,ry=0){const s=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return this.add(k,g,c,x,y,z,0,ry,0);}
  toit(k,c,w,h,d,x,y,z,ry=0,deb=.45,ep=.14){const L=Math.hypot(w/2,h),a=Math.atan2(h,w/2),l=L+deb;for(const s of[-1,1]){const g=new THREE.BoxGeometry(l,ep,d+deb*2),u=g.attributes.uv;for(let i=0;i<24;i++)u.setXY(i,u.getX(i)*(d+1),u.getY(i)*l);
      const M=new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeTranslation(s*(Math.cos(a)*(l/2)),h-Math.sin(a)*(l/2)+ep/2,0)).multiply(new THREE.Matrix4().makeRotationZ(-s*a));g.applyMatrix4(M);this.add(k,g,c,x,y,z);}return this;}
  fin(mats,ombre=true){const G=new THREE.Group();for(const k in this.g){const m=new THREE.Mesh(mergeGeometries(this.g[k]),mats[k]);m.castShadow=ombre&&!mats[k].transparent;m.receiveShadow=true;G.add(m);}return G;}
}
export function texte(s,o){return toile(o.w,(g,w,h)=>{if(o.b){g.fillStyle=o.b;g.beginPath();g.roundRect(4,4,w-8,h-8,o.r??24);g.fill();if(o.l){g.lineWidth=12;g.strokeStyle=o.l;g.stroke();}}g.fillStyle=o.c;g.textAlign='center';g.textBaseline='middle';let f=o.f;g.font=f;while(g.measureText(s).width>w-50){const z=parseInt(f.match(/(\d+)px/)[1])-4;f=f.replace(/\d+px/,z+'px');g.font=f;}g.fillText(s,w/2,h/2+4);},{h:o.h,fixe:1,an:8});}
export {THREE,mergeGeometries};
