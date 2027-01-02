// 第二代的 3D 廚房。玩法、音樂、台詞都跟第一代共用 ../bobo-chop/，這裡只管畫面。
// 座標：砧板上面的正中間是 (0,0,0)，x 往右、y 往上、z 往玩家。一單位等於第一代畫面的一個點。
'use strict';
window.SCENE=(()=>{try{
const T=THREE,INK=0x52301f,cv=document.getElementById('gl');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene();S.background=new T.Color('#173f45');const cam=new T.PerspectiveCamera(46,1,20,4000);
S.add(new T.HemisphereLight('#ffffff','#dccdbd',2.7));const sun=new T.DirectionalLight('#fff0d2',1.75);sun.position.set(-190,430,250);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-330,right:330,top:330,bottom:-330,near:50,far:1100});sun.shadow.bias=-.0008;sun.shadow.normalBias=2;S.add(sun);
const mat=(c,o={})=>new T.MeshLambertMaterial({color:c,...o}),ink=new T.MeshBasicMaterial({color:INK,side:T.BackSide});
const mesh=(geo,m,p=S,sh=1)=>{const k=new T.Mesh(geo,m);k.castShadow=k.receiveShadow=!!sh;p.add(k);return k};
// 深褐外框：把同一個形狀放大一點、只畫背面
function rim(k,w=3){k.geometry.computeBoundingBox();const b=k.geometry.boundingBox,s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),o=new T.Mesh(k.geometry,ink),f=v=>(v+2*w)/Math.max(v,.01);o.scale.set(f(s.x),f(s.y),f(s.z));o.position.set(c.x*(1-o.scale.x),c.y*(1-o.scale.y),c.z*(1-o.scale.z));k.add(o);return k}
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,rx=0,ry=0)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
const rnd=(i=>()=>{i=(i*16807)%2147483647;return i/2147483647})(77);

// ---------- 廚房
const tiles=canvas(256,256,(c,w)=>{c.fillStyle='#164a50';c.fillRect(0,0,w,w);for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle=['#2c7077','#2a6b72','#31777e'][(x*5+y*3)%3];c.beginPath();c.roundRect(x*64+3,y*64+3,58,58,7);c.fill();c.fillStyle='rgba(255,255,255,.1)';c.fillRect(x*64+10,y*64+9,30,5)}});
const wall=mesh(new T.PlaneGeometry(2600,1500),mat('#fff',{map:tex(tiles,11,6.3)}));wall.position.set(0,560,-250);
const stone=canvas(512,512,(c,w)=>{c.fillStyle='#efe2c6';c.fillRect(0,0,w,w);for(let i=0;i<420;i++){c.fillStyle=['#d9c6a2','#c9b08a','#fff8e6','#b9cdc6'][i%4];c.beginPath();c.ellipse(rnd()*w,rnd()*w,1+rnd()*5,1+rnd()*3,rnd()*3,0,7);c.fill()}});
const top=mesh(new T.BoxGeometry(2600,26,440),mat('#fff',{map:tex(stone,7,1.2)}));top.position.set(0,-45,-32);rim(top,3);
const front=mesh(new T.BoxGeometry(2600,700,400),mat('#b9642f'),S);front.position.set(0,-408,-30);
for(const x of[-420,-140,140,420]){const d=rim(mesh(new T.BoxGeometry(250,420,10),mat('#c9743c'),S,0),3);d.position.set(x,-300,174)}
const sign=rim(mesh(new T.BoxGeometry(150,84,5),[0,0,0,0,1,0].map(f=>f?mat('#fff',{map:tex(canvas(300,168,(c,w,h)=>{c.fillStyle='#fff3d6';c.fillRect(0,0,w,h);c.fillStyle='#52301f';c.font='900 44px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';c.textAlign='center';c.fillText('今日魚湯',w/2,66);c.fillStyle='#e2574c';c.font='900 56px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';c.fillText('沒有',w/2,134)}))}):mat('#fff3d6'))),3);sign.position.set(104,138,-244);sign.rotation.z=-.05;
const lanterns=[];for(let i=-5;i<=5;i++){const l=rim(mesh(new T.SphereGeometry(21,20,14),mat(i%2?'#f6c65b':'#e2574c',{emissive:i%2?'#8a5a10':'#7a1c14'}),S,0),3);l.scale.y=.84;l.position.set(i*104+20,282-Math.abs(i%2)*8,-205);for(const s of[-1,1]){const c=mesh(new T.CylinderGeometry(9,9,6,12),mat(INK),l,0);c.position.y=s*21}lanterns.push(l)}
{const p=[];for(let i=-16;i<=16;i++)p.push(new T.Vector3(i*34+20,314+Math.cos(i*34/104*6.283)*5,-205));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),80,1.6,5),mat(INK),S,0)}

// ---------- 砧板：刀痕直接刻在木頭上
const BW=328,BD=216,BH=30,KY=.62;
const wood=canvas(1024,674,(c,w,h)=>{for(let i=0;i<4;i++){const y=i*h/4;c.fillStyle=['#e9bb7e','#e2af6f','#edc389','#e4b375'][i];c.fillRect(0,y,w,h/4+1);c.lineWidth=3;for(let k=0;k<11;k++){const yy=y+(k+.5)*h/44,a=3+rnd()*6,f=.004+rnd()*.006,o=rnd()*9;c.strokeStyle=k%3?'rgba(190,124,62,.28)':'rgba(165,98,44,.38)';c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,yy+Math.sin(x*f+o)*a);c.stroke()}c.fillStyle='rgba(140,82,38,.5)';c.fillRect(0,y-1.5,w,3)}
 for(const[x,y]of[[190,120],[760,430],[520,600]]){c.strokeStyle='rgba(150,88,40,.6)';for(let r=4;r<26;r+=6){c.beginPath();c.ellipse(x,y,r*1.7,r,0,0,7);c.stroke()}}});
const face=canvas(1024,674,c=>c.drawImage(wood,0,0)),faceTex=tex(face);faceTex.repeat.set(1/BW,1/BD);faceTex.offset.set(.5,.5);
const shape=new T.Shape();{const x=BW/2,y=BD/2,r=22;shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y)}
let bx=1;const board=new T.Group();S.add(board);{const g=new T.ExtrudeGeometry(shape,{depth:BH-6,bevelSize:3,bevelThickness:3,bevelSegments:2,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,-BH+3,0);rim(mesh(g,[mat('#fff',{map:faceTex}),mat('#c98a4e')],board),3.2)}
let scarKey='';function scar(list){const l=list[list.length-1],k=bx+','+list.length+(l?','+l[0]:'');if(k===scarKey)return;scarKey=k;const c=face.getContext('2d');c.drawImage(wood,0,0);c.lineCap='round';const X=x=>(x/BW/bx+.5)*1024,Y=z=>(z/BD+.5)*674;
 for(const[x,y,len,a,o]of list){const th=KY+a*.5,L=len*.95,dx=Math.cos(th)*L/2,dz=Math.sin(th)*L/2,z=y*2.4;c.globalAlpha=o;c.strokeStyle='#fdeac4';c.lineWidth=6;c.beginPath();c.moveTo(X(x-dx)+3,Y(z-dz)+4);c.lineTo(X(x+dx)+3,Y(z+dz)+4);c.stroke();c.strokeStyle='#7d4520';c.lineWidth=5;c.beginPath();c.moveTo(X(x-dx),Y(z-dz));c.lineTo(X(x+dx),Y(z+dz));c.stroke()}c.globalAlpha=1;faceTex.needsUpdate=true}

// ---------- 菜刀
const knife=new T.Group(),blade=new T.Group();S.add(knife);knife.add(blade);knife.rotation.y=-KY;
{const s=new T.Shape();s.moveTo(-78,2);s.quadraticCurveTo(-10,-4,58,4);s.lineTo(68,34);s.lineTo(68,66);s.quadraticCurveTo(68,74,58,74);s.lineTo(-78,74);s.quadraticCurveTo(-86,38,-78,2);const h=new T.Path();h.absarc(-60,57,6,0,7);s.holes.push(h);const ex=(sh,d,m)=>{const g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return mesh(g,m,blade)};
 rim(ex(s,7,new T.MeshPhongMaterial({color:'#cfdadd',specular:'#ffffff',shininess:60})),3);const e=new T.Shape();e.moveTo(-79,2);e.quadraticCurveTo(-10,-4,58,4);e.lineTo(62,18);e.lineTo(-81,18);ex(e,8,mat('#ffffff',{emissive:'#55605f'}));
 const hd=rim(mesh(new T.CapsuleGeometry(11,66,6,14),mat('#8f4a2a'),blade),3);hd.rotation.z=Math.PI/2;hd.position.set(108,56,0);for(const x of[88,124])for(const z of[-11,11]){const r=mesh(new T.SphereGeometry(4,10,8),mat('#f6c65b'),blade,0);r.position.set(x,56,z)}}

// ---------- 菜：都是左右兩半，切到就分開
const half=(pts,m,p,sh=1)=>{const g=new T.LatheGeometry(pts.map(([x,r])=>new T.Vector2(r,x)),22);g.rotateZ(-Math.PI/2);const k=mesh(g,m,p,sh);m.side=T.DoubleSide;return k};
const cap=(r,c,p,s,x=0)=>{const k=mesh(new T.CircleGeometry(r,24),mat(c,{side:T.DoubleSide}),p,0);k.rotation.y=s*Math.PI/2;k.position.x=x-s*.0;return k};
const leaf=(p,x,y,z,a,b,len,c)=>{const k=rim(mesh(new T.ConeGeometry(7,len,8),mat(c),p),2);k.geometry.translate(0,len/2,0);k.children[0].geometry=k.geometry;k.children[0].position.y=-len*.03;k.position.set(x,y,z);k.rotation.set(a,0,-Math.PI/2+b);return k};
const ell=(L,r,s)=>{const o=[];for(let i=0;i<=12;i++){const a=i/12*Math.PI/2;o.push([s<0?-L*Math.cos(a):L*Math.sin(a),s<0?r*Math.sin(a):r*Math.cos(a)])}return o};
const stripes=tex(canvas(256,64,(c,w,h)=>{c.fillStyle='#62a544';c.fillRect(0,0,w,h);c.fillStyle='#2f6a35';for(let i=0;i<8;i++){c.beginPath();for(let y=0;y<=h;y+=8)c.lineTo(i*32+7+Math.sin(y*.3+i)*3,y);for(let y=h;y>=0;y-=8)c.lineTo(i*32+19+Math.sin(y*.34+i*2)*3,y);c.fill()}}));
const cross=tex(canvas(256,128,(c,w,h)=>{c.fillStyle='#f3b53a';c.fillRect(0,0,w,h);c.strokeStyle='#b9722a';c.lineWidth=5;for(let i=-8;i<16;i++){c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32+128,h);c.moveTo(i*32,h);c.lineTo(i*32+128,0);c.stroke()}}));
const flesh=tex(canvas(128,128,(c,w)=>{c.fillStyle='#f0604d';c.fillRect(0,0,w,w);c.fillStyle='#3a2018';for(let i=0;i<9;i++){const a=i*.7;c.beginPath();c.ellipse(64+Math.cos(a)*36,64+Math.sin(a)*36,3.5,6,a+1.57,0,7);c.fill()}}));
function build(i){const g=new T.Group(),L=new T.Group(),Q=new T.Group();g.add(L,Q);g.userData={L,Q,r:[11,23,43,31,27][i]};
 if(i===0)for(const[y,z]of[[0,-9],[0,9],[12,0]]){for(const[p,a,s]of[[L,[[-66,0],[-66,8],[-56,10],[-28,8]],0],[L,[[-28,8],[0,7.6]],1],[Q,[[0,7.6],[38,8],[70,5],[72,0]],2]]){const k=half(a,mat(['#fffbe9','#b9d97c','#5f9f38'][s]),p);rim(k,2);k.position.set(0,y,z)}for(const[p,s]of[[L,1],[Q,-1]]){const k=cap(7.4,'#e6f3bf',p,s);k.position.set(0,y,z)}}
 if(i===1){rim(half([[-66,0],[-40,11],[-18,19],[0,22]],mat('#fffdf2'),L),2.6);rim(half([[0,22],[18,23],[30,18],[36,0]],mat('#fffdf2'),Q),2.6);cap(21.6,'#f3f4e4',L,1);cap(21.6,'#f3f4e4',Q,-1);leaf(Q,32,0,0,0,.1,46,'#6fa83c');leaf(Q,32,2,4,.7,.3,42,'#86bd4a');leaf(Q,32,2,-4,-.7,.3,42,'#5b9434')}
 if(i===2){rim(half(ell(44,43,-1),mat('#fff',{map:stripes}),L),3);rim(half(ell(44,43,1),mat('#fff',{map:stripes}),Q),3);for(const[p,s]of[[L,1],[Q,-1]]){cap(42.6,'#e8f3c8',p,s,0);const k=cap(37,'#fff',p,s,s*.8);k.material.map=flesh;k.material.needsUpdate=true}}
 if(i===3){rim(half(ell(46,31,-1),mat('#fff',{map:cross}),L),3);rim(half(ell(46,31,1),mat('#fff',{map:cross}),Q),3);for(const[p,s]of[[L,1],[Q,-1]]){cap(30.6,'#d99a2c',p,s);cap(27,'#ffe27a',p,s,s*.8);cap(7,'#f6cf4a',p,s,s*1.4)}for(const[a,b,l,c]of[[0,0,44,'#86bd4a'],[.6,.3,36,'#6fa83c'],[-.6,.3,36,'#5b9434'],[.6,-.3,32,'#6fa83c'],[-.6,-.3,32,'#5b9434']])leaf(Q,42,0,0,a,b,l,c)}
 if(i===4){const M=()=>mat('#e8452f');rim(half(ell(30,28,-1),M(),L),2.6);rim(half(ell(30,28,1),M(),Q),2.6);for(const[p,s]of[[L,1],[Q,-1]]){cap(27.4,'#f4664e',p,s);cap(21,'#ffb09a',p,s,s*.8);for(let k=0;k<5;k++){const a=k*1.257,c=cap(5,'#e8452f',p,s,s*1.3);c.position.y=Math.cos(a)*12;c.position.z=Math.sin(a)*12}}for(let k=0;k<5;k++){const a=k*1.257,l=mesh(new T.ConeGeometry(4,17,5),mat('#6fa83c'),Q);l.geometry.translate(0,8,0);l.position.set(5,27,0);l.rotation.set(Math.PI/2*.86,a,0,'YXZ')}const st=mesh(new T.CylinderGeometry(2,2.6,11,6),mat('#5b9434'),Q);st.position.set(5,32,0)}
 return g}
const proto=[0,1,2,3,4].map(build),alive=new Map();
function veggies(s){const seen=new Set();if(s.live)for(const n of s.notes){if(!n.seg)continue;const q=(s.t-n.t)/n.beat,cut=n.cut?s.now-n.cut:0;if(q<-1||(n.cut?cut>.95:q>.55))continue;seen.add(n);let g=alive.get(n);if(!g){g=proto[n.v].clone(true);[g.userData.L,g.userData.Q]=g.children;g.userData.r=proto[n.v].userData.r;S.add(g);alive.set(n,g)}
  const{L,Q,r}=g.userData;g.rotation.set(0,.28,0);g.scale.setScalar(.8);
  if(n.cut){g.position.set(0,r*.8,0);for(const[h,d]of[[L,-1],[Q,1]]){h.position.set(d*(10+cut*190),Math.max(-r*.2,120*cut-330*cut*cut),cut*40);h.rotation.z=-d*cut*3.2;h.rotation.y=d*cut*1.3}const k=cut>.7?1-(cut-.7)/.25:1;g.scale.setScalar(.8*Math.max(.01,k))}
  else if(q<0)g.position.set(-q*50*n.side,r*.8+q*q*360,0),g.rotation.z=q*2.4*n.side,g.rotation.x=q*2;else{const z=Math.max(0,(q-.2)/.35);g.position.set(z*z*330,r*.8*(1+Math.max(0,.2-q)),z*30);g.rotation.x=z*4}}
 for(const[n,g]of alive)if(!seen.has(n)){S.remove(g);alive.delete(n)}}

// ---------- 番茄和蔥會自己掉到砧板上，彈一彈，被刀掃到就切開
const drops=[];let beatN=0,lastK=-9;
function rain(s){const n=Math.floor(s.BP/5);if(n!==beatN){beatN=n;if(drops.length<5&&s.away<.1)for(let i=0;i<(s.land?2:1);i++){const v=(n+i)%2?4:0,g=proto[v].clone(true),w=BW*bx/2-42;S.add(g);drops.push({g,v,r:proto[v].userData.r*.66,x:(Math.random()*2-1)*w,y:300+i*90,z:i%2||Math.random()<.5?-66:70,vy:0,a:Math.random()*6,w:2+Math.random()*4,ry:Math.random()*1.4-.7,t:s.now,cut:0,out:0})}}
 const hit=s.live&&s.knife!==lastK&&s.now-s.knife<.2;lastK=s.knife;
 for(let i=drops.length-1;i>=0;i--){const d=drops[i],g=d.g;
  if(hit&&d.y<d.r+4&&!d.cut){if(Math.abs(d.x-s.KX)<48&&s.away<.3)d.cut=s.now;else d.vy=110+Math.random()*60}
  if(!d.out&&(s.away>.3||s.now-d.t>7))d.out=s.now;
  d.vy-=1500*s.dt;d.y+=d.vy*s.dt;if(d.y<d.r){d.y=d.r;d.vy=Math.abs(d.vy)>120?-d.vy*.38:0;d.w*=.45}d.a+=d.w*s.dt;
  let k=.66;if(d.cut){const c=s.now-d.cut;for(const[h,e]of[[g.children[0],-1],[g.children[1],1]]){h.position.x=e*(6+c*130);h.position.y=Math.max(-4,70*c-260*c*c);h.rotation.z=-e*c*2.4}k*=c>.7?Math.max(.01,1-(c-.7)/.3):1;if(c>1){S.remove(g);drops.splice(i,1);continue}}
  else if(d.out){const o=s.now-d.out;k*=Math.max(.01,1-o/.35);if(o>.35){S.remove(g);drops.splice(i,1);continue}}
  g.scale.setScalar(k);g.position.set(d.x,d.y,d.z);g.rotation.set(d.v===0?d.a:Math.sin(d.a)*.5*Math.min(1,Math.abs(d.w)),d.ry,0)}}

// ---------- 啵啵：原本的 3D 模型，骨架和表情都能動
const FS=112;const fish=new T.Group(),body=new T.Group(),inner=new T.Group(),press=new T.Group();S.add(fish);fish.add(press);press.add(body);body.add(inner);const B={},faces=[];
{const J=window.BOBO3D,raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,bones=J.bones.map((n,i)=>{const b=new T.Bone();b.name=n;B[n]=b;const p=J.par[i],r=J.rest[i],q=p<0?[0,0,0]:J.rest[p];b.position.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]);return b});J.par.forEach((p,i)=>p>=0&&bones[p].add(bones[i]));
 const f32=(b,s=32000)=>Float32Array.from(new Int16Array(raw(b)),v=>v/s),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};let sk;
 for(const g of J.groups){const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(f32(g.p),3));G.setIndex(new T.BufferAttribute(new Uint16Array(raw(g.i)),1));G.setAttribute('color',new T.BufferAttribute(Float32Array.from(new Uint8Array(raw(g.c)),lin),3));G.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(raw(g.wi)),4));G.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(raw(g.ww)),4,true));G.computeVertexNormals();
  if(g.sd){G.morphTargetsRelative=true;G.morphAttributes.position=g.sd.map(s=>new T.BufferAttribute(f32(s),3))}
  const m=new T.SkinnedMesh(G,g.out||g.morph?new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide}):new T.MeshLambertMaterial({vertexColors:true}));m.frustumCulled=false;m.castShadow=!g.out&&!g.morph;m.receiveShadow=false;if(g.sd){m.updateMorphTargets();faces.push(m)}inner.add(m);if(!sk){inner.add(bones[0]);body.updateMatrixWorld(true);sk=new T.Skeleton(bones)}m.bind(sk,new T.Matrix4())}
 // 眼睛、嘴巴要蓋在身體前面
 inner.position.y=-.486;body.scale.setScalar(FS)}
const KEYS=window.BOBO3D.keys,FACE={blink:{blink:1},happy:{happy:1,smile:1},laugh:{happy:1,mouth_open:1},smug:{blink:.55,smile:1},sing:{mouth_open:1},bo:{bo:1},hurt:{squint:1,mouth_open:.6},ugh:{squint:1},armsup:{happy:1,smile:1},armsdn:{happy:1,smile:1},rsmug:{happy:1,smile:1}},FIN={laugh:.8,hurt:.8,armsup:.9,ugh:-.6,armsdn:-.7},YAW={r:.72,rsmug:.72,back:Math.PI,backl:Math.PI,backr:Math.PI},TAIL={backl:.7,backr:-.7},cur={yaw:0,fin:0,tail:0,lie:1,tilt:0,kx:0};
// 騙人的傘
const umb=new T.Group();fish.add(umb);{const g=new T.ConeGeometry(92,46,8,1,true).toNonIndexed(),c=[];for(let i=0;i<g.attributes.position.count;i++){const k=new T.Color(Math.floor(i/6)%2?'#e2574c':'#fff3d6');c.push(k.r,k.g,k.b)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const u=rim(mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),umb),3);u.position.y=205;const s=mesh(new T.CylinderGeometry(3,3,190,8),mat(INK),umb);s.position.y=128;umb.position.set(-52,-16,20);umb.rotation.z=.12}

// ---------- 旁邊看熱鬧的朋友：用第一代的圖立在後面
const pals=[],ready=new T.TextureLoader().load(window.SPRURL,t=>{t.colorSpace=T.SRGBColorSpace;const w=t.image.width,h=t.image.height;for(const[n,x,z,o]of[['chick',-152,-150,0],['dog',156,-150,.5],['bug',-92,-128,.25],['lion',104,-126,.75]]){const two=[0,1].map(i=>{const f=SPR[n+i],s=.44,g=new T.PlaneGeometry(f[2]*s,f[3]*s);g.translate((f[2]/2-f[4])*s,(f[5]-f[3]/2)*s,0);const u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(f[0]+(k%2)*f[2])/w,1-(f[1]+(k>1)*f[3])/h);return g});const m=new T.Mesh(two[0],new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4}));m.position.set(x,-32,z);m.scale.setScalar(.86);S.add(m);pals.push({m,two,o,x})}});

// ---------- 每一格
const v=new T.Vector3(),e1=new T.Euler(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();let lw=0,lh=0,zoom=0,slow=0,lvl=0;
const px=(s,x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x+1)/2*s.W,(1-v.y)/2*s.H]};
function draw(s){// 手機跑不動就自動降畫質：先降解析度，再關影子
 slow=slow*.98+(s.dt>.026?.02:0);if(slow>.6&&lvl<2){lvl++;slow=0;lw=0;if(lvl===2)sun.castShadow=false}
 if(lw!==s.W||lh!==s.H){lw=s.W;lh=s.H;R.setPixelRatio(Math.min(devicePixelRatio||1,[2,1.4,1][lvl]));R.setSize(s.W,s.H,false)}
 const dt=s.now-s.knife;zoom+=((s.hold||dt<.08&&s.good===1?1:0)-zoom)*Math.min(1,s.dt*14);
 cam.aspect=s.W/s.H;const d=s.H/2/Math.tan(cam.fov*Math.PI/360)/s.u*(1-zoom*.035),yaw=-.16+Math.sin(s.BP/32*6.283)*.14,p=.6;
 cam.position.set(Math.sin(yaw)*Math.cos(p)*d,Math.sin(p)*d,Math.cos(yaw)*Math.cos(p)*d);cam.lookAt(0,0,0);cam.position.x+=(Math.random()-.5)*s.shake*16;cam.position.y+=(Math.random()-.5)*s.shake*16;cam.setViewOffset(s.W,s.H,s.W/2-s.cx,s.H/2-s.by,s.W,s.H);cam.updateMatrixWorld();
 const nb=s.land?1.6:1;if(nb!==bx){bx=nb;board.scale.x=bx}scar(s.scars);board.position.y=-Math.max(0,1-dt/.12)*3*(s.live?1:0);
 lanterns.forEach((l,i)=>{const b=1+.07*Math.max(0,Math.cos(s.BP*6.283));l.scale.set(b,b*.84,b);l.rotation.z=Math.sin(s.now*1.4+i)*.1});
 pals.forEach(({m,two,o,x})=>{m.geometry=two[s.cheer?1:0];m.position.y=-32+Math.abs(Math.sin((s.BP+o*.5)*Math.PI))*(s.cheer?20:7);m.rotation.y=yaw;m.position.x=x*(s.land?1.75:1)});
 // 魚
 const K=s.K,sc=1-s.away*.2,fz=s.swept?Math.sin(s.swept*Math.PI)*150:-s.away*18;
 // 平常側躺；嗆人、撐傘、點菜的時候才坐起來
 const up=s.umb||s.away>.4||['butt','boba','selfie','sign','dance','laugh'].includes(s.emo)&&s.mv<0&&!s.hold?0:1;cur.lie+=(up-cur.lie)*Math.min(1,s.dt*13);const lie=cur.lie;
 fish.position.set(s.X,Math.max(0,s.Y),fz);fish.scale.setScalar(sc);press.scale.set(s.sx,s.sy,s.sx);
 // 翹尾巴：頭貼著砧板，尾巴抬起來；翹頭反過來。拍子到的時候剛好拍下去
 const wag=Math.max(0,Math.sin(s.BP*Math.PI/2)),head=Math.max(0,Math.sin(s.BP*Math.PI/2+Math.PI));let tl=0;
 if(s.mv===0)tl=Math.sin(Math.min(1,s.q)*Math.PI)*.85;else if(s.mv===1)tl=-Math.sin(Math.min(1,s.q)*Math.PI)*.75;else if(s.mash)tl=Math.sin(s.now*22)*.35;else if(s.emo==='sing')tl=-.45;else if(s.mv<0&&!s.hold)tl=wag**3*.38-head**6*.22;
 cur.tilt+=(tl-cur.tilt)*Math.min(1,s.dt*28);const a=cur.tilt*lie,pv=(a>0?-1:1)*38;body.position.set(pv-pv*Math.cos(a),54*(1-.0*lie)-pv*Math.sin(a),0);
 const ty=(YAW[K]||0)*(K[0]==='r'?s.mir:1)+(s.away>.5?.45:0);cur.yaw+=(ty-cur.yaw)*Math.min(1,s.dt*16);
 const flop=s.mv===2&&s.q>=0?s.q*6.283*(s.q<1?1:0):0;
 // 先側躺（滾 80 度），再把頭轉向左邊，最後才翹頭翹尾
 e1.set(0,cur.yaw*(1-lie)-.62*lie,0);q1.setFromEuler(e1);e1.set(0,0,1.12*lie+flop*lie);q2.setFromEuler(e1);e1.set(0,0,a-(s.rot||0)*(s.mv===2?0:1));q3.setFromEuler(e1);body.quaternion.copy(q3).multiply(q1).multiply(q2);
 const k2=Math.min(1,s.dt*22);cur.fin+=((FIN[K]||Math.sin(s.BP*6.283)*.2)-cur.fin)*k2;const tt=lie>.5?-.25-Math.max(0,a)*.9-wag*.35:(TAIL[K]??Math.sin(s.now*7)*.3);cur.tail+=(tt-cur.tail)*k2;B.Fin_L.rotation.z=cur.fin;B.Fin_R.rotation.z=-cur.fin;B.Tail1.rotation.y=cur.tail;B.Tail2.rotation.y=cur.tail*.6;
 const F=FACE[K]||{};KEYS.forEach((n,i)=>faces.forEach(m=>m.morphTargetInfluences[i]+=((F[n]||0)-m.morphTargetInfluences[i])*Math.min(1,s.dt*30)));
 const us=umb.scale.x/.8+((s.umb?1:.001)-umb.scale.x/.8)*Math.min(1,s.dt*20);umb.scale.setScalar(us*.8);umb.visible=us>.03;
 // 刀
 knife.visible=s.live;let q=s.hold||dt<.1?1:dt<.32?1-(dt-.1)/.22:0;q=q*q*(3-2*q);const hit=s.away>.4||!s.good?-2:104*s.sy-4,mix=(a,b)=>a+(b-a)*q,bob=Math.sin(s.BP*6.283)*4;cur.kx+=(s.KX-cur.kx)*(q>.5?1:Math.min(1,s.dt*12));knife.scale.setScalar(.84);knife.position.set(cur.kx+mix(118,6),mix(190+bob,hit),mix(10,8));blade.rotation.z=mix(.42,0);blade.rotation.x=mix(-.2,0);
 veggies(s);rain(s);R.render(S,cam);
 const a0=px(s,s.X,Math.max(0,s.Y),fz+20);body.updateWorldMatrix(true,false);return{x:a0[0],y:a0[1],eyes:[-.19,.19].map(x=>{v.set(x,.1,.47).applyMatrix4(body.matrixWorld);return px(s,v.x,v.y,v.z)})}}
return{draw,canvas:cv}
}catch(e){console.error(e);const c=document.getElementById('gl');if(c)c.hidden=true;return null}})();
