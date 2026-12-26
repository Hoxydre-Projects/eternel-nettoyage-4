import{m as vt}from"./commun-GXI5Y7BK.js";import{c as we,e as ee}from"./commun-URRXLMAL.js";import{m as Z}from"./commun-642U7NGE.js";import"./commun-3I6VS67R.js";vt();var qe=`.waves {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.waves__canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
`;var gt={solid:0,dashed:1},P=12,bt=4,xt=2.2,Be=640,Ee=64,wt=Ee*Math.sqrt(Math.PI/2)/Be,He=16e5,yt=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 uView;
uniform float uRatio;
uniform vec2 uAxis;
uniform float uSpacing;
uniform float uStep;
uniform vec2 uStart;
uniform float uAmplitude;
uniform vec2 uFrequency;
uniform vec2 uDrift;
uniform float uTwist;
uniform uint uSeed;
uniform sampler2D uField;
uniform ivec2 uFieldSize;
uniform float uCell;
uniform float uLimit;
uniform float uReach;
uniform float uReveal;
uniform float uBand;
out float vAcross;
out float vAlong;
out float vEnergy;
out float vShow;
out float vPhase;

const vec2 GRADIENTS[12] = vec2[12](
  vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0),
  vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 0.0),
  vec2(0.0, 1.0), vec2(0.0, -1.0), vec2(0.0, 1.0), vec2(0.0, -1.0)
);

vec2 gradient(vec2 cell) {
  uvec2 q = uvec2(ivec2(cell) + 65536) + uvec2(uSeed * 7919u, uSeed * 104729u);
  q = 1103515245u * ((q >> 1u) ^ q.yx);
  uint n = 1103515245u * (q.x ^ (q.y >> 3u));
  return GRADIENTS[(n >> 16u) % 12u];
}

float ease(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float perlin(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  float n00 = dot(gradient(i), f);
  float n10 = dot(gradient(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float n01 = dot(gradient(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float n11 = dot(gradient(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  vec2 u = vec2(ease(f.x), ease(f.y));
  return mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y);
}

vec2 node(ivec2 cell) {
  return texelFetch(uField, clamp(cell, ivec2(0), uFieldSize - 1), 0).xy;
}

void weights(float f, out vec4 w, out vec4 d) {
  float g = 1.0 - f;
  float f2 = f * f;
  float f3 = f2 * f;
  w = vec4(g * g * g, 3.0 * f3 - 6.0 * f2 + 4.0, -3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0, f3) / 6.0;
  d = vec4(-g * g, 3.0 * f2 - 4.0 * f, -3.0 * f2 + 2.0 * f + 1.0, f2) * 0.5;
}

vec2 field(vec2 point, out mat2 slope) {
  vec2 t = point / uCell;
  vec2 base = floor(t);
  vec2 f = t - base;
  vec4 wx;
  vec4 dx;
  vec4 wy;
  vec4 dy;
  weights(f.x, wx, dx);
  weights(f.y, wy, dy);
  ivec2 origin = ivec2(base) - 1;
  vec2 value = vec2(0.0);
  vec2 alongX = vec2(0.0);
  vec2 alongY = vec2(0.0);
  for (int j = 0; j < 4; j++) {
    vec2 row = vec2(0.0);
    vec2 rowSlope = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 tap = node(origin + ivec2(i, j));
      row += tap * wx[i];
      rowSlope += tap * dx[i];
    }
    value += row * wy[j];
    alongX += rowSlope * wy[j];
    alongY += row * dy[j];
  }
  float size = length(value);
  float scale = size > 0.0001 ? uLimit * tanh(size / uLimit) / size : 1.0;
  slope = mat2(alongX, alongY) * (scale / uCell);
  return value * scale;
}

vec2 wave(vec2 rest) {
  float turn = perlin(rest * uFrequency + uDrift) * 12.0 * uTwist;
  vec2 local = rest + vec2(cos(turn), sin(turn) * 0.5) * uAmplitude;
  return uView * 0.5 + vec2(local.x * uAxis.x - local.y * uAxis.y, local.x * uAxis.y + local.y * uAxis.x);
}

void main() {
  int index = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float u = uStart.x + float(gl_InstanceID) * uSpacing;
  float v = uStart.y + float(index) * uStep;
  vec2 flowing = wave(vec2(u, v));
  vec2 bend = wave(vec2(u, v + uStep)) - wave(vec2(u, v - uStep));
  mat2 slope;
  vec2 shift = field(flowing, slope);
  vec2 point = flowing + shift;
  float energy = length(shift);
  vec2 tangent = bend + slope * bend;
  float span = max(length(tangent), 0.0001);
  vec2 normal = vec2(-tangent.y, tangent.x) / span;
  vec2 corner = point + normal * side * uReach / uRatio;
  vAcross = side * uReach;
  vAlong = v;
  vEnergy = energy;
  vShow = clamp((uReveal - abs(u)) / uBand, 0.0, 1.0);
  uint line = uint(gl_InstanceID) * 747796405u + uSeed * 2891336453u + 1u;
  line = ((line >> ((line >> 28u) + 4u)) ^ line) * 277803737u;
  vPhase = float((line >> 22u) ^ line) / 4294967295.0;
  vec2 clip = corner / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`,Et=`#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uRatio;
uniform float uHalf;
uniform float uThin;
uniform int uStyle;
uniform float uPeriod;
uniform float uFlow;
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uBase;
uniform float uHeat;
uniform float uFade;
uniform float uOpacity;
in float vAcross;
in float vAlong;
in float vEnergy;
in float vShow;
in float vPhase;
out vec4 outColor;

float smootherstep(float edge, float x) {
  float t = clamp(x / max(edge, 0.0001), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  float coverage = clamp(uHalf + 0.5 - abs(vAcross), 0.0, 1.0) * uThin;
  if (uStyle == 1) {
    float phase = (vAlong + uFlow) / uPeriod + vPhase;
    float blur = max(fwidth(phase), 0.0001);
    coverage *= clamp((0.25 - abs(fract(phase) - 0.5)) / blur + 0.5, 0.0, 1.0);
  }
  float heat = smoothstep(0.0, uHeat, vEnergy);
  vec2 uv = gl_FragCoord.xy / (uView * uRatio);
  float edge = uFade * 0.5;
  float mask = smootherstep(edge, uv.x) * smootherstep(edge, 1.0 - uv.x) * smootherstep(edge, uv.y) * smootherstep(edge, 1.0 - uv.y);
  float alpha = coverage * mix(uBase, 1.0, heat) * mask * vShow * uOpacity;
  outColor = vec4(mix(uColor, uAccent, heat) * alpha, alpha);
}`,M=(i,f,S)=>Math.min(S,Math.max(f,i)),ye=i=>{let f=M(i,0,1);return f*f*f*(f*(f*6-15)+10)},ze=(i,f,S)=>{let l=i.createShader(f);return l?(i.shaderSource(l,S),i.compileShader(l),i.getShaderParameter(l,i.COMPILE_STATUS)?l:(i.deleteShader(l),null)):null},Mt=i=>{let f=ze(i,i.VERTEX_SHADER,yt),S=ze(i,i.FRAGMENT_SHADER,Et),l=i.createProgram();if(!f||!S||!l)return null;if(i.attachShader(l,f),i.attachShader(l,S),i.linkProgram(l),i.deleteShader(f),i.deleteShader(S),!i.getProgramParameter(l,i.LINK_STATUS))return i.deleteProgram(l),null;let te={},ue=i.getProgramParameter(l,i.ACTIVE_UNIFORMS);for(let H=0;H<ue;H++){let z=i.getActiveUniform(l,H);z&&(te[z.name]=i.getUniformLocation(l,z.name))}return{program:l,uniforms:te}},St=({lineColor:i="#ffffff",accentColor:f,backgroundColor:S="transparent",lineStyle:l="solid",spacing:te=10,lineWidth:ue=1,rotation:H=0,amplitude:z=32,scale:je=1,twist:Ke=1,speed:$e=1,variation:Je=0,mouseInteraction:Qe=!0,mouseRadius:Ze=175,mouseStrength:et=1,bounce:tt=.5,returnDuration:nt=1.4,clickRipple:ot=!0,intro:it=!0,fade:rt=0,opacity:at=1,lightMode:st=!1,paused:ct=!1,dpr:ut,className:Me="",style:lt})=>{let Se=ee(null),Re=ee(null),le=ee(null),Te={lineColor:String(i),accentColor:f?String(f):"",lineStyle:gt[l]??0,spacing:Math.max(2,te),lineWidth:Math.max(.25,ue),rotation:H,amplitude:Math.max(0,z),scale:Math.max(.05,je),twist:Math.max(0,Ke),speed:$e,variation:Math.max(0,Math.round(Je)),mouseInteraction:Qe,mouseRadius:Math.max(20,Ze),mouseStrength:Math.max(0,et),bounce:M(tt,0,1),returnDuration:Math.max(.2,nt),clickRipple:ot,intro:it,fade:M(rt,0,1),opacity:M(at,0,1),lightMode:st,paused:ct,dpr:ut},w=ee(Te);return w.current=Te,we(()=>{let O=Se.current,_=Re.current,e=_?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!O||!_||!e)return;let ne=Mt(e);if(!ne)return;let a=ne.uniforms,Ae=e.createVertexArray(),B=e.createTexture();e.bindTexture(e.TEXTURE_2D,B),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_ALIGNMENT,1);let G=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),L=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,Pe=new Map,_e=t=>{let r=Pe.get(t);if(r)return r;let s=[1,1,1];if(G){G.clearRect(0,0,1,1),G.fillStyle="#ffffff",G.fillStyle=t,G.fillRect(0,0,1,1);let[u,c,m]=G.getImageData(0,0,1,1).data;s=[u/255,c/255,m/255]}return Pe.set(t,s),s},ft=t=>{let r=t.map(c=>Math.pow(c,2.2)),s=.2126*r[0]+.7152*r[1]+.0722*r[2],u=Math.min(1,.045/Math.max(s,1e-4));return r.map(c=>Math.pow(c*u,1/2.2))},v={width:1,height:1,ratio:1},n={cols:0,rows:0,shift:new Float32Array(0),speed:new Float32Array(0),top:0,bottom:-1,left:0,right:-1},o={x:0,y:0,sx:0,sy:0,vx:0,vy:0,inside:!1},F=[],y={flow:0,intro:w.current.intro&&!L?0:1},V=0,U=0,oe=!0,mt=t=>Math.max(12,t.mouseRadius*.5),dt=()=>{n.cols=Math.ceil(v.width/P)+2,n.rows=Math.ceil(v.height/P)+2,n.shift=new Float32Array(n.cols*n.rows*2),n.speed=new Float32Array(n.cols*n.rows*2),n.top=0,n.bottom=-1,n.left=0,n.right=-1,e.bindTexture(e.TEXTURE_2D,B),e.texImage2D(e.TEXTURE_2D,0,e.RG32F,n.cols,n.rows,0,e.RG,e.FLOAT,n.shift)},Le=(t,r,s,u)=>{let c=M(Math.floor(t/P),0,n.cols-1),m=M(Math.ceil(s/P),0,n.cols-1),R=M(Math.floor(r/P),0,n.rows-1),g=M(Math.ceil(u/P),0,n.rows-1),h=n.bottom<n.top;n.top=h?R:Math.min(n.top,R),n.bottom=h?g:Math.max(n.bottom,g),n.left=h?c:Math.min(n.left,c),n.right=h?m:Math.max(n.right,m)},ht=t=>{let r=w.current,s=1-Math.exp(-t/.045),u=o.sx+(o.x-o.sx)*s,c=o.sy+(o.y-o.sy)*s,m=1-Math.exp(-t/.06);o.vx+=((u-o.sx)/t-o.vx)*m,o.vy+=((c-o.sy)/t-o.vy)*m,o.sx=u,o.sy=c;let R=1-.85*r.bounce,g=4/(R*r.returnDuration),h=r.mouseRadius,T=Math.hypot(o.vx,o.vy),C=r.mouseInteraction&&o.inside&&!L?26e3*Math.tanh(T/1400)*r.mouseStrength:0;C>1&&Le(o.sx-h,o.sy-h,o.sx+h,o.sy+h);let I=[];for(let d=F.length-1;d>=0;d--){let b=F[d];b.age+=t;let D=b.age*Be,q=1-D/b.range;if(q<=0){F.splice(d,1);continue}let p=D+Ee*3;Le(b.x-p,b.y-p,b.x+p,b.y+p),I.push({x:b.x,y:b.y,front:D,power:150*g*q*Math.sqrt(q)/wt})}if(n.bottom<n.top)return!1;let Y=g*g,j=2*R*g,ae=Math.min(16,Math.max(1,Math.ceil(t/Math.min(1/120,.6/g)))),N=t/ae,me=T>.001?o.vx/T:0,de=T>.001?o.vy/T:0,{cols:x,shift:A,speed:W,left:k,right:he}=n,ve=0;for(let d=n.top;d<=n.bottom;d++){let b=d*P;for(let D=k;D<=he;D++){let q=D*P,p=(d*x+D)*2,ge=0,be=0;if(C>1){let E=Math.hypot(q-o.sx,b-o.sy);if(E<h){let J=ye(1-E/h)*C;ge+=me*J,be+=de*J}}for(let E of I){let J=q-E.x,Ve=b-E.y,Q=Math.hypot(J,Ve),xe=(Q-E.front)/Ee;if(Q>.001&&Math.abs(xe)<3){let ke=E.power*Math.exp(-xe*xe*2)*ye(Q/56);ge+=J/Q*ke,be+=Ve/Q*ke}}let se=A[p],ce=A[p+1],K=W[p],$=W[p+1];for(let E=0;E<ae;E++)K+=(ge-Y*se-j*K)*N,$+=(be-Y*ce-j*$)*N,se+=K*N,ce+=$*N;A[p]=se,A[p+1]=ce,W[p]=K,W[p+1]=$,ve=Math.max(ve,Math.abs(se)+Math.abs(ce)+(Math.abs(K)+Math.abs($))*.05)}}let pe=n.top,Ge=n.bottom-n.top+1;if(ve<.02&&C<=1&&!I.length){for(let d=n.top;d<=n.bottom;d++)A.fill(0,(d*x+k)*2,(d*x+he+1)*2),W.fill(0,(d*x+k)*2,(d*x+he+1)*2);n.top=0,n.bottom=-1}return e.bindTexture(e.TEXTURE_2D,B),e.texSubImage2D(e.TEXTURE_2D,0,0,pe,x,Ge,e.RG,e.FLOAT,A.subarray(pe*x*2,(pe+Ge)*x*2)),n.bottom>=n.top},ie=()=>{let t=w.current,r=t.rotation*Math.PI/180,s=Math.cos(r),u=Math.sin(r),c=mt(t),m=t.amplitude*1.1+c+t.spacing*2+8,R=(v.width*Math.abs(s)+v.height*Math.abs(u))/2+m,g=(v.width*Math.abs(u)+v.height*Math.abs(s))/2+m,h=Math.ceil(R/t.spacing),T=h*2+1,C=bt,I=Math.ceil(g*2/C)+1;T*I*2>He&&(I=Math.max(16,Math.floor(He/(T*2))),C=g*2/(I-1));let Y=t.lineWidth*v.ratio,j=Math.max(.5,Y/2),ae=j+1,N=y.intro,me=t.intro&&!L?(1-Math.pow(1-M(N/.7,0,1),3))*R*1.3:1e6,de=t.intro&&!L?ye((N-.1)/.9):1,x=_e(t.lineColor),A=t.lightMode?ft(x):x,W=t.accentColor?_e(t.accentColor):A,k=y.flow+t.variation*37.1;e.viewport(0,0,_.width,_.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(ne.program),e.bindVertexArray(Ae),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,B),e.uniform1i(a.uField,0),e.uniform2f(a.uView,v.width,v.height),e.uniform1f(a.uRatio,v.ratio),e.uniform2f(a.uAxis,s,u),e.uniform1f(a.uSpacing,t.spacing),e.uniform1f(a.uStep,C),e.uniform2f(a.uStart,-h*t.spacing,-g),e.uniform1f(a.uAmplitude,t.amplitude*de),e.uniform2f(a.uFrequency,.002/t.scale,.0015/t.scale),e.uniform2f(a.uDrift,k*.025,k*.0075),e.uniform1f(a.uTwist,t.twist),e.uniform1ui(a.uSeed,t.variation),e.uniform2i(a.uFieldSize,n.cols,n.rows),e.uniform1f(a.uCell,P),e.uniform1f(a.uLimit,c),e.uniform1f(a.uReach,ae),e.uniform1f(a.uReveal,me),e.uniform1f(a.uBand,Math.max(1,R*.3)),e.uniform1f(a.uHalf,j),e.uniform1f(a.uThin,Math.min(1,Y)),e.uniform1i(a.uStyle,t.lineStyle),e.uniform1f(a.uPeriod,t.spacing*2.6),e.uniform1f(a.uFlow,y.flow*16%(t.spacing*2.6)),e.uniform3fv(a.uColor,A),e.uniform3fv(a.uAccent,W),e.uniform1f(a.uBase,.62),e.uniform1f(a.uHeat,c*.55),e.uniform1f(a.uFade,t.fade),e.uniform1f(a.uOpacity,t.opacity),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,I*2,T)},Ce=t=>{if(V=0,!oe||document.hidden)return;let r=w.current,s=U?M((t-U)/1e3,5e-4,.05):1/60;if(U=t,r.paused){y.intro=1,ie(),U=0;return}L||(y.flow+=s*r.speed),!r.intro||L?y.intro=1:y.intro<1&&(y.intro=Math.min(1,y.intro+s/xt));let u=ht(s);ie();let c=o.inside&&r.mouseInteraction&&Math.hypot(o.vx,o.vy)>1;!L||u||c||F.length||y.intro<1?V=requestAnimationFrame(Ce):U=0},X=()=>{!V&&oe&&!document.hidden&&(V=requestAnimationFrame(Ce))},fe=()=>{let t=w.current,r=Math.max(1,O.clientWidth),s=Math.max(1,O.clientHeight),u=Math.min(t.dpr||window.devicePixelRatio||1,2);v.width=r,v.height=s,_.width=Math.max(1,Math.round(r*u)),_.height=Math.max(1,Math.round(s*u)),v.ratio=_.width/r,dt(),ie(),X()},Ie=(t,r)=>{let s=O.getBoundingClientRect(),u=t.clientX-s.left,c=t.clientY-s.top,m=u>=0&&c>=0&&u<=s.width&&c<=s.height;return(r||m&&!o.inside)&&(o.sx=u,o.sy=c,o.vx=0,o.vy=0),o.inside=m,o.x=u,o.y=c,{x:u,y:c,rect:s,inside:m}},De=t=>{Ie(t,!1),w.current.paused||X()},Fe=t=>{let r=w.current,{x:s,y:u,rect:c,inside:m}=Ie(t,t.pointerType!=="mouse");m&&r.clickRipple&&!r.paused&&!L&&(F.push({x:s,y:u,age:0,range:Math.max(360,Math.hypot(c.width,c.height)*.55)}),F.length>6&&F.shift()),X()},re=t=>{t.pointerType!=="mouse"&&(o.inside=!1)},Ue=()=>{o.inside=!1,X()},Xe=()=>{U=0,X()},Ne=new ResizeObserver(fe);Ne.observe(O);let We=new IntersectionObserver(t=>{oe=t.some(r=>r.isIntersecting),oe&&(U=0,X())});We.observe(O),window.addEventListener("pointermove",De,{passive:!0}),window.addEventListener("pointerdown",Fe,{passive:!0}),window.addEventListener("pointerup",re,{passive:!0}),window.addEventListener("pointercancel",re,{passive:!0}),document.documentElement.addEventListener("pointerleave",Ue),document.addEventListener("visibilitychange",Xe),fe();let Oe=w.current.dpr;return le.current=()=>{let t=w.current;if(t.dpr!==Oe){Oe=t.dpr,fe();return}V||ie(),X()},()=>{cancelAnimationFrame(V),le.current=null,Ne.disconnect(),We.disconnect(),window.removeEventListener("pointermove",De),window.removeEventListener("pointerdown",Fe),window.removeEventListener("pointerup",re),window.removeEventListener("pointercancel",re),document.documentElement.removeEventListener("pointerleave",Ue),document.removeEventListener("visibilitychange",Xe),e.deleteProgram(ne.program),e.deleteVertexArray(Ae),e.deleteTexture(B),_.isConnected||e.getExtension("WEBGL_lose_context")?.loseContext()}},[]),we(()=>{le.current?.()}),Z("div",{ref:Se,className:`waves${Me?` ${Me}`:""}`,style:{backgroundColor:S,...lt},children:Z("canvas",{ref:Re,className:"waves__canvas","aria-hidden":"true"})})},Ye=St;var Ct={famille:"fond",css:qe,vue:i=>Z(Ye,{lineColor:i.trait,accentColor:i.trait,spacing:14,speed:.6,lightMode:i.clair})};export{Ct as default};
