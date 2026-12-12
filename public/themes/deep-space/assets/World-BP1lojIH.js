import{r as v,j as p}from"./motion-CidTBEG_.js";import{u as R,C as $,V as M,a as T,b as D,M as C,c as _,B as H,d as F,A as I,I as me,O as pe,T as ve,e as ge,D as xe,f as Me,g as we,R as be,P as Se,S as ye,h as Ce,i as Te,j as _e,k as Pe,W as L,l as Ae,m as Re,L as Z,H as O,n as Ee,o as fe,p as Fe,q as z,r as ze,s as ke,F as J,U as G,N as De,t as Be,v as Ie,w as Ne,x as je,y as Ue,z as Le,E as Oe,G as We,J as Ve,K as Ge,Q as He,X as Qe}from"./three-V6mYO0HQ.js";import{r as qe,w as x,a as ee,u as Ye,b as Ke,c as Xe,i as te}from"./index-DldoVMDC.js";import{R as $e}from"./RoomEnv-C-xZ0-k8.js";const k=[{pos:[0,0,9],look:[0,0,0],word:"DEVELOPER",edge:"#e4123a",core:[2.7,-.1,-7],coreScale:1.15,shape:0},{pos:[-7,1.6,-16],look:[-2,0,-28],word:"ORIGIN",edge:"#1f6fff",core:[-3.3,.3,-8],coreScale:.85,shape:1},{pos:[6,-1,-40],look:[1.5,0,-52],word:"SERVICES",edge:"#4de3ff",core:[3.5,.2,-8.5],coreScale:.85,shape:2},{pos:[0,3.5,-64],look:[0,0,-76],word:"STACK",edge:"#a35bff",core:[-3.8,1.4,-10],coreScale:.7,shape:3},{pos:[-6,0,-88],look:[-1.5,-1,-100],word:"MISSIONS",edge:"#e4123a",core:[-3.4,-.2,-8],coreScale:.85,shape:4},{pos:[5,2,-112],look:[.5,0,-124],word:"WORK",edge:"#2fd38a",core:[3.7,.6,-9],coreScale:.85,shape:5},{pos:[-4,-1.5,-136],look:[0,0,-148],word:"PRINCIPLES",edge:"#ff8a3d",core:[-3.3,0,-8],coreScale:.85,shape:2},{pos:[4,.5,-160],look:[0,0,-172],word:"TRAINING",edge:"#1f6fff",core:[3.3,0,-8],coreScale:.85,shape:1},{pos:[0,0,-184],look:[0,0,-196],word:"CONTACT",edge:"#e4123a",core:[0,.2,-7.5],coreScale:1.1,shape:0}],B=new M,U=new M,ae=new M;function Ze(){const n=R(r=>r.camera),e=k.length-1,{posCurve:o,lookCurve:s}=v.useMemo(()=>({posCurve:new $(k.map(r=>new M(...r.pos)),!1,"catmullrom",.5),lookCurve:new $(k.map(r=>new M(...r.look)),!1,"catmullrom",.5)}),[]),a=v.useRef(0),t=v.useRef(new T),i=v.useRef(0);return D((r,l)=>{const c=Math.min(l,.05),u=qe(),h=a.current,f=C.damp(h,u,3.2,c);a.current=f,x.station=f;const g=Math.abs(f-h)/Math.max(c,1e-4);i.current=C.damp(i.current,g,4,c);const S=C.clamp(f/e,0,1);o.getPoint(S,B),s.getPoint(S,U),t.current.x=C.damp(t.current.x,x.pointer.x,2.5,c),t.current.y=C.damp(t.current.y,x.pointer.y,2.5,c),B.x+=t.current.x*.9,B.y+=t.current.y*.55,U.x+=t.current.x*.25,U.y+=t.current.y*.15;const d=f-Math.floor(f),m=Math.sin(d*Math.PI);x.warp=m;const w=C.clamp(f*2,0,1)*(1-m);x.reading=C.damp(x.reading,w,3,c),ae.subVectors(U,B).normalize(),B.addScaledVector(ae,-m*5),n.position.copy(B),n.lookAt(U);const E=Math.floor(f)%2===0?1:-1;n.rotateZ(Math.sin(d*Math.PI)*.07*E+t.current.x*-.015);const P=Math.min(i.current*6,9)+(x.touring?2:0),b=Math.sin(r.clock.elapsedTime*.3)*1.2,y=C.damp(n.fov,53+m*16+P+b,3,c);Math.abs(y-n.fov)>.01&&(n.fov=y,n.updateProjectionMatrix())},-1),null}const Je=`
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uWarp;
  uniform float uDim;
  uniform vec2 uPointer;
  uniform float uAspect;
  uniform vec3 uShock; // xy: NDC origin, z: age in seconds
  varying vec3 vColor;
  varying float vAlpha;

  vec2 away(vec2 ndc, vec2 from, out float dist) {
    vec2 v = ndc - from;
    v.x *= uAspect;
    dist = length(v);
    vec2 dir = dist > 1e-4 ? v / dist : vec2(0.0);
    dir.x /= uAspect;
    return dir;
  }

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;

    // Stars part around the cursor; a click sends a ring through them.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    float near = smoothstep(60.0, 6.0, depth); // only nearby stars react much
    float dp;
    vec2 dirP = away(ndc, uPointer, dp);
    ndc += dirP * smoothstep(0.28, 0.0, dp) * 0.06 * near;
    float ring = 0.0;
    if (uShock.z < 2.2) {
      float ds;
      vec2 dirS = away(ndc, uShock.xy, ds);
      ring = exp(-pow((ds - uShock.z * 1.5) * 7.0, 2.0)) * (1.0 - uShock.z / 2.2);
      ndc += dirS * ring * 0.1 * near;
    }
    gl_Position.xy = ndc * gl_Position.w;

    float twinkle = 0.75 + 0.35 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 60.0);
    // Perspective size: near stars are bigger and brighter, so depth reads instantly.
    gl_PointSize = clamp(aSize * uPx * (1.0 + uWarp * 0.6) * (30.0 / depth), 1.0, 9.0 * uPx);
    vColor = aColor;
    vAlpha = twinkle * uDim * (1.0 + ring * 2.0)
      * smoothstep(1.5, 4.0, depth)              // fade out right at the lens
      * (0.35 + 0.65 * smoothstep(130.0, 20.0, depth)); // distant stars stay faint
  }
`,et=`
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    // Crisp core with a tiny halo: reads as a star, not a blob.
    float core = smoothstep(0.22, 0.0, d);
    float halo = smoothstep(0.5, 0.1, d) * 0.25;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.8 + core * 0.6), a);
  }
`,se=["#ffffff","#ffffff","#dbe9ff","#cfe0ff","#bfe9ff","#fff1dc","#ffd9d2"];function tt({count:n=4e3}){const e=R(t=>t.viewport.dpr),o=v.useRef(null),s=v.useMemo(()=>{const t=new Float32Array(n*3),i=new Float32Array(n*3),r=new Float32Array(n),l=new Float32Array(n),c=new _;for(let h=0;h<n;h++){const f=Math.random()*Math.PI*2,g=4+Math.pow(Math.random(),.7)*70;t[h*3]=Math.cos(f)*g,t[h*3+1]=Math.sin(f)*g*.6,t[h*3+2]=20-Math.random()*250,c.set(se[Math.floor(Math.random()*se.length)]),i.set([c.r,c.g,c.b],h*3),r[h]=.8+Math.pow(Math.random(),6)*3.4,l[h]=Math.random()}const u=new H;return u.setAttribute("position",new F(t,3)),u.setAttribute("aColor",new F(i,3)),u.setAttribute("aSize",new F(r,1)),u.setAttribute("aSeed",new F(l,1)),u},[n]),a=v.useMemo(()=>({uTime:{value:0},uPx:{value:e},uWarp:{value:0},uDim:{value:1},uPointer:{value:new T(9,9)},uAspect:{value:1},uShock:{value:new M(0,0,99)}}),[e]);return D((t,i)=>{const r=o.current;if(!r)return;const l=r.uniforms;l.uTime.value+=i,l.uWarp.value=x.warp,l.uDim.value=1-.35*x.reading,l.uAspect.value=window.innerWidth/Math.max(1,window.innerHeight);const c=x.touring?9:x.pointer.x,u=x.touring?9:x.pointer.y;l.uPointer.value.x+=(c-l.uPointer.value.x)*.15,l.uPointer.value.y+=(u-l.uPointer.value.y)*.15,l.uShock.value.set(x.shock.x,x.shock.y,(performance.now()-x.shock.at)/1e3)}),p.jsx("points",{geometry:s,frustumCulled:!1,children:p.jsx("shaderMaterial",{ref:o,vertexShader:Je,fragmentShader:et,uniforms:a,transparent:!0,depthWrite:!1,blending:I})})}const at="a, button, input, select, textarea, label, [role=button], [role=dialog], [data-tour], .glass, .glow-card, .tilt-host",st=["#e8ecf4","#d6e2ff","#f4f1ec","#c9d6f0"];function ot(n){return()=>{let e=n+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function rt({count:n}){const e=v.useRef(null),o=v.useMemo(()=>[new me(1,0),new pe(1,0),new ve(.8,.28,16,48),new ge(.7,.22,96,12),new xe(1,0),new Me(1.1,0)],[]),s=v.useMemo(()=>st.map(r=>new we({color:r,metalness:1,roughness:.14,envMapIntensity:1.8,emissive:"#1c2f66",emissiveIntensity:.55})),[]),a=v.useMemo(()=>{const r=ot(7);return Array.from({length:n},(l,c)=>{const u=c%2===0?1:-1;return{geo:Math.floor(r()*o.length),mat:Math.floor(r()*s.length),pos:new M(u*(5+r()*11),(r()-.5)*14,4-c/n*205-r()*4),scale:.35+r()*.9,spin:new M(r()*.5,r()*.5,r()*.3),phase:r()*Math.PI*2,offset:new M,vel:new M,kick:new M}})},[n,o.length,s.length]),t=R(r=>r.camera),i=v.useRef(null);return v.useEffect(()=>{const r=new be,l=new T,c=new M,u=document.documentElement,h=m=>m.pointerType==="mouse"&&!u.classList.contains("touring")&&!u.classList.contains("booting")&&!m.target?.closest?.(at),f=m=>{l.set(m.clientX/window.innerWidth*2-1,-(m.clientY/window.innerHeight)*2+1),r.setFromCamera(l,t);const w=e.current;return w?r.intersectObjects(w.children,!1)[0]:void 0},g=m=>{const w=i.current;if(w){if(l.set(m.clientX/window.innerWidth*2-1,-(m.clientY/window.innerHeight)*2+1),r.setFromCamera(l,t),r.ray.intersectPlane(w.plane,c)){const P=a[w.index],b=c.clone().add(w.grabOffset),y=P.pos;w.vel.copy(b).sub(w.last),w.last.copy(b),P.offset.set(b.x-y.x,b.y-y.y,b.z-y.z),P.vel.set(0,0,0)}return}const E=h(m)&&!!f(m);u.classList.toggle("can-grab",E)},S=m=>{if(!h(m)||m.button!==0)return;const w=f(m),E=e.current;if(w&&E){const b=E.children.indexOf(w.object);if(b<0)return;m.preventDefault();const y=new M;t.getWorldDirection(y);const A=new Se().setFromNormalAndCoplanarPoint(y,w.object.position);i.current={index:b,plane:A,grabOffset:w.object.position.clone().sub(w.point),last:w.object.position.clone(),vel:new M},a[b].kick.set(Math.random()-.5,Math.random()-.5,0).multiplyScalar(6),u.classList.add("grabbing"),ee.blip();return}l.set(m.clientX/window.innerWidth*2-1,-(m.clientY/window.innerHeight)*2+1),x.shock={x:l.x,y:l.y,at:performance.now()},r.setFromCamera(l,t);const P=new M;a.forEach(b=>{const y=b.pos.clone().add(b.offset);r.ray.closestPointToPoint(y,P);const A=y.clone().sub(P),W=A.length();W<9&&P.distanceTo(t.position)<45&&(b.vel.add(A.normalize().multiplyScalar((9-W)*.9)),b.kick.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(8))}),ee.whoosh()},d=()=>{const m=i.current;m&&(a[m.index].vel.copy(m.vel).multiplyScalar(40),i.current=null,u.classList.remove("grabbing"))};return window.addEventListener("pointermove",g,{passive:!0}),window.addEventListener("pointerdown",S),window.addEventListener("pointerup",d),window.addEventListener("pointercancel",d),()=>{window.removeEventListener("pointermove",g),window.removeEventListener("pointerdown",S),window.removeEventListener("pointerup",d),window.removeEventListener("pointercancel",d),u.classList.remove("can-grab","grabbing")}},[t,a]),D((r,l)=>{const c=e.current;if(!c)return;const u=Math.min(l,.05),h=r.clock.elapsedTime,f=i.current?.index??-1;c.children.forEach((g,S)=>{const d=a[S];S!==f&&(d.vel.addScaledVector(d.offset,-1.2*u),d.vel.multiplyScalar(Math.exp(-1.6*u)),d.offset.addScaledVector(d.vel,u)),d.kick.multiplyScalar(Math.exp(-1.5*u)),g.rotation.x+=u*(d.spin.x+d.kick.x)+x.pointer.y*u*.15,g.rotation.y+=u*(d.spin.y+d.kick.y)+x.pointer.x*u*.15,g.rotation.z+=u*(d.spin.z+d.kick.z),g.position.set(d.pos.x+d.offset.x,d.pos.y+Math.sin(h*.5+d.phase)*.5+d.offset.y,d.pos.z+d.offset.z);const m=d.scale*(S===f?1.25:1);g.scale.setScalar(g.scale.x+(m-g.scale.x)*.2)})}),p.jsx("group",{ref:e,children:a.map((r,l)=>p.jsx("mesh",{geometry:o[r.geo],material:s[r.mat],position:r.pos,scale:r.scale},l))})}function oe(n){const e=new Float32Array(n*3),o=Math.PI*(3-Math.sqrt(5));for(let s=0;s<n;s++){const a=1-s/(n-1)*2,t=Math.sqrt(1-a*a),i=o*s,r=1.6+(Math.random()-.5)*.08;e.set([Math.cos(i)*t*r,a*r,Math.sin(i)*t*r],s*3)}return e}function it(n){const e=new Float32Array(n*3),o=6;for(let s=0;s<n;s++){const a=s%o,t=-1.5+a/(o-1)*3,i=Math.floor(Math.random()*6),r=Math.random(),l=i/6*Math.PI*2,c=(i+1)/6*Math.PI*2,u=1.5-a*.08,h=C.lerp(Math.cos(l),Math.cos(c),r)*u,f=C.lerp(Math.sin(l),Math.sin(c),r)*u;e.set([h,t+(Math.random()-.5)*.18,f],s*3)}return e}function Y(n,e,o=3.4){const t=document.createElement("canvas");t.width=360,t.height=160;const i=t.getContext("2d"),r=new Float32Array(e*3);if(!i)return oe(e);i.fillStyle="#fff",i.textAlign="center",i.textBaseline="middle",i.font=`700 ${n.length>3?104:132}px ui-monospace, Consolas, "Courier New", monospace`,i.strokeStyle="#fff",i.lineWidth=5,i.lineJoin="round",i.strokeText(n,360/2,160/2+6);const l=i.getImageData(0,0,360,160).data,c=[];for(let f=0;f<160;f+=2)for(let g=0;g<360;g+=2)l[(f*360+g)*4+3]>128&&c.push(g,f);const u=c.length/2;if(!u)return oe(e);const h=o/360;for(let f=0;f<e;f++){const g=Math.floor(Math.random()*u)*2,S=(c[g]+Math.random()*2-360/2)*h,d=-(c[g+1]+Math.random()*2-160/2)*h;r.set([S,d,(Math.random()-.5)*.35],f*3)}return r}const nt=n=>Y("</>",n,3.9),lt=n=>Y("{ }",n,3.6);function ct(n){const e=new Float32Array(n*3),o=new M,s=[0,Math.PI/3,-Math.PI/3].map(a=>new Te().makeRotationZ(a));for(let a=0;a<n;a++){if(a%9===0){const t=Math.random()*.28;o.randomDirection().multiplyScalar(t)}else{const t=Math.random()*Math.PI*2;o.set(Math.cos(t)*1.75,Math.sin(t)*.62,0),o.x+=(Math.random()-.5)*.06,o.y+=(Math.random()-.5)*.06,o.z+=(Math.random()-.5)*.06,o.applyMatrix4(s[a%3])}o.toArray(e,a*3)}return e}function ut(n){const e=new Float32Array(n*3),o=Y(">_",n,2.2),s=1.9,a=1.3;for(let t=0;t<n;t++){const i=t%10;let r,l;if(i<4){const c=Math.random()*(4*s+4*a);c<2*s?[r,l]=[-s+c,a]:c<2*s+2*a?[r,l]=[s,a-(c-2*s)]:c<4*s+2*a?[r,l]=[s-(c-2*s-2*a),-a]:[r,l]=[-s,-a+(c-4*s-2*a)]}else if(i<5)if(Math.random()<.6)[r,l]=[-s+Math.random()*2*s,a-.32];else{const c=Math.floor(Math.random()*3),u=Math.random()*Math.PI*2,h=Math.random()*.07;[r,l]=[-s+.25+c*.22+Math.cos(u)*h,a-.16+Math.sin(u)*h]}else r=o[t*3]*.8-.55,l=o[t*3+1]*.8-.2;e.set([r,l,(Math.random()-.5)*.2],t*3)}return e}function ft(n){const e=new Float32Array(n*3),o=[[-1.8,0],[-.9,0],[0,0],[.9,0],[1.8,0],[-.45,.95],[.45,.95]],s=a=>a<.25?[-.9+a*1.8,Math.sin(a/.25*Math.PI/2)*.95]:a<.75?[-.45+(a-.25)*1.8,.95]:[.45+(a-.75)*1.8,Math.cos((a-.75)/.25*Math.PI/2)*.95];for(let a=0;a<n;a++){const t=a%10;let i,r;if(t<3)[i,r]=[-1.8+Math.random()*3.6,0];else if(t<5)[i,r]=s(Math.random());else{const[l,c]=o[a%o.length],u=Math.random()*Math.PI*2,h=.16+(Math.random()-.5)*.04;[i,r]=[l+Math.cos(u)*h,c+Math.sin(u)*h]}e.set([i+(Math.random()-.5)*.04,r-.45+(Math.random()-.5)*.04,(Math.random()-.5)*.15],a*3)}return e}const re=[nt,ct,lt,it,ut,ft],ht=`
  attribute vec3 aS0;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute vec3 aS5;
  attribute float aRand;
  uniform int uFrom;
  uniform int uTo;
  uniform float uMix;
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vColor;
  varying float vRand;

  vec3 pick(int i) {
    if (i == 0) return aS0;
    if (i == 1) return aS1;
    if (i == 2) return aS2;
    if (i == 3) return aS3;
    if (i == 4) return aS4;
    return aS5;
  }

  void main() {
    vec3 a = pick(uFrom);
    vec3 b = pick(uTo);
    // Staggered morph: each particle leaves at a slightly different moment.
    float m = clamp(uMix * 1.5 - aRand * 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(a, b, m);
    float burst = sin(m * 3.14159);
    p += normalize(p + 0.0001) * burst * (0.25 + aRand * 0.45);
    p += vec3(
      sin(uTime * 0.9 + aRand * 20.0),
      cos(uTime * 0.7 + aRand * 15.0),
      sin(uTime * 0.6 + aRand * 9.0)
    ) * 0.035;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.55 + aRand * 0.9) * (9.0 / -mv.z), 22.0);
    vColor = mix(uColorA, uColorB, clamp(aRand * 0.8 + p.y * 0.18 + 0.2, 0.0, 1.0));
    vRand = aRand;
  }
`,dt=`
  varying vec3 vColor;
  varying float vRand;
  uniform float uOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor * (1.0 + (1.0 - d * 2.0) * 0.6), a * uOpacity);
  }
`,V=new _("#4f8dff"),ie=new _("#e6f4ff"),ne=new M,le=new M,ce=new _;function mt(){const e=document.createElement("canvas");e.width=e.height=128;const o=e.getContext("2d");if(o){const s=o.createRadialGradient(64,64,0,64,64,64);s.addColorStop(0,"rgba(255,255,255,1)"),s.addColorStop(.25,"rgba(255,255,255,0.35)"),s.addColorStop(1,"rgba(255,255,255,0)"),o.fillStyle=s,o.fillRect(0,0,128,128)}return new _e(e)}const pt=`
  varying float vY;
  varying float vEdge;
  void main() {
    vY = uv.y; // 0 at the wide bottom, 1 at the source
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vEdge = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`,vt=`
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vY;
  varying float vEdge;
  void main() {
    // Bright core of the beam, soft edges, fading out toward the floor.
    float a = pow(vEdge, 2.2) * smoothstep(0.0, 0.55, vY) * smoothstep(1.0, 0.82, vY);
    gl_FragColor = vec4(uColor, a * uOpacity);
  }
`;function gt({count:n,compact:e}){const o=R(f=>f.camera),s=R(f=>f.viewport.dpr),a=v.useRef(null),t=v.useRef(null),i=v.useRef(null),r=v.useRef(null),l=v.useMemo(()=>{const f=new H,g=re[0](n);f.setAttribute("position",new F(g,3)),re.forEach((d,m)=>f.setAttribute(`aS${m}`,new F(m===0?g:d(n),3)));const S=new Float32Array(n);for(let d=0;d<n;d++)S[d]=Math.random();return f.setAttribute("aRand",new F(S,1)),f.boundingSphere=new ye(new M,4),f},[n]),c=v.useMemo(()=>({uFrom:{value:0},uTo:{value:0},uMix:{value:0},uTime:{value:0},uSize:{value:4*s},uOpacity:{value:e?.32:.6},uColorA:{value:V.clone()},uColorB:{value:ie.clone()}}),[s,e]),u=v.useMemo(mt,[]),h=v.useMemo(()=>({uColor:{value:new _("#bcd6ff")},uOpacity:{value:.22}}),[]);return D((f,g)=>{const S=Math.min(g,.05),d=a.current,m=r.current;if(!d||!m)return;const w=C.clamp(x.station,0,k.length-1),E=Math.floor(w),P=Math.min(E+1,k.length-1),b=w-E,y=k[E],A=k[P];m.uniforms.uFrom.value=y.shape,m.uniforms.uTo.value=A.shape,m.uniforms.uMix.value=y.shape===A.shape?0:b,m.uniforms.uTime.value+=S,m.uniforms.uOpacity.value=(e?.32:.6)*(1-.78*x.reading);const W=e?.15:1;ne.set(C.lerp(y.core[0],A.core[0],b)*W,C.lerp(y.core[1],A.core[1],b)+(e?1.2:0),C.lerp(y.core[2],A.core[2],b)-(e?1.5:0)),le.copy(ne).applyQuaternion(o.quaternion).add(o.position),d.position.copy(le);const de=C.lerp(y.coreScale,A.coreScale,b)*(e?.7:1);if(d.scale.setScalar(C.damp(d.scale.x,de,4,S)),d.quaternion.copy(o.quaternion),t.current){const X=f.clock.elapsedTime;t.current.rotation.y=Math.sin(X*.35)*.45+x.pointer.x*.5,t.current.rotation.x=Math.sin(X*.2)*.2-x.pointer.y*.35}const Q=x.accent?ce.set(x.accent):null,q=1-Math.exp(-5*S);m.uniforms.uColorA.value.lerp(Q??V,q),m.uniforms.uColorB.value.lerp(Q?ce.clone().offsetHSL(.08,0,.15):ie,q),i.current&&(i.current.material.color.lerp(Q??V,q),i.current.material.opacity=.32*(1-.8*x.reading)),h.uOpacity.value=(e?.14:.22)*(1-.85*x.warp)*(1-.6*x.reading)}),p.jsxs("group",{ref:a,children:[p.jsx("group",{ref:t,children:p.jsx("points",{geometry:l,children:p.jsx("shaderMaterial",{ref:r,vertexShader:ht,fragmentShader:dt,uniforms:c,transparent:!0,depthWrite:!1,blending:I})})}),p.jsxs("mesh",{position:[0,4.2,0],renderOrder:-1,children:[p.jsx("cylinderGeometry",{args:[.12,2.4,10,48,1,!0]}),p.jsx("shaderMaterial",{vertexShader:pt,fragmentShader:vt,uniforms:h,transparent:!0,depthWrite:!1,side:Ce,blending:I})]}),p.jsx("sprite",{ref:i,scale:[3.2,3.2,1],children:p.jsx("spriteMaterial",{map:u,color:V,transparent:!0,opacity:.32,depthWrite:!1,blending:I})})]})}const xt=`
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }
`,Mt=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,wt=`
  varying vec2 vUv;
  ${xt}
  void main() {
    // Equirect uv -> direction on the sphere.
    float lon = (vUv.x - 0.5) * 6.2831853;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec3 d = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
    vec3 q = d * 2.2;
    float w = fbm(q + fbm(q * 1.7) * 1.6);
    float clouds = smoothstep(0.35, 0.95, w);
    float wisps = pow(smoothstep(0.45, 1.0, fbm(d * 5.0 + 3.0)), 3.0);
    float mixc = smoothstep(0.3, 0.9, fbm(d * 1.3 + 4.0));
    gl_FragColor = vec4(clouds, wisps, mixc, 1.0);
  }
`;function bt(n){const e=new L(1024,512,{type:O,minFilter:Z,magFilter:Z,wrapS:Re,wrapT:Ae,depthBuffer:!1}),o=new Ee,s=new fe(new Fe(2,2),new z({vertexShader:Mt,fragmentShader:wt,depthTest:!1}));o.add(s);const a=new ze,t=n.getRenderTarget();return n.setRenderTarget(e),n.render(o,a),n.setRenderTarget(t),s.geometry.dispose(),s.material.dispose(),e}const St=`
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,yt=`
  uniform sampler2D uMap;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uWarp;
  uniform float uDim;
  varying vec3 vDir;

  vec4 sampleSky(vec3 d, float turn) {
    float c = cos(turn), s = sin(turn);
    d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    vec2 uv = vec2(atan(d.x, d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415926 + 0.5);
    return texture2D(uMap, uv);
  }

  void main() {
    vec3 d = normalize(vDir);
    // Two layers turning at different speeds give the clouds a slow churn.
    vec4 a = sampleSky(d, uTime * 0.006);
    vec4 b = sampleSky(d.zyx, -uTime * 0.004 + 1.7);
    float clouds = mix(a.r, b.r, 0.35);
    float wisps = max(a.g, b.g * 0.7);
    // A faint, cool haze: just enough to give the black some depth.
    vec3 col = mix(uColorB, uColorA, a.b);
    vec3 neb = col * clouds * 0.16 + uColorA * wisps * 0.12;
    // A soft milky band across the sky, like looking along a galaxy's disc.
    float band = exp(-pow(d.y * 2.6 + sin(d.x * 1.6) * 0.25, 2.0));
    neb += uColorA * band * 0.035 * (0.6 + clouds);

    vec3 base = vec3(0.006, 0.008, 0.016);
    gl_FragColor = vec4(base + neb * (0.8 + uWarp * 0.7) * uDim, 1.0);
  }
`,Ct=new _("#3a6dff"),Tt=new _("#0b1a4a");function _t(){const n=v.useRef(null),e=R(t=>t.camera),o=R(t=>t.gl),s=v.useMemo(()=>bt(o),[o]);v.useEffect(()=>()=>s.dispose(),[s]);const a=v.useMemo(()=>({uMap:{value:s.texture},uTime:{value:0},uColorA:{value:Ct.clone()},uColorB:{value:Tt.clone()},uWarp:{value:0},uDim:{value:1}}),[s]);return D((t,i)=>{const r=Math.min(i,.05),l=n.current;l&&(l.position.copy(e.position),a.uTime.value+=r,a.uWarp.value=x.warp,a.uDim.value=1-.45*x.reading)}),p.jsxs("mesh",{ref:n,renderOrder:-10,frustumCulled:!1,children:[p.jsx("sphereGeometry",{args:[120,48,32]}),p.jsx("shaderMaterial",{vertexShader:St,fragmentShader:yt,uniforms:a,side:Pe,depthWrite:!1,depthTest:!1,fog:!1})]})}const Pt=`
  attribute float aEnd;
  attribute float aSeed;
  uniform float uWarp;
  uniform float uTime;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // The tail stretches away from the lens: streaks race toward the vanishing point.
    float len = uWarp * (4.0 + aSeed * 10.0);
    mv.xyz += normalize(mv.xyz) * len * aEnd;
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    vAlpha = (1.0 - aEnd) * smoothstep(70.0, 8.0, depth) * smoothstep(1.0, 4.0, depth) * smoothstep(0.05, 0.4, uWarp);
  }
`,At=`
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha);
  }
`;function Rt({count:n=900}){const e=v.useRef(null),o=v.useMemo(()=>{const a=new Float32Array(n*6),t=new Float32Array(n*2),i=new Float32Array(n*2);for(let l=0;l<n;l++){const c=Math.random()*Math.PI*2,u=3+Math.pow(Math.random(),.6)*30,h=Math.cos(c)*u,f=Math.sin(c)*u*.6,g=12-Math.random()*215;a.set([h,f,g,h,f,g],l*6),t.set([0,1],l*2);const S=Math.random();i.set([S,S],l*2)}const r=new H;return r.setAttribute("position",new F(a,3)),r.setAttribute("aEnd",new F(t,1)),r.setAttribute("aSeed",new F(i,1)),r},[n]),s=v.useMemo(()=>({uWarp:{value:0},uTime:{value:0},uColor:{value:new _("#bff4ff")}}),[]);return D((a,t)=>{const i=e.current;if(!i)return;i.uniforms.uTime.value+=t;const r=Math.max(x.warp,x.touring?x.warp*1.3:0);i.uniforms.uWarp.value+=(r-i.uniforms.uWarp.value)*Math.min(1,t*8)}),p.jsx("lineSegments",{geometry:o,frustumCulled:!1,children:p.jsx("shaderMaterial",{ref:e,vertexShader:Pt,fragmentShader:At,uniforms:s,transparent:!0,depthWrite:!1,blending:I})})}const he={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class j{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const Et=new ke(-1,1,1,-1,0,1);class Ft extends H{constructor(){super(),this.setAttribute("position",new J([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new J([0,2,0,0,2,0],2))}}const zt=new Ft;class K{constructor(e){this._mesh=new fe(zt,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Et)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class kt extends j{constructor(e,o){super(),this.textureID=o!==void 0?o:"tDiffuse",e instanceof z?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=G.clone(e.uniforms),this.material=new z({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new K(this.material)}render(e,o,s){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=s.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(o),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class ue extends j{constructor(e,o){super(),this.scene=e,this.camera=o,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,o,s){const a=e.getContext(),t=e.state;t.buffers.color.setMask(!1),t.buffers.depth.setMask(!1),t.buffers.color.setLocked(!0),t.buffers.depth.setLocked(!0);let i,r;this.inverse?(i=0,r=1):(i=1,r=0),t.buffers.stencil.setTest(!0),t.buffers.stencil.setOp(a.REPLACE,a.REPLACE,a.REPLACE),t.buffers.stencil.setFunc(a.ALWAYS,i,4294967295),t.buffers.stencil.setClear(r),t.buffers.stencil.setLocked(!0),e.setRenderTarget(s),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(o),this.clear&&e.clear(),e.render(this.scene,this.camera),t.buffers.color.setLocked(!1),t.buffers.depth.setLocked(!1),t.buffers.color.setMask(!0),t.buffers.depth.setMask(!0),t.buffers.stencil.setLocked(!1),t.buffers.stencil.setFunc(a.EQUAL,1,4294967295),t.buffers.stencil.setOp(a.KEEP,a.KEEP,a.KEEP),t.buffers.stencil.setLocked(!0)}}class Dt extends j{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class Bt{constructor(e,o){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),o===void 0){const s=e.getSize(new T);this._width=s.width,this._height=s.height,o=new L(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:O}),o.texture.name="EffectComposer.rt1"}else this._width=o.width,this._height=o.height;this.renderTarget1=o,this.renderTarget2=o.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new kt(he),this.copyPass.material.blending=De,this.clock=new Be}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,o){this.passes.splice(o,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const o=this.passes.indexOf(e);o!==-1&&this.passes.splice(o,1)}isLastEnabledPass(e){for(let o=e+1;o<this.passes.length;o++)if(this.passes[o].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const o=this.renderer.getRenderTarget();let s=!1;for(let a=0,t=this.passes.length;a<t;a++){const i=this.passes[a];if(i.enabled!==!1){if(i.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(a),i.render(this.renderer,this.writeBuffer,this.readBuffer,e,s),i.needsSwap){if(s){const r=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(r.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(r.EQUAL,1,4294967295)}this.swapBuffers()}ue!==void 0&&(i instanceof ue?s=!0:i instanceof Dt&&(s=!1))}}this.renderer.setRenderTarget(o)}reset(e){if(e===void 0){const o=this.renderer.getSize(new T);this._pixelRatio=this.renderer.getPixelRatio(),this._width=o.width,this._height=o.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,o){this._width=e,this._height=o;const s=this._width*this._pixelRatio,a=this._height*this._pixelRatio;this.renderTarget1.setSize(s,a),this.renderTarget2.setSize(s,a);for(let t=0;t<this.passes.length;t++)this.passes[t].setSize(s,a)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class It extends j{constructor(e,o,s=null,a=null,t=null){super(),this.scene=e,this.camera=o,this.overrideMaterial=s,this.clearColor=a,this.clearAlpha=t,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new _}render(e,o,s){const a=e.autoClear;e.autoClear=!1;let t,i;this.overrideMaterial!==null&&(i=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(t=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:s),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(t),this.overrideMaterial!==null&&(this.scene.overrideMaterial=i),e.autoClear=a}}const Nt={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new _(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class N extends j{constructor(e,o,s,a){super(),this.strength=o!==void 0?o:1,this.radius=s,this.threshold=a,this.resolution=e!==void 0?new T(e.x,e.y):new T(256,256),this.clearColor=new _(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let t=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);this.renderTargetBright=new L(t,i,{type:O}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){const f=new L(t,i,{type:O});f.texture.name="UnrealBloomPass.h"+h,f.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(f);const g=new L(t,i,{type:O});g.texture.name="UnrealBloomPass.v"+h,g.texture.generateMipmaps=!1,this.renderTargetsVertical.push(g),t=Math.round(t/2),i=Math.round(i/2)}const r=Nt;this.highPassUniforms=G.clone(r.uniforms),this.highPassUniforms.luminosityThreshold.value=a,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new z({uniforms:this.highPassUniforms,vertexShader:r.vertexShader,fragmentShader:r.fragmentShader}),this.separableBlurMaterials=[];const l=[3,5,7,9,11];t=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new T(1/t,1/i),t=Math.round(t/2),i=Math.round(i/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=o,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new M(1,1,1),new M(1,1,1),new M(1,1,1),new M(1,1,1),new M(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const u=he;this.copyUniforms=G.clone(u.uniforms),this.blendMaterial=new z({uniforms:this.copyUniforms,vertexShader:u.vertexShader,fragmentShader:u.fragmentShader,blending:I,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new _,this.oldClearAlpha=1,this.basic=new Ie,this.fsQuad=new K(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,o){let s=Math.round(e/2),a=Math.round(o/2);this.renderTargetBright.setSize(s,a);for(let t=0;t<this.nMips;t++)this.renderTargetsHorizontal[t].setSize(s,a),this.renderTargetsVertical[t].setSize(s,a),this.separableBlurMaterials[t].uniforms.invSize.value=new T(1/s,1/a),s=Math.round(s/2),a=Math.round(a/2)}render(e,o,s,a,t){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const i=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),t&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=s.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=s.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let r=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this.fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=r.texture,this.separableBlurMaterials[l].uniforms.direction.value=N.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=N.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this.fsQuad.render(e),r=this.renderTargetsVertical[l];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,t&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(s),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=i}getSeperableBlurMaterial(e){const o=[];for(let s=0;s<e;s++)o.push(.39894*Math.exp(-.5*s*s/(e*e))/e);return new z({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new T(.5,.5)},direction:{value:new T(.5,.5)},gaussianCoefficients:{value:o}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new z({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}N.BlurDirectionX=new T(1,0);N.BlurDirectionY=new T(0,1);const jt={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class Ut extends j{constructor(){super();const e=jt;this.uniforms=G.clone(e.uniforms),this.material=new Ne({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new K(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,o,s){this.uniforms.tDiffuse.value=s.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},je.getTransfer(this._outputColorSpace)===Ue&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Le?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Oe?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===We?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ve?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ge?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===He&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(o),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}function Lt(){const n=R(i=>i.gl),e=R(i=>i.scene),o=R(i=>i.camera),s=R(i=>i.size),{composer:a,bloom:t}=v.useMemo(()=>{const i=new Bt(n);i.addPass(new It(e,o));const r=new N(new T(256,256),.7,.55,.32);return i.addPass(r),i.addPass(new Ut),{composer:i,bloom:r}},[n,e,o]);return v.useEffect(()=>{a.setPixelRatio(Math.min(n.getPixelRatio(),1.5)),a.setSize(s.width,s.height)},[a,n,s]),v.useEffect(()=>()=>a.dispose(),[a]),D((i,r)=>{const l=.45+x.warp*.7-x.reading*.2;t.strength+=(l-t.strength)*Math.min(1,r*4),a.render(r)},1),null}const Ot="#020308";function Wt(){return p.jsx("div",{className:"fixed inset-0 -z-10 bg-ink-950",style:{backgroundImage:"radial-gradient(circle at 70% 30%, rgba(79,141,255,0.14), transparent 45%), radial-gradient(circle at 20% 80%, rgba(31,60,160,0.18), transparent 50%)"}})}function Vt({isMobile:n}){const e=v.useRef(null);return v.useEffect(()=>{const o=n?.2:.18,s=.5;let a=0;const t=()=>{a=0;const r=Math.min(1,window.scrollY/(window.innerHeight*.8));e.current&&(e.current.style.opacity=String(o+(s-o)*r))},i=()=>{a||(a=requestAnimationFrame(t))};return t(),window.addEventListener("scroll",i,{passive:!0}),()=>{window.removeEventListener("scroll",i),cancelAnimationFrame(a)}},[n]),p.jsx("div",{ref:e,className:"pointer-events-none absolute inset-0 bg-ink-950"})}function Yt(){const n=Ye(),e=Ke();return v.useEffect(Xe,[]),v.useEffect(()=>{e&&te.markWorldReady()},[e]),e?p.jsx(Wt,{}):p.jsxs("div",{className:"fixed inset-0 -z-10","aria-hidden":!0,children:[p.jsxs(Qe,{dpr:[1,n?1.25:1.75],gl:{antialias:!n,powerPreference:"high-performance"},camera:{position:[0,0,9],fov:55,near:.1,far:160},onCreated:()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>te.markWorldReady()))},children:[p.jsx("color",{attach:"background",args:[Ot]}),p.jsx("fog",{attach:"fog",args:["#0a1638",18,70]}),p.jsx($e,{intensity:.9}),p.jsx("ambientLight",{intensity:.3}),p.jsx("directionalLight",{position:[6,8,4],intensity:1.2,color:"#ffffff"}),p.jsx("pointLight",{position:[-10,6,-60],intensity:50,distance:70,color:"#9fc2ff"}),p.jsx("pointLight",{position:[10,6,-130],intensity:50,distance:70,color:"#ffffff"}),p.jsx(Ze,{}),p.jsx(_t,{}),p.jsx(tt,{count:n?2200:4500}),p.jsx(Rt,{count:n?350:800}),!n&&p.jsx(Lt,{}),p.jsxs(v.Suspense,{fallback:null,children:[p.jsx(rt,{count:n?8:14}),p.jsx(gt,{count:n?2e3:4200,compact:n})]})]}),p.jsx(Vt,{isMobile:n})]})}export{Yt as default};
