// 雨聲、音效和配樂，全部用程式合成。每多亮一家店，配樂就多一種樂器。
'use strict';
const AU=(()=>{
let ctx,out,quiet,rainG,rainF,nb,next=0,step=0,layers=1,tm;
const f=m=>440*2**((m-69)/12);
// iPhone 開靜音時，同時放一段聽不見的錄音，網頁的聲音才出得來（跟切不到啵啵同一招）
function unmute(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(!quiet){const n=16000,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,16000,true);b.setUint32(28,32000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);for(let i=0;i<n;i++)b.setInt16(44+i*2,i%2,true);
  quiet=document.createElement('audio');quiet.setAttribute('playsinline','');quiet.disableRemotePlayback=true;quiet.loop=true;quiet.src=URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'}))}
 const p=quiet.play();if(p)p.catch(()=>{})}
function tone(m,t,d,v,type='triangle',to=0,cut=0){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f(m),t);if(to)o.frequency.exponentialRampToValueAtTime(f(to),t+d*.8);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g);let e=g;if(cut){e=ctx.createBiquadFilter();e.type='lowpass';e.frequency.value=cut;g.connect(e)}e.connect(out);o.start(t);o.stop(t+d+.03)}
function hiss(t,d,v,fr,type='bandpass',q=.8,to=0){const s=ctx.createBufferSource(),g=ctx.createGain(),l=ctx.createBiquadFilter();s.buffer=nb;s.loop=true;l.type=type;l.frequency.setValueAtTime(fr,t);if(to)l.frequency.exponentialRampToValueAtTime(to,t+d);l.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0006,t+d);s.connect(l);l.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+.03)}
const CH=[[41,[57,60,64]],[38,[57,60,65]],[43,[58,62,65]],[36,[58,60,64]]];
const MEL=[[0,72],[3,74],[4,76],[8,72],[11,69],[16,74],[19,72],[20,69],[24,65],[28,69],[32,70],[35,72],[36,74],[40,77],[43,74],[48,76],[51,74],[52,72],[56,67],[60,64]];
const C2=[[6,81],[14,79],[22,77],[30,81],[38,82],[46,79],[54,76],[62,79]];
function sched(){if(!ctx||ctx.state!=='running')return;if(next<ctx.currentTime)next=ctx.currentTime+.06;while(next<ctx.currentTime+.28){const s=step%64,b=s%16,[r,c]=CH[s>>4],t=next+(s%2?.035:0);
  if(b===0||b===8)tone(b?r+7:r,t,.34,.26,'triangle');if(b===14)tone(r+5,t,.2,.14,'triangle');
  if(b%8===4)c.forEach((m,i)=>tone(m,t+i*.012,.3,.05,'triangle'));
  if(layers>1&&s%2===0)hiss(t,b%4===2?.07:.03,b%4===2?.07:.035,7500,'highpass');
  if(layers>2)for(const[q,m]of MEL)if(q===s)tone(m,t,.34,.075,'square',0,1500);
  if(layers>3){if(b===0||b===10)tone(45,t,.16,.42,'sine',26);if(b===4||b===12)hiss(t,.12,.16,1700)}
  if(layers>4)for(const[q,m]of C2)if(q===s){tone(m,t,.5,.05,'sine');tone(m+12,t,.3,.02,'sine')}
  if(layers>5&&b%2===0&&b!==4&&b!==12)tone(c[(b/2)%3]+12,t,.12,.03,'sawtooth',0,1900);
  next+=60/92/4;step++}}
function boot(){unmute();if(!ctx){ctx=new(window.AudioContext||webkitAudioContext)();const lim=ctx.createDynamicsCompressor();out=ctx.createGain();out.gain.value=.85;out.connect(lim);lim.connect(ctx.destination);nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l+(Math.random()<.0016?(Math.random()-.5)*3:0)}
  const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;rainF=ctx.createBiquadFilter();rainF.type='lowpass';rainF.frequency.value=5200;rainG=ctx.createGain();rainG.gain.value=.075;s.connect(rainF);rainF.connect(rainG);rainG.connect(out);s.start();tm=setInterval(sched,70)}if(ctx.state!=='running')ctx.resume()}
const live=g=>(...a)=>{if(ctx&&ctx.state==='running')g(ctx.currentTime,...a)};
return{boot,stop(){if(quiet)quiet.pause();if(ctx)ctx.suspend()},layers(n){layers=n},
 rain:live((t,v,under)=>{rainG.gain.setTargetAtTime(v*(under?.13:.075),t,.08);rainF.frequency.setTargetAtTime(under?1500:5200,t,.06)}),
 open:live(t=>{hiss(t,.12,.3,500,'bandpass',1,1800);tone(58,t,.12,.16,'sine',70)}),
 step:live(t=>{tone(52+Math.random()*3,t,.07,.09,'sine',44);hiss(t,.05,.05,900)}),
 honk:live((t,k)=>{for(let i=0;i<(k||2);i++){tone(70,t+i*.15,.12,.13,'sawtooth',64,1400);tone(65,t+i*.15,.12,.08,'square',60,1200)}}),
 swoosh:live(t=>{hiss(t,.5,.5,2600,'bandpass',.6,350);hiss(t+.03,.3,.35,5000,'highpass')}),
 block:live((t,good)=>{for(let i=0;i<6;i++)hiss(t+i*.03,.05,.2,700+i*250,'bandpass',2);if(good)[77,81,84].forEach((m,i)=>tone(m,t+i*.06,.25,.12))}),
 hit:live(t=>{hiss(t,.35,.55,1300,'bandpass',.5,300);tone(72,t,.3,.2,'triangle',48);tone(60,t+.1,.3,.1,'square',45,900)}),
 puff:live(t=>{tone(45,t,.8,.14,'triangle',62)}),spit:live(t=>{hiss(t,.35,.4,900,'bandpass',1,3200);tone(70,t,.1,.15,'sine',50)}),
 bub:live(t=>{for(let i=0;i<3;i++)tone(60+Math.random()*12,t+i*.09,.06,.12,'sine',80)}),
 talk:live((t,lo)=>{for(let i=0;i<4;i++)tone((lo?40:64)+Math.random()*7,t+i*.075,.06,.07,'triangle',(lo?44:70))}),
 light:live(t=>{for(let i=0;i<3;i++)tone(50,t+i*.09,.04,.1,'square',49,2400);[65,69,72,76,81].forEach((m,i)=>tone(m,t+.28+i*.055,.6,.1))}),
 creak:live(t=>{tone(50,t,.5,.1,'sawtooth',57,700)}),pour:live(t=>{hiss(t,.7,.6,1100,'lowpass',.5)}),
 out:live(t=>{[65,62,58,53].forEach((m,i)=>tone(m,t+i*.17,.3,.16,'triangle'));hiss(t,.6,.2,3000,'highpass')}),
 win:live(t=>{[65,69,72,77,81,84,89].forEach((m,i)=>{tone(m,t+i*.09,.7,.13);tone(m-12,t+i*.09,.5,.07,'square',0,1800)})}),
 gulp:live(t=>{for(let i=0;i<3;i++)tone(38,t+i*.32,.2,.35,'sine',52)})}
})();
