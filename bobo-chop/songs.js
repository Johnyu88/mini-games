// 歌單，照難度排：每一首多教一個新招。要加歌、換歌，改這個檔就好，遊戲程式不用動。
//
// 音樂來源：「原創」是為這個遊戲寫的。其他是公有領域的老曲子（民謠，或作曲者過世超過 100 年），
// 旋律自己編、全部用程式合成，沒有用到任何人的錄音。
//
// 換成自己的歌：把 mp3 放在這個資料夾，那首歌加上
//   audio:'我的歌.mp3', offset:0.35      offset 是第一拍在第幾秒
//   bpm 改成那首歌的速度，bars 照拍子排；剁中的音不合的話加 hitTone:false
//
// bars 一格字串是一小節，一小節有 16 小格（0 到 15，第一拍 0、第二拍 4……）
//   c0:E4    啵啵先唱這個音，玩家不用剁
//   t0:E4    單剁，剁中會發出這個音
//   h0-8:E4  按住，第 0 格按、第 8 格放
//   x12      撐傘騙人的，不能剁
//   s0:E4    點菜：啵啵指定的菜，要切        w0:E4  別的菜，不能切（切什麼每次隨機）
//   m0-16    連點狂剁，從第 0 格到第 16 格
//   f0:E4    滑一下，把牠掃飛
//   d0-16    停電，這段看不到譜，用聽的
//   b0:E4    只有配樂唱，玩家不用管
//   B0:C5    最後一下
// tut 是這首歌教新招用的一小節，開唱前先示範、再讓玩家練
// speed:[[9,1.15]] 是從第 9 小節開始變成 1.15 倍快
(()=>{
const K=s=>s.replace(/\b[tf](?=\d)/g,'c').replace(/\bh(\d+)-\d+/g,'c$1');                 // 變成啵啵先唱
const sw=(s,at,k)=>s.replace(/\bt(\d+)/g,(m,n)=>at.includes(+n)?k+n:m);
const O=(s,...bad)=>sw(s,bad,'w').replace(/\bt(?=\d)/g,'s');                              // 變成點菜，bad 是別的菜
const X=(s,...at)=>sw(s,at,'x'),F=(s,...at)=>sw(s,at,'f'),D=s=>'d0-16 '+s;
// 兩隻老虎
const T1='t0:C5 t4:D5 t8:E5 t12:C5',T2='t0:E5 t4:F5 t8:G5',T3='t0:G5 b2:A5 t4:G5 b6:F5 t8:E5 t12:C5',T4='t0:C5 t4:G4 t8:C5';
// 小星星
const A1='t0:C5 t4:C5 t8:G5 t12:G5',A2='t0:A5 t4:A5 h8-14:G5',A3='t0:F5 t4:F5 t8:E5 t12:E5',A4='t0:D5 t4:D5 h8-14:C5',A5='t0:G5 t4:G5 t8:F5 t12:F5',A6='t0:E5 t4:E5 h8-14:D5';
// 快樂頌
const J1='t0:E5 t4:E5 t8:F5 t12:G5',J2='t0:G5 t4:F5 t8:E5 t12:D5',J3='t0:C5 t4:C5 t8:D5 t12:E5',J4='t0:E5 b6:D5 h8-14:D5',J5='t0:D5 b6:C5 h8-14:C5',J6='t0:D5 t4:D5 t8:E5 t12:C5',J7='t0:D5 t4:E5 b6:F5 t8:E5 t12:C5',J8='t0:D5 t4:E5 b6:F5 t8:E5 t12:D5',J9='t0:C5 t4:D5 h8-14:G4';
// 命運：三短一長，長的那下用滑的
const M1='t2:G4 t4:G4 t6:G4 f8:Eb4',M2='t2:F4 t4:F4 t6:F4 f8:D4';
// 康康舞
const N1='t0:C5 t8:D5 b10:F5 t12:E5 b14:D5',N2='t0:G5 t4:G5 t8:G5 b10:A5 t12:E5 b14:F5',N3='t0:D5 t4:D5 t8:D5 b10:F5 t12:E5 b14:D5',N4='t0:C5 b2:C6 t4:B5 b6:A5 t8:G5 b10:F5 t12:E5 b14:D5';
const fast=s=>s.replace(/\bb(?=\d)/g,'t');
// 山魔王
const H1='t0:A4 b2:B4 t4:C5 b6:D5 t8:E5 b10:C5 t12:E5',H2='t0:D#5 b2:B4 t4:D#5 t8:D5 b10:Bb4 t12:D5',H3='t0:A4 b2:B4 t4:C5 b6:D5 t8:E5 b10:C5 t12:E5 b14:A5',H4='t0:G5 b2:E5 t4:C5 b6:E5 h8-14:G5';
// 威廉泰爾
const W1='t0:G4 b2:G4 b3:G4 t4:G4 b6:G4 b7:G4 t8:C5 t10:D5 t12:E5 b14:G4 b15:G4',W2='t0:G4 b2:G4 b3:G4 t4:G4 b6:G4 b7:G4 t8:C5 b10:E5 t12:D5 b14:B4',W4='t0:C5 t4:E5 b6:D5 t8:C5',W5='t0:E5 b2:E5 b3:E5 t4:E5 b6:E5 b7:E5 t8:E5 t10:F5 t12:E5',W6='t0:D5 b2:D5 b3:D5 t4:D5 b6:D5 b7:D5 t8:D5 t10:E5 t12:D5';
window.SONGS=[
{id:'tiger',tut:'t0:C5 t4:D5 t8:E5 t12:C5',name:'兩隻老虎',by:'法國民謠',level:1,teach:'先聽啵啵唱，再照著剁',bpm:108,style:'uke',chords:'C',scale:'C5 D5 E5 G5 A5',bars:[
'',K(T1),T1,K(T2),T2,K(T3),T3,K(T4),T4,T1,T1,T2,T2,T3,T3,T4,T4,'','B0:C6']},
{id:'star',tut:'h0-6:C5 h8-14:E5',name:'小星星',by:'法國民謠',level:2,teach:'長條要按住，到尾巴才放',bpm:112,style:'uke',chords:'C C F F F G C G C G C F F G',scale:'C5 D5 E5 G5 A5',bars:[
'',K(A1),A1,K(A2),A2,A3,A4,A5,A6,A5,A6,A1,A2,A3,A4,A1,A2,A3,A4,'','B0:C6']},
{id:'slow',tut:'t0:C5 x4 t8:E5 x12',name:'慢慢來比較快',by:'原創',level:3,teach:'撐傘的是騙你的，別剁',bpm:104,style:'uke',chords:'C C Am Am F F G G',scale:'C5 D5 E5 G5 A5',bars:[
'',
'c0:E4 c4:G4 c8:A4 c12:G4',
't0:E4 t4:G4 t8:A4 t12:G4',
'c0:E4 c4:D4 c8:C4',
't0:E4 t4:D4 t8:C4',
'c0:E4 c4:G4 c8:C5 c10:A4 c12:G4',
't0:E4 t4:G4 t8:C5 t10:A4 t12:G4',
'c0:A4 c4:G4 c8:D4',
't0:A4 t4:G4 t8:D4 x12',
't0:E4 t4:E4 t8:G4 t12:A4',
't0:C5 t4:A4 h8-14:G4',
'h0-6:E4 t8:G4 x12',
'h0-8:C4 t12:E4',
'c0:C5 c2:C5 c4:A4 c8:G4',
't0:C5 t2:C5 t4:A4 t8:G4',
'c0:A4 c4:A4 c6:G4 c8:E4 c12:D4',
't0:A4 t4:A4 t6:G4 t8:E4 x12',
't0:E4 t4:G4 x8 t12:G4',
't0:A4 t2:G4 t4:E4 t8:G4 t12:A4',
't0:C5 t4:A4 t6:G4 t8:E4',
't0:D4 t4:E4 t8:G4 x12',
't0:C5 x4 t8:A4 x12',
't0:E4 t4:G4 t8:A4 t10:A4 t12:G4',
'',
'B0:C5']},
{id:'joy',tut:'s0:C5 w4:D5 s8:E5 w12:D5',name:'快樂頌',by:'貝多芬',level:4,teach:'啵啵點什麼菜，就只切什麼',bpm:122,style:'market',chords:'C C G G C G C G C C G G G C C G C C G G G C G C C',scale:'C5 D5 E5 G5 A5',bars:[
'',K(J1),J1,K(J2),J2,J3,J4,O(J1),O(J2,8),O(J3,4),J5,J6,J7,J8,J9,O(J1,4,12),O(J2,0,8),O(J3,8),J5,X(J6,12),J7,X(J8,8),J9,O(J1,8),O(J2,4),O(J3,0,12),J5,'','B0:C6']},
{id:'night',tut:'m0-12',name:'夜市人擠人',by:'原創',level:5,teach:'看到黃色長條就連點，越快越好',bpm:126,style:'market',chords:'Am Am F F G G Em Em',scale:'A4 C5 D5 E5 G5',bars:[
'',
'c0:A4 c4:A4 c6:C5 c8:D5 c12:C5',
't0:A4 t4:A4 t6:C5 t8:D5 t12:C5',
'c0:E5 c4:D5 c6:C5 c10:A4',
't0:E5 t4:D5 t6:C5 t10:A4',
'c0:G4 c2:G4 c4:A4 c8:C5 c10:C5 c12:D5',
't0:G4 t2:G4 t4:A4 t8:C5 t10:C5 t12:D5',
'c0:E5 c6:D5 c12:C5',
't0:E5 t6:D5 t12:C5',
't0:A4 t4:C5 t8:D5 x12',
't0:E5 t4:D5 t6:C5 h8-14:A4',
't0:A4 t2:C5 t4:D5 x8 t12:E5',
'm0-16',
'h0-8:A4 t12:A4',
'c0:A4 c3:C5 c6:D5 c8:E5 c12:D5',
't0:A4 t3:C5 t6:D5 t8:E5 t12:D5',
'c0:G5 c4:E5 c6:D5 c8:C5 c10:D5',
't0:G5 t4:E5 t6:D5 t8:C5 t10:D5',
'x0 t4:D5 t8:E5 t12:D5',
't0:C5 x4 t8:A4 t10:C5 t12:D5',
't0:E5 t2:D5 t4:C5 t8:D5 t12:G4',
'm0-16',
's0:A4 s4:D5 w8:E5 s12:D5',
't0:A4 t3:C5 t6:D5 t8:E5 t10:G5 t12:E5',
's0:D5 w4:C5 s8:E5 s12:G4',
'm0-16',
't0:A4 t4:C5 t8:D5 t10:E5 t12:D5',
'',
'B0:A5']},
{id:'fate',tut:'f0:C5 f8:E5',name:'命運交響曲',by:'貝多芬',level:6,teach:'有箭頭的要滑，把牠掃飛',bpm:116,style:'march',chords:'Cm Cm G G Cm Cm Cm G',scale:'C5 D5 Eb5 G5 Ab5',bars:[
'',K(M1),M1,K(M2),M2,'t2:G4 t4:G4 t6:G4 t8:Eb4 b10:Ab4 b12:Ab4 b14:Ab4','f0:G4 b10:Eb5 b12:Eb5 b14:Eb5','f0:C5 t8:G4 t12:G4','f0:D5 t8:G4 t12:B4',
's0:C5 s4:D5 w8:Eb5 s12:D5','s0:C5 w4:G4 s8:Ab4 s12:G4',M2,'m0-16',M1,'t0:Eb5 t4:D5 f8:C5','t0:Eb5 x4 f8:C5',M2,
'c0:C5 c3:C5 c6:D5 c8:Eb5','t0:C5 t3:C5 t6:D5 f8:Eb5',M2,'t0:B4 t4:D5 f8:G4',M1,'f0:G4 t8:Eb5 t12:Eb5','m0-16',M2,'','B0:C5']},
{id:'cancan',tut:'t0:C5 t2:D5 t4:E5 t8:G5 t10:E5 t12:C5',name:'康康舞曲',by:'奧芬巴哈',level:7,teach:'一拍會塞兩下，手要快',bpm:140,style:'march',chords:'C C C C G G C C '+Array(5).fill('C C G C').join(' '),scale:'C5 D5 E5 G5 A5',bars:[
'',K(N1),N1,K(N2),N2,K(N3),N3,K(N4),N4,
fast(N1),N2+' t10:A5',fast(N3),N4,
O(N1,8),O(N2,8),O(N3,0,12),'m0-16',
F(N1,0),F(N2,12),fast(N3),F(N4,12),
fast(N1),fast(N2),X(N3,12),fast(N4),
'h0-6:C5 t8:D5 t10:F5 t12:E5 t14:D5',fast(N2),fast(N3),'m0-16','','B0:C6']},
{id:'king',tut:'t0:A4 t4:C5 t8:E5 t12:C5',name:'山魔王的宮殿',by:'葛利格',level:8,teach:'會越來越快，撐住',bpm:100,speed:[[9,1.15],[13,1.3],[17,1.5],[21,1.68]],style:'march',chords:'Am',scale:'A4 C5 D5 E5 G5',bars:[
'',K(H1),H1,K(H2),H2,fast(H1),fast(H2),fast(H3),H4,
H1,fast(H2),X(H3,12),H4,
O(H1,8),O(H2,4),O(H3,0,12),H4,
X(H1,12),F(H2,12),F(H3,12),'m0-16',
H1,H2,F(H3,12),H4,H1,'m0-16','','B0:A5']},
{id:'tell',tut:'d0-16 t0:C5 t4:E5 t8:G5 t12:E5',name:'威廉泰爾',by:'羅西尼',level:9,teach:'會停電，看不到就用聽的',bpm:136,style:'march',chords:'C C C G C G C C Am G Am G C G C C C G C C Am G Am G C G C C',scale:'C5 D5 E5 G5 A5',bars:[
'',K(W1),W1,K(W2),W2,W1,W2,W1,W4,
W5,W6,F(W5,12),F(W6,12),
D(W1),D(W2),D(W1),D(W4),
O('t0:G4 t4:G4 t8:C5 t12:E5',4),O('t0:G4 t4:G4 t8:C5 t12:D5',0,12),O('t0:G4 t4:G4 t8:C5 t12:E5',8),'m0-16',
X(W5,8),W6,D(W5),D(W6),
W1,W2,F(W1,12),W4,'','B0:C6']},
{id:'soup',name:'今晚沒有魚湯',by:'原創',level:10,teach:'全部一起來，祝你好運',bpm:148,style:'march',chords:'Dm Dm Bb Bb C C A A',scale:'D5 F5 G5 A5 C6',bars:[
'',
'c0:D5 c2:D5 c4:F5 c8:D5 c10:D5 c12:G5',
't0:D5 t2:D5 t4:F5 t8:D5 t10:D5 t12:G5',
'c0:A5 c4:G5 c6:F5 c8:G5 c12:D5',
't0:A5 t4:G5 t6:F5 t8:G5 t12:D5',
'c0:C5 c2:D5 c4:F5 c6:D5 c8:G5 c12:F5',
't0:C5 t2:D5 t4:F5 t6:D5 t8:G5 t12:F5',
'c0:E5 c6:E5 c8:G5 c12:A5',
't0:E5 t6:E5 t8:G5 t12:A5',
't0:D5 t2:D5 t4:F5 x8 t12:D5',
't0:G5 t4:F5 x8 x12',
't0:D5 t2:F5 t4:G5 f8:A5 t12:G5',
't0:F5 t2:D5 t4:C5 t8:D5 x12',
'm0-16',
'h0-6:D5 t8:D5 t12:F5',
'c0:A5 c3:A5 c6:G5 c8:F5 c11:F5 c14:D5',
't0:A5 t3:A5 t6:G5 t8:F5 t11:F5 t14:D5',
'h0-6:C5 t8:F5 x12',
'x0 t4:G5 t6:F5 t8:D5 t12:C5',
's0:D5 s4:G5 w8:G5 s12:F5',
'w0:D5 s4:F5 s8:D5 w12:C5',
't0:E5 t2:E5 t4:G5 t8:A5 t10:A5 t12:G5',
'm0-16',
't0:D5 t4:F5 t6:G5 t8:A5 t12:C6',
't0:A5 t3:G5 t6:F5 f8:D5 t12:F5',
'd0-16 t0:G5 t4:D5 t8:F5 t12:D5',
'd0-16 t0:D5 t4:F5 t8:A5 t12:F5',
'm0-16',
't0:A5 t3:A5 t6:G5 t8:F5 t10:G5 t12:A5',
't0:C6 t4:A5 t8:G5 t10:F5 f12:E5',
'',
'B0:D6']}
];
})();
