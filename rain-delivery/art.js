// 像素圖全部用程式畫：每個點有顏色、立體方向、會不會發光，燈照過來才知道哪裡該亮。
'use strict';
const ART=(()=>{
const W=2048,H=1024,col=new Uint8Array(W*H*4),nrm=new Uint8Array(W*H*4),S={};
let sx=0,sy=0,sh=0,seed=7;
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const shade=(c,k)=>'#'+hex(c).map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0')).join('');
class P{
 constructor(w,h){this.w=w;this.h=h;const n=w*h;this.c=new Uint8Array(n*4);this.z=new Float32Array(n);this.nx=new Float32Array(n).fill(9);this.ny=new Float32Array(n);this.e=new Float32Array(n)}
 px(x,y,c,z,e=0){x|=0;y|=0;if(x<0||y<0||x>=this.w||y>=this.h)return;const i=y*this.w+x,k=hex(c);this.c.set(k,i*4);this.c[i*4+3]=255;if(z!==undefined){this.z[i]=z;this.nx[i]=9}this.e[i]=e}
 rect(x,y,w,h,c,z=0,e=0){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.px(i,j,c,z,e)}
 clear(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.c[(j*this.w+i)*4+3]=0}
 line(x0,y0,x1,y1,c,z=3){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)this.px(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),c,z)}
 // 一格一格的磚：每塊顏色差一點，縫低一點
 tiles(x,y,w,h,c,tw,th,z=0){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const r=Math.floor(j/th),q=Math.floor((i+(r%2)*tw/2)/tw),gap=j%th===0||(i+(r%2)*tw/2)%tw===0;const k=.92+((q*7+r*13)%5)*.035;this.px(x+i,y+j,shade(c,gap?.72:k),z-(gap?.6:0))}}
 text(s,x,y,size,c,e=1,z=2){const k=document.createElement('canvas');k.width=this.w;k.height=size*2;const g=k.getContext('2d',{willReadFrequently:true});g.font=size+'px FP';g.textBaseline='top';const w=Math.round(g.measureText(s).width);g.fillText(s,0,size/4|0);const d=g.getImageData(0,0,k.width,k.height).data;if(x===null)x=(this.w-w)>>1;for(let j=0;j<k.height;j++)for(let i=0;i<k.width;i++)if(d[(j*k.width+i)*4+3]>120)this.px(x+i,y+j-(size/4|0),c,z,e);return w}
 // 用橢圓球捏角色，立體方向是真的，所以燈籠一照就有圓滾滾的感覺
 blobs(L,edge='#2b1a24'){const id=new Int16Array(this.w*this.h).fill(-1),zz=new Float32Array(this.w*this.h).fill(-99);
  L.forEach((b,n)=>{const r=b.r||0,cs=Math.cos(r),sn=Math.sin(r),rz=b.rz||Math.min(b.rx,b.ry),m=Math.ceil(Math.max(b.rx,b.ry))+1;for(let y=Math.floor(b.y-m);y<=b.y+m;y++)for(let x=Math.floor(b.x-m);x<=b.x+m;x++){if(x<0||y<0||x>=this.w||y>=this.h)continue;if(b.top&&y>b.y+b.top)continue;const dx=x-b.x,dy=y-b.y,u=(dx*cs+dy*sn)/b.rx,v=(-dx*sn+dy*cs)/b.ry,k=1-u*u-v*v;if(k<=0)continue;const q=Math.sqrt(k),z=(b.z||0)+rz*q,i=y*this.w+x;if(z<zz[i])continue;zz[i]=z;id[i]=b.g??n;const nx=u*cs-v*sn,ny=u*sn+v*cs;
   this.px(x,y,shade(b.c,ny>.62?.74:ny>.3?.88:ny<-.55&&nx>-.3?1.1:1),z,b.e||0);this.nx[i]=nx*.95;this.ny[i]=ny*.95}});
  const out=[];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const i=y*this.w+x;let o=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=this.w||Y>=this.h)continue;const j=Y*this.w+X;if(id[j]>=0&&(id[i]<0||(id[j]!==id[i]&&zz[j]>zz[i]+1)))o=1}if(o&&(id[i]>=0||!this.c[i*4+3]))out.push(i)}
  for(const i of out)this.px(i%this.w,i/this.w|0,edge,zz[i]>-9?zz[i]:0);return this}
 save(name){const{w,h}=this;if(sx+w>W){sx=0;sy+=sh+1;sh=0}if(sy+h>H)throw Error('圖太多：'+name);const X=sx,Y=sy;sx+=w+1;sh=Math.max(sh,h);
  const Z=(x,y)=>this.z[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=((Y+y)*W+X+x)*4;let a=this.nx[i],b=this.ny[i];if(a===9){a=Math.max(-.9,Math.min(.9,(Z(x-1,y)-Z(x+1,y))*.28));b=Math.max(-.9,Math.min(.9,(Z(x,y-1)-Z(x,y+1))*.28))}
   col.set(this.c.subarray(i*4,i*4+4),o);nrm[o]=127+a*127;nrm[o+1]=127+b*127;nrm[o+2]=Math.min(1,this.e[i])*255;nrm[o+3]=255}
  return S[name]={x:X,y:Y,w,h}}
}
const K='#21161f';
function shop(n,o){const w=o.w,fl=o.floors,gf=80,sf=46,h=gf+fl*sf+22,p=new P(w,h),c=o.wall,top=22;
 p.tiles(0,top,w,h-top,c,8,4);
 // 屋頂：女兒牆、水塔或鐵皮加蓋
 p.rect(0,top-4,w,5,shade(c,1.15),3);p.rect(0,top+1,w,1,shade(c,.5),0);
 if(n%3===0){p.rect(w-40,3,20,15,'#9aa7ad',4);for(let i=0;i<20;i+=4)p.rect(w-40+i,3,1,15,'#6d7a82',3);p.rect(w-42,2,24,2,'#c0cbd0',5)}else if(n%3===1){for(let i=0;i<54;i++)p.rect(10+i,6,1,13,i%3?'#5b8a83':'#47706b',i%3?3:2);p.rect(8,4,58,3,'#7db0a7',5);p.rect(22,10,10,6,'#ffdf8f',1,rnd()<.6?.8:0)}else{p.line(20,0,20,18,'#8b8f9c');for(const y of[2,6,10])p.line(13,y,27,y,'#8b8f9c')}
 // 樓上
 for(let f=0;f<fl;f++){const y=top+6+f*sf,k=Math.floor((w-16)/34),g=Math.floor((w-k*26)/(k+1));p.rect(0,y+sf-5,w,2,shade(c,1.12),2);p.rect(0,y+sf-3,w,1,shade(c,.55),0);
  for(let i=0;i<k;i++){const x=g+i*(26+g),on=rnd()<.62,lc=['#ffd98a','#ffc46b','#cfe6ff','#ffe9b8'][ri(0,3)],e=on?.9:0;p.rect(x-2,y+2,30,32,shade(c,.62),2);p.rect(x,y+4,26,28,on?lc:'#2c3a4e',-2,e);
   if(on){if(rnd()<.5){const cc=['#d1705f','#6a8fb8','#7fa870'][ri(0,2)];for(let q=0;q<7;q++){p.rect(x+q,y+4,1,28-(q%2),shade(cc,q%2?.8:1),-1,.45);p.rect(x+19+q,y+4,1,28-(q%2),shade(cc,q%2?.8:1),-1,.45)}}else{p.rect(x+4,y+19,7,13,'#4a3b46',-1,.05);p.rect(x+5,y+14,5,5,'#4a3b46',-1,.05)}}
   p.rect(x+12,y+4,2,28,'#9fb0b5',1);p.rect(x,y+17,26,1,'#9fb0b5',1);p.rect(x-3,y+33,32,2,shade(c,1.25),4);
   const d=ri(0,4);if(d===0){p.rect(x+2,y+22,22,11,'#c9d0cf',6);p.rect(x+4,y+24,11,7,'#6f7b80',4);for(let q=0;q<11;q+=2)p.rect(x+4+q,y+24,1,7,'#99a5a8',5);p.rect(x+18,y+25,3,2,'#e2574c',6,.7)}
   else if(d===1){for(let q=0;q<27;q+=4)p.rect(x+q,y+18,1,15,'#59636e',4);p.rect(x-1,y+18,28,1,'#7a8692',5)}
   else if(d===2){for(let q=0;q<5;q++){p.rect(x+1+q*5,y+29,4,4,'#a5573c',5);p.blobsSoft(x+3+q*5,y+27,3)}}
   else if(d===3){p.line(x-2,y+20,x+27,y+20,'#8893a0',5);[['#e88a7c',5],['#f0e3c0',5],['#7fb0c9',6]].forEach(([cc,ww],q)=>p.rect(x+1+q*9,y+21,ww+1,8+q%2*2,cc,5))}}}
 // 一樓店面
 const gy=h-gf,ox=10,ow=w-20,oy=gy+30;p.rect(0,gy,w,gf,shade(c,.9),0);p.tiles(0,gy+28,ox,gf-28,shade(c,1.05),10,5,2);p.tiles(w-ox,gy+28,ox,gf-28,shade(c,1.05),10,5,2);
 p.rect(ox,oy,ow,h-oy,'#3b2a35',-5);const ic=o.inside;p.rect(ox+2,oy,ow-4,h-oy-3,ic,-5,.62);for(let i=0;i<ow-4;i+=12)p.rect(ox+2+i,oy,1,h-oy-3,shade(ic,.8),-5,.5);
 p.rect(ox+ow/2-14|0,oy+4,28,2,'#ffffff',-2,1);
 o.fill(p,ox+2,oy,ow-4,h-3);p.rect(0,h-3,w,3,shade(c,.7),3);
 // 招牌和雨棚
 p.rect(4,gy-3,w-8,31,shade(o.sign,.55),5);p.rect(6,gy-1,w-12,27,o.sign,6,.42);p.text(o.name,null,gy+1,24,o.ink,1,7);
 for(let i=0;i<w-6;i++){const a=(i/8|0)%2,cc=a?o.awn:'#efe6d2',L=11+((i%8===0||i%8===7)?0:2);for(let j=0;j<L;j++)p.px(3+i,gy+28+j,shade(cc,j>9?.8:1),9-j*.5,.06)}
 // 排水管
 p.rect(w-5,top,3,h-top-3,'#6f7f86',5);for(let y=top+20;y<h;y+=34)p.rect(w-6,y,5,2,'#99a8ad',6);
 p.save('shop'+n)}
P.prototype.blobsSoft=function(x,y,r){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r+1)this.px(x+i,y+j,(i+j)%2?'#5f9a4f':'#4b7f45',5+r-Math.abs(i))};
const shelf=(p,x,y,w,cols)=>{for(let i=0;i<w-4;i+=5){const c=cols[(i/5|0)%cols.length],hh=5+(i*7%4);p.rect(x+i,y-hh,4,hh,c,-2,.5);p.px(x+i+1,y-hh+1,'#ffffff',-2,.6)}p.rect(x-1,y,w,2,'#7a5238',0,.25)};
const counter=(p,x,b,w,c)=>{p.rect(x,b-17,w,17,c,2,.12);p.rect(x-1,b-19,w+2,3,shade(c,1.35),4,.2);for(let i=5;i<w;i+=10)p.rect(x+i,b-14,1,13,shade(c,.7),1,.1)};
const pot=(p,x,y)=>{p.rect(x,y-9,18,9,'#aab4b8',3,.3);p.rect(x-1,y-10,20,2,'#d8e0e2',4,.3);p.rect(x+5,y-13,8,3,'#f2c879',4,.4)};
const SHOPS=[
 {name:'慢慢熱湯',w:142,floors:3,wall:'#7f6a78',sign:'#c43c34',ink:'#ffe7a8',awn:'#d5584b',inside:'#e9a560',light:[1,.52,.3],fill(p,x,y,w,b){shelf(p,x+4,y+20,40,['#f3ead2','#e2574c','#f3ead2']);counter(p,x+8,b,w-44,'#9a5a3c');pot(p,x+16,b-19);pot(p,x+44,b-19)}},
 {name:'只剩香蕉',w:138,floors:2,wall:'#5f7d78',sign:'#e9b93a',ink:'#5b2a18',awn:'#4f9a63',inside:'#d8c37a',light:[1,.8,.3],fill(p,x,y,w,b){for(let r=0;r<3;r++)for(let i=0;i<9;i++){const X=x+6+i*11,Y=b-26+r*9;p.rect(X,Y,8,3,'#ffd84a',3+r,.5);p.rect(X+6,Y-3,3,4,'#ffd84a',3+r,.5);p.px(X+8,Y-4,'#6b4a1a',4);p.rect(X-2,Y+4,11,3,'#8a5a3a',2+r*2,.1)}}},
 {name:'明天豆漿',w:140,floors:4,wall:'#94836a',sign:'#2f7f9a',ink:'#fff6da',awn:'#3f8fb0',inside:'#cfe0d8',light:[.4,.85,1],fill(p,x,y,w,b){counter(p,x+4,b,w-8,'#c9ccc4');for(let i=0;i<5;i++){p.rect(x+12+i*18,b-31+(i%2),10,12,'#f8f3e6',4,.6);p.rect(x+12+i*18,b-33,10,3,'#e2574c',4,.5)}}},
 {name:'差不多五金',w:150,floors:2,wall:'#6d6f92',sign:'#3a8a5a',ink:'#fdf3c0',awn:'#d99a3c',inside:'#c9b690',light:[.45,1,.55],fill(p,x,y,w,b){shelf(p,x+3,y+18,w-6,['#e2574c','#7fb0c9','#e9b93a','#8a8f9c']);shelf(p,x+3,y+32,w-6,['#8a8f9c','#5f9a4f','#e88a7c']);for(let i=0;i<6;i++){p.rect(x+14+i*18,b-13,10,13,['#e2574c','#4f86c4','#e9b93a'][i%3],3,.3);p.rect(x+13+i*18,b-14,12,2,'#e8e8e8',4,.3)}}},
 {name:'慢半拍唱片',w:150,floors:3,wall:'#7a5f8a',sign:'#8a3fa0',ink:'#ffd1ef',awn:'#c65a94',inside:'#d79ac0',light:[1,.4,.9],fill(p,x,y,w,b){for(let i=0;i<5;i++){const X=x+15+i*23,Y=y+18;for(let a=-8;a<=8;a++)for(let q=-8;q<=8;q++){const d=Math.hypot(a,q);if(d<8.4)p.px(X+a,Y+q,d<2.6?['#e2574c','#e9b93a','#5fb0a0'][i%3]:(d|0)%2?'#2a2030':'#40324a',1,d<2.6?.7:.15)}}counter(p,x+6,b,w-12,'#6b4a7a');for(let i=0;i<18;i++)p.rect(x+10+i*6,b-27,5,9,['#f3ead2','#e88a7c','#7fb0c9','#e9b93a'][i*7%4],4,.45)}},
 {name:'不急藥局',w:140,floors:2,wall:'#788a6a',sign:'#e8f0e6',ink:'#2a8a4a',awn:'#58a868',inside:'#dfeee2',light:[.55,1,.7],fill(p,x,y,w,b){shelf(p,x+4,y+17,w-8,['#fff','#7fb0c9','#fff','#e88a7c'].map(c=>c.length<5?'#ffffff':c));shelf(p,x+4,y+30,w-8,['#8fd0a0','#ffffff']);counter(p,x+20,b,w-40,'#a9c9b4');p.rect(x+w/2-2|0,b-14,4,11,'#2a9a4a',5,.9);p.rect(x+w/2-6|0,b-11,12,4,'#2a9a4a',5,.9)}}
];
function bug(name,f,pose){// 慢慢蟲，面向右
 const p=new P(50,46),a=f/6*6.283,walk=pose==='walk',up=walk?Math.max(0,Math.sin(a))*3:0,dx=walk?Math.cos(a)*2:0,sq=pose==='hold'?4:0,Y='#f4e58c',hx=30,hy=19+sq-up*.3;
 p.line(hx-4,hy-9,hx-9,hy-15,'#5b4a24');p.line(hx+6,hy-9,hx+9,hy-16,'#5b4a24');
 p.blobs([{x:8-dx,y:36,rx:7,ry:6,c:Y,g:1,z:0},{x:15-dx*.5,y:33-up,rx:9,ry:9.5-sq*.4,c:Y,g:1,z:1},{x:25,y:33-up*.4,rx:10.5,ry:9.5,c:Y,g:1,z:3},
  {x:10-dx,y:41,rx:3.2,ry:2.4,c:'#e0c866',z:5,g:5},{x:20+dx,y:41,rx:3.4,ry:2.6,c:'#e0c866',z:7,g:6},{x:31-dx,y:41,rx:3.4,ry:2.6,c:'#e0c866',z:8,g:7},
  {x:hx,y:hy,rx:12.5,ry:11,c:Y,g:2,z:6},{x:hx-9,y:hy-16,rx:2.7,ry:2.7,c:'#ffef9a',z:4,g:8},{x:hx+9,y:hy-17,rx:2.7,ry:2.7,c:'#ffef9a',z:4,g:9}]);
 if(pose!=='hold')p.blobs([{x:hx,y:hy-12,rx:7,ry:3.2,r:-.25,c:'#7fc04a',z:16}]);
 // 外送箱
 const bx=3-(dx|0),by=14-(up|0)+(sq/2|0);p.rect(bx,by,18,17,K,6);p.rect(bx+1,by+1,16,15,'#e2574c',9);p.rect(bx+1,by+1,16,2,'#ff8a72',11);p.text('湯',bx+3,by+3,12,'#fff3d6',.25,10);p.line(bx+17,by+5,bx+23,by+17,'#5f8a62',14);
 const ex=hx+5,ey=hy+(pose==='hold'?1:0);
 if(pose==='hurt'){for(const x of[ex-6,ex+4]){p.line(x-1,ey-2,x+1,ey,K);p.line(x-1,ey+2,x+1,ey,K)}p.rect(ex-1,ey+4,4,2,K)}
 else if(pose==='happy'){for(const x of[ex-6,ex+4]){p.px(x-1,ey,K);p.px(x,ey-1,K);p.px(x+1,ey,K)}p.rect(ex-2,ey+2,4,1,K);p.rect(ex-2,ey+3,4,3,'#d8604f')}
 else if(pose==='hold'){p.rect(ex-7,ey-1,3,1,K);p.rect(ex+3,ey-1,3,1,K);p.rect(ex-1,ey+3,2,1,K)}
 else if(f===4){p.rect(ex-7,ey,3,1,K);p.rect(ex+3,ey,3,1,K);p.rect(ex-1,ey+3,2,2,'#c4574a')}
 else{p.rect(ex-6,ey-2,2,3,K);p.rect(ex+4,ey-2,2,3,K);p.rect(ex-1,ey+3,2,2,'#c4574a')}
 p.rect(ex-10,ey+2,3,2,'#f2a08a');p.rect(ex+5,ey+2,2,2,'#f2a08a');
 p.save(name)}
function leaf(name,k){const w=64,p=new P(w,30),rx=10+20*k,ry=4+13*k;p.line(32,18,32,29,'#4f7a34',2);p.blobs([{x:32,y:20,rx,ry,c:'#7cc24a',top:-1+2*k,z:2}]);for(let i=0;i<rx-3;i+=1){const y=20-Math.sqrt(1-(i/rx)**2)*ry;if(i%6===0&&i)for(let j=y+3;j<19;j++){p.px(32+i,j,'#5a9a38');p.px(32-i,j,'#5a9a38')}}for(let j=20-ry+2;j<20;j++)p.px(32,j,'#b5e07a');p.save(name)}
function duck(name,f){const p=new P(40,36),b=f?1:0,Y='#ffe06a';p.line(15,28,11+f*8,34,'#e8863a');p.line(20,28,24-f*8,34,'#e8863a');p.rect(9+f*8,34,5,1,'#e8863a');p.rect(23-f*8,34,5,1,'#e8863a');
 p.blobs([{x:15,y:22-b,rx:12,ry:8,c:Y,g:1},{x:4,y:18-b,rx:4,ry:3,r:.6,c:Y,g:1},{x:13,y:22-b,rx:6,ry:4,r:f?.5:-.2,c:'#f2c446',z:10},{x:26,y:12-b,rx:7.5,ry:7,c:Y,z:5,g:3},{x:34,y:14-b,rx:4.5,ry:2.2,c:'#f08a3c',z:6},{x:25,y:8-b,rx:8,ry:5.5,c:'#d8443c',z:8,top:1}]);
 p.rect(28,10-b,2,3,K);p.line(26,8-b,30,10-b,K);p.rect(31,4-b,4,4,'#fff6c8',12,1);p.save(name)}
function kid(name,f){const p=new P(18,17);p.px(6+f*2,15,'#e8863a');p.px(6+f*2,16,'#e8863a');p.px(10-f*2,15,'#e8863a');p.px(10-f*2,16,'#e8863a');p.blobs([{x:7,y:11-f,rx:5,ry:4,c:'#ffe98a',g:1},{x:11,y:6-f,rx:4,ry:3.8,c:'#ffe98a',g:1,z:2},{x:15,y:7-f,rx:2,ry:1.3,c:'#f08a3c',z:4}]);p.rect(12,5-f,1,2,K);p.save(name)}
function fish(name,pose){const p=new P(44,42),k=pose==='puff'?1:0,R='#f0603f',W='#fff1dc';// 面向左
 p.blobs([{x:25,y:36,rx:12,ry:16,c:R,g:1},{x:24,y:20,rx:12+k*3,ry:13+k*2,c:R,g:1,z:2},{x:18-k*2,y:24,rx:9+k*5,ry:8+k*3,c:W,z:7,g:3},{x:27,y:5,rx:3.5,ry:5,r:.5,c:'#ff8a5c',z:1},{x:37+k,y:28,rx:5,ry:3,r:-.6,c:'#ff8a5c',z:12},{x:pose==='spit'?6:9-k*3,y:25,rx:3,ry:pose==='spit'?4:2.6,c:'#f29a86',z:18}]);
 if(pose==='spit')p.rect(4,24,3,3,K);
 const e=(x,y)=>{p.rect(x,y,6,6,'#ffffff');p.rect(x+(k?2:0),y+2,3,4,K);p.rect(x,y,6,pose==='up'?3:k?0:1,shade(R,.8));p.rect(x-1,y-1,8,1,K)};e(11,13);e(22,13);if(pose==='up'){p.line(10,10,16,12,K);p.line(22,12,28,9,K)}
 p.rect(20,22,3,2,'#f2a08a');p.save(name)}
function lantern(){const p=new P(15,20);p.rect(6,0,3,2,'#e2b24c',3);p.blobs([{x:7,y:9,rx:6.5,ry:6.5,c:'#ff6a3a',e:.9}]);for(const x of[4,7,10])for(let y=4;y<15;y++)p.px(x,y,'#ffc25a',undefined,1);p.rect(4,2,7,2,'#e2b24c',5);p.rect(4,15,7,2,'#e2b24c',5);p.rect(7,17,1,3,'#ffcf6a',3,.5);p.save('lantern')}
function giant(name,happy){const p=new P(190,176),G='#7fa84e';
 p.blobs([{x:95,y:150,rx:86,ry:66,c:G,z:0,g:1},{x:95,y:72,rx:55,ry:50,c:G,z:22,g:1},{x:28,y:150,rx:20,ry:36,r:.3,c:'#8ab558',z:60},{x:150,y:160,rx:36,ry:15,c:'#8ab558',z:62,g:9},{x:120,y:163,rx:9,ry:7,c:'#8ab558',z:78},{x:124,y:153,rx:9,ry:7,c:'#8ab558',z:78},
  ...Array.from({length:13},(_,i)=>({x:48+i*8,y:29-Math.sin(i/12*3.14)*17,rx:8,ry:7,c:i%2?'#4f7f3a':'#5f9444',z:60})),...Array.from({length:17},(_,i)=>({x:22+i*9,y:118+Math.sin(i/16*3.14)*13,rx:6,ry:5.5,c:i%2?'#4f7f3a':'#5f9444',z:76}))]);
 for(const x of[72,112]){if(happy){p.line(x-7,70,x,63,K);p.line(x,63,x+7,70,K);p.line(x-7,71,x,64,K);p.line(x,64,x+7,71,K)}else{p.rect(x-7,68,14,2,K);p.rect(x-5,70,10,2,'#5c7a3a')}for(let i=0;i<10;i++)p.rect(x+(x<90?-14:4)+(i%2),80+(i>>1),9,1,'#e99a80')}
 if(happy){p.rect(83,82,19,2,K);p.rect(84,84,17,7,'#8a3a34');p.rect(88,88,9,3,'#e88a7c')}else p.rect(87,84,10,2,K);
 p.save(name)}
function props(){let p;
 p=new P(26,46);p.rect(0,0,26,46,K,3);p.rect(1,1,24,43,'#3f78b8',6);p.rect(3,4,15,26,'#dff4ff',4,.9);for(let r=0;r<3;r++)for(let i=0;i<4;i++)p.rect(4+i*3.5|0,6+r*8,2,5,['#e2574c','#58a868','#e9b93a','#8a3fa0'][(i+r)%4],5,.7);p.rect(20,6,3,8,'#ffdf8f',6,.9);p.rect(4,34,14,6,'#20364f',2);p.save('vend');
 p=new P(46,32);p.blobs([{x:8,y:25,rx:6,ry:6,c:'#3a3640'},{x:37,y:25,rx:6,ry:6,c:'#3a3640'},{x:15,y:17,rx:11,ry:5,c:'#4fa0a0',z:4},{x:36,y:15,rx:5,ry:9,r:-.25,c:'#4fa0a0',z:4},{x:24,y:24,rx:12,ry:3,c:'#3f8080',z:3},{x:14,y:12,rx:10,ry:3,c:'#3b2a35',z:8}]);p.line(36,8,32,3,K);p.rect(29,2,5,2,K,4);p.rect(40,8,3,4,'#fff1c0',8);p.rect(3,15,2,3,'#e2574c',8,.5);p.save('scoot');
 p=new P(20,26);p.rect(4,16,12,10,'#a5573c',4);p.rect(3,15,14,2,'#c46f4c',6);p.blobs([{x:10,y:9,rx:8,ry:7,c:'#4f8f4a'},{x:5,y:12,rx:5,ry:4,c:'#5fa455',z:3},{x:15,y:6,rx:4,ry:5,c:'#5fa455',z:3}]);p.save('plant');
 p=new P(28,18);p.blobs([{x:13,y:12,rx:11,ry:6,c:'#e9a050',g:1},{x:22,y:9,rx:6,ry:5,c:'#e9a050',g:1,z:4},{x:3,y:15,rx:5,ry:2,c:'#c97f38',z:5}]);p.line(18,5,18,3,'#e9a050');p.line(26,5,26,3,'#e9a050');p.rect(19,9,2,1,K);p.rect(23,9,2,1,K);p.rect(8,7,2,4,'#b86a2c');p.rect(12,6,2,4,'#b86a2c');p.save('cat');
 p=new P(70,330);p.rect(32,0,6,330,'#77727c',6);p.rect(33,0,1,330,'#99939f',7);p.rect(37,0,1,330,'#4a4652',4);for(const y of[12,26])p.rect(6,y,58,3,'#6a5a50',7);for(const x of[8,22,46,60])for(const y of[8,22])p.rect(x,y,3,4,'#d8dfe0',8);p.rect(20,44,11,20,'#8f999c',9);p.rect(21,46,9,2,'#b8c2c4',10);for(let i=0;i<5;i++)p.rect(32,300+i*5,6,3,i%2?'#e9b93a':'#2c2830',7);p.save('pole');
 p=new P(1,1);p.px(0,0,'#ffffff');p.save('dot');
 p=new P(3,3);p.rect(1,0,1,3,'#ffffff');p.rect(0,1,3,1,'#ffffff');p.save('drop');
 // 遠方的樓
 p=new P(480,190);for(const[c,n,lo,hi]of[['#1b2444',17,90,188],['#131a35',22,40,130]])for(let i=0;i<n;i++){const w=ri(20,40),h=ri(lo,hi),x=Math.round(i*480/n);for(let a=0;a<w;a++)for(let b=190-h;b<190;b++)p.px((x+a)%480,b,c);for(let a=3;a<w-3;a+=4)for(let b=190-h+4;b<186;b+=6)if(rnd()<.2)p.rect((x+a)%480,b,2,2,['#c99a58','#7f8fb8','#d8b878'][ri(0,2)],0,1)}p.save('far')}
function build(){SHOPS.forEach((o,i)=>shop(i,o));giant('giant0',0);giant('giant1',1);props();for(let i=0;i<6;i++)bug('walk'+i,i,'walk');bug('hold',0,'hold');bug('hurt',0,'hurt');bug('happy',0,'happy');bug('idle',0,'idle');leaf('leaf0',.1);leaf('leaf1',.55);leaf('leaf2',1);duck('duck0',0);duck('duck1',1);kid('kid0',0);kid('kid1',1);fish('up','up');fish('puff','puff');fish('spit','spit');lantern();return{W,H,col,nrm}}
return{build,S,SHOPS}})();
