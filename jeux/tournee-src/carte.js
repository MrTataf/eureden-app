// La carte : relief, réseau de routes, lieux. Aucune image ici, seulement la géographie.
import {THREE,clamp,lerp,ss,rng,bruit,fbm} from './util.js';
export const T=1600, D=T/2, N=640, PAS=T/N;
const P={
  boucle:[[-430,330],[-300,420],[-120,400],[40,300],[200,330],[380,420],[540,330],[600,140],[520,-40],[560,-240],[470,-430],[280,-520],[80,-470],[-60,-540],[-260,-500],[-430,-400],[-560,-230],[-520,-40],[-560,140],[-430,330]],
  nord:[[40,300],[78,160],[0,20],[-46,-150],[60,-310],[80,-470]],
  est:[[-520,-40],[-350,24],[-180,-20],[0,20],[180,72],[340,-20],[520,-40]]};
export const LIEUX={
  usine:{nom:"L'usine",c:[-575,430],R:62,o:[-430,330],via:[[-486,392]]},
  chene:{nom:'Ferme du Grand Chêne',c:[-190,530],R:37,o:[-120,400],via:[[-140,466]],an:'vache'},
  puits:{nom:'Ferme du Vieux Puits',c:[330,214],R:37,o:[340,-20],via:[[372,80],[352,160]],an:'cochon'},
  lande:{nom:'Ferme de la Lande',c:[690,220],R:37,o:[600,140],via:[[650,168]],an:'vache'},
  genets:{nom:'Ferme des Genêts',c:[668,-330],R:37,o:[560,-240],via:[[612,-296]],an:'poule'},
  ruisseau:{nom:'Ferme du Ruisseau',c:[190,-655],R:37,o:[280,-520],via:[[262,-600]],an:'cochon'},
  moulin:{nom:'Ferme du Moulin',c:[-590,-520],R:37,o:[-430,-400],via:[[-508,-440]],an:'vache'},
  hortensias:{nom:'Ferme des Hortensias',c:[-250,-190],R:37,o:[-180,-20],via:[[-196,-104]],an:'poule'}};
export const ETANG={c:[205,-105],r:52}, BOURG=[0,20];
const cle=p=>p[0]+','+p[1];
function lisse(p){const c=new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(q[0],0,q[1])),false,'centripetal'),r=[],b=p.length-1;for(let i=0;i<b;i++){const n=Math.max(2,Math.round(Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1])/4));for(let j=0;j<n;j++){const v=c.getPoint((i+j/n)/b);r.push([v.x,v.z,j?null:cle(p[i])]);}}r.push([p[b][0],p[b][1],cle(p[b])]);return r;}
// arêtes du réseau
export const ROUTES=[];
{ const usage={};const tous=[...Object.values(P),...Object.values(LIEUX).map(l=>[l.o])];
  tous.forEach((p,k)=>{const vu=new Set(p.map(cle));vu.forEach(c=>usage[c]=(usage[c]||0)+1);});
  const couper=(p,w,terre,extra)=>{const s=lisse(p);let d=0;for(let i=1;i<s.length;i++)if(s[i][2]&&(usage[s[i][2]]>1||i===s.length-1)){const pts=s.slice(d,i+1).map(q=>[q[0],q[1]]);let L=0;const cum=[0];for(let j=1;j<pts.length;j++)cum.push(L+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));ROUTES.push({a:s[d][2],b:s[i][2],pts,cum,L,w,terre,...extra});d=i;}};
  couper(P.boucle,7.2);couper(P.nord,6.4);couper(P.est,6.4);
  for(const k in LIEUX){const l=LIEUX[k],v=l.via,f=v[v.length-1],dx=l.c[0]-f[0],dz=l.c[1]-f[1],e=Math.hypot(dx,dz);l.dir=[dx/e,dz/e];l.fin=[l.c[0]-l.dir[0]*(l.R-6),l.c[1]-l.dir[1]*(l.R-6)];l.id=cle(l.fin);usage[l.id]=2;couper([l.o,...v,l.fin],k==='usine'?7.2:5,k!=='usine',{lieu:k});}
}
// distance à la route la plus proche (grille)
export const DR=new Float32Array((N+1)*(N+1)).fill(60);
for(const r of ROUTES)for(let i=1;i<r.pts.length;i++){const[a,b]=r.pts[i-1],[c,d]=r.pts[i],m=46,x0=Math.max(0,Math.floor((Math.min(a,c)-m+D)/PAS)),x1=Math.min(N,Math.ceil((Math.max(a,c)+m+D)/PAS)),y0=Math.max(0,Math.floor((Math.min(b,d)-m+D)/PAS)),y1=Math.min(N,Math.ceil((Math.max(b,d)+m+D)/PAS)),ux=c-a,uz=d-b,l=ux*ux+uz*uz||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x*PAS-D,pz=y*PAS-D,t=clamp(((px-a)*ux+(pz-b)*uz)/l,0,1),e=Math.hypot(px-a-ux*t,pz-b-uz*t)-r.w/2,k=y*(N+1)+x;if(e<DR[k])DR[k]=e;}}
const L=Object.values(LIEUX);
const brut=(x,z)=>(fbm(x/430+7.3,z/430+2.1,2)-.5)*60+Math.sin(x/310+1)*5;
L.forEach(l=>l.h=brut(l.c[0],l.c[1]));
export const SITE=(()=>{const l=LIEUX.usine,a=Math.atan2(l.dir[0],l.dir[1]);return[l.c[0]+Math.cos(a)*84+Math.sin(a)*36,l.c[1]-Math.sin(a)*84+Math.cos(a)*36];})(); const hE=brut(...ETANG.c)-5; ETANG.y=hE-.6;
function base(x,z){let h=brut(x,z);for(const l of L){const d=Math.hypot(x-l.c[0],z-l.c[1]);if(d<l.R+135)h=lerp(l.h,h,ss(l.R+3,l.R+135,d));}
  {const d=Math.hypot(x-SITE[0],z-SITE[1]);if(d<170)h=lerp(LIEUX.usine.h,h,ss(72,170,d));}
  const d=Math.hypot(x-ETANG.c[0],z-ETANG.c[1]);if(d<130)h=lerp(hE,h,ss(48,130,d));return h;}
export const yard=(x,z)=>{let m=99;for(const l of L){const d=Math.hypot(x-l.c[0],z-l.c[1])-l.R;if(d<m)m=d;}return m;};
export const HA=new Float32Array((N+1)*(N+1));
for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){const px=x*PAS-D,pz=y*PAS-D,k=y*(N+1)+x,d=Math.min(DR[k],yard(px,pz));let h=base(px,pz);
  h+=((fbm(px/70,pz/70,3)-.5)*11)*ss(5,45,d);const e=Math.hypot(px-ETANG.c[0],pz-ETANG.c[1]);h-=5*(1-ss(28,56,e));h-=.34*ss(1.2,3.4,d)*(1-ss(4.5,9,d));HA[k]=h;}
const bil=(A,x,z)=>{x=clamp((x+D)/PAS,0,N-.001);z=clamp((z+D)/PAS,0,N-.001);const i=x|0,j=z|0,u=x-i,v=z-j,k=j*(N+1)+i;return(A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+N+1]*(1-u)+A[k+N+2]*u)*v;};
export const haut=(x,z)=>bil(HA,x,z), dRoute=(x,z)=>bil(DR,x,z), loin=(x,z)=>base(x,z);
// parcelles : grille tordue, un numéro et une culture par parcelle
const G=112, r0=rng(42), NG=16; const S=[];for(let j=0;j<=NG;j++){S.push([]);for(let i=0;i<=NG;i++)S[j].push([(i-NG/2)*G+(r0()-.5)*58,(j-NG/2)*G+(r0()-.5)*58]);}
export const SOMMETS=S,NGR=NG;
export const CULT=[]; for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const v=r0();CULT.push({q:[S[j][i],S[j][i+1],S[j+1][i+1],S[j+1][i]],t:v<.40?'herbe':v<.52?'ble':v<.59?'chaume':v<.72?'mais':v<.84?'colza':v<.93?'labour':'bois',a:r0()*3.14,v:r0(),i,j});}
export function dedans(q,x,z){let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);if(c>0)s++;}return s===4||s===0;}
export const parcelle=(x,z)=>{const i=clamp(Math.floor(x/G+NG/2),0,NG-1),j=clamp(Math.floor(z/G+NG/2),0,NG-1);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const c=CULT[(j+b)*NG+i+a];if(c&&i+a>=0&&i+a<NG&&dedans(c.q,x,z))return c;}return CULT[j*NG+i];};
// itinéraire le plus court entre un point quelconque et un lieu
const V={};for(const e of ROUTES){(V[e.a]||=[]).push([e,e.b]);(V[e.b]||=[]).push([e,e.a]);} export const VOISINS=V;
function accroche(x,z){let m=1e9,R=null;for(const e of ROUTES)for(let i=0;i<e.pts.length;i++){const d=(e.pts[i][0]-x)**2+(e.pts[i][1]-z)**2;if(d<m){m=d;R={e,i};}}return R;}
export function chemin(x,z,but){const s=accroche(x,z),dist={},prec={},Q=[];const met=(n,d,p)=>{if(!(dist[n]<=d)){dist[n]=d;prec[n]=p;Q.push([d,n]);}};
  met(s.e.a,s.e.cum[s.i],{pts:s.e.pts.slice(0,s.i+1).reverse()});met(s.e.b,s.e.L-s.e.cum[s.i],{pts:s.e.pts.slice(s.i)});
  while(Q.length){Q.sort((a,b)=>b[0]-a[0]);const[d,n]=Q.pop();if(d>dist[n])continue;if(n===but)break;for(const[e,m]of V[n])met(m,d+e.L,{de:n,pts:e.a===n?e.pts:e.pts.slice().reverse()});}
  const o=[];let n=but;while(n){const p=prec[n];o.unshift(p.pts);n=p.de;}return{pts:o.flat(),L:dist[but]};}
