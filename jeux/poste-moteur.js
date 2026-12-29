// « Le Poste » : le moteur, sans affichage. Le temps est en minutes depuis le début du poste.
// PROVISOIRE, à remplacer par les vrais chiffres : DEBIT, CHARGE, CHANGE, PONT et DENSITE.
(function(G){
const DEBIT={1:15,2:17};          // tonnes par heure de chaque ligne
const CHARGE=9, TC=5;             // une charge de mélangeuse : 9 minutes pour 5 tonnes
const CHANGE=8;                   // minutes perdues quand la ligne change de formule
const PONT=15, AVANCE=20;         // chargement d'un camion ; il arrive 20 minutes avant son départ
const DENSITE=.65, BOISSEAU=30, DUREE=480;
const F={ // t : ac = anticox, rince = accepte l'anticox, sans = anticox interdit
  cr2:{n:'CR2 AC',t:'ac',l:1},cert:{n:'CR2 CERT',t:'ac',l:1},dindon:{n:'DINDON 1',t:'ac',l:1},
  giga:{n:'GIGA',t:'rince',l:2},adige:{n:'ADIGE',t:'rince',l:2},precy:{n:'PRECY',t:'rince',l:2},inter:{n:'INTER',t:'rince',l:2},
  genix:{n:'GENIX',t:'sans',l:2},omega:{n:'OMEGA',t:'sans',l:2},finea:{n:'FINEA',t:'sans',l:2}};
const LIGNES={1:['P01','P02','P04'],2:['P06','P08']}, LIGNE={}; for(const l in LIGNES) LIGNES[l].forEach(b=>LIGNE[b]=+l);
const h=(a,b=0)=>(a-5)*60+b;
const POSTES=[{
  ce:{CV02:40,CV05:70,CV08:70,CV03:140,CV06:40},                       // m³
  stock:{CV03:['omega',20]}, bo:{P01:['cr2',10,'CV02'],P06:['giga',15,'CV05']}, sale:true,
  ca:[['omega',20,h(5,50)],['cr2',20,h(7)],['giga',25,h(7,40)],['finea',20,h(8,40)],['cert',25,h(9,20)],['adige',20,h(10,10)],['dindon',20,h(11,10)],['genix',20,h(11,50)],['omega',10,h(12,40)]],
  ev:[{t:h(8,30),q:'camion',c:['precy',10,h(11,20)]},{t:h(9,45),q:'panne',l:2,d:20}]}];
let no=0;
function creer(i){ const P=POSTES[i], S={t:0,mel:{sale:P.sale,cur:null,bloc:''},file:[],bo:{},li:{},ce:{},ca:[],pont:null,ev:P.ev.map(e=>({...e})),ord:0,fini:false,nid:1};
  for(const c in P.ce) S.ce[c]={k:null,t:0,cap:Math.floor(P.ce[c]*DENSITE),m3:P.ce[c]};
  for(const c in P.stock) Object.assign(S.ce[c],{k:P.stock[c][0],t:P.stock[c][1]});
  for(const b in P.bo) S.bo[b]={k:P.bo[b][0],t:P.bo[b][1],c:P.bo[b][2],o:S.ord++};
  for(const l in LIGNES) S.li[l]={act:null,dern:Object.keys(P.bo).filter(b=>LIGNE[b]==l).map(b=>P.bo[b][0])[0]||null,ch:0,panne:0,min:0,bloc:''};
  P.ca.forEach(c=>S.ca.push(camion(S,c))); reste(S); return S; }
const camion=(S,[k,t,dep])=>({id:S.nid++,k,t,dep,etat:'attendu',pris:0,ret:0});
const stock=(S,k)=>{ let s=0; for(const c in S.ce) if(S.ce[c].k===k) s+=S.ce[c].t; return s; };
// ce qu'il reste à lancer pour une formule : besoins des camions, moins tout ce qui est déjà quelque part
const besoin=(S,k)=>S.ca.reduce((s,c)=>s+(c.k===k&&c.etat!=='parti'?c.t-c.pris:0),0);
const encours=(S,k)=>{ let s=stock(S,k); for(const b in S.bo) if(S.bo[b].k===k) s+=S.bo[b].t; S.file.forEach(q=>{ if(q.k===k) s+=q.t-q.fait; }); return s; };
// répartit ce qui est en route entre les camions, du plus pressé au moins pressé → c.ok (couvert), c.res (reste à lancer)
function reste(S){ const d={}; S.ca.filter(c=>c.etat!=='parti').sort((a,b)=>a.dep-b.dep).forEach(c=>{ const v=d[c.k]??=encours(S,c.k), m=c.t-c.pris, p=Math.min(m,v); d[c.k]-=p; const r=m-p; c.res=r<.6?0:Math.ceil((r-.6)/TC)*TC; }); }
// état de la mélangeuse une fois la file passée
const saleApres=(S,n=S.file.length)=>{ let s=S.mel.sale; S.file.slice(0,n).forEach(q=>{ const t=F[q.k].t; s=t==='ac'?true:t==='rince'?false:s; }); return s; };
const fileOk=S=>{ let s=S.mel.sale; if(S.mel.cur){ const t=F[S.file[0].k].t; if(t==='ac') s=true; else if(t==='rince') s=false; } return S.file.every((q,i)=>{ if(!i&&S.mel.cur) return true; const t=F[q.k].t; if(s&&t==='sans') return false; s=t==='ac'?true:t==='rince'?false:s; return true; }); };
function lancer(S,k,t,b,c){ S.file.push({id:++no,k,t,fait:0,b,c}); reste(S); }
const accepte=(x,k)=>!x||x.k===k&&x.t+TC<=BOISSEAU+.01;
function pas(S,d){ if(S.fini) return []; const E=[]; S.t+=d;
  while(S.ev.length&&S.ev[0].t<=S.t){ const e=S.ev.shift(); if(e.q==='camion'){ const c=camion(S,e.c); c.urgent=true; S.ca.push(c); reste(S); E.push({q:'camion',c}); } else { S.li[e.l].panne=e.d; E.push({q:'panne',l:e.l,d:e.d}); } }
  // mélangeuse
  const M=S.mel; let D=d; M.bloc='';
  while(D>1e-9){ const q=S.file[0]; if(!M.cur){ if(!q) break;
      if(M.sale&&F[q.k].t==='sans'){ M.bloc='rincage'; break; }
      if(!accepte(S.bo[q.b],q.k)){ M.bloc='boisseau'; break; }
      if(!S.bo[q.b]) S.bo[q.b]={k:q.k,t:0,c:q.c,o:S.ord++}; else S.bo[q.b].c=q.c; M.cur={r:CHARGE,rince:M.sale&&F[q.k].t==='rince'}; }
    const x=Math.min(D,M.cur.r); M.cur.r-=x; D-=x; if(M.cur.r<=1e-9){ const u=F[q.k].t; M.sale=u==='ac'?true:u==='rince'?false:M.sale; S.bo[q.b].t+=TC; q.fait+=TC; M.cur=null; if(q.fait>=q.t-.01){ S.file.shift(); E.push({q:'melange',x:q}); } } }
  // lignes
  for(const l in LIGNES){ const L=S.li[l]; let r=d, g=0; L.bloc='';
    while(r>1e-9&&g++<6){
      if(L.panne>0){ const x=Math.min(r,L.panne); L.panne-=x; r-=x; L.bloc='panne'; if(L.panne<=1e-9){ L.panne=0; E.push({q:'repart',l:+l}); } continue; }
      let b=L.act; if(!b||!S.bo[b]||S.bo[b].t<=1e-6){ if(b&&S.bo[b]&&!(M.cur&&S.file[0].b===b)) delete S.bo[b]; const p=LIGNES[l].filter(x=>S.bo[x]&&S.bo[x].t>1e-6).sort((x,y)=>S.bo[x].o-S.bo[y].o)[0]; if(!p){ if(!(b&&S.bo[b])) L.act=null; L.bloc='vide'; break; } b=L.act=p; if(S.bo[b].k!==L.dern){ L.ch=CHANGE; L.dern=S.bo[b].k; } }
      const B=S.bo[b], C=S.ce[B.c];
      if(L.ch>0){ const x=Math.min(r,L.ch); L.ch-=x; r-=x; L.bloc='change'; continue; }
      if(C.k&&C.k!==B.k&&C.t>1e-6){ L.bloc='cellule'; break; } const place=C.cap-C.t; if(place<=1e-6){ L.bloc='plein'; break; }
      const v=DEBIT[l]/60, x=Math.min(r,B.t/v,place/v); C.k=B.k; C.t+=x*v; B.t-=x*v; r-=x; L.min+=x; if(x>1e-9) L.bloc=''; }
  }
  // camions : un seul à la fois sur le pont
  S.ca.forEach(c=>{ if(c.etat==='attendu'&&S.t>=c.dep-AVANCE){ c.etat='quai'; E.push({q:'quai',c}); } });
  if(!S.pont){ const c=S.ca.filter(c=>c.etat==='quai'&&stock(S,c.k)>=c.t-.05).sort((a,b)=>a.dep-b.dep)[0]; if(c){ c.etat='charge'; S.pont=c.id; } }
  if(S.pont){ const c=S.ca.find(c=>c.id===S.pont); let v=Math.min(c.t-c.pris,c.t*d/PONT); c.pris+=v; Object.values(S.ce).filter(x=>x.k===c.k).sort((a,b)=>a.t-b.t).forEach(x=>{ const y=Math.min(v,x.t); x.t-=y; v-=y; if(x.t<=.03){ x.t=0; if(!Object.values(S.bo).some(b=>b.k===x.k&&S.ce[b.c]===x)) x.k=null; } });
    if(c.pris>=c.t-.01){ c.etat='parti'; c.ret=Math.max(0,Math.round(S.t-c.dep)); S.pont=null; E.push({q:'parti',c}); } }
  if(S.ca.every(c=>c.etat==='parti')&&!S.ev.some(e=>e.q==='camion')||S.t>=DUREE-1e-9){ S.fini=true; E.push({q:'fin'}); }
  return E; }
const copie=S=>JSON.parse(JSON.stringify(S));
// ce que donne le plan actuel si rien d'imprévu n'arrive → { id du camion : heure de départ, ou null }
function prevoir(S){ const X=copie(S), r={}; X.ev=[]; while(!X.fini) for(const e of pas(X,1)) if(e.q==='parti') r[e.c.id]=X.t; return r; }
const points=S=>{ const c=S.ca.map(c=>c.etat==='parti'?Math.max(0,c.t*10-c.ret*3):0), cam=Math.round(c.reduce((a,b)=>a+b,0)); const propre=S.mel.sale?0:100, tot=S.ca.reduce((a,c)=>a+c.t*10,0);
  return{cam,propre,total:cam+propre,max:tot+100,heure:S.ca.filter(c=>c.etat==='parti'&&!c.ret).length,n:S.ca.length}; };
G.POSTE={F,LIGNES,LIGNE,DEBIT,CHARGE,TC,CHANGE,PONT,AVANCE,BOISSEAU,DUREE,POSTES,creer,pas,lancer,reste,stock,encours,saleApres,fileOk,prevoir,points,copie,accepte};
})(typeof window==='undefined'?globalThis:window);
