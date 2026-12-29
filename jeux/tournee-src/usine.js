// L'usine de Saint-Allouestre vue de dehors, d'après la photo aérienne : losanges, toits à 45°, silos béton, tour et galerie.
import {THREE} from './util.js';
export function usineExt(T){
  // miroir gauche-droite : vue de face, les silos sont à gauche comme sur la photo
  const t={box:(k,c,w,h,d,x,y,z,rx,ry=0,rz=0)=>T.box(k,c,w,h,d,-x,y,z,rx,-ry,-rz),cyl:(k,c,a,b,h,x,y,z,n)=>T.cyl(k,c,a,b,h,-x,y,z,n),add:(k,g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>T.add(k,g,c,-x,y,z,rx,-ry,-rz),toit:(k,c,w,h,d,x,y,z,ry)=>T.toit(k,c,w,h,d,-x,y,z,ry),pignon:(k,c,w,h,d,x,y,z,ry)=>T.pignon(k,c,w,h,d,-x,y,z,ry)};
  const G='#98a1a6',G2='#8a949a',R='#e9ebe8',B='#c98a5e';
  const pr=(k,c,pts,z,d)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});t.add(k,g,c,0,0,z);};
  // un toit blanc posé sur une pente a→b
  const toit=(a,b,z,d,ep=.35)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]);t.box('tole',R,L+.5,ep,d+.7,(a[0]+b[0])/2-Math.sin(an)*ep/2*Math.sign(Math.cos(an)),(a[1]+b[1])/2+Math.cos(an)*ep/2*Math.sign(Math.cos(an)),z+d/2,0,0,an);};
  const los=(x,y,h,z,d,c)=>{pr('tole',c,[[x,y+h],[x-h,y],[x,y-h],[x+h,y]],z,d);toit([x,y+h],[x+h,y],z,d);toit([x-h,y],[x,y+h],z,d);};
  const fen=(x,y,z,s=1.5)=>{t.add('mat',new THREE.BoxGeometry(s*2+.4,s*2+.4,.12),'#5b4a38',x,y,z-.02,0,0,Math.PI/4);t.add('fen',new THREE.BoxGeometry(s*2,s*2,.12),'#39332c',x,y,z-.08,0,0,Math.PI/4);for(const q of[-1,0,1]){t.box('mat','#5b4a38',.1,s*2,.06,x+q*s*.36,y+q*s*.36,z-.16,0,0,Math.PI/4);t.box('mat','#5b4a38',.1,s*2,.06,x+q*s*.36,y-q*s*.36,z-.16,0,0,-Math.PI/4);}};
  // socle en brique, en retrait
  t.box('brique','#fff',56,5,20,2,2.5,13);t.box('mat','#23282a',50,3.4,.2,0,1.9,2.95);for(let i=0;i<9;i++)t.box('brique','#fff',.7,4.6,.7,-22+i*5.8,2.3,2.2);
  // aile basse à droite et triangle
  pr('tole',G,[[-26,5],[33,5],[14,24],[-7,24]],2,22);toit([14,24],[33,5],2,22);
  for(let i=0;i<4;i++)t.box('fen','#39332c',.9,.12,5,24-i*0+i*1.5,14.45-i*1.5,8+i*3,0,0,-Math.PI/4);
  // grand losange, et ceux qui reculent vers la gauche
  los(0,28,18.5,0,24,G); los(-13,30.5,13.5,3,22,G2); los(-21,27.5,11,6,20,G); los(-29,25,8.6,9,16,G2);
  t.box('tole',G,22,24,18,-23,12,15);
  fen(0,41,0,1.7);fen(-10.5,30.5,0,1.7);fen(0,13.4,0,1.3);fen(-14.5,39.2,3,1.3);fen(-22.5,31,3,1.2);fen(-22,34.6,6,1);fen(-30,29.5,9,.9);
  // silos béton coiffés de petits toits
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){const x=-40-i*6.6+j*0,z=12+j*6.8;t.cyl('beton','#fff',3.3,3.3,25,x,12.5,z,24);}
  for(let i=0;i<4;i++){const x=-40-i*6.6;pr('tole',G2,[[x-3.3,25],[x+3.3,25],[x+3.3,26.5],[x,30],[x-3.3,26.5]],8.5,14);toit([x,30],[x+3.4,26.4],8.5,14,.3);toit([x-3.4,26.4],[x,30],8.5,14,.3);}
  // tour derrière et galerie inclinée
  t.box('tole','#8f999b',26,45,15,35,22.5,36);t.box('tole',R,26.4,.5,15.4,35,45.2,36);t.box('tole','#aab2b3',2.6,2.6,.1,43,34,28.4);t.box('tole','#aab2b3',2.6,2.6,.1,43,14,28.4);
  {const a=[13,33,14],b=[27,39,30],d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length(),ry=Math.atan2(d.x,d.z),rx=-Math.asin(d.y/L);t.box('tole',R,3,3.2,L,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rx,ry);}
  t.box('crepi','#e8e0d4',9,6,8,52,3,30);t.toit('tole','#a5362f',9,3.4,8,52,6,30,0);t.pignon('crepi','#e8e0d4',9,3.4,8,52,6,30);
  // entrepôts blancs
  t.box('tole',R,26,7,20,46,3.5,13);t.box('tole','#d5d9d6',26.4,.5,20.4,46,7.1,13);for(const x of[41,52]){t.box('volet','#7d888d',4,4.4,.12,x,2.2,2.95);t.box('mat','#23282a',4.5,.28,.2,x,4.55,2.9);for(const s of[-1,1])t.box('mat','#23282a',.18,4.6,.2,x+s*2.12,2.3,2.9);t.box('beton','#fff',4.6,.14,1.4,x,.07,2.2);}
  // petites cuves devant les silos
  for(let i=0;i<5;i++){t.cyl('lisse','#eceeea',1.5,1.5,7,-36-i*3.5,3.5,1,18);t.cyl('lisse','#dfe2de',.3,1.5,.7,-36-i*3.5,7.3,1,18);}
}
