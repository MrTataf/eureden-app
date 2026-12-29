import {THREE,clamp,lerp,rng,fbm,mat,pixels,U,HORIZON,image} from './util.js';
import {M} from './monde.js';
import CI from './ciels.json';
// Ambiances : chaque ciel est une vraie photo à 360° ; h et az = place du soleil, is = sa force, ke = clarté du ciel
export const AMB={
  matin:{h:9,az:72,sol:'#ffb06a',is:4.6,ke:1.05,sl:'#6a675a',br:.0011,bas:2.6,exp:1.0,om:.2,ra:.5,kb:.38,sat:1.1,hh:[.03,.012,-.012],oo:[-.004,.002,.014]},
  brume:{h:16,az:60,sol:'#ffe2bd',is:2.3,ke:1.45,sl:'#777a70',br:.0046,bas:1.6,exp:1.0,om:0,ra:.6,kb:.42,sat:1.04,hh:[.014,.008,-.006],oo:[.006,.008,.012]},
  midi:{h:46,az:150,sol:'#fff1dc',is:6.2,ke:1.0,sl:'#74736a',br:.00062,bas:.5,exp:.8,om:.5,ra:.12,kb:.24,sat:1.12,hh:[.01,.006,-.006],oo:[-.004,.002,.01]},
  pluie:{h:34,az:200,sol:'#dfe6ea',is:.55,ke:1.55,sl:'#565b4e',br:.0028,bas:1.2,exp:.95,pl:1,om:0,ra:0,kb:.4,sat:1.0,hh:[-.008,.004,.012],oo:[-.004,.004,.012]},
  soir:{h:5.5,az:262,sol:'#ff8a42',is:5,ke:.9,sl:'#5a4a3c',br:.0011,bas:1.6,exp:1.0,om:.15,ra:.7,kb:.45,sat:1.1,hh:[.035,.008,-.018],oo:[.002,-.002,.02]},
  nuit:{h:19,az:210,sol:'#a9c2ee',is:.62,ke:.085,sl:'#1c2624',br:.0011,bas:2.2,exp:1.45,nt:1,om:0,ra:0,kb:.6,sat:1.0,tc:[.62,.8,1.12],hh:[.012,.006,-.004],oo:[-.004,.002,.016]},
  orage:{h:36,az:180,sol:'#8fa3c2',is:.22,ke:.075,sl:'#1c2222',br:.0027,bas:1.4,exp:1.5,nt:1,pl:1,ec:1,om:0,ra:0,kb:.6,sat:.95,tc:[.74,.88,1.12],hh:[0,.004,.01],oo:[-.004,0,.014]}};
const memo={};export const photos=()=>Promise.all(Object.keys(AMB).map(n=>image('ciel_'+n,{brut:1}).then(t=>{t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;memo[n]=t;})));
export function creerCiel(scene,rend,Q){
  const br=pixels(256,(x,y)=>{const a=fbm(x/32,y/32,5,8);return[a*255,a*255,a*255];},{brut:1});U.nua.value=br;
  const u={ph:{value:null},ke:{value:1},tc:{value:new THREE.Color(1,1,1)},uSD:U.sd,uHA:U.ha,uHB:U.hb,uSC:{value:new THREE.Color()},sl:{value:new THREE.Color()},ec:{value:0},di:{value:1},az:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:`varying vec3 d;uniform vec3 uSD,uHA,uHB,uSC,tc,sl;uniform float ke,ec,di,az;uniform sampler2D ph;
${HORIZON}
   void main(){vec3 v=normalize(d);float e=asin(clamp(v.y,-1.,1.)),u=.6-(atan(v.x,v.z)-az)/6.2831853;
    vec3 c=pow(texture2D(ph,vec2(u,1.-(1.5707963-max(e,.012))/3.1415927*1024./542.)).rgb,vec3(2.2));c=min(c/(1.004-c),vec3(40.))*ke*tc;
    vec3 h=horizon(v);c=mix(h,c,smoothstep(.0,.12,e));if(e<0.)c=mix(h,sl,smoothstep(0.,-.3,e)*(1.-di*.5));
    float s=max(dot(v,uSD),0.);c+=uSC*di*(smoothstep(.99985,.99994,s)*14.+pow(s,220.)*.35+pow(s,24.)*.07);
    c+=vec3(.6,.72,1.)*ec*(.1+c*5.);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(50,40,24),m);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
  const so=new THREE.DirectionalLight('#fff',3);so.castShadow=true;so.shadow.mapSize.set(Q.bas?1024:2048,Q.bas?1024:2048);const e=Q.bas?38:52;Object.assign(so.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:320});so.shadow.bias=-.0006;so.shadow.normalBias=.06;so.shadow.radius=2.5;scene.add(so,so.target);
  const he=new THREE.HemisphereLight('#9fb6e0','#222',0);scene.add(he);scene.fog=new THREE.FogExp2('#fff',.001);
  const pm=new THREE.PMREMGenerator(rend),sE=new THREE.Scene(),dE=new THREE.Mesh(dome.geometry,m);sE.add(dE);let env;
  // pluie : un nuage de traits qui suit la caméra
  const nP=Q.bas?1400:3200,q=rng(8),pp=new Float32Array(nP*6),pk=new Float32Array(nP*2);for(let i=0;i<nP;i++){const x=q()*36,y=q()*18,z=q()*36;pp.set([x,y,z,x,y,z],i*6);pk[i*2+1]=1;}
  const gP=new THREE.BufferGeometry();gP.setAttribute('position',new THREE.BufferAttribute(pp,3));gP.setAttribute('k',new THREE.BufferAttribute(pk,1));
  const uP={c:{value:new THREE.Vector3()},t:U.t,v:{value:new THREE.Vector3()},o:{value:.3}};const plu=new THREE.LineSegments(gP,new THREE.ShaderMaterial({uniforms:uP,transparent:true,depthWrite:false,vertexShader:'attribute float k;uniform vec3 c,v;uniform float t;varying float a;void main(){vec3 p=position;p.y-=t*17.;p.x+=t*2.4;p=mod(p-c,vec3(36.,18.,36.))-vec3(18.,9.,18.)+c;p+=k*(vec3(-.08,.62,0.)+v*.022);a=k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float o;varying float a;void main(){gl_FragColor=vec4(.78,.84,.9,o*(1.-a*.8));}'}));plu.frustumCulled=false;scene.add(plu);
  const dir=new THREE.Vector3();let A,ecl=0,pro=5;
  const strip=(nom,x)=>{const l=CI[nom].hz;let R=[0,0,0],n=0;for(let i=-1;i<2;i++){const q=l[(Math.round(x*16-.5)+i+32)%16];for(let k=0;k<3;k++)R[k]+=q[k];n++;}return R.map(q=>q/n);};
  return{so,he,
    regler(nom){A=AMB[nom];const ph=memo[nom];const h=A.h*Math.PI/180,a=A.az*Math.PI/180;dir.set(Math.cos(h)*Math.sin(a),Math.sin(h),Math.cos(h)*Math.cos(a));U.sd.value.copy(dir);
      u.ph.value=ph;u.ke.value=A.ke;u.az.value=a;const tc=A.tc||[1,1,1];u.tc.value.setRGB(...tc);const H=(c,x,mx)=>{const q=strip(nom,x),l=Math.max(...q);const k=Math.min(1,mx/l);c.setRGB(q[0]*tc[0]*A.ke*k,q[1]*tc[1]*A.ke*k,q[2]*tc[2]*A.ke*k);};H(U.ha.value,.6,1.7);H(U.hb.value,.1,1);
      u.sl.value.set(A.sl).multiplyScalar(A.ke*.75+.12*A.is*Math.sin(h));u.uSC.value.set(A.sol).multiplyScalar(A.nt?A.is*.35:A.pl?0:nom==='brume'?.25:1);U.om.value=A.om;u.ec.value=0;
      so.color.set(A.sol);so.intensity=A.is;scene.fog.density=A.br;U.bas.value.set(A.bas,-6);U.sc.value.set(A.sol).multiplyScalar(A.nt?.05:A.pl?.05:.8);U.fk.value=A.nt?0:.4;U.mouille.value=A.pl?1:0;U.vent.value=A.pl?2.2:1;plu.visible=!!A.pl;uP.o.value=A.nt?.16:.3;
      rend.toneMappingExposure=A.exp;if(env)env.dispose();u.di.value=0;env=pm.fromScene(sE,0,1,100);u.di.value=1;scene.environment=env.texture;scene.environmentIntensity=1;
      M.fen.emissiveIntensity=A.nt?.75:nom==='soir'?.8:A.pl||nom==='brume'?.45:0;M.lampe.emissiveIntensity=A.nt?4:nom==='soir'?2.4:.2;M.enseigne.emissiveIntensity=A.nt?.5:0;return A;},
    suivre(f,cam,v,dt,tonnerre){dome.position.copy(cam.position);const s=so.shadow.camera.right*2/so.shadow.mapSize.x*4;so.target.position.set(Math.round(f.x/s)*s,f.y,Math.round(f.z/s)*s);so.position.copy(so.target.position).addScaledVector(dir,150);uP.c.value.copy(cam.position);uP.v.value.copy(v);
      if(A.ec){pro-=dt;if(pro<0){ecl=1;pro=7+Math.random()*12;tonnerre(.6+Math.random()*2);}ecl=Math.max(0,ecl-dt*2.6);const e=ecl*(Math.sin(ecl*40)>-.2?1:.3);u.ec.value=e;he.intensity=e*1.1;}},
    pluieVue(o){plu.visible=!!(A.pl&&o);},get nuit(){return A&&A.nt;},get a(){return A;}};
}
