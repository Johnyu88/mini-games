// 配樂和音效，全部用程式合成，沒有用到別人的錄音。
'use strict';
const AU=(()=>{
const R8=()=>Math.random()*40;
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const hz=n=>{const m=/^([A-G])(b|#)?(\d)$/.exec(n);return 440*2**((SEMI[m[1]]+(m[2]==='b'?-1:m[2]==='#'?1:0)+(m[3]-4)*12-9)/12)};
const chord=c=>{const m=/^([A-G]b?)(m?)$/.exec(c),r=hz(m[1]+'3');return[r,r*2**((m[2]?3:4)/12),r*2**(7/12)]};
// 整首配樂自己算波形：同樣的音只算一次再疊上去，比 OfflineAudioContext 快很多，舊手機也不用等
const PR=32000;
function filt(x,type,fr,q){const w=6.2832*fr/PR,s=Math.sin(w)/(2*q),k=Math.cos(w),a0=1+s;let b0,b1,b2;if(type==='lowpass'){b1=1-k;b0=b2=b1/2}else if(type==='highpass'){b1=-1-k;b0=b2=-b1/2}else{b0=s;b1=0;b2=-s}
 let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=(b0*v+b1*x1+b2*x2+2*k*y1-(1-s)*y2)/a0;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
function pTone(f,d,type,f2,cut){const n=Math.ceil(d*PR),x=new Float32Array(n),gl=f2?Math.pow(f2/f,1/(d*.8*PR)):1,dec=Math.pow(.0016,1/n);let ph=0,e=1,fr=f;for(let i=0;i<n;i++){ph+=fr/PR;ph-=ph|0;if(i<d*.8*PR)fr*=gl;e*=dec;const o=type==='sine'?Math.sin(ph*6.28318):type==='triangle'?1-4*Math.abs(ph-.5):type==='square'?(ph<.5?1:-1):2*ph-1;x[i]=o*e*Math.min(1,i/190)}return cut?filt(x,'lowpass',cut,.7):x}
function pHiss(d,fr,type,q){const n=Math.ceil(d*PR),x=new Float32Array(n),dec=Math.pow(.003,1/n);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;filt(x,type,fr,q);let e=1;for(let i=0;i<n;i++)x[i]*=e*=dec;return x}
function pcm(len){const buf=new Float32Array(Math.ceil(len*PR)),memo={};return{pcm:1,buf,put(k,t,v,mk){const x=memo[k]??=mk(),o=Math.round(t*PR),n=Math.min(x.length,buf.length-o);for(let i=0;i<n;i++)buf[o+i]+=x[i]*v}}}
const noises=new WeakMap();
function noise(c){let b=noises.get(c);if(!b){b=c.createBuffer(1,c.sampleRate/2,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noises.set(c,b)}return b}
// 一個音：頻率、開始、長度、音量、波形；f2 是滑到哪裡
function tone(c,out,f,t,d,v,type='sine',f2=0,cut=0){if(c.pcm)return c.put(`t${f|0},${d.toFixed(3)},${type},${f2|0},${cut}`,t,v,()=>pTone(f,d,type,f2,cut));const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d*.8);
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);
if(cut){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;g.connect(l);l.connect(out)}else g.connect(out);o.start(t);o.stop(t+d+.02)}
function hiss(c,out,t,d,v,fr,type='highpass',q=.7){if(c.pcm)return c.put(`h${d},${fr},${type}`,t,v,()=>pHiss(d,fr,type,q));const s=c.createBufferSource(),g=c.createGain(),l=c.createBiquadFilter();s.buffer=noise(c);l.type=type;l.frequency.value=fr;l.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l);l.connect(g);g.connect(out);s.start(t,Math.random()*.1,d+.02)}
const kick=(c,o,t,v=.8)=>tone(c,o,150,t,.2,v,'sine',45),snare=(c,o,t,v=.3)=>{hiss(c,o,t,.13,v,1400);tone(c,o,210,t,.08,v*.7,'triangle',140)},hat=(c,o,t,v=.09,d=.04)=>hiss(c,o,t,d,v,7000);
// 啵啵唱歌：嘴巴「啵」一聲再往上滑
function bo(c,o,f,t,d=.2,v=.34){tone(c,o,f*.55,t,.05,v*.8,'sine',f*1.1);tone(c,o,f*.94,t+.025,d,v,'triangle',f*1.01,2600);tone(c,o,f*2,t+.025,d*.7,v*.16)}
// 每小節從幾秒開始、一小格多長（有的歌會越來越快）
function map(song){const at=[0],s=[];song.bars.forEach((_,i)=>{let m=1;for(const[b,x]of song.speed||[])if(i>=b)m=x;s.push(60/song.bpm/4/m);at.push(at[i]+16*s[i])});const bar=t=>{let i=0;while(i<s.length-1&&t>=at[i+1])i++;return i};return{at:(i,x)=>at[i]+x*s[i],s,bar,beats:t=>{const i=bar(t);return i*4+(t-at[i])/s[i]/4},len:at[at.length-1]}}
function parse(song){const M=map(song),L=[];song.bars.forEach((b,i)=>{for(const k of b.split(/\s+/).filter(Boolean)){const m=/^([ctxmhBswfdb])(\d+)(?:-(\d+))?(?::([\w#]+))?$/.exec(k);if(!m)throw Error('看不懂的拍子：'+k);L.push({k:m[1],t:M.at(i,+m[2]),beat:M.s[i]*4,end:m[3]?M.at(i,+m[3]):0,p:m[4]?hz(m[4]):0,bar:i})}});L.sort((a,b)=>a.t-b.t);return L}
async function render(song){const M=map(song),n=song.bars.length,len=M.len+2.5,c=pcm(len),out=0;
const ch=song.chords.split(' '),ev=parse(song),last=n-1,st=song.style;
for(let b=0;b<last;b++){const C=chord(ch[(b?b-1:0)%ch.length]),s=M.s[b],T=x=>M.at(b,x),brk=b===last-1,big=b>n*.45,mash=ev.some(e=>e.k==='m'&&e.bar===b);
 if(b===0){[0,4,8,12].forEach(x=>{tone(c,out,x===12?1320:880,T(x),.08,.3,'square',0,3000);kick(c,out,T(x),.5)});continue}
 if(brk){for(let x=0;x<12;x++)snare(c,out,T(x),.05+x*.022);tone(c,out,C[0]/2,T(0),s*12,.3,'sawtooth',C[0],900);continue}
 if(mash)for(let x=0;x<16;x++)snare(c,out,T(x),.07+x*.008);
 if(st==='uke'){
  [0,8].forEach(x=>kick(c,out,T(x),.6));[4,12].forEach(x=>snare(c,out,T(x),.16));for(let x=0;x<16;x+=2)hat(c,out,T(x)+(x%4?s*.12:0),x%4?.07:.04);
  [[0,0],[6,0],[8,2],[14,2]].forEach(([x,i])=>tone(c,out,C[i]/2,T(x),s*3,.36,'triangle'));
  [2,4,6,10,12,14].forEach(x=>C.forEach((f,i)=>tone(c,out,f*2,T(x)+i*.009,.16,.055,'triangle')));
  if(big)[0,3,6,11].forEach((x,i)=>tone(c,out,C[i%3]*4,T(x),.25,.045));
 }else if(st==='market'){
  [0,4,8,12].forEach(x=>{kick(c,out,T(x),.8);tone(c,out,C[0]/2,T(x+2),s*1.7,.28,'sawtooth',0,700)});[4,12].forEach(x=>snare(c,out,T(x),.24));for(let x=0;x<16;x++)hat(c,out,T(x),x%4===2?.11:.035);
  [0,3,6,10].forEach(x=>C.forEach(f=>tone(c,out,f*2,T(x),.12,.035,'square',0,2400)));
  if(big)for(let x=0;x<16;x+=2)tone(c,out,C[(x/2)%3]*4,T(x),.1,.03,'square',0,4000);
  [1,7].forEach(x=>hiss(c,out,T(x),.05,.05,2600,'bandpass',8));
 }else{
  [0,8].forEach(x=>{kick(c,out,T(x),.8);tone(c,out,C[0]/2,T(x),s*3,.34,'sawtooth',0,600)});[4,12].forEach(x=>{snare(c,out,T(x),.26);tone(c,out,C[2]/2,T(x),s*3,.28,'sawtooth',0,600)});
  [2,6,10,14].forEach(x=>{hat(c,out,T(x),.1);C.forEach(f=>tone(c,out,f*2,T(x),.09,.05,'sawtooth',0,2200))});
  if(b%4===0)[12,13,14,15].forEach(x=>snare(c,out,T(x),.14));
  if(big)[0,6,8].forEach(x=>tone(c,out,C[x?1:2]*4,T(x),.2,.045,'sawtooth',0,3000));
 }}
const dark=e=>ev.some(d=>d.k==='d'&&d.t<=e.t+.01&&e.t<d.end-.01);
for(const e of ev){const s=e.beat/4;if(e.k==='d'){tone(c,out,420,e.t,.35,.25,'sawtooth',50,1500)}if(e.k==='c')bo(c,out,e.p,e.t);if('thswf'.includes(e.k)&&e.p)tone(c,out,e.p,e.t,.22,dark(e)?.2:.08,'triangle');if((e.k==='b'||e.k==='x')&&e.p){tone(c,out,e.p,e.t,.18,.13,'triangle');tone(c,out,e.p,e.t,.14,.04,'square',0,2600)}
 if(e.k==='x')tone(c,out,900,e.t-s*2,s*2,.05,'sine',1700)}
{const t=M.at(last,0);const C=chord(ch[0]);kick(c,out,t,1);C.forEach(f=>{tone(c,out,f,t,1.4,.12,'triangle');tone(c,out,f*2,t,1.2,.06,'sawtooth',0,1800)});hiss(c,out,t,1.1,.14,5000)}
const b=c.buf;for(let i=0;i<b.length;i++)b[i]=Math.tanh(b[i]*1.05)*.8;const o=ctx.createBuffer(1,b.length,PR);o.getChannelData(0).set(b);return o}
let ctx,master,quiet;
// iPhone 開靜音時，網頁合成的聲音會被關掉。同時放一段聽不見的錄音，手機就會當成在播音樂，靜音也聽得到
function unmute(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(!quiet){const n=16000,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,16000,true);b.setUint32(28,32000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);for(let i=0;i<n;i++)b.setInt16(44+i*2,i%2,true);
  quiet=document.createElement('audio');quiet.setAttribute('playsinline','');quiet.disableRemotePlayback=true;quiet.loop=true;quiet.src=URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'}))}
 const p=quiet.play();if(p)p.catch(()=>{})}
function hush(){if(quiet)quiet.pause()}
function boot(){unmute();if(!ctx){ctx=new(window.AudioContext||webkitAudioContext)({latencyHint:'interactive'});master=ctx.createGain();master.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume();return ctx}
const cache={};
async function load(song){return cache[song.id]??=song.audio?ctx.decodeAudioData(await(await fetch(song.audio)).arrayBuffer()):await render(song)}
const live=f=>(...a)=>{if(ctx&&ctx.state==='running')f(ctx.currentTime,...a)};
return{boot,hush,load,parse,map,hz,get ctx(){return ctx},get out(){return master},
 slap:live((t,p,good)=>{hiss(ctx,master,t,.06,good?.5:.28,1800,'bandpass',.8);tone(ctx,master,good?190:150,t,.14,.55,'sine',60);if(p){tone(ctx,master,p,t,.24,good?.3:.2,'triangle');if(good)tone(ctx,master,p*2,t,.18,.1)}}),
 hold:live((t,p,d)=>{tone(ctx,master,p,t,d+.3,.13,'triangle');for(let i=0;i<d/.09;i++)tone(ctx,master,p/2+R8(),t+i*.09,.06,.07,'square',0,1500)}),
 cut:live((t,p)=>{hiss(ctx,master,t,.07,.45,3200,'bandpass',1);hiss(ctx,master,t+.03,.09,.2,1200,'bandpass',1);tone(ctx,master,170,t,.09,.4,'sine',80);if(p)tone(ctx,master,p*2,t,.2,.16,'triangle')}),
 swoosh:live((t,p)=>{for(let i=0;i<4;i++)hiss(ctx,master,t+i*.03,.07,.2,900+i*900,'bandpass',1.4);if(p)tone(ctx,master,p,t,.35,.25,'triangle',p*2)}),
 whiff:live(t=>{hiss(ctx,master,t,.16,.22,900,'bandpass',1.5)}),
 honk:live(t=>{tone(ctx,master,240,t,.16,.16,'sawtooth',150,900);tone(ctx,master,190,t+.13,.2,.16,'sawtooth',105,900)}),
 say:live((t,n=4)=>{for(let i=0;i<n;i++)bo(ctx,master,330+Math.random()*190,t+i*.085,.06,.11)}),
 boing:live(t=>{tone(ctx,master,160,t,.35,.3,'sine',620);bo(ctx,master,520,t+.28,.16,.3)}),
 tick:live(t=>tone(ctx,master,700,t,.05,.15,'square',0,2500))}
})();
