import {THREE,clamp,lerp,rng,fbm,mat,pixels,U,toile} from './util.js';
import {M} from './monde.js';
// Ambiances : hauteur et direction du soleil, couleurs, brume, pluie
export const AMB={
  matin:{h:9,az:72,sol:'#ffb878',is:4.2,z:'#3a74bd',ho:'#f7bf8e',am:'#a9bbd6',sl:'#7a7350',ia:1.5,br:.00115,nu:.5,exp:1.05,om:.28,ra:.55,kb:.5,cl:'#ffe3c4',hh:[.035,.012,-.02],oo:[-.004,.004,.018]},
  brume:{h:13,az:60,sol:'#ffe0b4',is:2.6,z:'#8fa9bd',ho:'#dcd6c6',am:'#c9d2d6',sl:'#777a68',ia:1.7,br:.0052,nu:.62,exp:1.0,om:0,ra:.8,kb:.55,cl:'#fff6e6',hh:[.02,.01,-.01],oo:[.006,.008,.012]},
  midi:{h:50,az:150,sol:'#fff0d6',is:4.4,z:'#1c5fb0',ho:'#a8cdea',am:'#a4c4ea',sl:'#7c7a50',ia:1.5,br:.0007,nu:.56,exp:0.9,om:.5,ra:.2,kb:.32,cl:'#ffffff',hh:[.012,.008,-.008],oo:[-.004,.002,.01]},
  pluie:{h:34,az:200,sol:'#cdd6da',is:.8,z:'#4d5d69',ho:'#9aa8af',am:'#a9b8c0',sl:'#5c6152',ia:2.1,br:.0033,nu:1,exp:1.12,pl:1,om:0,ra:0,kb:.5,cl:'#cfd8dc',hh:[-.01,.004,.014],oo:[-.004,.004,.012]},
  soir:{h:6,az:262,sol:'#ff8a3c',is:4.4,z:'#33508c',ho:'#ffa766',am:'#a4aed0',sl:'#6a5644',ia:1.6,br:.00125,nu:.62,exp:1.12,om:.2,ra:.75,kb:.6,cl:'#ffc290',hh:[.045,.008,-.03],oo:[.004,-.002,.024]},
  nuit:{h:36,az:210,sol:'#a3bff0',is:1.15,z:'#0b1734',ho:'#1b2c4c',am:'#5a74a3',sl:'#26332f',ia:.95,br:.0016,nu:.42,exp:1.2,nt:1,om:0,ra:0,kb:.75,cl:'#8fa6cc',hh:[.02,.01,-.01],oo:[-.006,0,.02]},
  orage:{h:30,az:180,sol:'#8398b8',is:.45,z:'#0f1623',ho:'#222d3d',am:'#5a6e8b',sl:'#232c2c',ia:.95,br:.0036,nu:1,exp:1.25,nt:1,pl:1,ec:1,om:0,ra:0,kb:.75,cl:'#7f90a8',hh:[0,.004,.01],oo:[-.004,0,.014]}};
export function creerCiel(scene,rend,Q){
  const br=pixels(256,(x,y)=>{const a=fbm(x/32,y/32,5,8);return[a*255,a*255,a*255];},{brut:1});U.nua.value=br;
  const u={z:{value:new THREE.Color()},ho:{value:new THREE.Color()},sc:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},nu:{value:.4},nt:{value:0},b:{value:br},t:U.t,ec:{value:0},sl:{value:new THREE.Color()},cl:{value:new THREE.Color()}};
  const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:`varying vec3 d;uniform vec3 z,ho,sc,sd,sl,cl;uniform float nu,nt,t,ec;uniform sampler2D b;
   float ha(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=max(dot(v,sd),0.);vec3 c=mix(ho,z,pow(smoothstep(0.,.75,h),.72));
    c+=sc*(pow(s,6.)*.22*(1.-h)+pow(s,48.)*.4);float di=smoothstep(.99955,.9998,s);
    if(nt>.5){vec3 g=floor(v*240.);float e=step(.9985,ha(g))*smoothstep(.05,.3,h);c+=vec3(.75,.85,1.)*e*(.6+.4*sin(t*2.+g.x));di=smoothstep(.9994,.99955,s)*.55;}
    float az=max(dot(normalize(v.xz+1e-5),normalize(sd.xz)),0.);c=mix(c,ho*vec3(1.12,.92,.86),(1.-smoothstep(0.,.32,h))*pow(az,3.)*.55*(1.-nt));
    if(v.y>0.){vec2 p=v.xz/(v.y+.17);vec2 w=vec2(t*.0009,t*.0004);
      #define DE(P) (texture2D(b,(P)*.043+w).r*.60+texture2D(b,(P)*.127-w*1.7).r*.27+texture2D(b,(P)*.41+w*3.).r*.13)
      float q=DE(p),s0=.62-nu*.30,k=smoothstep(s0,s0+.075+nu*.04,q);k*=smoothstep(.012,.12,h);
      float e=smoothstep(s0,s0+.26,q);vec2 L=normalize(sd.xz)*(.55+.4*(1.-sd.y));float q2=DE(p+L);float lu=clamp(.62+(q-q2)*4.2-e*.42,0.,1.);
      vec3 om=mix(mix(ho,z,.5)*.62,ho*.8,(1.-h)*.5),cc=mix(om,cl*1.12+sc*.16,lu);cc+=sc*pow(s,7.)*(1.-e)*.95*(1.-nt);cc*=mix(1.,.5,nt);cc+=vec3(.6,.7,1.)*ec*(.3+lu);cc=mix(cc,ho,exp(-h*9.)*.75);c=mix(c,cc,k*.95);
      float ci=smoothstep(.5,.78,texture2D(b,vec2(p.x*.03,p.y*.012)+w*.5).r)*smoothstep(.1,.4,h)*(1.-k);c=mix(c,cl*mix(1.,.3,nt),ci*.32*(1.-nu*.6));di*=1.-k;}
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
    regler(nom){A=AMB[nom];const h=A.h*Math.PI/180,a=A.az*Math.PI/180;dir.set(Math.cos(h)*Math.sin(a),Math.sin(h),Math.cos(h)*Math.cos(a));U.sd.value.copy(dir);u.sd.value.copy(dir);u.z.value.set(A.z);u.ho.value.set(A.ho);u.sc.value.set(A.sol).multiplyScalar(A.nt?.18:A.pl?.25:1);u.sl.value.set(A.sl);u.cl.value.set(A.cl);U.om.value=A.om;u.nu.value=A.nu;u.nt.value=A.nt?1:0;u.ec.value=0;
      so.color.set(A.sol);so.intensity=A.is;he.color.set(A.am);he.groundColor.set(A.sl);he.intensity=A.ia;scene.fog.color.set(A.ho);scene.fog.density=A.br;U.sc.value.set(A.sol).multiplyScalar(A.nt?.12:A.pl?.1:.9);U.fk.value=A.nt?0:.55;U.mouille.value=A.pl?1:0;U.vent.value=A.pl?2.2:1;plu.visible=!!A.pl;uP.o.value=A.nt?.2:.32;
      rend.toneMappingExposure=A.exp;if(env)env.dispose();const tm=rend.toneMapping;rend.toneMapping=THREE.NoToneMapping;env=pm.fromScene(sE,0,1,100);rend.toneMapping=tm;scene.environment=env.texture;scene.environmentIntensity=A.nt?.55:.62;
      M.fen.emissiveIntensity=A.nt?1.5:nom==='soir'?.9:A.pl||nom==='brume'?.35:0;M.lampe.emissiveIntensity=A.nt?4:nom==='soir'?2.4:.2;M.enseigne.emissiveIntensity=A.nt?.8:0;return A;},
    suivre(f,cam,v,dt,tonnerre){dome.position.copy(cam.position);const s=so.shadow.camera.right*2/so.shadow.mapSize.x*4;so.target.position.set(Math.round(f.x/s)*s,f.y,Math.round(f.z/s)*s);so.position.copy(so.target.position).addScaledVector(dir,150);uP.c.value.copy(cam.position);uP.v.value.copy(v);
      if(A.ec){pro-=dt;if(pro<0){ecl=1;pro=7+Math.random()*12;tonnerre(.6+Math.random()*2);}ecl=Math.max(0,ecl-dt*2.6);const e=ecl*(Math.sin(ecl*40)>-.2?1:.3);u.ec.value=e;he.intensity=A.ia+e*3.2;}},
    pluieVue(o){plu.visible=!!(A.pl&&o);},get nuit(){return A&&A.nt;},get a(){return A;}};
}
