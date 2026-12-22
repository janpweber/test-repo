// Detaillierte Comic-Grafik der Weltraum-Jagd, alles selbst gezeichnet. Ursprung = Mitte der Figur.
// Gegner zeigen nach unten, eigene Schiffe nach oben. Gezeichnet wird einmal in einen Puffer (siehe neon.js).
(function (root) {
'use strict';
const R='#120a1f';
function zeug(c){
 const lin=(x0,y0,x1,y1,...f)=>{const g=c.createLinearGradient(x0,y0,x1,y1);f.forEach((v,i)=>g.addColorStop(i/(f.length-1),v));return g};
 const rad=(x,y,r,...f)=>{const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);f.forEach((v,i)=>g.addColorStop(i/(f.length-1),v));return g};
 const weg=(p)=>{c.beginPath();p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.closePath()};
 const fertig=(f,l)=>{c.fillStyle=f;c.fill();if(l){c.lineJoin='round';c.lineWidth=l;c.strokeStyle=R;c.stroke()}};
 const P=(p,f,l=2)=>{weg(p);fertig(f,l)};
 const E=(x,y,a,b,f,l=2,w=0)=>{c.beginPath();c.ellipse(x,y,a,b,w,0,7);fertig(f,l)};
 const L=(p,f='#120a1f90',l=.8)=>{c.beginPath();p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.strokeStyle=f;c.lineWidth=l;c.lineCap='round';c.stroke()};
 const M=(fn)=>{for(const s of[1,-1]){c.save();c.scale(s,1);fn(s);c.restore()}};
 const niet=(x,y)=>{E(x,y,1,1,'#e8ecf8',.6)};
 const licht=(x,y,r,f)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.3,f);g.addColorStop(1,f+'00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
 return {lin,rad,P,E,L,M,niet,licht,weg};
}
const DET={
 N1(c){const{lin,rad,P,E,L,M,niet,licht}=zeug(c);
  M(()=>{licht(7,-36,9,'#ff9a3c')});
  M(()=>{ // Flügel
   P([[9,-4],[40,-22],[44,-16],[43,4],[30,10],[11,22]],lin(9,-20,42,20,'#f0667a','#b8374f','#6e1f38'));
   P([[13,-2],[36,-16],[38,-10],[15,8]],'#8f2a44',.8);
   L([[16,13],[40,1]]);L([[24,-9],[28,12]]);L([[34,-15],[36,7]]);
   for(const[x,y]of[[14,17],[20,13],[27,9],[39,-14]])niet(x,y);
   P([[18,-12],[24,-15],[27,-7],[21,-4]],'#ffd23f',.8);L([[20,-9],[25,-11]],R,1.2);
   // Flügelspitzen-Kanonen
   P([[37,-26],[45,-26],[46,6],[36,6]],lin(36,0,46,0,'#8d84a8','#4b4266','#2c2440'));
   P([[38.5,6],[43.5,6],[42.5,20],[39.5,20]],lin(38,0,44,0,'#d8dcea','#6d7288'));E(41,21,2,1.3,R,0);
   for(const y of[-19,-12,-5])L([[37,y],[45,y]],R,1);licht(41,-27,4,'#ff5a6e');
  });
  M(()=>{ // Triebwerke und Leitwerk
   P([[3,-30],[11,-32],[12,-18],[4,-18]],lin(3,0,12,0,'#b9bfd4','#555a74'));E(7.2,-31.5,4.2,2,'#ffb14a');
   P([[11,-22],[19,-40],[21,-24],[13,-12]],lin(11,-40,21,-12,'#f0667a','#7c2440'));L([[15,-20],[18,-32]])});
  P([[0,44],[-7,34],[-14,12],[-13,-22],[-6,-30],[6,-30],[13,-22],[14,12],[7,34]],lin(-14,0,14,0,'#4a3d63','#a290bd','#8a78a6','#3b2f54'),2.4);
  L([[-13,-14],[13,-14]]);L([[-14,4],[-7,8],[7,8],[14,4]]);L([[0,-30],[0,-6]]);
  for(const y of[-25,-21,-17])L([[-8,y],[-3,y]],R,1.4),L([[3,y],[8,y]],R,1.4);
  M(()=>{P([[9,14],[13,11],[9,28],[6,27]],'#2c2440',.8);niet(10,-10);niet(10,-2);L([[6,34],[2,40]])});
  E(0,11,7.6,15,'#2c2440',1.6);E(0,11,5.6,13,rad(0,11,13,'#fff6c0','#ffc12e','#c2571a'),.8);
  L([[0,-1],[0,23]],'#8a3f10',.9);L([[-5,13],[5,13]],'#8a3f10',.9);E(-2.4,5,1.5,4.5,'#ffffffcc',0,.25);
  L([[0,37],[0,44]],'#e8ecf8',1.4);
 },
 N2(c){const{lin,rad,P,E,L,M,niet,licht}=zeug(c);
  licht(0,24,22,'#59e8ff');
  E(0,14,20,9,lin(-20,0,20,0,'#3d4258','#8f97b0','#343850'));E(0,19,9,4,'#59e8ff',1.2);
  M(()=>{P([[16,14],[24,26],[29,26],[23,11]],'#636a85',1.4);E(27,27,4,2,'#c9cfe0',1)});
  E(0,6,45,16,lin(-30,-10,25,24,'#f2f5ff','#aab2ca','#5d6480','#30344a'),2.4);
  E(0,3,32,9.5,lin(-30,0,30,0,'#6d7492','#c8cfe4','#585f7c'),1);
  for(let i=-3;i<=3;i++){const x=i*11.5;L([[x*.72,8+Math.cos(i*.45)*4],[x,13+Math.cos(i*.45)*7]])}
  [-34,-22,-8,8,22,34].forEach((x,i)=>{const y=6+Math.sqrt(1-(x/45)**2)*10.5-1;E(x,y,3.4,2.6,'#2b2f44',1);licht(x,y,4.6,i%2?'#ff6a8a':'#ffd23f')});
  E(0,1,23,7,'#444a66',1.4);
  // Kuppel mit Pilot
  c.save();c.beginPath();c.ellipse(0,0,21,25,0,Math.PI,0);c.ellipse(0,0,21,6,0,0,Math.PI);c.closePath();c.fillStyle=rad(0,-10,28,'#e4f8ffdd','#7cc3ee99','#2d5d9ccc');c.fill();c.clip();
   P([[-9,6],[-7,-3],[7,-3],[9,6]],'#5b4a8a',1.2);L([[0,-2],[0,5]],'#ffd23f',1.2);
   M(()=>{L([[5,-18],[10,-23]],'#3f8f3a',1.4);E(10,-23.5,1.8,1.8,'#b6f58a',.8)});
   E(0,-10,10,11,rad(0,-10,12,'#c5f7a0','#6fce5c','#347a39'),1.4);
   M(()=>{E(4.4,-11,3.4,4.8,R,0,-.35);E(3.6,-13,1.1,1.5,'#fff',0)});
   L([[-3,-3.5],[0,-2.5],[3,-3.5]],R,1);L([[-1,-6],[-1,-5]],R,.8);L([[1,-6],[1,-5]],R,.8);
  c.restore();
  c.beginPath();c.ellipse(0,0,21,25,0,Math.PI,0);c.strokeStyle=R;c.lineWidth=2;c.stroke();
  c.beginPath();c.ellipse(0,0,16.5,20,0,3.5,4.3);c.strokeStyle='#ffffffdd';c.lineWidth=2.6;c.stroke();E(13,-13,1.4,2.6,'#ffffffcc',0,-.5);
  L([[0,-25],[0,-33]],'#aab2ca',1.6);licht(0,-34,4.5,'#ff5a6e');
  for(const x of[-38,-29,29,38])niet(x,3);
 },
 N4(c){const{lin,rad,P,E,L,M,niet,licht}=zeug(c);
  M(()=>{ // Ausleger mit Klingen
   P([[22,-4],[30,-8],[32,6],[23,10]],'#4d5168');
   P([[27,-10],[46,-28],[44,2],[38,16],[29,12]],lin(27,-28,46,16,'#ffb35c','#d9702f','#7e3418'));
   P([[32,-8],[42,-19],[40,0],[34,5]],'#a84c22',.8);L([[35,-4],[40,-9]],'#ffd9a0',1.2);
   niet(31,8);niet(37,11);L([[29,2],[44,-4]]);
   P([[36,15],[40,13],[41,28]],lin(36,13,41,28,'#e8ecf8','#777d96'),1.2);
   licht(46,-28,4,'#59e8ff')});
  P([[-6,-27],[0,-47],[6,-27]],lin(-6,0,6,0,'#ffb35c','#8c3c1c'));licht(0,-47,4.5,'#ff5a6e');
  M(()=>{P([[12,24],[18,34],[13,37],[7,28]],'#636a85',1.4);licht(16,37,6,'#59e8ff')});
  E(0,0,29,30,rad(0,0,34,'#e3e8f6','#8e94ae','#3a3d56'),2.4);
  L([[-28,8],[-18,14],[18,14],[28,8]]);L([[-19,-22],[-22,-8]]);L([[19,-22],[22,-8]]);
  M(()=>{for(const y of[16,20,24])L([[16,y],[23,y-3]],R,1.3);niet(23,3);niet(18,-18);niet(8,25)});
  E(0,3,19,19,lin(0,-16,0,22,'#2b2e42','#6a7090'),1.6);
  E(0,3,15.5,15.5,rad(0,3,17,'#ffffff','#e6e9f5','#9aa0bd'),1);
  L([[-13,6],[-9,5],[-8,7]],'#c2475a',.7);L([[13,0],[10,2],[9,0]],'#c2475a',.7);
  E(0,6,9,9,rad(0,6,10,'#ff9a7a','#d5344e','#5e0d24'),1.2);
  for(let i=0;i<12;i++){const w=i*.5236;L([[Math.cos(w)*4.6,6+Math.sin(w)*4.6],[Math.cos(w)*8,6+Math.sin(w)*8]],'#ffd0a060',.7)}
  E(0,6,4,4.6,R,0);E(-3.6,2,2.8,2.4,'#fff',0);E(3,10,1.2,1.2,'#ffffffaa',0);
  // schweres Augenlid aus Metall
  P([[-25,-17],[25,-17],[20,-6],[5,-3],[-5,-3],[-20,-6]],lin(0,-18,0,-3,'#8b90a8','#383b52'));
  L([[-21,-12],[21,-12]],'#c9cfe0',.9);for(const x of[-17,0,17])niet(x,-14.5);
 }
};

// Eigene Schiffe (ca. ±48)
const SCHIFF={
 s1(c){const{lin,rad,P,E,L,M,niet,licht}=zeug(c);
  M(()=>{ // Flügel mit Raketen
   P([[8,-8],[44,14],[46,30],[36,32],[10,26]],lin(8,-8,42,32,'#8cc4ff','#4f8fd8','#244a86'));
   P([[13,2],[36,18],[36,26],[13,20]],'#2f63ab',.8);L([[22,9],[22,23]]);L([[30,15],[30,25]]);L([[10,26],[36,32]],'#cfe6ff',1);
   for(const[x,y]of[[13,23],[20,25],[27,27],[12,-2]])niet(x,y);
   P([[18,11],[25,15.5],[23,19],[16,14.5]],'#ffd23f',.8);
   P([[37,0],[45,0],[45,24],[37,22]],lin(37,0,45,0,'#ff8a9c','#e5566d','#8c2a40'));
   P([[37,0],[41,-10],[45,0]],lin(37,0,45,0,'#ffffff','#9aa3bd'),1.4);L([[37,8],[45,8]],R,1);licht(44,30,4,'#ff5a6e');
  });
  M(()=>{P([[5,18],[18,18],[19,32],[5,32]],lin(5,0,19,0,'#aab2ca','#6b7590','#3a4058'));E(12,32,6,2.6,'#2b2f44',1.4);L([[6,23],[18,23]],R,1);L([[6,27],[18,27]],R,1)});
  P([[0,-46],[7,-34],[13,-18],[15,24],[8,31],[-8,31],[-15,24],[-13,-18],[-7,-34]],lin(-15,0,15,0,'#9aa3bd','#ffffff','#dfe5f4','#7f89a8'),2.4);
  P([[0,-46],[6,-36],[-6,-36]],'#e5566d',1.2);
  L([[-13,-20],[-8,-16],[8,-16],[13,-20]]);L([[-14,10],[-7,6],[7,6],[14,10]]);L([[0,8],[0,28]]);
  M(()=>{for(const y of[14,18,22])L([[5,y],[11,y]],R,1.4);niet(11,-2);niet(11,3);P([[9,24],[13,21],[13,27]],'#4f8fd8',.8)});
  E(0,-11,8,16,'#38425e',1.6);E(0,-11,6,14,rad(0,-11,15,'#e4fbff','#52d6ff','#1a5f9e'),.8);L([[-5.5,-7],[5.5,-7]],'#1a4a7a',1);E(-2.4,-18,1.6,5,'#ffffffdd',0,.25);
 },
 s2(c){const{lin,rad,P,E,L,M,niet,licht}=zeug(c);
  M(()=>{ // breite Ausleger
   P([[14,-8],[30,-25],[35,-18],[36,28],[14,30]],lin(14,0,36,0,'#ffffff','#e3e9f8','#8b95b4'));
   P([[19,-8],[30,-17],[31,6],[19,8]],'#b9c2dc',.8);L([[15,14],[36,12]]);L([[25,12],[25,29]]);
   for(const[x,y]of[[18,26],[18,17],[31,24],[31,17],[30,-21]])niet(x,y);
   P([[31,2],[48,22],[47,32],[31,27]],lin(31,2,48,30,'#ffc36a','#ff9a3d','#a8521a'));L([[35,12],[43,24]],'#ffe3b0',1.2);
   P([[39,-4],[43,-4],[43,17],[39,13]],'#6b7590',1.2);licht(41,-6,4,'#59e8ff');
   E(25,30,7,3,'#2b2f44',1.4);
  });
  P([[-17,-22],[-9,-35],[0,-44],[9,-35],[17,-22],[17,22],[10,28],[-10,28],[-17,22]],lin(-17,0,17,0,'#7f89a8','#f2f5ff','#cfd8ec','#6b7494'),2.4);
  L([[-15,-25],[-7,-30],[7,-30],[15,-25]]);L([[-17,2],[17,2]]);
  E(0,-13,11,15,'#38425e',1.6);E(0,-13,9,13,rad(0,-13,15,'#e4fbff','#52d6ff','#1a5f9e'),.8);L([[0,-26],[0,0]],'#1a4a7a',1);E(-4,-19,1.8,5,'#ffffffdd',0,.35);
  P([[-17,8],[17,8],[17,15],[-17,15]],lin(0,8,0,15,'#ffc36a','#c96f22'),1.4);
  M(()=>{niet(13,11.5);for(const y of[19,23])L([[4,y],[12,y]],R,1.4);P([[5,-36],[8,-42],[10,-33]],'#ff9a3d',1)});
  niet(0,11.5);
 }
};

// Asteroiden: unregelmäßiger Fels mit Licht von oben links, Krater mit Rand, Risse
function fels(c,r,farben,kristall){const{lin,rad,P,E,L,licht}=zeug(c);
 const form=[1.05,.84,1,.9,1.1,.82,.96,.86,1.04,.9,.98,.88];
 const pkt=form.map((q,i)=>{const w=i/form.length*6.283;return[Math.cos(w)*r*q,Math.sin(w)*r*q]});
 P(pkt,rad(0,0,r*1.15,...farben),2.6);
 for(const i of[1,4,8]){const[x,y]=pkt[i];L([[x*.95,y*.95],[x*.62,y*.5],[x*.55,y*.22]],'#120a1fa0',1.2)}
 for(const[x,y,k]of[[-.32,-.22,.26],[.38,.28,.21],[.34,-.44,.12],[-.3,.48,.13],[.02,.08,.07]]){
  E(x*r,y*r,k*r,k*r*.85,farben[2],1.4);E(x*r+k*r*.12,y*r+k*r*.14,k*r*.62,k*r*.5,'#00000055',0);
  L([[x*r-k*r*.5,y*r+k*r*.78],[x*r+k*r*.4,y*r+k*r*.8],[x*r+k*r*.85,y*r+k*r*.3]],'#ffffff70',1)}
 for(const[x,y]of[[-.62,.1],[.6,-.08],[.12,-.7],[-.05,.7],[-.55,-.52]])E(x*r,y*r,1.3,1.1,'#00000050',0);
 if(kristall)for(const[x,y,w]of[[-.5,.5,-.7],[.62,-.55,.8],[.05,-.3,.1]]){
  c.save();c.translate(x*r,y*r);c.rotate(w);P([[-3,2],[0,-10],[3,2]],lin(-3,0,3,0,'#d8fbff','#59c8ff','#2a5fb0'),1);c.restore();licht(x*r,y*r-6,5,'#59e8ff')}
}
const neutral={
 stein:(c)=>fels(c,23,['#d9a87a','#a9754f','#6d4632']),
 brocken:(c)=>fels(c,33,['#c99a74','#8f6248','#553526']),
 zickzack:(c)=>fels(c,20,['#c4c0d4','#8d8798','#55506a'],true),
};
const splitter=(c)=>{const{lin,P,L,licht}=zeug(c);
 licht(0,0,13,'#ff7a3c');P([[0,-9],[6,-1],[2,8],[-7,3],[-5,-4]],lin(-6,-8,6,8,'#ffe0b0','#ff9a5c','#a8421a'),1.4);L([[0,-9],[-1,1],[2,8]],'#fff0d8',.9);L([[-1,1],[6,-1]],'#7a2c10',.9)};

// Boss Krake: Fangarme bewegen sich (jedes Bild), der Kopf kommt aus dem Puffer
function arme(c,t){const{E}=zeug(c);c.lineCap='round';
 for(const i of[-3,3,-2,2,-1,1,0]){
  const x0=i*14,y0=28,cx=i*36,cy=58+Math.sin(t*2+i*2)*6,x1=i*30+Math.sin(t*2.4+i)*12,y1=86;
  for(const[f,d]of[[R,18],['#5c4a86',12],['#8a73b8',7],['#b7a0e0',2]]){c.strokeStyle=f;c.lineWidth=d;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(cx,cy,x1,y1);c.stroke()}
  for(const u of[.45,.65,.85]){const v=1-u;E(v*v*x0+2*u*v*cx+u*u*x1,v*v*y0+2*u*v*cy+u*u*y1,3,2.4,'#e8c6e8',1)}
 }}
const krakenKopf=(c)=>{const{lin,rad,P,E,L,M}=zeug(c);
 M(()=>{P([[26,-52],[44,-70],[42,-44]],lin(26,-70,44,-44,'#ffd9a0','#c2763f'),2.4);L([[33,-55],[39,-49]],'#7a4020',1.2)});
 E(0,-4,68,58,rad(0,-4,74,'#cdb8f0','#9a85c4','#4f3d7a'),3.6);
 M(()=>{for(const[x,y,a]of[[46,-24,9],[56,0,6],[34,-44,6],[50,18,4],[22,-52,3.5]]){E(x,y,a,a*.8,'#6f5a9e',1.4);E(x-a*.2,y-a*.25,a*.45,a*.35,'#b9a2e6',0)}
  L([[60,14],[44,30],[24,40]],'#3b2c6080',2)});
 E(-22,-48,16,5,'#ffffff55',0,-.45);
 M(()=>{E(22,-28,15,15,'#5c4a86',2.4);E(22,-28,11.5,11.5,rad(22,-28,13,'#ffffff','#eef0ff','#a9adcc'),1);
  E(21,-26,6.5,6.5,rad(21,-26,7,'#ffd27a','#e5762d','#7a2a10'),1);E(21,-26,2.2,4.8,R,0);E(18.5,-30,2.2,2,'#fff',0);
  P([[4,-44],[40,-52],[41,-42],[6,-35]],lin(0,-52,0,-35,'#8a73b8','#4f3d7a'),2)});
};
// Boss Meteor-Koloss: Felsbrocken mit glühenden Adern
const kolossKoerper=(c)=>{const{lin,rad,P,E,L,licht}=zeug(c);
 const pkt=[[-70,-18],[-58,-40],[-44,-58],[-18,-56],[8,-66],[34,-52],[56,-42],[62,-16],[72,8],[58,26],[44,52],[16,54],[-10,62],[-36,48],[-58,38],[-62,12]];
 P(pkt,rad(0,0,82,'#cf9f7c','#8f6a55','#4a3228'),4);
 for(const a of[[[-62,6],[-44,8],[-38,22],[-18,24],[-10,44],[-12,58]],[[58,-36],[38,-20],[44,-4],[26,10],[30,26],[46,46]],[[-40,-52],[-30,-40],[-38,-30],[-58,-32]]]){
  L(a,'#ff7a2a55',9);L(a,'#3a1a10',5);L(a,'#ff9a3c',2.6);L(a,'#ffe6a0',.9)}
 for(const[x,y,r]of[[-46,-14,13],[40,-30,10],[38,32,13],[-24,38,8],[4,48,5],[60,4,6]]){E(x,y,r,r*.85,'#6d4f40',2);E(x+r*.12,y+r*.15,r*.65,r*.52,'#00000055',0);L([[x-r*.5,y+r*.75],[x+r*.4,y+r*.78],[x+r*.85,y+r*.28]],'#ffffff70',1.4)}
 for(const[x,y,w]of[[-54,-46,-.7],[52,-48,.75],[66,18,1.9]]){c.save();c.translate(x,y);c.rotate(w);P([[-7,6],[0,-18],[7,6]],lin(-7,0,7,0,'#ffe6a0','#ff8a3c','#8c2a10'),2);c.restore();licht(x,y,12,'#ff7a2a')}
 for(const[x,y]of[[-8,-50],[20,40],[-54,22],[50,14],[-14,52]])E(x,y,2.2,1.8,'#00000050',0);
};
const kolossAugen=(c)=>{const{lin,P,E,L,M,licht}=zeug(c);
 M(()=>{licht(20,-34,17,'#ffb02a');P([[9,-38],[31,-43],[29,-30],[13,-28]],'#ffd23f',2);E(20,-34,2.6,5.4,R,0);E(17,-37,1.6,1.4,'#fff',0);
  P([[5,-47],[34,-55],[34,-44],[8,-36]],lin(0,-55,0,-36,'#a9806a','#4a3228'),2.4)});
};
// Antwortblasen (r≈37): Glasblase beim Kraken, kleiner Fels beim Koloss
const blase=(c)=>{const{rad,E,L}=zeug(c);
 E(0,0,36,36,rad(0,0,38,'#f4fdff','#bfe4ee','#5f9ec4'),3.4);
 c.beginPath();c.arc(0,0,30,.35,1.9);c.strokeStyle='#ffffffaa';c.lineWidth=3;c.stroke();
 E(-13,-19,10,5,'#ffffffee',0,-.6);E(-23,-6,2.6,2.6,'#ffffffdd',0)};
const brockenBlase=(c)=>fels(c,37,['#e0b792','#b88a6a','#7a5440']);
const kugel=(farbe,rand)=>(c)=>{const{rad,E,licht}=zeug(c);licht(0,0,17,rand);E(0,0,8.5,8.5,rad(0,0,9,'#ffffff',farbe,rand),2);E(-2.6,-2.8,2.2,1.8,'#fff',0)};

root.Spiele.grafik={gegner:[DET.N1,DET.N2,DET.N4],schiff:SCHIFF,neutral,splitter,arme,krakenKopf,kolossKoerper,kolossAugen,blase,brockenBlase,kugel};
})(globalThis);
