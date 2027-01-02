// 畫面分三步：先排像素圖，再算每盞燈照到哪裡，最後加水面倒影、漣漪和雨。
'use strict';
const GFX=(()=>{
let gl,cv,G={},W=0,H=0,ground=0,buf,n=0,V,scale=1;const MAXL=16,MAXQ=900,F=12;
const common=`#version 300 es
precision highp float;precision highp int;
uniform vec2 res;uniform float gnd,time,cam;uniform int nL;uniform vec4 Lp[${MAXL}],Lc[${MAXL}];
float bayer(vec2 p){ivec2 q=ivec2(p)&3;int a=(q.x^q.y)&1,b=q.y&1,c=((q.x>>1)^(q.y>>1))&1,d=(q.y>>1)&1;return (float(a*8+b*4+c*2+d)+.5)/16.;}
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float band(float v,float k,vec2 p){return floor(v*k+bayer(p))/k;}
float cone(vec4 c,vec2 d){if(c.w==0.)return 1.;vec2 u=-d/max(length(d),.01);return smoothstep(.80,.97,u.x*c.w)+.15*smoothstep(16.,0.,length(d));}
`;
const VS=`#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform vec2 res;out vec2 uv;out vec4 B,C;
void main(){uv=a.zw;B=b;C=c;gl_Position=vec4(a.xy/res*2.-1.,0,1);}`;
const FS0=`#version 300 es
precision highp float;uniform sampler2D tC,tN;in vec2 uv;in vec4 B,C;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void main(){ivec2 q=ivec2(uv);vec4 c=texelFetch(tC,q,0);if(c.a<.5)discard;ivec2 f=ivec2(gl_FragCoord.xy);if(C.a<1.&&float((f.x*3+f.y*5)%8)/8.>=C.a)discard;
vec4 n=texelFetch(tN,q,0);if(B.w<0.)n.x=1.-n.x;o0=vec4(mix(c.rgb*C.rgb,vec3(1),B.z),B.x);o1=vec4(n.xy,clamp(n.z*B.y+max(0.,B.y-1.)*.5,0.,1.),1);}`;
const QV=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;
const FS1=common+`uniform sampler2D gA,gN;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy;ivec2 q=ivec2(p);if(p.y>gnd){o=vec4(0);return;}vec4 a=texelFetch(gA,q,0),n=texelFetch(gN,q,0);
 if(a.a<.05){float y=p.y/gnd,cl=ns(vec2((p.x+cam*.12)*.018+time*.05,p.y*.035))*.6+ns(vec2((p.x+cam*.12)*.05+time*.09,p.y*.09))*.4;vec3 s=mix(vec3(.045,.05,.13),vec3(.16,.15,.30),band(clamp(y*.8+cl*.5-.2,0.,1.),7.,p));o=vec4(s,1);return;}
 if(a.a<.3){o=vec4(a.rgb*(.8+n.z*.5),1);return;}
 vec3 N=normalize(vec3(n.xy*2.-1.,.75));vec3 L=(a.a>.9?vec3(.36,.37,.50):vec3(.20,.24,.43))*(.8-.35*N.y);
 for(int i=0;i<nL;i++){vec2 d=Lp[i].xy-p;float r=length(d)/Lp[i].w;if(r>=1.)continue;float v=(1.-r)*(1.-r)*max(0.,dot(N,normalize(vec3(d,Lp[i].z))))*cone(Lc[i],d)*2.;
  if(i<3&&a.a<.75){float len=length(d);vec2 s=d/max(len,.01)*min(len,40.)/13.,t=p+s*bayer(p);float oc=0.;for(int k=0;k<13;k++){t+=s;if(texelFetch(gA,ivec2(t),0).a>.9)oc+=1.;}v*=1.-.72*min(1.,oc/2.);}
  L+=Lc[i].rgb*band(v,7.,p);}
 float mx=max(L.r,max(L.g,L.b));L*=(a.a>.9?.98:1.12)/(1.+.42*mx);vec3 c=a.rgb*L*1.15+a.rgb*n.z*.72*(1.-.25*min(1.,mx));o=vec4(c,1);}`;
const FS2=common+`uniform sampler2D tS;uniform float rain;uniform vec3 pud[4];out vec4 o;
vec3 S(vec2 q){return texelFetch(tS,ivec2(clamp(q,vec2(0),vec2(res.x-1.,gnd-1.))),0).rgb;}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec3 c;
 if(p.y<gnd)c=S(p);else{float dy=p.y-gnd,wx=p.x+cam;vec2 w=vec2(wx,dy);
  float m=ns(w*vec2(.022,.07))*.65+ns(w*vec2(.06,.19)+9.)*.35;float pd=smoothstep(.50,.53,m);
  for(int i=0;i<4;i++){float e=length(vec2((wx-pud[i].x)/pud[i].y,(dy-2.)/(pud[i].y*.34)));if(pud[i].z>0.)pd=max(pd,step(e,1.+.12*ns(w*.2)));}
  vec2 of=vec2(0);float ring=0.;
  for(int k=0;k<2;k++){vec2 cs=k==0?vec2(23,12):vec2(31,17),g=floor(w/cs);float t0=time*(1.1+.3*float(k))+h1(g+float(k)*7.)*9.,ti=floor(t0),t=fract(t0);vec2 ce=(g+.25+.5*vec2(h1(g+ti),h1(g-ti+3.)))*cs,d=(w-ce)*vec2(1,2.1);float l=length(d),x=1.-smoothstep(0.,1.3,abs(l-t*10.));x*=(1.-t);ring+=x;of+=d/max(l,.5)*x*2.5;}
  ring*=rain;of*=rain;float j=h1(vec2(floor(wx/2.),floor(dy/1.)));
  vec3 mir=S(vec2(p.x+of.x+sin(dy*.55+time*2.2)*(.4+dy*.012),gnd-1.-dy+of.y));
  vec3 rough=(S(vec2(p.x+(j-.5)*5.,gnd-1.-dy*.72-j*7.))+S(vec2(p.x+(j-.5)*9.,gnd-1.-dy*.9-j*16.))+S(vec2(p.x-(j-.5)*3.,gnd-1.-dy*1.05+j*12.)))/3.;
  float sp=h1(floor(w));vec3 base=vec3(.075,.085,.135)*(.75+.5*sp);float row=floor(pow(dy,.72)/3.2),seam=fract(pow(dy,.72)/3.2);if(seam<.16/(1.+dy*.02)+.05)base*=.45;if(dy<2.)base=vec3(.16,.17,.22);
  vec3 gl=vec3(.22,.26,.42);for(int i=0;i<nL;i++){vec2 d=vec2(Lp[i].x-p.x,min(Lp[i].y-gnd,0.)*.8-dy*1.3);float r=length(d)/(Lp[i].w*1.05);if(r<1.){float k=Lc[i].w==0.?1.:smoothstep(-.1,.5,-d.x/max(length(d),1.)*Lc[i].w);gl+=Lc[i].rgb*band((1.-r)*(1.-r)*k*1.6,6.,p);}}
  float fade=1.-.45*clamp(dy/(res.y-gnd),0.,1.);
  c=base*gl*1.5+mix(rough*.42,mir*.86+vec3(.01,.015,.03),pd)*fade;c+=ring*(.05+dot(mir,vec3(.33))*.5)*mix(.4,1.,pd);c+=step(.992,sp)*rough*.6;}
 vec3 air=vec3(0);for(int i=0;i<nL;i++){vec2 d=Lp[i].xy-p;if(p.y>gnd)d.y=Lp[i].y-(2.*gnd-p.y);float r=length(d)/(Lp[i].w*.8);if(r<1.)air+=Lc[i].rgb*pow(1.-r,2.2)*cone(Lc[i],d);}
 float k=p.y>gnd?.25:1.;c+=vec3(band(air.r*.3,12.,p),band(air.g*.3,12.,p),band(air.b*.3,12.,p))*k*.75;
 float ra=0.;for(int i=0;i<3;i++){float f=float(i),cw=9.+f*5.,xs=p.x+cam*(.5+f*.35)+p.y*(.13+f*.03)+f*31.,cx=floor(xs/cw),h=h1(vec2(cx,f*17.));if(floor(mod(xs,cw))==floor(h*cw)){float L=90.+f*40.,y=mod(p.y-time*(330.+f*110.)*(.85+h*.3)+h*977.,L);if(y<7.+f*6.)ra+=.35+f*.22;}}
 c+=ra*rain*(vec3(.13,.16,.24)+air*.55);
 vec2 u=p/res-.5;c*=1.-.55*dot(u,u);o=vec4(pow(clamp(c,0.,1.),vec3(.93)),1);}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);const u={},k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<k;i++){const nm=gl.getActiveUniform(p,i).name;u[nm.replace('[0]','')]=gl.getUniformLocation(p,nm)}return{p,u}}
function tex(w,h,data){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data||null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
function init(canvas,atlas){cv=canvas;gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return false;
 G.s=prog(VS,FS0);G.l=prog(QV,FS1);G.f=prog(QV,FS2);G.tC=tex(atlas.W,atlas.H,atlas.col);G.tN=tex(atlas.W,atlas.H,atlas.nrm);
 V=new Float32Array(MAXQ*6*F);G.va=gl.createVertexArray();gl.bindVertexArray(G.va);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,V.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,F*4,i*16)}G.v0=gl.createVertexArray();return true}
function size(cw,ch,dpr){const pw=cw*dpr,ph=ch*dpr;scale=Math.max(1,Math.floor(Math.min(pw/176,ph/190)));W=Math.ceil(pw/scale);H=Math.ceil(ph/scale);ground=Math.round(H*(H>W?.67:.76));cv.width=W;cv.height=H;cv.style.width=W*scale/dpr+'px';cv.style.height=H*scale/dpr+'px';
 for(const k of['a','n','s2'])if(G[k])gl.deleteTexture(G[k]);G.a=tex(W,H);G.n=tex(W,H);G.s2=tex(W,H);G.fb=G.fb||gl.createFramebuffer();G.fb2=G.fb2||gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,G.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,G.a,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,G.n,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
 gl.bindFramebuffer(gl.FRAMEBUFFER,G.fb2);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,G.s2,0);
 return{W,H,ground,px:scale/dpr}}
// 排一張圖。lit：0.2 遠景、0.5 牆、0.6 不擋光、1 擋光的東西
function spr(s,x,y,o){if(n>=MAXQ)return;x=Math.round(x);y=Math.round(y);o=o||{};const w=o.w||s.w,h=o.h||s.h;if(x>W||x+w<0||y>H||y+h<0)return;const sw=o.sw||s.w,sh=o.sh||s.h,f=o.flip,u0=f?s.x+sw:s.x,u1=f?s.x:s.x+sw,t=o.tint||[1,1,1],q=[[x,y,u0,s.y],[x+w,y,u1,s.y],[x,y+h,u0,s.y+sh],[x,y+h,u0,s.y+sh],[x+w,y,u1,s.y],[x+w,y+h,u1,s.y+sh]];let k=n*6*F;for(const v of q){V[k++]=v[0];V[k++]=v[1];V[k++]=v[2];V[k++]=v[3];V[k++]=o.lit??1;V[k++]=o.pow??1;V[k++]=o.flash||0;V[k++]=f?-1:1;V[k++]=t[0];V[k++]=t[1];V[k++]=t[2];V[k++]=o.a??1}n++}
const LP=new Float32Array(MAXL*4),LC=new Float32Array(MAXL*4),PD=new Float32Array(12);
function frame(e){const bind=(u,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)};gl.viewport(0,0,W,H);
 gl.bindFramebuffer(gl.FRAMEBUFFER,G.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(G.s.p);gl.uniform2f(G.s.u.res,W,H);bind(G.s.u.tC,G.tC,0);bind(G.s.u.tN,G.tN,1);gl.bindVertexArray(G.va);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,V.subarray(0,n*6*F));gl.drawArrays(gl.TRIANGLES,0,n*6);n=0;
 const L=e.lights.filter(l=>l.x>-l.r&&l.x<W+l.r).slice(0,MAXL);LP.fill(0);LC.fill(0);L.forEach((l,i)=>{LP.set([l.x,l.y,l.z||22,l.r],i*4);LC.set([l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i,l.dir||0],i*4)});
 gl.bindVertexArray(G.v0);for(const[P,fb]of[[G.l,G.fb2],[G.f,null]]){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(P.p);const u=P.u;gl.uniform2f(u.res,W,H);gl.uniform1f(u.gnd,ground);gl.uniform1f(u.time,e.t);gl.uniform1f(u.cam,e.cam);gl.uniform1i(u.nL,L.length);gl.uniform4fv(u.Lp,LP);gl.uniform4fv(u.Lc,LC);if(fb){bind(u.gA,G.a,0);bind(u.gN,G.n,1)}else{bind(u.tS,G.s2,0);gl.uniform1f(u.rain,e.rain);PD.fill(0);e.pud.slice(0,4).forEach((p,i)=>PD.set([p.x,p.r,1],i*3));gl.uniform3fv(u.pud,PD)}gl.drawArrays(gl.TRIANGLES,0,3)}}
return{init,size,spr,frame}})();
