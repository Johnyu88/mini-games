'use strict';
{
const $=i=>document.getElementById(i),S=ART.S,pick=a=>a[Math.floor(Math.random()*a.length)],cl=(v,a,b)=>v<a?a:v>b?b:v;
const GAP=46,X0=20;let sx=X0;const shops=ART.SHOPS.map((o,i)=>{const x=sx;sx+=o.w+GAP;return{...o,i,x,mid:x+o.w/2,on:0,t:-9}});
const GX=sx+30,END=GX+20;// 山伯坐在街尾
let V,g,cam=0,t=0,ts=1,down=false,last=0,order=1,parts=[],bubs=[],phoneT=0,ready=false;const auto=location.hash==='#auto';
// 一單的路：鴨子、噴水魚、屋簷水
function plan(n){const m=i=>shops[i].mid,gap=i=>shops[i].x-GAP/2,L=[['duck',100],['fish',gap(2)+6],['duck',m(2)+10],['drip',m(3)+20],['duck',gap(4)-10],['fish',gap(5)+4],['drip',m(5)-30],['duck',m(5)+40]];
 if(n>1)L.push(['drip',m(1)+10],['duck',m(3)-50]);if(n>2)L.push(['fish',gap(4)+2],['duck',m(4)+20]);return L.map(([k,x])=>({k,x,s:0,t:0}))}
function reset(){g={mode:'menu',x:78,v:0,fire:100,um:0,umT:0,hold:0,walk:0,hurt:0,hz:plan(order),hits:0,outs:0,blocks:0,time:0,save:0,tut:{},dead:0,end:0};shops.forEach((s,i)=>{s.on=i?0:1;s.t=-9});parts=[];bubs.forEach(b=>b.el.remove());bubs=[];AU.layers(1)}
function bub(x,y,s,d=2,pop,who){const el=document.createElement('div');el.className='bub'+(pop?' pop':'');el.textContent=s;document.body.append(el);if(who)for(const b of bubs)if(b.who===who)b.d=0;bubs.push({x,y,d,el,pop,who,w:el.offsetWidth,h:el.offsetHeight})}
function phone(s){$('phone').textContent=s;$('phone').hidden=false;phoneT=3.4;AU.talk(1)}
function big(s){$('big').hidden=!s;if(s){$('big').textContent=s;$('phone').hidden=true}}
function drops(x,y,n,vx,vy,sp){for(let i=0;i<n;i++)if(parts.length<220)parts.push({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*6,vx:vx+(Math.random()-.5)*sp,vy:vy+(Math.random()-.5)*sp,l:.9,c:Math.random()<.4?[.85,.95,1]:[.45,.68,.95],s:Math.random()<.35?S.drop:S.dot})}
const sparks=(x,y,n)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*70,vy:-20-Math.random()*60,l:.8,c:[1,.75,.3],s:S.dot,hot:1})};
// 水來了：撐著就擋住，剛好撐開還會加火
function splash(from){if(g.hurt>0||g.mode!=='play')return 0;const gy=V.ground;
 if(g.um>.55){const good=g.umT<.55;g.blocks++;drops(g.x+6,gy-50,26,from*-70,-70,150);AU.block(good);if(good){g.fire=Math.min(100,g.fire+12);bub(g.x+44,66,'漂亮！',.9,1);sparks(g.x+24,gy-26,10)}else bub(g.x+44,66,'擋！',.7,1);return 1}
 g.hits++;g.fire-=46;g.hurt=1.2;g.v=0;g.x=Math.max(78,g.x-8);drops(g.x+4,gy-20,30,from*-50,-80,140);AU.hit();bub(g.x,58,pick(LINES.wet),1.3,0,'me');if(g.fire<=0)die();return-1}
function die(){g.mode='dead';g.fire=0;g.dead=2.3;g.outs++;AU.out();phone(pick(LINES.out))}
// 第一次遇到每種水，時間會變慢，提醒放手
let slow='';const tut=(k,s,near)=>{if(order===1&&near&&g.um<.55&&g.hurt<=0)slow=s};
function update(dt){const gy=V.ground,play=g.mode==='play';if(play){g.time+=dt;
  const h=down&&g.hurt<=0;g.hurt-=dt;if(h){g.hold+=dt;if(g.um>.05)g.um=Math.max(0,g.um-dt*9);else{g.v+=((26+Math.min(1,g.hold/1.6)*17)-g.v)*Math.min(1,dt*7);const w=g.walk;g.walk+=g.v*dt*.21;if((w/3|0)!==(g.walk/3|0))AU.step()}g.umT=0}
  else{g.hold=0;g.v*=Math.exp(-dt*14);if(g.um===0&&g.hurt<=0)AU.open();if(g.hurt<=0)g.um=Math.min(1,g.um+dt*7.5);g.umT+=dt}
  g.x+=g.v*dt;AU.rain(1,g.um>.5);g.fire-=dt*(g.x<110?0:2.3);if(g.fire<=0)die();
  if(!g.tut.go){big('按住畫面，慢慢走');if(g.x>100){g.tut.go=1;big('')}}
  for(const s of shops)if(!s.on&&g.x>s.mid-14){s.on=1;s.t=t;g.save=s.i;g.fire=100;const n=shops.filter(a=>a.on).length;AU.light();AU.layers(n);sparks(g.x+24,gy-26,16);bub(s.mid,132,LINES.shop[s.i],2.8,0,'shop');setTimeout(()=>g.mode==='play'&&phone('山伯：'+LINES.phone[s.i]),1500)}
  if(g.x>END-62)finish()}
 if(g.mode==='dead'){g.hurt-=dt;g.dead-=dt;g.v=0;if(g.dead<=0){const s=shops[g.save];g.x=Math.max(78,s.mid-10);g.fire=100;g.mode='play';g.hurt=0;g.um=1;g.hz.forEach(h=>{if(h.x>g.x-20||h.k!=='duck'&&h.x>g.x-10){h.s=0;h.t=0}});bub(g.x,60,'再來。',1.2,0,'me')}}
 slow='';for(const h of g.hz)hazard(h,dt,gy,play);if(slow){ts=.1;big(slow);g.slow=1}else if(g.slow){ts=1;big('');g.slow=0}
 for(const p of parts){p.l-=dt;p.vy+=(p.hot?-10:330)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.hot&&p.y>gy-1){if(p.vy>60){p.vy*=-.25;p.y=gy-2;p.vx*=.5}else p.l=0}}parts=parts.filter(p=>p.l>0);
 if(g.mode==='end'){g.end+=dt;if(g.end>1&&!g.a1){g.a1=1;AU.gulp()}if(g.end>2.3&&!g.a2){g.a2=1;AU.win();for(let i=0;i<50;i++)parts.push({x:GX+80+(Math.random()-.5)*180,y:gy-150-Math.random()*60,vx:(Math.random()-.5)*50,vy:-10-Math.random()*40,l:2.5,c:pick([[1,.6,.3],[1,.9,.4],[.5,1,.6],[1,.5,.8]]),s:S.drop,hot:1});bub(GX+80,150,'啊……哈。',2.5)}if(g.end>3.4&&!g.a3){g.a3=1;card()}}}
function hazard(h,dt,gy,play){h.t+=dt;const d=h.x-g.x;
 if(h.k==='duck'){if(h.s===0&&play&&g.x>h.x){h.s=1;h.t=0;h.n=order>1&&Math.random()<.4?2:1;AU.honk()}
  else if(h.s===1){if(h.t>1.05){h.s=2;h.px=cam-50;h.hit=0;h.say=0;h.t=0;AU.honk(3)}}
  else if(h.s===2){h.px+=(230+order*12)*dt;if(play&&!g.tut.duck)tut('duck','放手！撐葉子！',g.x-h.px<75&&!h.hit);if(!h.hit&&h.px>g.x-14){h.hit=1;g.tut.duck=1;AU.swoosh();drops(g.x-10,gy-4,24,60,-130,120);if(play)splash(-1)}if(!h.say&&h.px>g.x+46){h.say=1;bub(h.px,48,pick(LINES.duck),1.7,0,'duck');h.b=bubs[bubs.length-1];AU.talk()}if(h.b)h.b.x=Math.min(h.px,cam+V.W-20);if(Math.random()<dt*40)drops(h.px,gy-2,2,-50,-60,60);if(h.px>cam+V.W+150)h.s=3}}
 else if(h.k==='fish'){const near=d<96&&d>-6;if(h.s===0){if(near&&play&&h.t>.5){h.s=1;h.t=0;AU.bub()}}
  else if(h.s===1){if(Math.random()<dt*22)drops(h.x,gy-2,1,0,-50,30);if(h.t>.5){h.s=2;h.t=0;AU.puff()}}
  else if(h.s===2){if(play&&near&&!g.tut.fish)tut('fish','魚要噴水了，放手！',h.t>.75);if(h.t>.95){h.s=3;h.t=0;h.r=0;g.tut.fish=1;AU.spit()}}
  else if(h.s===3){if(h.t<.4)for(let i=0;i<2;i++)parts.push({x:h.x-20,y:gy-20,vx:-190-Math.random()*50,vy:-45-Math.random()*25,l:.8,c:[.6,.85,1],s:S.drop});if(!h.r&&h.t>.26){h.r=near&&play?splash(1)||9:9}if(h.t>.55){h.s=4;h.t=0;bub(h.x+4,54,pick(h.r===1?LINES.blocked:h.r===-1?LINES.hit:LINES.fish),1.9,0,'fish');AU.talk()}}
  else if(h.s===4&&h.t>2){h.s=0;h.t=0}}
 else{const near=d<86&&d>-16;if(h.s===0){if(near&&play&&h.t>1.5){h.s=1;h.t=0;AU.creak();if(order===1&&!g.tut.dripSay){g.tut.dripSay=1;bub(h.x,98,'咕嚕咕嚕……',1.3)}}}
  else if(h.s===1){if(Math.random()<dt*16)drops(h.x,gy-46,1,0,0,10);if(play&&!g.tut.drip)tut('drip','屋簷的水！放手！',h.t>1&&Math.abs(d)<20);if(h.t>1.25){h.s=2;h.t=0;h.r=0;g.tut.drip=1;AU.pour()}}
  else if(h.s===2){if(Math.random()<dt*60)drops(h.x,gy-3,3,0,-90,120);if(!h.r&&h.t>.1&&h.t<.6&&Math.abs(d)<19&&play){h.r=1;splash(0)}if(h.t>.7){h.s=0;h.t=0}}}}
function finish(){g.mode='end';g.v=0;g.um=0;big('');phone('山伯：到了！！！');AU.rain(.25,0)}
function card(){const m=g.time/60|0,s=Math.round(g.time%60),n=cl(5-g.outs-Math.ceil(g.hits/2)-(g.time>110?1:0),1,5);$('st').textContent='★'.repeat(n)+'☆'.repeat(5-n);$('rv').textContent='山伯：「'+LINES.stars[n]+'」';
 let best=0;try{best=+localStorage.getItem('rain-best')||0;if(!best||g.time<best)localStorage.setItem('rain-best',g.time)}catch(e){}
 $('sm').textContent=`第 ${order} 單，${m} 分 ${s} 秒。擋下 ${g.blocks} 次，被潑 ${g.hits} 次。`+(best&&g.time<best?'新紀錄！':'');$('end').hidden=false;$('hud').hidden=true}
function draw(){const{W,H,ground:gy}=V,c=Math.round(cam),spr=GFX.spr,Lt=[];const fl=.93+.07*Math.sin(t*11)+.04*Math.sin(t*27);
 // 提燈和車燈先放，才會有影子
 const dead=g.mode==='dead',fire=dead?0:.35+.65*g.fire/100,bob=Math.sin(g.walk*2.1)*1,hx=Math.round(g.x-25),lx=g.x-c+27,ly=gy-26+(g.um>.5?4:0);
 if(fire)Lt.push({x:lx,y:ly,z:20,r:60+85*fire,c:[1.5,.86,.42],i:fl*(.5+.7*fire)});
 for(const h of g.hz)if(h.k==='duck'&&(h.s===1||h.s===2)){const px=h.s===1?-60+h.t*30:h.px-c+33;Lt.push({x:px,y:gy-28,z:16,r:210,c:[1.5,1.35,.95],i:h.s===1?Math.min(1,h.t*1.3):1.25,dir:1})}
 for(const o of[0,480])spr(S.far,-(Math.round(cam*.25)%480)+o,gy-S.far.h-Math.min(70,(H-234)*.3),{lit:.2});if(W>480)spr(S.far,960-Math.round(cam*.25)%480,gy-S.far.h-Math.min(70,(H-234)*.3),{lit:.2});
 for(const s of shops){const q=S['shop'+s.i],a=t-s.t,pw=s.on?(a<.8?(Math.sin(a*60)>0?.9:.12):1+(a<1.3?(1.3-a)*.8:0)):.1;spr(q,s.x-c,gy-q.h-1,{lit:.5,pow:pw});
  if(s.on){Lt.push({x:s.mid-c,y:gy-94,z:26,r:118,c:s.light,i:.95*pw});Lt.push({x:s.mid-c,y:gy-30,z:30,r:96,c:[1.1,.74,.42],i:.8*pw})}}
 for(let i=0;i<shops.length;i++){const s=shops[i],e=s.x+s.w;spr(S.pole,e-12-c,gy-S.pole.h,{lit:.6});if(i%2===1){spr(S.vend,e+18-c,gy-46,{});Lt.push({x:e+28-c,y:gy-28,z:22,r:70,c:[.55,.85,1.15],i:.85})}else if(i<5)spr(S.plant,e+24-c,gy-26);if(i===2||i===4)spr(S.scoot,s.x+4-c,gy-31);if(i===1)spr(S.cat,s.x+s.w-34-c,gy-17)}
 const hap=g.mode==='end'&&g.end>1;spr(hap?S.giant1:S.giant0,GX-c,gy-S.giant0.h-(hap?Math.round(Math.abs(Math.sin(g.end*5))*2):0),{lit:.5});if(hap){Lt.push({x:GX+90-c,y:gy-130,z:50,r:190,c:[1,.9,.6],i:1.1})}else Lt.push({x:GX+95-c,y:gy-150,z:60,r:120,c:[.5,.7,.6],i:.5});
 // 屋簷水
 for(const h of g.hz)if(h.k==='drip'){const k=h.s===1?Math.min(1,h.t):h.s===2?1-h.t/.7:.12,r=2+Math.round(k*9);for(let j=0;j<r;j++){const w=Math.round(Math.sqrt(1-(j/r)**2)*(8+k*5));spr(S.dot,h.x-w-c,gy-47+j,{w:w*2,h:1,sw:1,sh:1,tint:j<2?[.8,.93,1]:[.35,.58,.85],lit:.6,pow:1.25})}if(h.s===2){const y0=gy-40+Math.max(0,h.t-.45)*160,y1=Math.min(gy,gy-40+h.t*500);if(y1>y0)for(let i=-7;i<8;i+=2)spr(S.dot,h.x+i-c,y0+(i*i%5),{w:2,h:y1-y0-(i*i%5),sw:1,sh:1,tint:(i+Math.floor(t*30))%3?[.5,.75,.98]:[.85,.96,1],lit:.6,pow:1.35})}}
 // 慢慢蟲
 const hold=g.um>.3&&g.mode!=='end',wf=Math.floor(g.walk*1.0)%6,im=dead?'hold':g.hurt>0?'hurt':g.mode==='end'?'happy':hold?'hold':g.v>3?'walk'+wf:'idle';if(!(g.mode==='end'&&g.end>99))spr(S[im],hx-c,gy-44,{flash:g.hurt>1.05?.7:0});
 for(let i=0;i<13;i++)spr(S.dot,g.x-c+14+i,ly+2-i*.9,{tint:[.45,.3,.2],lit:.6});spr(S.lantern,lx-7+Math.round(Math.sin(t*2.2+g.walk)*1),ly-8+bob,{lit:.6,pow:fire?fl*(.4+.7*fire):0});
 if(hold)spr(S['leaf'+(g.um>.9?2:g.um>.6?1:0)],g.x-27-c,gy-62);
 const ax=g.hz.find(h=>h.k==='fish'&&h.x>g.x-60&&h.x<g.x+W);for(const h of g.hz)if(h.k==='fish'&&h.s>1){const r=h.s===2?Math.min(1,h.t*3):h.s===4?Math.min(1,Math.max(0,(2-h.t)*4)):1,q=S[h.s===2?'puff':h.s===3?'spit':'up'],hh=Math.round(36*r);if(hh>1)spr(q,h.x-22-c,gy-hh+Math.round(Math.sin(t*5)*.6),{h:hh,sh:hh});Lt.push({x:h.x-c,y:gy-6,z:20,r:70,c:[.3,.75,1],i:.45*r})}
 for(const h of g.hz)if(h.k==='duck'&&h.s===2){const f=Math.floor(t*14)%2;for(let i=3;i>=0;i--){const kx=h.px-34-i*19;spr(S['kid'+((f+i)%2)],kx-c,gy-17-((f+i)%2))}spr(S['duck'+f],h.px-20-c,gy-36)}
 for(const p of parts)spr(p.s,p.x-c,p.y,{tint:p.c,lit:.6,pow:p.hot?1.9:1.35,a:p.l<.25?.5:1});
 const pud=g.hz.filter(h=>h.k==='fish'&&h.x>c-60&&h.x<c+W+60).map(h=>({x:h.x,r:36}));
 GFX.frame({lights:Lt,t,cam:c,rain:g.mode==='end'?Math.max(.15,1-g.end*.4):1,pud});
 const px=V.px;bubs=bubs.filter(b=>{if(b.d<=0){b.el.remove();return false}const w=innerWidth,x=cl((b.x-c)*px-b.w/2,8,w-b.w-8),y=Math.max(54,(gy-b.y)*px-b.h-(b.pop?(1-b.d)*30:0));b.el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;return true});
 $('bar').firstChild.style.width=cl(g.fire,0,100)+'%';$('bar').className=g.fire<35?'low':'';$('cnt').textContent=`亮了 ${shops.filter(s=>s.on).length}/${shops.length} 家`}
function robot(){let stop=false;for(const h of g.hz){const d=h.x-g.x;if(h.k==='duck'&&(h.s===1&&h.t>.75||h.s===2&&!h.hit))stop=true;if(h.k==='fish'&&d>-6&&d<96&&h.s>0&&h.s<4)stop=true;if(h.k==='drip'&&d>-20&&d<50&&h.s>0)stop=true}down=!stop}
function tick(n){const r=Math.min(.05,(n-last)/1000||.016);last=n;step(r);requestAnimationFrame(tick)}
function step(r,skip){if(auto&&g.mode==='play')robot();ts=Math.min(1,ts);const dt=r*ts;t+=dt;if(phoneT>0&&(phoneT-=r)<=0)$('phone').hidden=true;bubs.forEach(b=>b.d-=r);update(dt);const want=g.mode==='menu'?X0-4:g.mode==='end'?GX+92-V.W*.56:g.x-V.W*(V.W>V.H?.34:.36);cam+=(Math.max(0,want)-cam)*Math.min(1,r*4);if(!skip)draw()}
function fit(){V=GFX.size(innerWidth,innerHeight,Math.min(3,devicePixelRatio||1))}
function start(){AU.boot();$('menu').hidden=$('end').hidden=true;$('hud').hidden=false;reset();g.mode='play';g.um=1;g.umT=9;AU.rain(1,0);phone('山伯：我要熱湯。外送。快。')}
const dn=e=>{if(e.target.closest('button,a,#menu,#end'))return;e.preventDefault();AU.boot();down=true},up=()=>{down=false};
addEventListener('pointerdown',dn,{passive:false});for(const k of['pointerup','pointercancel','blur'])addEventListener(k,up);addEventListener('touchstart',e=>{if(!e.target.closest('button,a'))e.preventDefault()},{passive:false});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowRight'){if(g&&g.mode==='play'){e.preventDefault();down=true}}});addEventListener('keyup',up);
document.addEventListener('visibilitychange',()=>{down=false;if(document.hidden)AU.stop();else if(g&&g.mode!=='menu')AU.boot()});addEventListener('resize',()=>V&&fit());
$('go').onclick=start;$('again').onclick=()=>{order++;start()};$('home').hidden=!/github\.io$/.test(location.hostname);
document.fonts.load('24px FP','慢').catch(()=>{}).then(()=>{if(!GFX.init($('c'),ART.build())){$('menu').querySelector('p').textContent='這支手機的瀏覽器太舊，畫不出光影。請更新系統再試。';$('go').hidden=true;return}reset();fit();requestAnimationFrame(tick);window.__g={get g(){return g},get V(){return V},step,shops,hold:v=>down=v}});
}
