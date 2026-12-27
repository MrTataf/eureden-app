import {THREE,clamp,lerp,rng,fbm,mat,pixels,U,toile} from './util.js';
import {M} from './monde.js';
// Ambiances : hauteur et direction du soleil, couleurs, brume, pluie
export const AMB={
  matin:{h:11,az:72,sol:'#ffc98f',is:3.5,z:'#3f78b8',ho:'#f6cfa2',am:'#9fb8d8',sl:'#6b6a48',ia:1.15,br:.00105,nu:.42,exp:1.02},
  brume:{h:13,az:60,sol:'#ffe2bd',is:2.2,z:'#8fa9bd',ho:'#d9d6ca',am:'#c9d2d6',sl:'#777a68',ia:1.6,br:.0052,nu:.62,exp:1},
  midi:{h:52,az:150,sol:'#fff2dc',is:4,z:'#2468b4',ho:'#a9cbe4',am:'#a9c6e8',sl:'#75744d',ia:1.2,br:.0007,nu:.5,exp:.78},
  pluie:{h:34,az:200,sol:'#cdd6da',is:.8,z:'#5a6a75',ho:'#a3afb4',am:'#a9b8c0',sl:'#5c6152',ia:1.95,br:.0033,nu:1,exp:1.05,pl:1},
  soir:{h:6.5,az:262,sol:'#ff9a4d',is:3.8,z:'#3a5a92',ho:'#ffae6b',am:'#8d97bd',sl:'#6a5644',ia:1.1,br:.00125,nu:.55,exp:1.08},
  nuit:{h:36,az:210,sol:'#a3bff0',is:1.15,z:'#0b1734',ho:'#1b2c4c',am:'#5a74a3',sl:'#26332f',ia:.95,br:.0016,nu:.4,exp:1.25,nt:1},
  orage:{h:30,az:180,sol:'#8398b8',is:.45,z:'#0f1623',ho:'#222d3d',am:'#5a6e8b',sl:'#232c2c',ia:.95,br:.0036,nu:1,exp:1.3,nt:1,pl:1,ec:1}};
export function creerCiel(scene,rend,Q){
  const br=pixels(256,(x,y)=>{const a=fbm(x/32,y/32,5,8);return[a*255,a*255,a*255];},{brut:1});br.minFilter=THREE.LinearFilter;br.generateMipmaps=false;
  const u={z:{value:new THREE.Color()},ho:{value:new THREE.Color()},sc:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},nu:{value:.4},nt:{value:0},b:{value:br},t:U.t,ec:{value:0},sl:{value:new THREE.Color()}};
  const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:`varying vec3 d;uniform vec3 z,ho,sc,sd,sl;uniform float nu,nt,t,ec;uniform sampler2D b;
   float ha(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=max(dot(v,sd),0.);vec3 c=mix(ho,z,pow(smoothstep(0.,.75,h),.72));
    c+=sc*(pow(s,6.)*.22*(1.-h)+pow(s,48.)*.4);float di=smoothstep(.99955,.9998,s);
    if(nt>.5){vec3 g=floor(v*240.);float e=step(.9985,ha(g))*smoothstep(.05,.3,h);c+=vec3(.75,.85,1.)*e*(.6+.4*sin(t*2.+g.x));di=smoothstep(.9994,.99955,s)*.55;}
    if(v.y>0.){vec2 p=v.xz/(v.y+.13);float a=texture2D(b,p*.055+t*.0006).r,e=texture2D(b,p*.19-t*.0011).r,q=a*.68+e*.32;float k=smoothstep(.62-nu*.34,.80-nu*.22,q)*smoothstep(0.,.13,h);
      float o=texture2D(b,(p+sd.xz*.55)*.055+t*.0006).r*.68+e*.32;float lu=clamp(.5+(q-o)*3.6,0.,1.);
      vec3 cl=mix(mix(ho,z,.45)*.72,mix(ho,vec3(1.),.35)*1.08+sc*.34,lu*(1.-nu*.4));cl+=sc*pow(s,10.)*.55*(1.-k*.6);cl*=mix(1.,.62,nt);cl+=vec3(.6,.7,1.)*ec*(.4+e);c=mix(c,cl,k*.93);di*=1.-k;}
    else c=mix(ho,sl,smoothstep(0.,-.25,v.y));
    c+=sc*di*(nt>.5?1.6:9.)+ec*.12;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(50,40,24),m);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
  const so=new THREE.DirectionalLight('#fff',3);so.castShadow=true;so.shadow.mapSize.set(Q.bas?1024:2048,Q.bas?1024:2048);const e=Q.bas?38:52;Object.assign(so.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:320});so.shadow.bias=-.0006;so.shadow.normalBias=.06;so.shadow.radius=2.5;scene.add(so,so.target);
  const he=new THREE.HemisphereLight('#fff','#666',1);scene.add(he);scene.fog=new THREE.FogExp2('#fff',.001);
  const pm=new THREE.PMREMGenerator(rend),sE=new THREE.Scene(),dE=new THREE.Mesh(dome.geometry,m);sE.add(dE);let env;
  // pluie : un nuage de traits qui suit la caméra
  const nP=Q.bas?1400:3200,q=rng(8),pp=new Float32Array(nP*6),pk=new Float32Array(nP*2);for(let i=0;i<nP;i++){const x=q()*36,y=q()*18,z=q()*36;pp.set([x,y,z,x,y,z],i*6);pk[i*2+1]=1;}
  const gP=new THREE.BufferGeometry();gP.setAttribute('position',new THREE.BufferAttribute(pp,3));gP.setAttribute('k',new THREE.BufferAttribute(pk,1));
  const uP={c:{value:new THREE.Vector3()},t:U.t,v:{value:new THREE.Vector3()},o:{value:.3}};const plu=new THREE.LineSegments(gP,new THREE.ShaderMaterial({uniforms:uP,transparent:true,depthWrite:false,vertexShader:'attribute float k;uniform vec3 c,v;uniform float t;varying float a;void main(){vec3 p=position;p.y-=t*17.;p.x+=t*2.4;p=mod(p-c,vec3(36.,18.,36.))-vec3(18.,9.,18.)+c;p+=k*(vec3(-.08,.62,0.)+v*.022);a=k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float o;varying float a;void main(){gl_FragColor=vec4(.78,.84,.9,o*(1.-a*.8));}'}));plu.frustumCulled=false;scene.add(plu);
  const dir=new THREE.Vector3();let A,ecl=0,pro=5;
  return{so,he,
    regler(nom){A=AMB[nom];const h=A.h*Math.PI/180,a=A.az*Math.PI/180;dir.set(Math.cos(h)*Math.sin(a),Math.sin(h),Math.cos(h)*Math.cos(a));U.sd.value.copy(dir);u.sd.value.copy(dir);u.z.value.set(A.z);u.ho.value.set(A.ho);u.sc.value.set(A.sol).multiplyScalar(A.nt?.18:A.pl?.25:1);u.sl.value.set(A.sl);u.nu.value=A.nu;u.nt.value=A.nt?1:0;u.ec.value=0;
      so.color.set(A.sol);so.intensity=A.is;he.color.set(A.am);he.groundColor.set(A.sl);he.intensity=A.ia;scene.fog.color.set(A.ho);scene.fog.density=A.br;U.sc.value.set(A.sol).multiplyScalar(A.nt?.12:A.pl?.1:1);U.fk.value=A.nt?0:.55;U.mouille.value=A.pl?1:0;U.vent.value=A.pl?2.2:1;plu.visible=!!A.pl;uP.o.value=A.nt?.2:.32;
      rend.toneMappingExposure=A.exp;if(env)env.dispose();const tm=rend.toneMapping;rend.toneMapping=THREE.NoToneMapping;env=pm.fromScene(sE,0,1,100);rend.toneMapping=tm;scene.environment=env.texture;scene.environmentIntensity=A.nt?.55:.62;
      M.fen.emissiveIntensity=A.nt?1.5:nom==='soir'?.9:A.pl||nom==='brume'?.35:0;M.lampe.emissiveIntensity=A.nt?4:nom==='soir'?2.4:.2;M.enseigne.emissiveIntensity=A.nt?.8:0;return A;},
    suivre(f,cam,v,dt,tonnerre){dome.position.copy(cam.position);const s=so.shadow.camera.right*2/so.shadow.mapSize.x*4;so.target.position.set(Math.round(f.x/s)*s,f.y,Math.round(f.z/s)*s);so.position.copy(so.target.position).addScaledVector(dir,150);uP.c.value.copy(cam.position);uP.v.value.copy(v);
      if(A.ec){pro-=dt;if(pro<0){ecl=1;pro=7+Math.random()*12;tonnerre(.6+Math.random()*2);}ecl=Math.max(0,ecl-dt*2.6);const e=ecl*(Math.sin(ecl*40)>-.2?1:.3);u.ec.value=e;he.intensity=A.ia+e*3.2;}},
    pluieVue(o){plu.visible=!!(A.pl&&o);},get nuit(){return A&&A.nt;},get a(){return A;}};
}
