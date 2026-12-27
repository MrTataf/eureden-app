// Lumière « cinéma » : halo des zones brillantes, rayons du soleil, étalonnage.
import {THREE} from './util.js';
export function creerPost(rend){
  const gl=rend.getContext(); if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const me=new THREE.Mesh(tri);me.frustumCulled=false;sc.add(me);
  const vs='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',S=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false,toneMapped:false});
  const px=()=>({value:new THREE.Vector2()}),R=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  const A=R({depthBuffer:true,samples:4}),Q=[0,1,2].map(()=>[R(),R()]),ray=R();
  const mB=S({t:{value:null},p:px(),s:{value:1}},'varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float s;void main(){vec3 c=min(texture2D(t,v+p*vec2(-1,-1)).rgb,vec3(14.))+min(texture2D(t,v+p*vec2(1,-1)).rgb,vec3(14.))+min(texture2D(t,v+p*vec2(-1,1)).rgb,vec3(14.))+min(texture2D(t,v+p).rgb,vec3(14.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*max(l-s,0.)/max(l,.001),1.);}');
  const mF=S({t:{value:null},p:px()},'varying vec2 v;uniform sampler2D t;uniform vec2 p;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*.227+(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316+(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0703,1.);}');
  const mR=S({t:{value:null},s:px(),a:{value:1}},'varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float a;void main(){vec2 d=(s-v)*vec2(a,1.);vec2 e=(s-v)/16.*.82;vec2 q=v+e*fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);vec3 c=vec3(0.);float w=1.;for(int i=0;i<16;i++){c+=texture2D(t,q).rgb*w;w*=.93;q+=e;}gl_FragColor=vec4(c/11.*exp(-dot(d,d)*2.2),1.);}');
  const mC=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},r:{value:null},kb:{value:.5},kr:{value:0},sat:{value:1.12},h:{value:new THREE.Color()},o:{value:new THREE.Color()},g:{value:0},vi:{value:.34}},vertexShader:vs,
   fragmentShader:`varying vec2 v;uniform sampler2D t,b0,b1,b2,r;uniform float kb,kr,sat,g,vi;uniform vec3 h,o;void main(){vec3 c=texture2D(t,v).rgb;c+=(texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.7+texture2D(b2,v).rgb*.8)*kb+texture2D(r,v).rgb*kr;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c+=o*(1.-smoothstep(0.,.45,l))+h*smoothstep(.35,1.,l);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.06);vec2 d=(v-.5)*vec2(1.05,1.);c*=1.-vi*smoothstep(.18,.85,dot(d,d)*2.);c+=(fract(sin(dot(v+g,vec2(12.9898,78.233)))*43758.5453)-.5)*.007;gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
  const passe=(m,cible)=>{me.material=m;rend.setRenderTarget(cible);rend.render(sc,cam);};
  const so=new THREE.Vector3();let W=4,H=4;
  return{C:mC.uniforms,seuil:mB.uniforms.s,rayons:0,
    taille(w,h){W=Math.max(2,w|0);H=Math.max(2,h|0);A.setSize(W,H);Q.forEach((q,i)=>q.forEach(r=>r.setSize(Math.max(1,W>>(2+i)),Math.max(1,H>>(2+i)))));ray.setSize(Math.max(1,W>>2),Math.max(1,H>>2));},
    rendu(scene,camera,sd){const ac=rend.autoClear;rend.setRenderTarget(A);rend.render(scene,camera);
      mB.uniforms.t.value=A.texture;mB.uniforms.p.value.set(1/W,1/H);passe(mB,Q[0][0]);
      for(let i=0;i<3;i++){const[a,b]=Q[i];if(i){mF.uniforms.t.value=Q[i-1][0].texture;mF.uniforms.p.value.set(.4/a.width,0);passe(mF,a);}mF.uniforms.t.value=a.texture;mF.uniforms.p.value.set(1/a.width,0);passe(mF,b);mF.uniforms.t.value=b.texture;mF.uniforms.p.value.set(0,1/a.height);passe(mF,a);}
      so.copy(camera.position).addScaledVector(sd,500).project(camera);let k=0;camera.getWorldDirection(tmp);const f=tmp.dot(sd);if(this.rayons&&f>.25){k=this.rayons*Math.min(1,(f-.25)*3)*Math.max(0,1-Math.max(0,Math.max(Math.abs(so.x),Math.abs(so.y))-1)*1.1);if(k>.01){mR.uniforms.t.value=Q[0][0].texture;mR.uniforms.s.value.set(so.x*.5+.5,so.y*.5+.5);mR.uniforms.a.value=W/H;passe(mR,ray);}}
      const u=mC.uniforms;u.t.value=A.texture;u.b0.value=Q[0][0].texture;u.b1.value=Q[1][0].texture;u.b2.value=Q[2][0].texture;u.r.value=ray.texture;u.kr.value=k>.01?k:0;u.g.value=Math.random();passe(mC,null);}};
}
const tmp=new THREE.Vector3();
