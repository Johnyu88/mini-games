'use strict';
{
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),INK='#52301f',CREAM='#fff3d6';
const img=new Image();img.src=window.SPRURL||'sprites.webp';
const PERF=.06,GOOD=.125,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,R=Math.random;
const store={get(k,d){try{return JSON.parse(localStorage.getItem((window.GAMEID||'bobo-chop-')+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem((window.GAMEID||'bobo-chop-')+k,JSON.stringify(v))}catch(e){}}};
let best=store.get('best',{}),seen=new Set(store.get('seen',[])),cal=store.get('cal',0),auto=0;
const AUTO=location.hash==='#auto',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- 版面
let W,H,D,u,cx,by,bg;
let turned=false,LAND=false;const S3=()=>window.SCENE;
function size(){D=Math.min(devicePixelRatio||1,2.5);W=turned?innerHeight:innerWidth;H=turned?innerWidth:innerHeight;LAND=W>H;document.body.classList.toggle('land',LAND&&H<=520);cv.width=W*D;cv.height=H*D;u=S3()?(LAND?clamp(Math.min(H/520,W/640),.45,1.25):clamp(Math.min(W/390,H/690),.5,1.35)*.84):clamp(Math.min(W/390,H/690),.5,1.35);cx=W/2;by=H*(H<520?.63:.6);paintBg()}
function line(c,w=5){c.lineWidth=w;c.strokeStyle=INK;c.lineJoin=c.lineCap='round'}
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function paintBg(){bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');c.scale(D,D);
 c.fillStyle='#1d5158';c.fillRect(0,0,W,H);
 // 遠處攤位的光
 c.fillStyle='#24636a';for(let x=-20,i=0;x<W+60;i++){const w=(54+i*37%40)*u,h=(120+i*53%90)*u;c.fillRect(x,by-h,w,h+80);x+=w+14*u}
 c.fillStyle='#f6c65b';for(let x=6,i=0;x<W;x+=27*u,i++)if(i*7%5<3){rr(c,x,by-(40+i*29%110)*u,11*u,14*u,3);c.fill()}
 // 桌子
 const ty=by+14*u;c.fillStyle='#d9844a';c.fillRect(0,ty,W,H);line(c,5*u);c.beginPath();c.moveTo(-9,ty);c.lineTo(W+9,ty);c.stroke();
 c.fillStyle='#b9642f';c.fillRect(0,ty+108*u,W,H);c.beginPath();c.moveTo(-9,ty+108*u);c.lineTo(W+9,ty+108*u);c.stroke();
 c.strokeStyle='#c87340';c.lineWidth=3*u;for(let i=0;i<9;i++){const y=ty+(18+i*41%80)*u,x=(i*137%100)/100*W;c.beginPath();c.moveTo(x,y);c.lineTo(x+60*u,y);c.stroke()}
}
addEventListener('resize',size);

// ---------- 狀態
let mode='menu',song,notes=[],buf,src,startAt=0,pos=0,lastP=0,ctxLast=0,beat=.5,gained=0,total=1,combo=0,maxCombo=0,empties=0,perfects=0,vegs=[],fresh=0;
let knife=-9,knifeGood=0,squash=0,emote=null,bubble=null,judge=null,shake=0,dodge=0,dodgeV=0,cheer=0,flip=1,parts=[],flying=[],lastSay=-9,pop=0,now=0,menuT=0,pancake=0,hold=null,pend=null,M=null,BP=0,score=0,away=0,segs=[],darks=[],dk=0;
const scars=[];for(let i=0;i<11;i++)scars.push([(R()-.5)*170,(R()-.5)*26,20+R()*30,(R()-.5)*.5,.55]);
function addScar(x){const w=S3()?(LAND?215:120):80;scars.push([clamp(x+KX,-w,w),(R()-.5)*28,34+R()*26,(R()-.5)*.5,1]);if(scars.length>70)scars.splice(11,1)}
function say(key,o={}){if(song&&song.tut0&&mode==='play')return;const L=LINES[key];if(!o.force&&now-lastSay<2.2)return;let pool=L.filter(l=>l!==say.last);const unseen=pool.filter(l=>!seen.has(l));if(unseen.length&&R()<.7)pool=unseen;const raw=pool[R()*pool.length|0]||L[0];say.last=raw;lastSay=now;
 if(!seen.has(raw)){seen.add(raw);fresh++;store.set('seen',[...seen])}
 bubble={s:raw.replace('{n}',o.n??combo).replace('{v}',o.v??''),t:now,d:o.d||2.3};if(mode==='play')AU.say(3+R()*2|0)}
const EMO=['butt','boba','selfie','sign','nap','dance'];
function setEmote(k){emote={k:k||EMO[R()*EMO.length|0],t:now}}
function burst(x,y,n,col,v=260){for(let i=0;i<n;i++){const a=R()*6.28,s=v*(.4+R()*.8)*u;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-90*u,t:now,d:.5+R()*.3,c:col[i%col.length],r:(3+R()*5)*u})}}

// ---------- 時間：用音樂的時鐘，中間用畫面時鐘補平
const ctxPos=()=>{const c=AU.ctx;return c.currentTime-startAt-(c.outputLatency||c.baseLatency||0)};
function clock(ts){const p=performance.now()/1000;if(mode!=='play')return pos;const c=ctxPos();pos+=p-lastP;lastP=p;if(Math.abs(c-pos)>.08)pos=c;else pos+=(c-pos)*.06;return pos}

// ---------- 教學：先示範兩小節，再讓玩家練
let learned=store.get('learn',[]),tries=0,botNow=false;
const tutSong=(s,again)=>({id:'tut-'+s.id+(again?'b':''),tut0:s,demo:again?1:2,bpm:Math.min(s.bpm,104),style:'uke',chords:'C',scale:s.scale,speed:s.id==='king'?(again?[[2,1.3]]:[[2,1.3],[3,1],[4,1.3]]):0,bars:again?['',s.tut,s.tut,s.tut,'','']:['',s.tut,s.tut,s.tut,s.tut,'','']});
const demoing=()=>!!(song&&song.tut0&&M&&pos<M.at(song.demo+1,0)-M.s[1]*1.5);
function start(s){if(s.tut&&!learned.includes(s.id)){tries=0;play(tutSong(s))}else play(s)}
function tutEnd(){const q=notes.filter(n=>n.bar>song.demo),act=q.filter(n=>'thsfm'.includes(n.k)),ok=act.filter(n=>n.k==='m'?n.hits>=n.need*.7:n.done===1).length>=act.length*.6&&q.filter(n=>n.k==='x'||n.k==='w').every((n,i,a)=>n.done===1||a.length>2&&a.filter(k=>k.done!==1).length<2);const s=song.tut0;stop();
 if(ok||tries>=2){if(!learned.includes(s.id)){learned.push(s.id);store.set('learn',learned)}flash={s:ok?'學會了！':'先這樣，上場再練',t:now,c:'#ffd95a'};cheer=now}else{tries++;flash={s:'差一點，再看一次',t:now,c:'#fff3d6'}}
 mode='wait';const me=song;setTimeout(()=>{if(mode==='wait'&&song===me)play(ok||tries>=2&&flash.s!=='差一點，再看一次'?s:tutSong(s,1))},1100)}
let flash=null;
async function play(s){AU.boot();song=s;$('bSkip').hidden=!s.tut0;$('how').hidden=true;mode='load';$('menu').hidden=$('title').hidden=$('end').hidden=$('pause').hidden=true;bubble=s.tut0?null:{s:'等一下，我在開嗓。',t:now,d:99};
 await new Promise(r=>setTimeout(r,60));
 try{buf=await AU.load(s)}catch(e){console.error(e);home();bubble={s:'歌放不出來，不是我害的。',t:now,d:4};return}
 if(mode!=='load')return;
 const shift=s.offset||0;segs=[];darks=[];pend=null;score=0;away=0;M=AU.map(s);const all=AU.parse(s);darks=all.filter(n=>n.k==='d');notes=all.filter(n=>n.k!=='b'&&n.k!=='d').map(n=>({...n,t:n.t+shift,end:n.end+shift,done:0,hits:0,side:R()<.5?-1:1}));beat=60/s.bpm;
 makeOrders();
 notes.forEach(n=>{n.w='tsf'.includes(n.k)?1:'xw'.includes(n.k)?.5:n.k==='B'?4:n.k==='m'?4:n.k==='h'?2:0;if(n.k==='m')n.need=Math.ceil((n.end-n.t)*4.6)});
 total=notes.reduce((a,n)=>a+n.w,0);gained=combo=maxCombo=empties=perfects=fresh=pancake=0;hold=null;vegs=[];flying=[];parts=[];emote=null;squash=0;scars.length=11;
 src=AU.ctx.createBufferSource();src.buffer=buf;src.connect(AU.out);startAt=AU.ctx.currentTime+.25;src.start(startAt);lastP=performance.now()/1000;pos=-.25;mode='play';$('bPause').hidden=false;bubble=null;if(!s.tut0)say('start',{force:1,d:1.8})}
// 點菜：連在一起的 s、w 算一張單，每次隨機點
function makeOrders(){let c=null;
 // 3D 版：每一拍是翹尾巴(0)、翹頭(1)還是跳走(2)，跳走會換位置
 let pv=-9,px=0,alt=0;for(const n of notes){if(n.seg||'csw'.includes(n.k))continue;const gap=n.t-pv;n.mv=gap<.34||n.k==='m'?alt++%2:[0,1,2,2,2][R()*5|0];if(n.k==='x'||n.k==='B')n.mv=2;if(n.mv===2){let q;do q=(R()*2-1);while(Math.abs(q-px)<.45);px=n.k==='B'?0:q}n.px=px;pv=n.end||n.t}
 for(const n of notes){if(n.k!=='s'&&n.k!=='w'){if(n.k!=='c')c=null;continue}if(!c){c={t:n.t,end:n.t,beat:n.beat,v:[0,4,0,4,2,1,3][R()*7|0],said:0};segs.push(c)}c.end=n.t;n.seg=c;n.v=n.k==='s'?c.v:(c.v+1+(R()*4|0))%5}}
function stop(){try{src&&src.stop()}catch(e){}src=null}
function home(){stop();song=null;$('bSkip').hidden=true;AU.hush();if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume();mode='menu';for(const i of['end','pause','bPause','lines'])$(i).hidden=true;$('menu').hidden=$('title').hidden=false;menuT=now;bubble=emote=null;drawSongs()}
function pause(){if(mode!=='play')return;if(hold)release();mode='pause';AU.hush();AU.ctx.suspend();$('pause').hidden=false;$('bPause').hidden=true;const L=LINES.pause;$('pQ').textContent='啵啵：'+L[R()*L.length|0];showCal()}
async function resume(){AU.boot();await AU.ctx.resume();lastP=performance.now()/1000;pos=ctxPos();mode='play';$('pause').hidden=true;$('bPause').hidden=false}
const showCal=()=>$('cV').textContent=cal===0?'剛好':(cal>0?'晚 ':'早 ')+Math.abs(Math.round(cal*1000))+' 毫秒';

// ---------- 剁
function gain(w){gained+=w}
const mult=()=>Math.min(4,1+Math.floor(combo/10)*.5);
function pts(n){score+=Math.round(n*mult()/10)*10}
function addCombo(){combo++;pop=now;maxCombo=Math.max(maxCombo,combo);if(song.tut0)return;let i=VEG.findIndex(v=>v.at===combo);if(i<0&&combo>48&&(combo-48)%16===0)i=3;
 if(i>=0){vegs.push(i);flying.push({i,t:now,sx:R()<.5?W*.1:W*.9});cheer=now;say('veg',{force:1,v:VEG[i].n})}else if(combo%10===0)say('combo')}
function lose(){if(combo>=8)say('broke',{force:1});combo=0}
function release(end){if(!hold||mode!=='play')return;const n=hold,t=pos-cal,q=clamp((t-n.t)/(n.end-n.t),0,1);hold=null;knife=now-.1;if(end||t>n.end-.16){gain(1);pts(150);addCombo();cheer=now;squash=0;judge={s:'壓好壓滿！',c:'#ffd95a',t:now};burst(HX(),by-40*u,16,['#ffd95a','#fff']);AU.slap(n.p*2,1)}else{gain(q*.6);judge={s:'太早放手',c:'#ff8f7d',t:now};if(combo>=8)lose();else combo=0;say('slip',{force:1});AU.whiff();dodgeV=900}}
function flick(){if(!pend||mode!=='play')return;const{n,t}=pend;pend=null;if(n.done)return;const t2=pos-cal,e=Math.min(Math.abs(t-n.t),Math.abs(t2-n.t)),p=e<=PERF;n.done=1;if(p)perfects++;gain(p?1:.6);pts(p?150:90);addCombo();cheer=now;knife=now;knifeGood=1;swept=now;AU.swoosh(n.p);judge={s:p?'掃飛！':'掃到了',c:p?'#ffd95a':'#fff3d6',t:now};burst(HX(),by-50*u,14,['#ffd95a','#fff','#abcfdb']);if(R()<.4)say('flick')}
let swept=-9;
function chop(key){if(mode!=='play'||hold||demoing()&&!botNow)return;const t=pos-cal;if(now-knife<.06)return;knife=now;knifeGood=0;
 const m=notes.find(n=>n.k==='m'&&t>n.t-.1&&t<n.end);
 if(m){m.hits++;pts(20);knifeGood=.6;squash=.5;dodgeV=(m.hits%2?1:-1)*900;shake=.35;addScar((R()-.5)*120);const P=song.scale.split(' ');AU.slap(AU.hz(P[m.hits%P.length]),1);burst(HX()+dodge*u,by-40*u,3,['#fff','#f6c65b']);if(m.hits===3)say('mash',{force:1,d:1.6});return}
 let n=null,bd=9;for(const k of notes)if(!k.done&&(k.k==='t'||k.k==='B'||k.k==='x'||'hswf'.includes(k.k))){const d=Math.abs(t-k.t);if(d<bd){bd=d;n=k}}
 const e=n?t-n.t:9;
 if(n&&n.k==='f'&&bd<=GOOD+.06){pend={n,t};if(key===true||AUTO||botNow)flick();return}
 if(n&&n.k==='w'&&bd<GOOD){n.done=2;n.cut=now;AU.cut(0);AU.honk();gain(-.5);addScar(0);splat(n.v);judge={s:'切錯了',c:'#ff8f7d',t:now};combo=0;say('wrong',{force:1,v:VEG[n.seg.v].n});emote={k:'laugh',t:now};return}
 if(n&&n.k==='x'&&bd<GOOD){n.done=2;AU.slap(0,0);AU.honk();gain(-.5);addScar(0);judge={s:'上當了',c:'#ff8f7d',t:now};if(combo>=8)combo=0,say('fake',{force:1});else{combo=0;say('fake')}emote={k:'laugh',t:now};return}
 if(n&&n.k!=='x'&&bd<=GOOD){n.done=1;const p=bd<=PERF;if(p)perfects++;gain((n.k==='h'?1:n.w)*(p?1:.6));pts((n.k==='B'?500:100)*(p?1:.6));if(n.k==='h'){hold=n;AU.hold(n.p,n.end-n.t);if(R()<.5)say('hold',{d:1.6})}knifeGood=p?1:.6;squash=p?1:.55;shake=p?.6:.3;dodgeV=p?0:(e<0?1:-1)*500;
  // 手機的延遲每台不同，慢慢自己對準
  if(!AUTO&&!botNow&&combo>2)cal=clamp(cal+e*.06,-.2,.25);
  if(n.k==='s'){n.cut=now;squash=0;dodgeV=0;AU.cut(n.p);addScar(0);splat(n.v);judge={s:p?'切得漂亮！':e<0?'早一點點':'晚一點點',c:p?'#ffd95a':'#fff3d6',t:now};if(p)cheer=now;addCombo();return}
  AU.slap(song.hitTone===false?0:n.p,p);judge={s:p?'剁中！':e<0?'早一點點':'晚一點點',c:p?'#ffd95a':'#fff3d6',t:now};burst(HX(),by-50*u,p?14:5,['#ffd95a','#fff','#abcfdb']);if(p)cheer=now;
  addCombo();if(n.k==='B'){pancake=now;shake=1.6;burst(HX(),by-40*u,40,['#ffd95a','#fff','#e2574c'],460);say('finalhit',{force:1,d:2.4});setTimeout(()=>AU.boing(),900)}
  else if(R()<.13)say('hit');return}
 // 空揮
 empties++;gain(-.25);AU.whiff();addScar((R()<.5?-1:1)*(50+R()*25));dodgeV=(R()<.5?-1:1)*700;judge={s:'揮空',c:'#ff8f7d',t:now};const hadC=combo;
 if(hadC>=8)lose();else{combo=0;if(n&&e<0&&bd<.32)say('early');else if(R()<.7)say('empty')}
}
const VC=[['#86bd4a','#fffbe9'],['#fffbe9','#dfe8d0'],['#f0604d','#ff9a86'],['#f6cf4a','#fff0a8'],['#e8452f','#ff9a86']];
function splat(i){burst(HX(),by-26*u,12,VC[i],300);for(const h of[-1,1])parts.push({veg:i,h,x:HX(),y:by-40*u,vx:h*150*u,vy:-190*u,t:now,d:.75})}
function step(){const t=pos-cal;
 for(const s of segs)if(!s.said&&t>s.t-s.beat*3.4){s.said=1;say('order',{force:1,v:VEG[s.v].n,d:s.beat*3+.4})}
 for(const d of darks)if(!d.said&&t>d.t){d.said=1;if(!darks.some(x=>x!==d&&Math.abs(x.end-d.t)<.05))say('dark',{force:1,d:1.6})}
 const bot=AUTO||demoing();botNow=bot;
 if(bot)for(const n of notes){if((n.k==='t'||'Bhsf'.includes(n.k))&&!n.done&&pos-cal>=n.t-.008)chop();if(n.k==='m'&&t>n.t&&t<n.end&&now-knife>.13)chop()}
 if((bot||hold&&song.tut0&&hold.bar<=song.demo)&&hold&&t>hold.end-.02)release();botNow=false;if(hold){squash=.85;shake=Math.max(shake,.16);if(t>hold.end+.12)release(1)}
 for(const n of notes){if(n.done||t<n.t)continue;
  if(n.k==='c'){n.done=1;squash=.35;emote={k:'sing',t:now,d:beat*.45};parts.push({note:1,x:cx+70*u*n.side,y:by-110*u,vx:30*n.side*u,vy:-70*u,t:now,d:.9,c:'#fff3d6',r:0})}
  else if(n.k==='w'){if(t>n.t+GOOD){n.done=1;gain(n.w)}}
  else if(pend&&pend.n===n&&t<n.t+GOOD+.12)continue;
  else if(n.k==='s'){if(t>n.t+GOOD){n.done=2;judge={s:'漏切了',c:'#ff8f7d',t:now};const c=combo;if(c>=8)lose();else combo=0;say('noveg',{v:VEG[n.v].n});emote={k:'nap',t:now}}}
  else if(n.k==='x'){if(t>n.t+GOOD){n.done=1;gain(n.w);if(R()<.5)say('fakeok')}}
  else if(n.k==='m'){if(t>n.end){n.done=1;const q=Math.min(1,n.hits/n.need);gain(n.w*q);if(q>=1){say('mashok',{force:1});cheer=now}else say('mashbad',{force:1});setEmote(q>=1?'dizzy':'laugh')}}
  else if(t>n.t+GOOD){n.done=2;judge={s:'沒剁到',c:'#ff8f7d',t:now};squash=.3;const c=combo;if(c>=8)lose();else{combo=0;say(n.k==='B'?'finalmiss':n.k==='f'?'noflick':R()<.4?'late':'miss',{force:n.k==='B'})}
   setEmote(n.k==='B'?'dance':0)}}
 if(song.tut0){if(t>M.at(song.bars.length-2,8))tutEnd();return}const L=notes[notes.length-1];if(t>L.t+2.6)finish()}
function finish(){stop();pend=null;dk=0;mode='end';$('bPause').hidden=true;store.set('cal',cal);const pc=clamp(Math.round(gained/total*100),0,100),r=RANKS.find(r=>pc>=r[0]),old=best[song.id]??-1;if(r[3]>=0)vegs.push(r[3]);if(pc>old){best[song.id]=pc;store.set('best',best)}
 const all=allLines().length;$('eP').textContent=`剁掉 ${pc}% 面子`;$('eT').textContent=r[1];$('eQ').textContent=r[2];
 const cnt=VEG.map((v,i)=>{const n=vegs.filter(x=>x===i).length;return n?`${v.n} ${n}`:''}).filter(Boolean);
 $('eS').textContent=`${song.name}，${score.toLocaleString()} 分`;$('eN').textContent=`${cnt.length?'帶回家：'+cnt.join('、')+'。':'帶回家：空氣。'}最多連續 ${maxCombo} 下${pc>old&&old>=0?'，新紀錄':''}。這次多聽到 ${fresh} 句嗆聲，共 ${[...seen].filter(l=>allLines().includes(l)).length}／${all} 句。`;
 $('bNext').hidden=SONGS.indexOf(song)===SONGS.length-1;$('bShare').textContent='傳給朋友';$('end').hidden=false;$('end').scrollTop=0;drawLoot(pc,r[3]);
 finish.txt=`我在《切不到啵啵》剁掉這條魚 ${pc}% 的面子，稱號「${r[1]}」。啵啵說：${r[2].replace(/牠說完.*/,'')}換你。https://johnyu88.github.io/mini-games/bobo-chop/`}
function drawLoot(pc,top){const c=$('eF').getContext('2d');c.clearRect(0,0,300,210);spr(c,pc>=95?'ugh':pc>=70?'hurt':pc>=50?'smug':'laugh',150,190,.47);if(top>=0){veg(c,top,58,150,1.05,-.15);veg(c,top,244,150,1.05,.15)}}
const allLines=()=>Object.values(LINES).flat();

// ---------- 畫
function spr(c,k,x,y,s,sx=1,sy=1,rot=0){const f=SPR[k];c.save();c.translate(x,y);c.rotate(rot);c.scale(s*sx,s*sy);c.drawImage(img,f[0],f[1],f[2],f[3],-f[4],-f[5],f[2],f[3]);c.restore()}
function txt(s,x,y,px,fill=CREAM,st=INK,w=.28,al='center'){g.font=`900 ${px}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';if(st){g.lineWidth=px*w;g.strokeStyle=st;g.strokeText(s,x,y)}g.fillStyle=fill;g.fillText(s,x,y)}
function veg(c,i,x,y,s,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);line(c,5);const k=VEG[i].k;
 const P=(d,f)=>{const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}c.stroke(p)};
 if(k==='scallion'){P('M-5 0Q-22-28-24-58L-12-54L-4-18Z','#6fa83c');P('M5 0Q20-26 26-54L14-56L3-18Z','#5b9434');P('M-5 4L-6-64L2-74L8-62L6 4Z','#86bd4a');P('M-7 0L-6 38Q0 46 6 38L7 0Z','#fffbe9');P('M-4 42L-8 52M0 43V54M4 42L8 52')}
 if(k==='radish'){P('M0-28Q-26-44-26-64Q-8-58-2-38ZM0-28Q26-44 24-66Q8-58 2-38Z','#6fa83c');P('M0-28Q-8-56 0-74Q9-56 0-28Z','#86bd4a');P('M-24-16Q-22-32 0-32Q22-32 24-16Q24 18 0 54Q-24 18-24-16Z','#fffbe9');c.lineWidth=3;P('M-15-4H-4M6 10H15M-8 24H0')}
 if(k==='melon'){P('M-44 0A44 44 0 1 0 44 0A44 44 0 1 0-44 0Z','#5b9a3e');c.fillStyle='#2f6a35';for(const a of[-26,-3,20]){c.beginPath();c.moveTo(a,-38+Math.abs(a)*.3);c.quadraticCurveTo(a+14,-14,a+2,2);c.quadraticCurveTo(a-8,18,a+6,38-Math.abs(a)*.3);c.quadraticCurveTo(a+14,16,a+12,2);c.quadraticCurveTo(a+22,-16,a+6,-38+Math.abs(a)*.3);c.fill()}P('M-44 0A44 44 0 1 0 44 0A44 44 0 1 0-44 0Z');P('M0-44Q2-56 14-56')}
 if(k==='tomato'){P('M-36 6Q-38-28-10-28Q0-24 10-28Q38-28 36 6Q32 38 0 38Q-32 38-36 6Z','#e8452f');P('M0-22L-20-32L-12-18L-20-8L-2-14L6-2L8-16L24-16L10-24L14-36Z','#6fa83c')}
 if(k==='pine'){P('M0-22Q-30-36-32-58Q-14-52-8-40Q-12-62 0-78Q12-62 8-40Q14-52 32-58Q30-36 0-22Z','#6fa83c');P('M-28 10Q-28-28 0-28Q28-28 28 10Q28 48 0 48Q-28 48-28 10Z','#f3b53a');c.lineWidth=2.5;c.strokeStyle='#b9722a';P('M-24-8L14 40M-12-24L26 22M24-8L-14 40M12-24L-26 22')}
 c.restore()}
function board(bounce){g.save();g.translate(cx,by+bounce);g.scale(u,u);line(g,6);
 g.fillStyle='rgba(60,28,14,.28)';g.beginPath();g.ellipse(6,70,172,30,0,0,7);g.fill();
 g.fillStyle='#c98a4e';g.beginPath();g.moveTo(-160,0);g.lineTo(-160,46);g.ellipse(0,46,160,38,0,Math.PI,0,true);g.lineTo(160,0);g.closePath();g.fill();g.stroke();
 g.strokeStyle='#a96a35';g.lineWidth=3.5;for(const[x,y,w]of[[-120,38,40],[-50,62,60],[40,66,50],[110,44,30],[-20,50,26]]){g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+(x<0?4:-4));g.stroke()}
 line(g,6);g.fillStyle='#eebf82';g.beginPath();g.ellipse(0,0,160,38,0,0,7);g.fill();g.stroke();
 g.save();g.beginPath();g.ellipse(0,0,156,35,0,0,7);g.clip();g.strokeStyle='#dca565';g.lineWidth=3;for(const r of[.28,.55,.8]){g.beginPath();g.ellipse(-12,2,160*r,38*r,0,0,7);g.stroke()}
 for(const[x,y,l,a,o]of scars){g.globalAlpha=o;const dx=Math.cos(a)*l/2,dy=Math.sin(a)*l/2;g.strokeStyle='#fbe3b6';g.lineWidth=2.5;g.beginPath();g.moveTo(x-dx,y-dy+2);g.lineTo(x+dx,y+dy+2);g.stroke();g.strokeStyle='#8a4f26';g.lineWidth=2.8;g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);g.stroke()}
 g.restore();g.restore()}
function cleaver(top){const dt=now-knife;let p;if(hold||dt<.1)p=1;else if(dt<.32)p=1-(dt-.1)/.22;else p=0;p=p*p*(3-2*p);
 const bob=Math.sin(BP*Math.PI*2)*4*u,x=lerp(cx+112*u,cx+8*u,p),y=lerp(by-250*u+bob,top,p),a=lerp(.5,0,p);
 if(dt<.12&&!hold){g.save();g.globalAlpha=1-dt/.12;g.fillStyle=knifeGood?'#fff':'#cfe3e6';g.beginPath();g.moveTo(cx+150*u,by-260*u);g.quadraticCurveTo(cx-10*u,by-240*u,cx-70*u,top);g.lineTo(cx+10*u,top);g.quadraticCurveTo(cx+40*u,by-180*u,cx+150*u,by-260*u);g.fill();g.restore()}
 g.save();g.translate(x,y);g.rotate(a);g.scale(u,u);line(g,6);
 g.fillStyle='#8f4a2a';rr(g,58,-62,82,24,11);g.fill();g.stroke();g.fillStyle='#f6c65b';for(const i of[84,112]){g.beginPath();g.arc(i,-50,3.6,0,7);g.fill()}
 g.fillStyle='#d5dfe0';g.beginPath();g.moveTo(-76,-70);g.lineTo(56,-70);g.quadraticCurveTo(64,-70,64,-60);g.lineTo(64,-34);g.lineTo(54,-4);g.quadraticCurveTo(-10,4,-76,-3);g.quadraticCurveTo(-82,-36,-76,-70);g.closePath();g.fill();g.stroke();
 g.fillStyle='#f5f8f6';g.beginPath();g.moveTo(-74,-20);g.lineTo(58,-20);g.lineTo(52,-7);g.quadraticCurveTo(-10,0,-73,-6);g.fill();g.fillStyle=INK;g.beginPath();g.arc(-58,-54,5.5,0,7);g.fill();g.restore()}
// 魚現在在哪、什麼表情
let fq=-1,fn=null,fp=null,KX=0,stand=0;
const HX=()=>cx+KX*u,span=()=>S3()?(LAND?150:72):0;
function fish(t){let y=0,x=0,k='idle',pr=null,rot=0;fq=-1;fn=null;fp=null;const live=mode==='play'||mode==='pause';
 if(live){let p=null,n=null;for(const e of notes){if(e.k==='c'||e.seg)continue;if(e.t<=t)p=e;else{n=e;break}}
  fp=p;fn=n;
  if(p&&p.k==='m'&&t<p.end){k=p.hits?(p.hits%2?'hurt':'ugh'):'armsup';x=Math.sin(t*14)*16;y=Math.abs(Math.sin(t*16))*10;rot=Math.sin(t*14)*.12;return{x,y,k,pr,rot}}
  if(hold)return{x:Math.sin(now*40)*3,y:0,k:now*6%2<1?'hurt':'ugh',pr,rot:0};
  const fk=p&&p.k==='x'&&t<p.t+beat*.45?p:null;
  if(fk){const q=(t-fk.t)/(beat*.45);y=lerp(96,0,q**3);k=fk.done===2?'laugh':'smug';return{x:0,y,k,pr:'umbrella',rot:Math.sin(t*9)*.08}}
  if(n){let t0=p?(p.k==='m'||p.k==='h'&&p.done===1?p.end:p.t+(p.k==='x'?beat*.45:0)):-9;const dur=Math.min(beat*(n.k==='B'?2.4:1),.95,n.t-t0),ts=n.t-dur;
   if(t>ts){const q=(t-ts)/dur;fq=q;const h=clamp(dur/.55,.42,1)*(n.k==='B'?150:112);if(n.k==='x'){y=q<.45?h*(1-(1-q/.45)**2):lerp(h,96,(q-.45)/.55);if(q>.3)pr='umbrella';k='happy'}
    else{y=4*q*(1-q)*h;k=combo>=30?'ugh':combo>=14?'sing':q<.5?(n.side>0?'r':'rsmug'):'smug';rot=(n.k==='B'?q*6.283:Math.sin(q*Math.PI)*.16)*n.side;if(n.k==='B')k='laugh'}
    if(emote&&q<.5&&dur<beat*.8&&['laugh','dance','butt'].includes(emote.k))k=emote.k==='butt'?'back':'laugh';return{x,y,k,pr,rot,side:n.side}}}}
 const b=live?BP:now*1.7;y=0;rot=Math.sin(b*Math.PI)*.05;k=combo>=14&&live?'sing':Math.floor(b)%7===6?'blink':Math.floor(b/4)%2?'smug':'idle';
 if(emote){const a=now-emote.t;if(a>(emote.d||(live?beat*3.2:3)))emote=null;else{const f=Math.floor(a*9);switch(emote.k){
  case'butt':k=['backl','back','backr','back'][f%4];x=Math.sin(a*14)*12;break;case'dance':k=f%2?'armsup':'armsdn';x=Math.sin(a*9)*22;rot=Math.sin(a*9)*.2;break;
  case'sing':k='bo';break;case'laugh':k=f%2?'laugh':'happy';break;case'dizzy':k='hurt';pr='stars';break;case'nap':k='blink';pr='zzz';rot=.12;break;case'boba':k='smug';pr='boba';break;case'selfie':k=f%4<2?'armsup':'happy';pr='phone';break;case'sign':k='smug';pr='sign';break}}}
 return{x,y,k,pr,rot}}
function prop(k,a){line(g,5);switch(k){
 case'umbrella':g.beginPath();g.moveTo(70,-40);g.lineTo(70,-215);g.stroke();g.fillStyle='#e2574c';g.beginPath();g.moveTo(-50,-178);g.quadraticCurveTo(-40,-262,70,-266);g.quadraticCurveTo(180,-262,190,-178);g.quadraticCurveTo(160,-196,130,-178);g.quadraticCurveTo(100,-196,70,-178);g.quadraticCurveTo(40,-196,10,-178);g.quadraticCurveTo(-20,-196,-50,-178);g.fill();g.stroke();g.fillStyle=CREAM;g.beginPath();g.moveTo(10,-178);g.quadraticCurveTo(20,-240,70,-264);g.quadraticCurveTo(120,-240,130,-178);g.quadraticCurveTo(100,-196,70,-178);g.quadraticCurveTo(40,-196,10,-178);g.fill();g.stroke();break;
 case'boba':g.beginPath();g.moveTo(4,-78);g.lineTo(28,-30);g.lineWidth=11;g.stroke();g.strokeStyle='#e2574c';g.lineWidth=5;g.stroke();line(g,5);g.fillStyle='#d9a06c';g.beginPath();g.moveTo(4,-36);g.lineTo(62,-36);g.lineTo(54,30);g.lineTo(12,30);g.closePath();g.fill();g.stroke();g.fillStyle='#3a2018';for(const[x,y]of[[20,20],[32,23],[45,19],[25,9],[39,10]]){g.beginPath();g.arc(x,y,5,0,7);g.fill()}g.fillStyle=CREAM;rr(g,-2,-44,68,11,4);g.fill();g.stroke();break;
 case'phone':g.fillStyle='#3a4a52';rr(g,92,-130,36,62,7);g.fill();g.stroke();if(a%.8<.12){g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(110,-116,52,0,7);g.fill()}break;
 case'sign':g.beginPath();g.moveTo(104,-10);g.lineTo(104,-90);g.lineWidth=8;g.stroke();g.fillStyle='#fff';rr(g,66,-172,78,82,9);line(g,5);g.fill();g.stroke();g.font='900 52px "Noto Sans TC",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e2574c';g.fillText('0',93,-128);g.font='900 24px "Noto Sans TC",sans-serif';g.fillText('分',124,-118);break;
 case'zzz':for(let i=0;i<3;i++){const q=(a*.7+i/3)%1;g.globalAlpha=1-q;txt('Z',60+q*60,-130-q*80,26+q*16)}g.globalAlpha=1;break;
 case'stars':for(let i=0;i<4;i++){const q=a*5+i*1.57;txt('★',Math.cos(q)*72,-158+Math.sin(q)*14,24,'#ffd95a')}break}}
function crowd(){const b=BP,ch=now-cheer<1.1||combo>=14,sc=.4*u,y0=by+20*u;[['chick',.13,0,0],['dog',.87,.5,0],['bug',.1,.25,1],['lion',.9,.75,1]].forEach(([n,x,o,front],i)=>{if(W>H)x=.5+(x-.5)*Math.min(1,620*u/W*1.15);const bb=mode==='menu'||mode==='load'||mode==='end'||mode==='wait'?now*1.6:b,h=Math.abs(Math.sin((bb+o*.5)*Math.PI))*(ch?20:7)*u;spr(g,n+(ch?1:0),W*x,y0+(front?40*u:0)-h,sc*(front?1:1.05))})}
function halfVeg(i,h,x,y,s,rot){g.save();g.translate(x,y);g.rotate(rot);g.beginPath();if(i<2)g.rect(-90*s,h<0?-90*s:-4*s,180*s,h<0?86*s:90*s);else g.rect(h<0?-90*s:0,-95*s,90*s,190*s);g.clip();veg(g,i,0,0,s);if(i===2){line(g,4*s);g.fillStyle='#f0604d';g.beginPath();g.ellipse(0,0,13*s,40*s,0,0,7);g.fill();g.stroke()}if(i>2){line(g,4*s);g.fillStyle=i===4?'#ff9a86':'#ffe27a';g.beginPath();g.ellipse(0,10*s,10*s,34*s,0,0,7);g.fill();g.stroke()}g.restore()}
function vegFall(t){for(const n of notes){if(!n.seg||n.cut||t<n.t-n.beat||t>n.t+n.beat*.5)continue;const q=(t-n.t)/n.beat;let x=cx,y=by-36*u,r=0,s=1.05*u;if(q<0){const z=-q;y-=z*z*330*u;r=z*2*n.side;x+=z*40*u*n.side}else if(q>.2){const z=(q-.2)/.3;x+=z*z*260*u;r=z*5}veg(g,n.v,x,y,s,r)}}
// 火：連擊越多燒越大
function flame(x,y,w,h){const N=5;for(const[c,k,st]of[['#d8402f',1,1],['#f58a2c',.72,0],['#ffdf5e',.42,0]]){const W2=w*(.55+.45*k);g.beginPath();g.moveTo(x-W2/2,y);for(let i=0;i<N;i++){const a=x-W2/2+W2*i/N,b=W2/N,m=1-Math.abs(i-(N-1)/2)/(N*.62),f=h*k*(.45+.55*m)*(.82+.25*Math.sin(now*(11+i*2.3)+i*2.1)),tx=a+b*.5+Math.sin(now*7+i)*b*.25;g.quadraticCurveTo(a-b*.12,y-f*.5,tx,y-f);g.quadraticCurveTo(a+b*1.1,y-f*.5,a+b,y-f*.18)}g.quadraticCurveTo(x+W2/2+6,y+h*.12*k,x,y+h*.16*k);g.quadraticCurveTo(x-W2/2-6,y+h*.12*k,x-W2/2,y);g.closePath();g.fillStyle=c;if(st){line(g,4);g.stroke()}g.fill()}}
function lanterns(){const pul=1+.05*Math.max(0,Math.cos(BP*6.283)),n=Math.max(4,Math.round(W/(88*u))),y0=mode==='menu'?-60:84;line(g,3);g.beginPath();for(let i=0;i<=n;i++){const x=W*i/n;i?g.quadraticCurveTo(x-W/n/2,y0+26,x,y0):g.moveTo(x,y0)}g.stroke();
 for(let i=0;i<n;i++){const x=W*(i+.5)/n,y=y0+30*u;g.save();g.translate(x,y);g.rotate(Math.sin(now*1.4+i)*.08);g.scale(u*pul,u*pul);line(g,4);g.fillStyle=i%2?'#f6c65b':'#e2574c';g.beginPath();g.ellipse(0,0,19,16,0,0,7);g.fill();g.stroke();g.fillStyle=INK;g.fillRect(-8,-19,16,5);g.fillRect(-8,14,16,5);g.restore()}}
// 教學：上面講招式，右下角有一隻手示範
function hand(t){const dn=hold||now-knife<.13,sw=now-swept<.3?(now-swept)/.3:0,x=cx+(104-Math.sin(sw*Math.PI/2)*150)*u,y=by+(dn?52:84)*u;g.save();g.translate(x,y);g.scale(u*1.15,u*1.15);if(dn){g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(0,-30,20+(now*60%14),0,7);g.stroke()}line(g,5);g.fillStyle='#ffe0bd';g.beginPath();g.moveTo(-11,24);g.lineTo(-11,-22);g.quadraticCurveTo(-11,-34,0,-34);g.quadraticCurveTo(11,-34,11,-22);g.lineTo(11,4);g.quadraticCurveTo(38,2,42,20);g.quadraticCurveTo(44,48,26,66);g.lineTo(-10,66);g.quadraticCurveTo(-34,40,-34,22);g.quadraticCurveTo(-24,12,-11,26);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(21,8);g.lineTo(21,20);g.moveTo(31,10);g.lineTo(31,22);g.stroke();g.restore()}
function tutor(t){const d=demoing(),s=song.tut0,w=Math.min(W-24,380),y=10,px=Math.min(21,w/17);g.fillStyle=CREAM;line(g,4);const R=Math.min(w,W-100);rr(g,12,y,R,82,16);g.fill();g.stroke();txt('新招',46,y+24,17,'#e2574c',0);txt(s.teach,12+R/2+(R>300?14:0),y+(R>300?24:50),Math.min(px,(R-24)/s.teach.length*(R>300?.85:1)),INK,0);const wait=t<M.at(1,0);if(R>300)txt(wait?'注意看':d?'先看一次，不用按':'換你！照著做',12+R/2,y+58,23,d||wait?'#2f6fc4':'#e2574c',0);else txt(wait?'注意看':d?'先看，不用按':'換你！',12+R/2+20,y+24,17,d||wait?'#2f6fc4':'#e2574c',0);
 if(d)hand(t);else if(t<M.at(song.demo+1,0)+.5)txt('換你！',cx,by-200*u,54*u,'#ffd95a')}
function lane(t){const y=Math.min(H-52*u,by+(H-by)*.66),x0=Math.max(W*.17,W/2-330*u),x1=Math.min(W+30,W/2+360*u),sp=(x1-x0)/2.1,r=21*u;
 g.fillStyle='#173f45';rr(g,x0-40*u,y-31*u,Math.min(W-x0+60*u,x1-x0+60*u),62*u,31*u);g.fill();line(g,5*u);g.stroke();
 const near=notes.find(n=>!n.done&&n.k==='t'),pulse=Math.max(0,1-(now-knife)/.15);g.lineWidth=5*u;g.strokeStyle=CREAM;g.beginPath();g.arc(x0,y,(25+pulse*6)*u,0,7);g.stroke();
 g.save();g.beginPath();g.rect(x0-34*u,0,x1-x0+34*u,H);g.clip();
 for(let i=notes.length-1;i>=0;i--){const n=notes[i],x=x0+(n.t-t)*sp;if(n.k==='m'){const xe=x0+(n.end-t)*sp;if(x<x1+60&&xe>x0-60){const a=Math.max(x,x0);g.fillStyle='#f6c65b';rr(g,a-r,y-r,Math.max(2*r,xe-a+r),2*r,r);g.fill();line(g,4*u);g.stroke();if(xe-a>90*u)txt('狂剁！連點！',a+(Math.min(xe,x1)-a)/2,y,20*u,INK,0)}continue}
  if(n.k==='h'&&(hold===n||!n.done)){const xe=x0+(n.end-t)*sp,a=hold===n?x0:x;if(a<x1+40&&xe>x0-40){g.fillStyle='#abcfdb';rr(g,a-r*.7,y-r*.7,Math.max(r,xe-a+r*.7),r*1.4,r*.7);g.fill();line(g,4*u);g.stroke();if(xe-a>70*u)txt('按住',a+(xe-a)/2+10*u,y,17*u,INK,0);spr(g,hold===n?'hurt':'idle',a,y+17*u,.105*u)}continue}
  if(n.done||x>x1+40||x<x0-40)continue;
  if(n.seg){veg(g,n.v,x,y+2*u,.36*u);continue}
  if(n.k==='f'){spr(g,'s1',x-4*u,y+15*u,.09*u,-1);txt('◀',x-24*u,y,20*u,'#ffd95a');continue}
  if(n.k==='c'){g.globalAlpha=.6;txt('♪',x,y,26*u,'#abcfdb',0);g.globalAlpha=1;continue}
  line(g,4*u);if(n.k==='x'){g.fillStyle='#e2574c';g.beginPath();g.moveTo(x-r,y+4*u);g.quadraticCurveTo(x-r,y-r,x,y-r);g.quadraticCurveTo(x+r,y-r,x+r,y+4*u);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(x,y);g.lineTo(x,y+r);g.stroke()}
  else{const q=n.k==='B'?1.35:1;spr(g,'idle',x,y+17*u*q,.105*u*q)}}
 g.restore();if(dk>.4){g.fillStyle='#07141a';rr(g,x0+32*u,y-26*u,Math.min(W-x0,x1-x0)-10*u,52*u,20*u);g.fill();txt('停電',x0+150*u,y,20*u,'#6f8d92',0)}
 const so=segs.find(s=>t>s.t-s.beat*3.4&&t<s.end+.1);
 const c=hold||notes.find(n=>n.k==='m'?t<n.end:n.t>t-beat*.4&&!(n.done&&n.k!=='c'));const s=c?{c:'聽啵啵唱',t:dk>.4?'用聽的！':demoing()?'像這樣剁':'換你剁',h:hold?'壓著別放！':'按住壓牠',x:'是假的，別剁',m:'狂剁！',B:'最後一下！',s:'只切'+(so?VEG[so.v].n:''),w:'只切'+(so?VEG[so.v].n:''),f:'滑過去！'}[c.k]:'';if(so){rr(g,cx-58*u,y-78*u,116*u,42*u,21*u);line(g,4*u);g.fillStyle=CREAM;g.fill();g.stroke();veg(g,so.v,cx+34*u,y-57*u,.33*u);txt('只切'+VEG[so.v].n,cx-14*u,y-57*u,19*u,INK,0)}else if(s&&t>-.2)txt(dk>.4?'用聽的！':s,cx,y-50*u,21*u,c.k==='c'?'#cfe9f2':c.k==='x'?'#ffb3a6':'#ffd95a')}
function drawBubble(){if(!bubble)return;const a=now-bubble.t;if(a>bubble.d){bubble=null;return}const px=Math.max(17,20*u),mx=mode==='menu'?W*.8:Math.min(W*.66,330*u);g.font=`900 ${px}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;const L=[''];for(const c of bubble.s){const l=L[L.length-1];if(g.measureText(l+c).width>mx&&!'，。？！」'.includes(c))L.push(c);else L[L.length-1]+=c}
 const w=Math.max(...L.map(l=>g.measureText(l).width))+30,h=L.length*px*1.4+18,s=Math.min(1,a/.09)*(1+.12*Math.max(0,1-a/.2)),tx=S3()&&LAND&&mode!=='menu'?cx-250*u:cx-W*.04,ty=by-Math.min((mode==='menu'?160:238)*u,by-118-h/2);
 g.save();g.translate(tx,ty);g.scale(s,s);line(g,4);g.fillStyle=CREAM;g.beginPath();g.moveTo(-16,h/2-3);g.lineTo(18,h/2+22);g.lineTo(14,h/2-3);g.fill();g.stroke();rr(g,-w/2,-h/2,w,h,14);g.fill();g.stroke();g.beginPath();g.moveTo(-14,h/2-5);g.lineTo(17,h/2+17);g.lineTo(12,h/2-5);g.fill();L.forEach((l,i)=>txt(l,0,(i-(L.length-1)/2)*px*1.4,px,INK,0));g.restore()}
let LX=0,RX=0;
function hudXY(){const w=S3()&&LAND?390:275;LX=Math.max(30*u,cx-w*u);RX=Math.min(W-46*u,cx+w*u)}
function hud(){hudXY();const pc=clamp(1-gained/total,0,1),w=Math.min(W-112,360),x=12,y=14,h=26;
 const fire=clamp((combo-7)/40,0,1),ss=score.toLocaleString();g.font=`900 ${30*Math.max(.8,u)}px "Noto Sans TC",sans-serif`;if(combo>=8)flame(x+w/2,76,g.measureText(ss).width+40+fire*40,34+fire*46);txt(ss,x+w/2,62,30*Math.max(.8,u)*(1+.12*Math.max(0,1-(now-pop)/.14)),'#fff');if(mult()>1)txt('×'+mult(),x+w/2+g.measureText(ss).width/2+26,66,17,'#ffd95a');
 g.fillStyle='#173f45';rr(g,x,y,w,h,13);g.fill();if(pc>.03){g.fillStyle=pc>.5?'#abcfdb':pc>.2?'#f6c65b':'#e2574c';rr(g,x,y,Math.max(26,w*pc),h,13);g.fill()}line(g,4);rr(g,x,y,w,h,13);g.stroke();txt(`啵啵的面子 ${Math.round(pc*100)}%`,x+w/2,y+h/2+1,15,CREAM,INK,.3);
 if(combo>=8)flame(RX,by-172*u,(74+fire*26)*u,(50+fire*70)*u);if(combo>1){const s=1+.35*Math.max(0,1-(now-pop)/.14);txt(combo,RX,by-190*u,44*u*s,combo>=30?'#ffd95a':CREAM);txt('連擊',RX,by-158*u,15*u)}
 const cnt=[0,0,0,0];vegs.forEach(i=>cnt[i]++);let yy=by-215*u;cnt.forEach((c,i)=>{if(!c)return;const fl=flying.some(f=>f.i===i&&now-f.t<1);if(!(fl&&c===1)){veg(g,i,LX,yy,.36*u);if(c>1)txt('×'+c,LX+28*u,yy+6*u,16*u)}yy+=50*u});
 if(judge&&now-judge.t<.5){const a=(now-judge.t)/.5;g.globalAlpha=1-a*a;txt(judge.s,cx,by+(S3()&&LAND?30:74)*u-a*14*u,(judge.s==='剁中！'?36:28)*u,judge.c);g.globalAlpha=1}}
const live3=()=>mode==='play'||mode==='pause';
function frame(){const n=performance.now()/1000,dt=Math.min(.05,n-now);now=n;requestAnimationFrame(frame);if(!W||!img.complete)return;
 if(mode==='play'){clock();step()}else if(mode!=='pause')pos+=dt;
 const t=pos-cal;if(M&&(mode==='play'||mode==='pause')){beat=M.s[M.bar(Math.max(0,t))]*4;BP=t<0?t/beat:M.beats(t)}else BP=now*1.7;
 const seg=mode==='play'||mode==='pause'?segs.find(s=>t>s.t-s.beat*.8&&t<s.end+s.beat*.4):null;away+=((seg?1:0)-away)*(1-Math.exp(-dt*16));dk+=((darks.some(d=>t>d.t&&t<d.end)&&mode==='play'?1:0)-dk)*(1-Math.exp(-dt*14));
 squash*=Math.exp(-dt*13);shake*=Math.exp(-dt*9);dodge+=dodgeV*dt;dodgeV*=Math.exp(-dt*14);dodge*=Math.exp(-dt*7);
 const SC=window.SCENE;g.setTransform(D,0,0,D,0,0);if(SC)g.clearRect(0,0,W,H);else g.drawImage(bg,0,0,W,H);g.save();if(!calm)g.translate((R()-.5)*shake*14*u,(R()-.5)*shake*14*u);
 if(mode==='menu'){const room=$('menu');by=W>H&&H<=520?H*.66:Math.max(room.offsetTop-88*u,H*.3);cx=W>H&&H<=520?room.offsetLeft/2:W/2;if(!bubble&&now-menuT>1.2){menuT=now;if(R()<.6)say('menu',{force:1,d:2.6});menuT=now+3.4}if(!emote&&R()<dt*.35)setEmote()}
 else{by=H*(H<520?.6:.58);cx=W/2}
 // 背景桌線跟著砧板
 if(!SC){if(frame.by!==by){frame.by=by;paintBg()}lanterns();crowd();board(squash*5*u)}
 const f=fish(t),sw=now-swept;let mv=-1,spot=0;if(SC&&live3()){const a=fp&&fp.px||0,b=fn&&fn.px||0;spot=(fq>=0&&fn.mv===2?lerp(a,b,fq*fq*(3-2*fq)):fq<0&&!fp?0:a)*span();if(fq>=0){mv=fn.mv;if(mv<2){f.y=0;f.rot=0}}KX=spot*(1-away)}else KX=0;f.x+=spot*(1-away);if(SC)f.y+=Math.min(70,Math.abs(dodge)*1.1);const S=.4*u*(1-away*.28);let fx=cx+(f.x+dodge-away*(SC?(LAND?168:98):104))*u;let sx=1+squash*.42,sy=1-squash*.5,fy=by+(14-away*16)*u-f.y*u,K=f.k;if(sw<.34&&mode==='play'){const q=sw/.34;fx-=Math.sin(q*Math.PI)*W*.75;fy-=Math.sin(q*Math.PI)*70*u;f.rot=-q*12.57;K='hurt'}
 if(pancake&&mode==='play'){const a=now-pancake;if(a<.9){sx=1.75;sy=.16;K='hurt'}else if(a<1.25){const q=(a-.9)/.35;sx=lerp(1.75,1,q);sy=lerp(.16,1,q);fy-=Math.sin(q*Math.PI)*90*u;K='happy'}else{K=Math.floor(a*7)%2?'armsup':'armsdn'}f.pr=null;f.rot=0}
 else if(squash>.25)K=combo>20?'ugh':'hurt';
 if(!f.y&&!squash){const b=Math.cos((mode==='menu'?now*1.7:BP)*6.283);sx+=b*.02;sy-=b*.03}
 let eyes=null;
 if(SC){const P=SC.draw({W,H,u,cx,by,dt,now,BP,t,beat,X:(fx-cx)/u,KX,mv,q:fq,land:LAND,emo:emote?emote.k:'',mash:!!(fp&&fp.k==='m'&&t<fp.end),Y:(by+(14-away*16)*u-fy)/u,sx,sy,K,rot:f.rot,mir:f.side<0?-1:1,umb:f.pr==='umbrella',away,hold:!!hold,knife,good:knifeGood,notes,scars,cheer:now-cheer<1.1||combo>=14,shake:calm?0:shake,swept:sw<.34&&mode==='play'?sw/.34:0,live:mode==='play'||mode==='pause'});fx=P.x;fy=P.y;eyes=P.eyes;if(mode!=='play'){g.save();g.setTransform(D,0,0,D,0,0);g.drawImage(SC.canvas,0,0,W,H);g.restore()}}
 else{g.fillStyle='rgba(82,48,31,.3)';g.beginPath();g.ellipse(fx,by+8*u,(66-f.y*.2)*u,(14-f.y*.04)*u,0,0,7);g.fill();
 const mir=f.side<0&&K[0]==='r'?-1:1;spr(g,K,fx,fy,S,sx*mir,sy,f.rot)}
 if(f.pr&&!(SC&&f.pr==='umbrella')){g.save();g.translate(fx,fy);g.rotate(f.rot);g.scale(u*(SC?.8:1),u*(SC?.8:1));if(f.pr==='umbrella')g.scale(-1,1);prop(f.pr,emote?now-emote.t:now);g.restore()}
 if(mode==='play'||mode==='pause'){if(!SC)vegFall(t);const m=notes.find(k=>k.k==='m'&&t>k.t-.1&&t<k.end);if(!SC)cleaver(away>.4?by-2*u:knifeGood?by-(135*sy-14)*u:by+4*u);if(m){const s=1+.08*Math.sin(now*30);txt('狂剁！',cx,by+(S3()&&LAND?26:66)*u,46*u*s,'#ffd95a')}}
 parts=parts.filter(p=>{const a=(now-p.t)/p.d;if(a>=1)return 0;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.note)p.vy+=700*u*dt;g.globalAlpha=1-a;if(p.veg!=null){if(!SC)halfVeg(p.veg,p.h,p.x,p.y,1.05*u,p.h*a*2.4)}else if(p.note)txt('啵',p.x,p.y,26*u,'#cfe9f2');else{g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}g.globalAlpha=1;return 1});
 g.restore();
 if(dk>.02){g.fillStyle=`rgba(7,20,24,${.94*dk})`;g.fillRect(0,0,W,H);g.fillStyle='#fff';for(const e of[-1,1]){const E=eyes&&eyes[(e+1)/2],ex=E?E[0]:fx+e*27*u,ey=E?E[1]:fy-82*u;g.beginPath();g.ellipse(ex,ey,10*u,(BP%4>3.8?1:12)*u,0,0,7);g.fill()}g.fillStyle='#07141a';for(const e of[-1,1]){const E=eyes&&eyes[(e+1)/2];g.beginPath();g.arc((E?E[0]:fx+e*27*u)+3*u,E?E[1]+2*u:fy-80*u,5*u,0,7);g.fill()}}
 if(mode==='play'||mode==='pause'){if(song.tut0){hudXY();tutor(t)}else hud();lane(t);if(mode==='play'&&AU.ctx.state!=='running')txt('點一下畫面開聲音',cx,by-120*u,28*u,'#ffd95a');flying=flying.filter(f=>{const a=(now-f.t)/1.15;if(a>=1)return 0;let x,y,s;if(a<.35){const q=a/.35;x=lerp(f.sx,LX+36*u,q);y=lerp(by,by-205*u,q)-Math.sin(q*3.14)*60*u;s=lerp(.5,1.15,q)}else if(a<.65){x=LX+36*u;y=by-205*u;s=1.15+Math.sin((a-.35)*30)*.08}else{const q=(a-.65)/.35;x=lerp(LX+36*u,LX,q*q);y=by-205*u+(f.i*50-10)*q*u;s=lerp(1.15,.36,q)}veg(g,f.i,x,y,s*u,Math.sin(a*12)*.15);if(a>.2&&a<.65)txt(VEG[f.i].n+'！',x+6*u,y+78*u,28*u,'#ffd95a');return 1})}
 if(mode==='wait'&&flash)txt(flash.s,cx,by-190*u,Math.min(46*u,W/flash.s.length*.85),flash.c);if(mode!=='end')drawBubble()}

// ---------- 按鈕
function drawSongs(){$('songs').replaceChildren(...SONGS.map(s=>{const b=document.createElement('button'),n=document.createElement('b'),l=document.createElement('span'),i=document.createElement('i'),d=document.createElement('div');i.textContent=s.level;n.textContent=s.name;l.textContent=`${s.by}・${best[s.id]!=null?`最好 ${best[s.id]}%`:s.teach}`;d.append(n,l);b.append(i,d);if(s===(SONGS.find(x=>best[x.id]==null)||SONGS[9]))b.className='next';b.onclick=()=>start(s);return b}))}
const hit=e=>{if(mode==='play'){e.preventDefault();clock();if(e.type==='pointerdown'){sx0=e.clientX;sy0=e.clientY}chop(e.type==='keydown')}};let sx0=0,sy0=0;
addEventListener('pointermove',e=>{if(pend&&Math.hypot(e.clientX-sx0,e.clientY-sy0)>16)flick()});
cv.addEventListener('pointerdown',hit);for(const k of['pointerup','pointercancel','keyup','blur'])addEventListener(k,()=>{release();if(pend&&mode==='play'){const n=pend.n;pend=null;if(!n.done){n.done=2;const c=combo;if(c>=8)lose();else combo=0;say('noflick',{force:1});judge={s:'要用滑的',c:'#ff8f7d',t:now};AU.whiff()}}});for(const k of['touchstart','contextmenu'])cv.addEventListener(k,e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{if(e.repeat)return;if(e.key==='Escape'){mode==='play'?pause():mode==='pause'&&resume()}else if(mode==='play'&&e.target.id!=='bPause'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!=='Tab')hit(e)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('bSkip').onclick=()=>{if(!song||!song.tut0)return;const s=song.tut0;if(!learned.includes(s.id)){learned.push(s.id);store.set('learn',learned)}stop();play(s)};
$('bTest').onclick=()=>{AU.boot();setTimeout(()=>AU.say(6),80);const e=$('tested');e.hidden=false;e.textContent='有聽到啵啵啵嗎？沒有的話，把手機側邊的音量按大。';e.scrollIntoView({block:'nearest'})};
$('bHow').onclick=()=>{$('hList').replaceChildren(...SONGS.filter(s=>s.tut).map(s=>{const d=document.createElement('div'),t=document.createElement('span'),b=document.createElement('button');t.textContent=s.teach;b.textContent='練習';b.onclick=()=>{tries=0;play(tutSong(s))};d.append(t,b);return d}));$('how').hidden=false};$('bHc').onclick=()=>$('how').hidden=true;
addEventListener('touchend',()=>{if(mode==='play'&&AU.ctx.state!=='running')AU.boot()});
$('bPause').onclick=pause;$('bGo').onclick=resume;$('bQuit').onclick=home;$('bAgain').onclick=()=>play(song);$('bNext').onclick=()=>start(SONGS[SONGS.indexOf(song)+1]||song);$('bList').onclick=home;
const nud=d=>{cal=clamp(cal+d,-.2,.25);if(Math.abs(cal)<.005)cal=0;store.set('cal',cal);showCal();AU.tick()};$('cE').onclick=()=>nud(-.02);$('cL').onclick=()=>nud(.02);
$('bShare').onclick=async()=>{const s=finish.txt;try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({text:s});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(s);$('bShare').textContent='複製好了，貼給他'}catch(e){$('eY').textContent=s;$('eY').style.userSelect=$('eY').style.webkitUserSelect='text'}};
$('bLines').onclick=()=>{const A=[...new Set(allLines())],h=A.filter(l=>seen.has(l));$('lT').textContent=`被嗆語錄 ${h.length}／${A.length}`;$('lList').replaceChildren(...A.sort((a,b)=>seen.has(b)-seen.has(a)).map(l=>{const e=document.createElement('li'),ok=seen.has(l);e.textContent=ok?l.replace('{n}','很多').replace('{v}','蔥'):'還沒被這句嗆過';if(!ok)e.className='no';return e}));$('lines').hidden=false};
$('bLc').onclick=()=>$('lines').hidden=true;
window.__bobo={get s(){return{mode,pos,cal,combo,score,maxCombo,gained,total,empties,vegs,perfects}},chop,flick,notes:()=>notes,release,play:i=>play(SONGS[i]),start:i=>start(SONGS[i]),get song(){return song}};
if($('bTurn')){const sh=()=>{$('bTurn').hidden=innerWidth>innerHeight;$('bTurn').textContent=turned?'直著玩':'橫著玩'};$('bTurn').onclick=()=>{turned=!turned;document.body.classList.toggle('turned',turned);size();sh()};addEventListener('resize',()=>{if(innerWidth>innerHeight&&turned){turned=false;document.body.classList.remove('turned');size()}sh()});sh()}
size();drawSongs();if(document.fonts)document.fonts.load('900 20px "Noto Sans TC"','啵').catch(()=>{});requestAnimationFrame(frame);
}
