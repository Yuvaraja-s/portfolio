import{r as d,j as m}from"./motion-DcVx5YuJ.js";import{S as Ke,B as Je,M as we,a as he,P as et,b as P,c as Le,u as _,d as tt,e as T,V as S,C as b,f as y,g as Me,h as C,i as O,j as z,A as I,k as me,I as ot,O as at,F as R,l as k,U as ae,W as te,H as oe,N as rt,m as st,R as it,n as nt,o as lt,L as ut,p as ct,q as ft,r as ht,s as mt,t as dt,D as Ue,v as vt,w as pt}from"./three-DpWg98X_.js";import{u as gt}from"./useIsMobile-BzWFUPSa.js";import{S as ce,s as je,D as xt,e as be,f as V,h as ye,r as Se,w as p,W,p as ne,j as wt,k as B,i as Mt}from"./index-opg00ItK.js";import{m as bt}from"./BufferGeometryUtils-ClyLRaeP.js";class yt extends Ke{constructor(){super();const e=new Je;e.deleteAttribute("uv");const t=new we({side:he}),r=new we,a=new et(16777215,900,28,2);a.position.set(.418,16.199,.3),this.add(a);const s=new P(e,t);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);const i=new P(e,r);i.position.set(-10.906,2.009,1.846),i.rotation.set(0,-.195,0),i.scale.set(2.328,7.905,4.651),this.add(i);const n=new P(e,r);n.position.set(-5.607,-.754,-.758),n.rotation.set(0,.994,0),n.scale.set(1.97,1.534,3.955),this.add(n);const l=new P(e,r);l.position.set(6.167,.857,7.803),l.rotation.set(0,.561,0),l.scale.set(3.927,6.285,3.687),this.add(l);const c=new P(e,r);c.position.set(-2.017,.018,6.124),c.rotation.set(0,.333,0),c.scale.set(2.002,4.566,2.064),this.add(c);const u=new P(e,r);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),this.add(u);const f=new P(e,r);f.position.set(-2.193,-.369,-5.547),f.rotation.set(0,.516,0),f.scale.set(3.875,3.487,2.986),this.add(f);const h=new P(e,U(50));h.position.set(-16.116,14.37,8.208),h.scale.set(.1,2.428,2.739),this.add(h);const v=new P(e,U(50));v.position.set(-16.109,18.021,-8.207),v.scale.set(.1,2.425,2.751),this.add(v);const g=new P(e,U(17));g.position.set(14.904,12.198,-1.832),g.scale.set(.15,4.265,6.331),this.add(g);const M=new P(e,U(43));M.position.set(-.462,8.89,14.52),M.scale.set(4.38,5.441,.088),this.add(M);const x=new P(e,U(20));x.position.set(3.235,11.486,-12.541),x.scale.set(2.5,2,.1),this.add(x);const A=new P(e,U(100));A.position.set(0,20,0),A.scale.set(1,.1,1),this.add(A)}dispose(){const e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(const t of e)t.dispose()}}function U(o){const e=new Le;return e.color.setScalar(o),e}function St({intensity:o=1}){const e=_(r=>r.gl),t=_(r=>r.scene);return d.useEffect(()=>{const r=new tt(e),a=new yt,s=r.fromScene(a,.04).texture;return t.environment=s,t.environmentIntensity=o,()=>{t.environment=null,s.dispose(),r.dispose(),a.traverse(i=>{i.geometry?.dispose?.()})}},[e,t,o]),null}const Tt=1.5,Te=.25;function Ct({min:o,max:e}){const t=_(a=>a.setDpr),r=d.useRef({time:0,frames:0,slow:0,fast:0,drops:0});return T((a,s)=>{const i=r.current;if(s>.25||(i.time+=s,i.frames++,i.time<Tt))return;const n=i.frames/i.time;i.time=0,i.frames=0;const l=a.viewport.dpr;n<45?(i.fast=0,++i.slow>=2&&l>o&&(t(Math.max(o,l-Te)),i.slow=0,i.drops++)):n>57?(i.slow=0,++i.fast>=4&&l<e&&i.drops<2&&(t(Math.min(e,l+Te)),i.fast=0)):(i.slow=0,i.fast=0)}),null}const Ce=[0,-3,3,-2,2.5,0,-2.5,1.5,0],Pt=[0,5,1.2,0,-.4,-2.2,-.8,-2.2,-.2],_t=24,N=ce.map((o,e)=>{const t=e===0?0:e===ce.length-1?.6:je(xt[o].depth),r=9-e*_t-(e>0?1:0);return{pos:[Ce[e],t,r],look:[Ce[e]*.4,t+Pt[e],r-12]}}),de=o=>new b(o).convertLinearToSRGB(),D=new S(.08,.3,-1).normalize(),se=de("#eef2f7"),ve=de("#040507"),ie=de("#10141c"),ke=`
  vec3 applyHaze(vec3 col, vec3 haze, float d) {
    return mix(col, haze, smoothstep(30.0, 125.0, d) * 0.96);
  }
`,q=`
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(2.2)), 1.0);
  #include <colorspace_fragment>
`,L=`
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      s += vnoise(p) * a;
      p = p * 2.03 + vec2(17.1, 9.2);
      a *= 0.5;
    }
    return s;
  }
`,re=.6;function At(o,e){return 1-y.smoothstep(Math.abs(o-e),0,re)}function zt(o,e){return y.smoothstep(e-o,re*.5,re+.1)}function Rt(o,e,t){const r=re/t.tanHalfFov;return((e-o)/r-t.forwardY)/(t.tanHalfFov*Math.max(.001,t.upY))*.5+.5}const fe=y.smoothstep,Pe=3;function Ft(o){return o>=5&&o<=7?Pe*.7:Pe}function Wt(o,e){const t=Math.round(o);return t<5||t>7||Math.abs(o-t)>=.02||t===e?null:t}const Et=je(-4e3)-2;function Z(o,e){const t=Math.sin(o*127.1+e*311.7)*43758.5453;return t-Math.floor(t)}function Dt(o,e){const t=Math.floor(o),r=Math.floor(e),a=o-t,s=e-r,i=a*a*(3-2*a),n=s*s*(3-2*s),l=Z(t,r),c=Z(t+1,r),u=Z(t,r+1),f=Z(t+1,r+1);return l+(c-l)*i+(u-l)*n+(l-c-u+f)*i*n}function _e(o,e){let t=0,r=.5;for(let a=0;a<4;a++)t+=Dt(o,e)*r,o=o*2.03+17.1,e=e*2.03+9.2,r*=.5;return t}function Ne(o,e){return Et+(_e(o*.06,e*.06)-.5)*4.2+(_e(o*.22+40,e*.22)-.5)*1.2}function Ot(o){let e=7;const t=()=>{e=e+1831565813|0;let a=Math.imul(e^e>>>15,1|e);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296},r=[];for(;r.length<o;){const a=[-14+t()*28,-150+t()*28];r.every(([s,i])=>Math.hypot(s-a[0],i-a[1])>=3.2)&&r.push(a)}return r}function Bt(o){return fe(o,7.02,7.2)*(1-fe(o,7.9,7.99))}function Lt(o){return 1+.1*fe(o,7.6,8)}const Y=new S,X=new S;function Ut(){const o=_(n=>n.camera),e=N.length-1,{posCurve:t,lookCurve:r}=d.useMemo(()=>({posCurve:new Me(N.map(n=>new S(...n.pos)),!1,"centripetal"),lookCurve:new Me(N.map(n=>new S(...n.look)),!1,"centripetal")}),[]),a=d.useRef(0),s=d.useRef(-1),i=d.useRef(new C);return d.useEffect(()=>(p.sceneLive=!0,()=>{p.sceneLive=!1,be.setDepth(V(ye(Se())))}),[]),T((n,l)=>{const c=Math.min(l,.05),u=y.damp(a.current,Se(),Ft(a.current),c);a.current=u,p.station=u,p.depth=ye(u);const f=y.clamp(u/e,0,1);t.getPoint(f,Y),r.getPoint(f,X),i.current.x=y.damp(i.current.x,p.pointer.x,2.5,c),i.current.y=y.damp(i.current.y,p.pointer.y,2.5,c),Y.x+=i.current.x*.45,Y.y+=i.current.y*.25,X.x+=i.current.x*.12,X.y+=i.current.y*.08,o.position.copy(Y),o.lookAt(X);const h=u-Math.floor(u),v=Math.sin(h*Math.PI);p.warp=v;const g=y.clamp(u*2,0,1)*(1-v);p.reading=y.damp(p.reading,g,3,c),p.under=zt(o.position.y,W);const M=V(p.depth)*p.under;Math.abs(M-s.current)>.005&&(s.current=M,be.setDepth(M));const x=Math.sin(n.clock.elapsedTime*.25)*.6,A=y.damp(o.fov,55+v*4+x,3,c);Math.abs(A-o.fov)>.01&&(o.fov=A,o.updateProjectionMatrix())},-1),null}const jt=`
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  uniform float uWarp;
  uniform float uDim;
  uniform vec2 uPointer;
  uniform float uAspect;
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
    gl_Position.xy = ndc * gl_Position.w;

    float twinkle = 0.75 + 0.35 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 60.0);
    // Perspective size: near stars are bigger and brighter, so depth reads instantly.
    gl_PointSize = clamp(aSize * uPx * (1.0 + uWarp * 0.6) * (30.0 / depth), 1.0, 9.0 * uPx);
    vColor = aColor;
    vAlpha = twinkle * uDim
      * smoothstep(1.5, 4.0, depth)              // fade out right at the lens
      * (0.35 + 0.65 * smoothstep(130.0, 20.0, depth)); // distant stars stay faint
  }
`,kt=`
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
    #include <colorspace_fragment>
  }
`,Ae=["#ffffff","#f2f4f7","#f2f4f7","#eef2f7","#d9dee6","#ffffff","#ffffff"];function Nt({count:o=4e3}){const e=_(i=>i.viewport.dpr),t=d.useRef(null),r=d.useRef(null),a=d.useMemo(()=>{const i=new Float32Array(o*3),n=new Float32Array(o*3),l=new Float32Array(o),c=new Float32Array(o),u=new b;for(let h=0;h<o;h++){const v=Math.random()*Math.PI*2,g=4+Math.pow(Math.random(),.7)*70;i[h*3]=Math.cos(v)*g,i[h*3+1]=Math.sin(v)*g*.6,i[h*3+2]=20-Math.random()*250,u.set(Ae[Math.floor(Math.random()*Ae.length)]),n.set([u.r,u.g,u.b],h*3),l[h]=.8+Math.pow(Math.random(),6)*3.4,c[h]=Math.random()}const f=new O;return f.setAttribute("position",new z(i,3)),f.setAttribute("aColor",new z(n,3)),f.setAttribute("aSize",new z(l,1)),f.setAttribute("aSeed",new z(c,1)),f},[o]),s=d.useMemo(()=>({uTime:{value:0},uPx:{value:e},uWarp:{value:0},uDim:{value:1},uPointer:{value:new C(9,9)},uAspect:{value:1}}),[e]);return T((i,n)=>{const l=t.current;if(!l||!r.current)return;r.current.visible=p.under<1;const c=l.uniforms;c.uTime.value+=n,c.uWarp.value=p.warp,c.uDim.value=(1-.35*p.reading)*(1-p.under),c.uAspect.value=window.innerWidth/Math.max(1,window.innerHeight);const u=p.touring?9:p.pointer.x,f=p.touring?9:p.pointer.y;c.uPointer.value.x+=(u-c.uPointer.value.x)*.15,c.uPointer.value.y+=(f-c.uPointer.value.y)*.15}),m.jsx("points",{ref:r,geometry:a,frustumCulled:!1,children:m.jsx("shaderMaterial",{ref:t,vertexShader:jt,fragmentShader:kt,uniforms:s,transparent:!0,depthWrite:!1,blending:I})})}const K=260,Ie=`
  uniform float uTime;
  uniform float uStorm;

  vec3 gerstner(vec4 w, vec3 p, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.28318 / w.w;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(w.xy);
    float s = w.z * uStorm;
    float f = k * (dot(d, p.xz) - c * uTime);
    float a = s / k;
    float sf = sin(f);
    float cf = cos(f);
    tangent += vec3(-d.x * d.x * s * sf, d.x * s * cf, -d.x * d.y * s * sf);
    binormal += vec3(-d.x * d.y * s * sf, d.y * s * cf, -d.y * d.y * s * sf);
    return vec3(d.x * a * cf, a * sf, d.y * a * cf);
  }

  /** The displaced surface point for a flat world point p, and its (upward) normal. */
  vec3 waves(vec3 p, out vec3 normal) {
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 q = p;
    q += gerstner(vec4(1.0, 0.55, 0.26, 42.0), p, tangent, binormal);
    q += gerstner(vec4(-0.35, 1.0, 0.24, 26.0), p, tangent, binormal);
    q += gerstner(vec4(0.75, -0.8, 0.2, 16.0), p, tangent, binormal);
    q += gerstner(vec4(-0.9, -0.25, 0.16, 10.0), p, tangent, binormal);
    q += gerstner(vec4(0.3, 0.95, 0.12, 7.0), p, tangent, binormal);
    normal = normalize(cross(binormal, tangent));
    return q;
  }
`,He=()=>1+p.warp*.35,It=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  ${Ie}

  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 q = waves(p, vNormal);
    vHeight = q.y - p.y;
    vWorld = q;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  }
`,Ht=`
  uniform float uTime;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  ${L}
  ${ke}
  float chop(vec2 p) {
    p = p * 0.35 + uTime * 0.25;
    return vnoise(p) * 0.65 + vnoise(p * 2.1 + 3.7) * 0.35;
  }
  void main() {
    // Fine chop on top of the swell, from two scrolling noise layers.
    vec2 uv = vWorld.xz;
    float e = 0.35;
    float n0 = chop(uv);
    float nx = chop(uv + vec2(e, 0.0));
    float nz = chop(uv + vec2(0.0, e));
    vec3 n = normalize(vNormal + vec3(n0 - nx, 0.0, n0 - nz) * 1.6);

    vec3 v = normalize(cameraPosition - vWorld);
    float d = distance(cameraPosition, vWorld);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);

    vec3 r = reflect(-v, n);
    vec3 skyRefl = mix(uHorizon, uZenith, clamp(r.y * 1.8, 0.0, 1.0));
    vec3 deep = vec3(0.012, 0.015, 0.02);
    vec3 col = mix(deep, skyRefl, 0.08 + 0.55 * fres);

    // Light through the crests: cold steel where the water stands tall.
    float crest = smoothstep(0.6, 3.2, vHeight);
    col += vec3(0.05, 0.062, 0.08) * crest;

    // Foam: streaks on the steep crests, broken up by noise.
    vec2 sp = uv * vec2(0.9, 0.35) + vec2(uTime * 0.18, -uTime * 0.08);
    float streak = vnoise(sp) * 0.6 + vnoise(sp * 2.3) * 0.4;
    float foam = smoothstep(1.7, 3.4, vHeight + streak * 1.6) * smoothstep(0.35, 0.75, streak + 0.25);
    col = mix(col, vec3(0.5, 0.54, 0.6), foam * 0.5);

    // The moon's silver path across the water.
    float m = max(dot(r, uMoon), 0.0);
    col += uMoonColor * (pow(m, 260.0) * 0.7 + pow(m, 40.0) * 0.12) + vec3(0.5, 0.55, 0.62) * pow(m, 8.0) * 0.04;

    col = applyHaze(col, uHorizon, d);
    ${q}
  }
`;function $t({seg:o=256}){const e=d.useRef(null),t=K/o,r=d.useMemo(()=>{const s=new me(K,K,o,o);return s.rotateX(-Math.PI/2),s},[o]),a=d.useMemo(()=>({uTime:{value:0},uStorm:{value:1},uMoon:{value:D},uMoonColor:{value:se},uHorizon:{value:ie},uZenith:{value:ve}}),[]);return T(({camera:s,clock:i})=>{a.uTime.value=i.elapsedTime,a.uStorm.value=y.lerp(a.uStorm.value,He(),.08);const n=e.current;n&&(n.visible=p.under<1,n.position.set(Math.round(s.position.x/t)*t,W,Math.round((s.position.z-K*.35)/t)*t))}),m.jsx("mesh",{ref:e,geometry:r,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:It,fragmentShader:Ht,uniforms:a})})}const G=[[0,new b("#1b2a38")],[.5,new b("#0d1a26")],[.75,new b("#060b12")],[1,new b("#020305")]];function $e(o,e){const t=Math.min(1,Math.max(0,o));for(let r=1;r<G.length;r++){const[a,s]=G[r];if(t<=a){const[i,n]=G[r-1];return e.copy(n).lerp(s,(t-i)/(a-i))}}return e.copy(G[G.length-1][1])}const Q=(o,e,t)=>y.smoothstep(o,e,t),w={norm:0,under:0,water:new b("#1b2a38"),display:new b};function j(o,e){const t=Math.sin(o*127.1+e*311.7)*43758.5453;return t-Math.floor(t)}function Gt(o,e,t){const r=Math.sin(o*127.1+e*311.7+t*74.7)*43758.5453;return r-Math.floor(r)}function Ge(o,e,t){const r=Math.floor(o),a=Math.floor(e),s=Math.floor(t),i=o-r,n=e-a,l=t-s,c=i*i*(3-2*i),u=n*n*(3-2*n),f=l*l*(3-2*l),h=(g,M,x)=>g+(M-g)*x,v=(g,M,x)=>Gt(r+g,a+M,s+x);return h(h(h(v(0,0,0),v(1,0,0),c),h(v(0,1,0),v(1,1,0),c),u),h(h(v(0,0,1),v(1,0,1),c),h(v(0,1,1),v(1,1,1),c),u),f)}function Vt(o,e,t){let r=0,a=.5,s=1;for(let i=0;i<4;i++)r+=Ge(o*s,e*s,t*s)*a,s*=2.07,a*=.5;return r}function Qt(){const o=[];let e=0;for(let t=4;t>-236;t-=26,e++){const r=e%2===0?-1:1;o.push({x:r*(38+j(e,1)*16),z:t-j(e,2)*10,h:16+j(e,3)*16,r:9+j(e,4)*6,lean:r*(.25+j(e,5)*.25),seed:e+1})}return o.push({x:58,z:-95,h:38,r:22,lean:.55,seed:99}),o}function qt(o,e){const t=new ot(1,e),r=t.attributes.position,a=new S,s=o.seed*7.3;for(let i=0;i<r.count;i++){a.fromBufferAttribute(r,i);const n=(a.y+1)/2,l=1-Math.pow(n,1.6)*.78;let c=a.x*o.r*1.5*l+n*n*o.lean*o.r*1.4,u=a.z*o.r*.75*l,f=n*o.h-o.h*.18;const h=Vt(a.x*1.6+s,a.y*2.2,a.z*1.6-s),v=Math.abs(Math.sin(f*.9+h*6))*.35,g=(h-.5)*o.r*.55+v,M=Math.hypot(a.x,a.z)||1;c+=a.x/M*g,u+=a.z/M*g,f+=(Ge(a.x*3+s,a.y*3,a.z*3)-.5)*o.h*.08,r.setXYZ(i,c,f,u)}return t.rotateY(j(o.seed,9)*Math.PI*.6-.3),t.translate(o.x,W-3,o.z),t.computeVertexNormals(),t}const Zt=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`,Yt=`
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHaze;
  uniform float uWater;
  uniform vec3 uUnderCol;
  uniform float uUnder;
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${L}
  ${ke}
  void main() {
    vec3 v = normalize(cameraPosition - vWorld);
    // Bump the smooth normal with fine grain so the surface reads as rough stone.
    float g0 = fbm(vWorld.xy * 0.6 + vWorld.z * 0.3);
    float gx = fbm((vWorld.xy + vec2(0.2, 0.0)) * 0.6 + vWorld.z * 0.3);
    float gy = fbm((vWorld.xy + vec2(0.0, 0.2)) * 0.6 + vWorld.z * 0.3);
    vec3 n = normalize(vNormal + vec3(g0 - gx, g0 - gy, 0.0) * 2.5);

    // Near-black rock, lit only faintly by the moon: mostly a silhouette.
    float diff = max(dot(n, uMoon), 0.0);
    float tone = 0.75 + 0.5 * fbm(vWorld.xz * 0.15 + vWorld.y * 0.08);
    vec3 col = vec3(0.03, 0.034, 0.042) * tone + vec3(0.1, 0.11, 0.13) * pow(diff, 2.0) * tone;

    // Wet streaks running down the faces, catching the moon.
    float streak = smoothstep(0.62, 0.8, fbm(vec2(vWorld.x * 0.9 + vWorld.z * 0.9, vWorld.y * 0.08)));
    vec3 r = reflect(-v, n);
    float glint = pow(max(dot(r, uMoon), 0.0), 18.0);
    col += vec3(0.6, 0.64, 0.7) * glint * (0.06 + streak * 0.25);

    // Faint cold rim against the sky.
    col += vec3(0.12, 0.13, 0.16) * pow(1.0 - max(dot(n, v), 0.0), 4.0) * 0.4;

    // Spray-damp foot just above the waterline.
    col += vec3(0.045, 0.05, 0.06) * smoothstep(3.0, 0.0, vWorld.y - uWater);

    col = applyHaze(col, uHaze, distance(cameraPosition, vWorld));
    col = mix(col, uUnderCol, uUnder); // lost in the water once the camera is under
    ${q}
  }
`;function Xt({compact:o=!1}){const e=d.useMemo(()=>{const a=o?3:4,s=Qt().map(n=>qt(n,a)),i=bt(s,!1);return s.forEach(n=>n.dispose()),i},[o]),t=d.useMemo(()=>({uMoon:{value:D},uMoonColor:{value:se},uHaze:{value:ie},uWater:{value:W},uUnderCol:{value:new b},uUnder:{value:0}}),[]),r=d.useRef(null);return T(()=>{r.current&&(r.current.visible=p.under<1,t.uUnderCol.value.copy(w.display),t.uUnder.value=p.under)}),m.jsx("mesh",{ref:r,geometry:e,children:m.jsx("shaderMaterial",{vertexShader:Zt,fragmentShader:Yt,uniforms:t})})}const Kt=`
  varying vec3 vDir;
  void main() {
    vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`,Jt=`
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform float uTime;
  uniform vec3 uWater;
  uniform float uUnder;
  uniform float uLift;
  varying vec3 vDir;
  ${L}
  void main() {
    vec3 d = normalize(vDir);
    float up = smoothstep(-0.05, 0.7, d.y);
    vec3 col = mix(uHorizon, uZenith, pow(up, 0.6));

    float m = max(dot(d, uMoon), 0.0);
    float glow = pow(m, 30.0);

    // Storm clouds on a dome above, drifting slowly.
    vec2 uv = d.xz / (max(d.y, 0.0) + 0.18) * 0.9;
    uv += vec2(uTime * 0.012, uTime * 0.004);
    float c = fbm(uv * 1.3);
    c = smoothstep(0.38, 0.78, c + 0.12 * fbm(uv * 4.0 - uTime * 0.02));
    c *= smoothstep(-0.02, 0.12, d.y);

    // Moon disc and halo, partly veiled where the clouds pass over it.
    float disc = smoothstep(0.99935, 0.99965, m);
    col = mix(col, uMoonColor, disc * (1.0 - c * 0.5)); // painted, not added: dim yellow reads olive
    col += vec3(0.85, 0.9, 0.98) * glow * 0.16 * (1.0 - c * 0.5);

    // Clouds: ink bodies with pale silver edges  near the moon.
    vec3 cloud = mix(vec3(0.022, 0.026, 0.034), vec3(0.06, 0.068, 0.085), smoothstep(0.0, 0.3, d.y));
    float rim = smoothstep(0.2, 0.7, c) * (1.0 - smoothstep(0.7, 1.0, c));
    cloud += vec3(0.52, 0.56, 0.62) * (pow(m, 14.0) * 0.55 + glow * 0.35) * (0.35 + rim);
    col = mix(col, cloud, c * 0.92);

    col *= uLift; // a little brighter once surfaced at the end

    // Under the surface the sky melts into the water colour.
    col = mix(col, uWater, uUnder);

    ${q}
  }
`;function eo(){const o=d.useRef(null),e=d.useMemo(()=>({uHorizon:{value:ie},uZenith:{value:ve},uMoon:{value:D},uMoonColor:{value:se},uTime:{value:0},uWater:{value:new b},uUnder:{value:0},uLift:{value:1}}),[]);return T(({camera:t,clock:r})=>{const a=o.current;a&&(a.visible=p.under<1,a.position.copy(t.position),e.uTime.value=r.elapsedTime,e.uWater.value.copy(w.display),e.uUnder.value=p.under,e.uLift.value=Lt(p.station))}),m.jsxs("mesh",{ref:o,renderOrder:-1,frustumCulled:!1,children:[m.jsx("sphereGeometry",{args:[150,48,24]}),m.jsx("shaderMaterial",{vertexShader:Kt,fragmentShader:Jt,uniforms:e,side:he,depthWrite:!1,fog:!1})]})}const Ve={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};class ${constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const to=new at(-1,1,1,-1,0,1);class oo extends O{constructor(){super(),this.setAttribute("position",new R([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new R([0,2,0,0,2,0],2))}}const ao=new oo;class pe{constructor(e){this._mesh=new P(ao,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,to)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class Qe extends ${constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof k?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ae.clone(e.uniforms),this.material=new k({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new pe(this.material)}render(e,t,r){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=r.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class ze extends ${constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,r){const a=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let i,n;this.inverse?(i=0,n=1):(i=1,n=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(a.REPLACE,a.REPLACE,a.REPLACE),s.buffers.stencil.setFunc(a.ALWAYS,i,4294967295),s.buffers.stencil.setClear(n),s.buffers.stencil.setLocked(!0),e.setRenderTarget(r),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(a.EQUAL,1,4294967295),s.buffers.stencil.setOp(a.KEEP,a.KEEP,a.KEEP),s.buffers.stencil.setLocked(!0)}}class ro extends ${constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class so{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const r=e.getSize(new C);this._width=r.width,this._height=r.height,t=new te(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:oe}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Qe(Ve),this.copyPass.material.blending=rt,this.clock=new st}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let r=!1;for(let a=0,s=this.passes.length;a<s;a++){const i=this.passes[a];if(i.enabled!==!1){if(i.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(a),i.render(this.renderer,this.writeBuffer,this.readBuffer,e,r),i.needsSwap){if(r){const n=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(n.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(n.EQUAL,1,4294967295)}this.swapBuffers()}ze!==void 0&&(i instanceof ze?r=!0:i instanceof ro&&(r=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new C);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const r=this._width*this._pixelRatio,a=this._height*this._pixelRatio;this.renderTarget1.setSize(r,a),this.renderTarget2.setSize(r,a);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(r,a)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class io extends ${constructor(e,t,r=null,a=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=r,this.clearColor=a,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new b}render(e,t,r){const a=e.autoClear;e.autoClear=!1;let s,i;this.overrideMaterial!==null&&(i=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:r),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=i),e.autoClear=a}}const no={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new b(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};class H extends ${constructor(e,t,r,a){super(),this.strength=t!==void 0?t:1,this.radius=r,this.threshold=a,this.resolution=e!==void 0?new C(e.x,e.y):new C(256,256),this.clearColor=new b(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);this.renderTargetBright=new te(s,i,{type:oe}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let f=0;f<this.nMips;f++){const h=new te(s,i,{type:oe});h.texture.name="UnrealBloomPass.h"+f,h.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(h);const v=new te(s,i,{type:oe});v.texture.name="UnrealBloomPass.v"+f,v.texture.generateMipmaps=!1,this.renderTargetsVertical.push(v),s=Math.round(s/2),i=Math.round(i/2)}const n=no;this.highPassUniforms=ae.clone(n.uniforms),this.highPassUniforms.luminosityThreshold.value=a,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new k({uniforms:this.highPassUniforms,vertexShader:n.vertexShader,fragmentShader:n.fragmentShader}),this.separableBlurMaterials=[];const l=[3,5,7,9,11];s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);for(let f=0;f<this.nMips;f++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(l[f])),this.separableBlurMaterials[f].uniforms.invSize.value=new C(1/s,1/i),s=Math.round(s/2),i=Math.round(i/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new S(1,1,1),new S(1,1,1),new S(1,1,1),new S(1,1,1),new S(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const u=Ve;this.copyUniforms=ae.clone(u.uniforms),this.blendMaterial=new k({uniforms:this.copyUniforms,vertexShader:u.vertexShader,fragmentShader:u.fragmentShader,blending:I,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new b,this.oldClearAlpha=1,this.basic=new Le,this.fsQuad=new pe(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let r=Math.round(e/2),a=Math.round(t/2);this.renderTargetBright.setSize(r,a);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(r,a),this.renderTargetsVertical[s].setSize(r,a),this.separableBlurMaterials[s].uniforms.invSize.value=new C(1/r,1/a),r=Math.round(r/2),a=Math.round(a/2)}render(e,t,r,a,s){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const i=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=r.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let n=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this.fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=n.texture,this.separableBlurMaterials[l].uniforms.direction.value=H.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=H.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this.fsQuad.render(e),n=this.renderTargetsVertical[l];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(r),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=i}getSeperableBlurMaterial(e){const t=[];for(let r=0;r<e;r++)t.push(.39894*Math.exp(-.5*r*r/(e*e))/e);return new k({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new C(.5,.5)},direction:{value:new C(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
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
				}`})}getCompositeMaterial(e){return new k({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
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
				}`})}}H.BlurDirectionX=new C(1,0);H.BlurDirectionY=new C(0,1);const lo={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};class uo extends ${constructor(){super();const e=lo;this.uniforms=ae.clone(e.uniforms),this.material=new it({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new pe(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,r){this.uniforms.tDiffuse.value=r.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},nt.getTransfer(this._outputColorSpace)===lt&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===ut?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ct?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===ft?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===ht?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===mt?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===dt&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}const co={uniforms:{tDiffuse:{value:null},uMix:{value:0},uRow:{value:.5},uTime:{value:0},uAspect:{value:1},uTexel:{value:new C(1/1440,1/900)},uTint:{value:new b("#1b2a38")},uRipple:{value:-1}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float uMix;
    uniform float uRow;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uTexel;
    uniform vec3 uTint;
    uniform float uRipple; // pressure ripple progress 0..1 on arrival in the deep, < 0 when off
    varying vec2 vUv;
    ${L}
    void main() {
      vec2 uv = vUv;
      float ring = 0.0;
      if (uRipple >= 0.0) {
        // A faint ring of pressure running out from the centre of the screen.
        vec2 c = (vUv - 0.5) * vec2(uAspect, 1.0);
        float r = length(c);
        ring = exp(-pow((r - uRipple * 1.3) * 8.0, 2.0)) * (1.0 - uRipple);
        uv -= (c / max(r, 1e-4)) / vec2(uAspect, 1.0) * ring * 0.004;
      }
      vec4 base = texture2D(tDiffuse, uv);
      base.rgb *= 1.0 + ring * 0.05;
      float x = vUv.x;
      float row = uRow
        + sin(x * 13.0 + uTime * 2.1) * 0.006
        + sin(x * 29.0 - uTime * 3.4) * 0.003
        + (vnoise(vec2(x * 7.0, uTime * 0.7)) - 0.5) * 0.012;
      float below = smoothstep(row + uTexel.y, row - uTexel.y, vUv.y);

      vec3 col = base.rgb;
      if (below > 0.0) {
        vec2 off = vec2(
          vnoise(vUv * vec2(8.0, 5.0) + uTime * 0.6) - 0.5,
          vnoise(vUv * vec2(6.0, 9.0) - uTime * 0.5) - 0.5
        ) * vec2(0.03, 0.03 * uAspect);
        vec2 p = vUv + off;
        vec2 t = uTexel * 2.0;
        vec3 under = (texture2D(tDiffuse, p).rgb * 2.0
          + texture2D(tDiffuse, p + vec2(t.x, 0.0)).rgb
          + texture2D(tDiffuse, p - vec2(t.x, 0.0)).rgb
          + texture2D(tDiffuse, p + vec2(0.0, t.y)).rgb
          + texture2D(tDiffuse, p - vec2(0.0, t.y)).rgb) / 6.0;
        under = mix(under, uTint, 0.5);
        col = mix(col, under, below * smoothstep(0.0, 0.35, uMix));
      }

      // The meniscus: a thin bright line with a soft glow.
      float d = abs(vUv.y - row) / uTexel.y;
      col += vec3(0.7, 0.8, 0.9) * (smoothstep(1.6, 0.0, d) * 0.7 + smoothstep(16.0, 0.0, d) * 0.12) * smoothstep(0.0, 0.35, uMix);
      gl_FragColor = vec4(col, base.a);
    }
  `};function fo(){const o=new Qe(co);return o.enabled=!1,o}const Re=1.6,Fe=new S,We=new S;function ho({bloom:o,waterline:e}){const t=_(u=>u.gl),r=_(u=>u.scene),a=_(u=>u.camera),s=_(u=>u.size),i=d.useRef({last:null,t:-1}),{composer:n,bloom:l,line:c}=d.useMemo(()=>{const u=new so(t);u.addPass(new io(r,a));const f=o?new H(new C(256,256),.7,.55,.32):null;f&&u.addPass(f);const h=e?fo():null;return h&&($e(0,h.uniforms.uTint.value),u.addPass(h)),u.addPass(new uo),{composer:u,bloom:f,line:h}},[t,r,a,o,e]);return d.useEffect(()=>{n.setPixelRatio(Math.min(t.getPixelRatio(),1.5)),n.setSize(s.width,s.height),c?.uniforms.uTexel.value.set(1/n.renderTarget1.width,1/n.renderTarget1.height)},[n,c,t,s]),d.useEffect(()=>()=>n.dispose(),[n]),T((u,f)=>{if(l){const g=.45-p.reading*.2;l.strength+=(g-l.strength)*Math.min(1,f*4)}let h=!1,v=!1;if(c){const g=i.current,M=Wt(p.station,g.last);M!==null?(g.last=M,g.t=0):Math.abs(p.station-Math.round(p.station))>.25&&(g.last=null),g.t>=0&&(g.t=g.t+f/Re>=1?-1:g.t+f/Re),v=g.t>=0,c.uniforms.uRipple.value=g.t;const x=At(a.position.y,W);if(h=x>0,c.enabled=h||v,c.uniforms.uMix.value=h?x:0,c.uniforms.uAspect.value=s.width/Math.max(1,s.height),h){a.getWorldDirection(Fe),We.set(0,1,0).applyQuaternion(a.quaternion);const A=c.uniforms;A.uMix.value=x,A.uRow.value=Rt(a.position.y,W,{forwardY:Fe.y,upY:We.y,tanHalfFov:Math.tan(y.degToRad(a.fov/2))}),A.uTime.value=u.clock.elapsedTime}}l||h||v?n.render(f):t.render(r,a)},1),null}const le=220,mo=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${Ie}
  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vWorld = waves(p, vNormal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`,vo=`
  uniform float uTime;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uWater;
  uniform float uFade;
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${L}
  void main() {
    // Ripples on top of the swell, so the window edge and the moon shimmer.
    vec2 uv = vWorld.xz * 0.3 + uTime * 0.2;
    float n0 = vnoise(uv), nx = vnoise(uv + vec2(0.3, 0.0)), nz = vnoise(uv + vec2(0.0, 0.3));
    vec3 n = normalize(vNormal + vec3(n0 - nx, 0.0, n0 - nz) * 1.4);

    vec3 v = normalize(vWorld - cameraPosition); // looking up at the surface
    float c = dot(v, n);
    // Snell's window: light from the air reaches the eye only within ~48.6° of
    // the surface normal; outside it the surface mirrors the water below.
    float k = 1.0 - 1.33 * 1.33 * (1.0 - c * c);
    float window = smoothstep(0.0, 0.12, k);
    vec3 r = refract(v, -n, 1.33);

    vec3 sky = mix(uHorizon, uZenith, pow(clamp(r.y, 0.0, 1.0), 0.6)) * 3.2;
    float m = max(dot(r, uMoon), 0.0);
    sky += uMoonColor * (pow(m, 120.0) * 1.0 + pow(m, 14.0) * 0.1);
    vec3 mirror = uWater * (1.12 + 0.2 * n0);
    vec3 col = mix(mirror, sky, window);
    col += vec3(0.5, 0.58, 0.66) * smoothstep(0.12, 0.0, abs(k - 0.06)) * 0.12; // bright rim of the window

    float d = distance(cameraPosition, vWorld);
    col = mix(col, uWater, smoothstep(6.0, 60.0, d)); // melts into the water well before its edge
    col = mix(col, uWater, uFade);
    ${q}
  }
`,po=V(-60),go=V(-200);function xo({seg:o=160}){const e=d.useRef(null),t=le/o,r=d.useMemo(()=>{const s=new me(le,le,o,o);return s.rotateX(-Math.PI/2),s},[o]),a=d.useMemo(()=>({uTime:{value:0},uStorm:{value:1},uMoon:{value:D},uMoonColor:{value:se},uHorizon:{value:ie},uZenith:{value:ve},uWater:{value:new b},uFade:{value:0}}),[]);return T(({camera:s,clock:i})=>{a.uStorm.value=y.lerp(a.uStorm.value,He(),.08);const n=e.current;if(!n)return;const l=Q(w.norm,po,go);n.visible=s.position.y<W+4&&l<1,n.visible&&(a.uTime.value=i.elapsedTime,a.uWater.value.copy(w.display),a.uFade.value=l,n.position.set(Math.round(s.position.x/t)*t,W,Math.round(s.position.z/t)*t))}),m.jsx("mesh",{ref:e,geometry:r,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:mo,fragmentShader:vo,uniforms:a,side:he})})}function wo(){const o=new S(-D.x,0,-D.z).normalize(),e=Math.sqrt(1-D.y*D.y),t=Math.asin(e/1.33)*.55;return o.multiplyScalar(Math.sin(t)).setY(-Math.cos(t)).normalize()}const Mo=`
  attribute vec3 aRoot;
  attribute float aWidth;
  attribute float aSeed;
  uniform float uTime;
  uniform float uLength;
  uniform vec3 uAxis;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    // A ribbon hanging from the surface along the light's direction, turned
    // about its own axis to face the camera, swaying a little over time.
    vec3 axis = normalize(uAxis + vec3(sin(uTime * 0.13 + aSeed * 6.3), 0.0, cos(uTime * 0.11 + aSeed * 4.1)) * 0.04);
    float along = position.y * uLength;
    vec3 p = aRoot + axis * along;
    vec3 side = normalize(cross(axis, cameraPosition - p));
    p += side * position.x * aWidth;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);

    vUv = vec2(position.x, position.y);
    float breathe = 0.55 + 0.45 * sin(uTime * (0.25 + aSeed * 0.3) + aSeed * 40.0);
    float d = distance(cameraPosition, p);
    vAlpha = breathe * smoothstep(3.0, 14.0, d) * (1.0 - smoothstep(45.0, 80.0, d));
  }
`,bo=`
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float across = 1.0 - abs(vUv.x * 2.0);
    across *= across;
    float along = smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.8);
    float a = across * along * vAlpha * uOpacity * 0.28;
    if (a < 0.002) discard;
    gl_FragColor = vec4(vec3(0.62, 0.74, 0.86), a);
    #include <colorspace_fragment>
  }
`;function yo({count:o=22}){const e=d.useRef(null),t=d.useMemo(()=>{const a=[],s=[],i=[],n=[],l=[];for(let u=0;u<o;u++){const f=[(Math.random()-.5)*64,W,-8-Math.random()*80],h=1.2+Math.random()*3.4,v=Math.random();for(const[M,x]of[[-.5,0],[.5,0],[-.5,1],[.5,1]])a.push(M,x,0),s.push(...f),i.push(h),n.push(v);const g=u*4;l.push(g,g+1,g+2,g+1,g+3,g+2)}const c=new O;return c.setAttribute("position",new R(a,3)),c.setAttribute("aRoot",new R(s,3)),c.setAttribute("aWidth",new R(i,1)),c.setAttribute("aSeed",new R(n,1)),c.setIndex(l),c},[o]),r=d.useMemo(()=>({uTime:{value:0},uLength:{value:70},uAxis:{value:wo()},uOpacity:{value:0}}),[]);return T((a,s)=>{const i=e.current;if(!i)return;const n=w.under*(1-Q(w.norm,.25,.6));i.visible=n>.001,r.uOpacity.value=n,r.uTime.value+=s}),m.jsx("mesh",{ref:e,geometry:t,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:Mo,fragmentShader:bo,uniforms:r,transparent:!0,depthWrite:!1,blending:I,side:Ue})})}const Ee=[9,6,3,-3,-6,-9],E=80,So=`
  attribute float aLevel;
  attribute float aShade;
  varying vec3 vWorld;
  varying float vShade;
  void main() {
    // Infinite sheet: follows the camera sideways, stays put in height.
    vWorld = vec3(cameraPosition.x + position.x, aLevel, cameraPosition.z + position.z);
    vShade = aShade;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`,To=`
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vShade;
  ${L}
  void main() {
    vec3 toCam = cameraPosition - vWorld;
    float d = length(toCam);
    float graze = 1.0 - abs(toCam.y) / d; // 1 when seen edge-on: a thin layer reads densest there
    float wisp = smoothstep(0.3, 0.78, fbm(vWorld.xz * 0.045 + vec2(uTime * 0.012, vShade * 7.0)));
    float a = uOpacity * (0.05 + 0.24 * wisp) * (0.6 + 1.6 * pow(graze, 6.0))
      * smoothstep(1.0, 6.0, d) * (1.0 - smoothstep(25.0, 75.0, d));
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(vec3(0.11, 0.19, 0.26), vec3(0.2, 0.3, 0.38), vShade), a);
    #include <colorspace_fragment>
  }
`;function Co(){const o=d.useRef(null),e=d.useMemo(()=>{const r=N[ce.indexOf("stack")].pos[1],a=[],s=[],i=[],n=[];Ee.forEach((c,u)=>{for(const[h,v]of[[-E,-E],[E,-E],[-E,E],[E,E]])a.push(h,0,v),s.push(r+c),i.push(u/(Ee.length-1));const f=u*4;n.push(f,f+1,f+2,f+1,f+3,f+2)});const l=new O;return l.setAttribute("position",new R(a,3)),l.setAttribute("aLevel",new R(s,1)),l.setAttribute("aShade",new R(i,1)),l.setIndex(n),l},[]),t=d.useMemo(()=>({uOpacity:{value:0},uTime:{value:0}}),[]);return T((r,a)=>{const s=o.current;if(!s)return;const i=w.norm,n=w.under*Q(i,.5,.6)*(1-Q(i,.7,.78));s.visible=n>.001,t.uOpacity.value=n,t.uTime.value+=a}),m.jsx("mesh",{ref:o,geometry:e,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:So,fragmentShader:To,uniforms:t,transparent:!0,depthWrite:!1,side:Ue})})}const Po=`
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform vec3 uBox;
  varying float vAlpha;

  void main() {
    // Each speck sinks slowly and sways; positions wrap in a box that travels
    // with the camera, so the snow never runs out and still shows parallax.
    vec3 p = position;
    p.y -= uTime * (0.18 + aSeed * 0.3);
    p.x += sin(uTime * 0.31 + aSeed * 20.0) * 0.5;
    p.z += cos(uTime * 0.23 + aSeed * 13.0) * 0.5;
    vec3 rel = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(cameraPosition + rel, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;

    gl_PointSize = clamp((0.5 + aSeed * 1.3) * uPx * 26.0 / max(d, 0.5), 1.0, 5.0 * uPx);
    vec3 e = abs(rel) / uBox;
    float edge = 1.0 - smoothstep(0.36, 0.5, max(max(e.x, e.y), e.z)); // no pop where specks wrap
    vAlpha = uOpacity * edge * smoothstep(0.5, 2.0, d) * (0.3 + 0.7 * aSeed);
  }
`,_o=`
  varying float vAlpha;
  void main() {
    float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.72, 0.78, 0.84), a);
    #include <colorspace_fragment>
  }
`,J=new S(36,22,36);function Ao({count:o=1200}){const e=_(s=>s.viewport.dpr),t=d.useRef(null),r=d.useMemo(()=>{const s=new Float32Array(o*3),i=new Float32Array(o);for(let l=0;l<o;l++)s.set([(Math.random()-.5)*J.x,(Math.random()-.5)*J.y,(Math.random()-.5)*J.z],l*3),i[l]=Math.random();const n=new O;return n.setAttribute("position",new z(s,3)),n.setAttribute("aSeed",new z(i,1)),n},[o]),a=d.useMemo(()=>({uTime:{value:0},uPx:{value:e},uOpacity:{value:0},uBox:{value:J}}),[e]);return T((s,i)=>{const n=t.current;if(!n)return;const l=w.under*(.6-.25*w.norm);n.visible=l>.001,a.uTime.value+=i,a.uOpacity.value=l}),m.jsx("points",{ref:t,geometry:r,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:Po,fragmentShader:_o,uniforms:a,transparent:!0,depthWrite:!1})})}const zo=`
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform float uStir;
  uniform vec2 uPointer;
  uniform float uAspect;
  varying float vAlpha;
  varying float vHot;
  varying float vTint;

  void main() {
    vec3 p = position + vec3(sin(uTime * 0.21 + aSeed * 30.0), cos(uTime * 0.17 + aSeed * 20.0), 0.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;

    // Specks part around the cursor and flare while it moves through them.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vec2 v = ndc - uPointer;
    v.x *= uAspect;
    float dp = length(v);
    vec2 dir = dp > 1e-4 ? v / dp : vec2(0.0);
    dir.x /= uAspect;
    float near = smoothstep(50.0, 6.0, depth);
    ndc += dir * smoothstep(0.3, 0.0, dp) * 0.07 * near;
    gl_Position.xy = ndc * gl_Position.w;

    float hot = smoothstep(0.32, 0.0, dp) * uStir * near;
    float pulse = 0.45 + 0.55 * sin(uTime * (0.35 + aSeed * 0.9) + aSeed * 50.0);
    gl_PointSize = clamp(aSize * uPx * (1.0 + hot * 1.2) * (28.0 / depth), 1.0, 8.0 * uPx);
    vAlpha = uOpacity * (pulse * 0.7 + hot * 1.4) * smoothstep(1.5, 4.0, depth) * (1.0 - smoothstep(40.0, 70.0, depth));
    vHot = hot;
    vTint = aSeed;
  }
`,Ro=`
  varying float vAlpha;
  varying float vHot;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.2, 0.0, d);
    float halo = smoothstep(0.5, 0.08, d) * 0.35;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    // Cold aqua with a few pale ones; flaring specks run whiter.
    vec3 col = mix(vec3(0.38, 0.82, 0.86), vec3(0.78, 0.86, 0.92), step(0.8, vTint));
    gl_FragColor = vec4(mix(col, vec3(0.92, 0.97, 1.0), vHot * 0.6), a);
    #include <colorspace_fragment>
  }
`,De=3,Fo=7;function Wo({count:o=1400}){const e=_(i=>i.viewport.dpr),t=d.useRef(null),r=d.useRef({x:0,y:0}),a=d.useMemo(()=>{const i=new Float32Array(o*3),n=new Float32Array(o),l=new Float32Array(o);for(let u=0;u<o;u++){const f=De+Math.floor(Math.random()*(Fo-De)),h=Math.random(),v=N[f].pos,g=N[f+1].pos,M=Math.random()*Math.PI*2,x=3+Math.pow(Math.random(),.8)*26;i.set([v[0]+(g[0]-v[0])*h+Math.cos(M)*x,v[1]+(g[1]-v[1])*h+Math.sin(M)*x*.55,v[2]+(g[2]-v[2])*h+(Math.random()-.5)*12],u*3),n[u]=.7+Math.pow(Math.random(),5)*2.6,l[u]=Math.random()}const c=new O;return c.setAttribute("position",new z(i,3)),c.setAttribute("aSize",new z(n,1)),c.setAttribute("aSeed",new z(l,1)),c},[o]),s=d.useMemo(()=>({uTime:{value:0},uPx:{value:e},uOpacity:{value:0},uStir:{value:0},uPointer:{value:new C(9,9)},uAspect:{value:1}}),[e]);return T((i,n)=>{const l=t.current;if(!l)return;const c=w.under*Q(w.norm,.55,.78);if(l.visible=c>.001,!l.visible)return;const u=s;u.uTime.value+=n,u.uOpacity.value=c,u.uAspect.value=window.innerWidth/Math.max(1,window.innerHeight);const f=p.touring?9:p.pointer.x,h=p.touring?9:p.pointer.y,v=Math.hypot(f-r.current.x,h-r.current.y),g=v>1.5?0:v/Math.max(n,1/120);r.current.x=f,r.current.y=h,u.uStir.value+=(Math.min(1,p.touring?0:g*.6)-u.uStir.value)*Math.min(1,n*4),u.uPointer.value.x+=(f-u.uPointer.value.x)*.15,u.uPointer.value.y+=(h-u.uPointer.value.y)*.15}),m.jsx("points",{ref:t,geometry:a,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:zo,fragmentShader:Ro,uniforms:s,transparent:!0,depthWrite:!1,blending:I})})}const qe=new b("#d9dee6"),Eo=new b,F=Ot(ne.length).map(([o,e],t)=>({key:ne[t].key,accent:new b(ne[t].accent),pos:new S(o,Ne(o,e)+.5,e),color:qe.clone(),power:.25})),Do=`
  attribute vec3 aColor;
  attribute float aPower;
  uniform float uPx;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPower;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp((10.0 + aPower * 26.0) * uPx * (16.0 / -mv.z), 2.0, 90.0 * uPx);
    vColor = aColor;
    vPower = aPower * uOpacity;
  }
`,Oo=`
  varying vec3 vColor;
  varying float vPower;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.12, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.2);
    float a = (core * 1.2 + halo * 0.7) * vPower;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.6), a);
    #include <colorspace_fragment>
  }
`,Bo=`
  attribute vec3 aColor;
  attribute float aPower;
  uniform float uScale;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPower;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, 1.2, 0.0), 1.0);
    gl_Position = projectionMatrix * mv;
    float radius = 2.0 + aPower * aPower * 7.0;
    gl_PointSize = min(radius * uScale / -mv.z, 420.0);
    vColor = aColor;
    vPower = aPower * aPower * uOpacity;
  }
`,Lo=`
  varying vec3 vColor;
  varying float vPower;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(1.0 - d, 0.0), 2.4) * 0.32 * vPower;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;function Uo(){const o=_(i=>i.viewport.dpr),e=d.useRef(null),t=d.useMemo(()=>{const i=new O;return i.setAttribute("position",new R(F.flatMap(n=>n.pos.toArray()),3)),i.setAttribute("aColor",new R(new Float32Array(F.length*3),3)),i.setAttribute("aPower",new R(new Float32Array(F.length),1)),i},[]),r=d.useMemo(()=>({uPx:{value:o},uOpacity:{value:0}}),[o]),a=d.useMemo(()=>({uScale:{value:1},uOpacity:{value:0}}),[]),s=d.useRef(null);return T(({clock:i,camera:n,size:l},c)=>{const u=e.current;if(!u||!s.current)return;const f=w.under*y.smoothstep(w.norm,.8,.88);u.visible=s.current.visible=f>.001,r.uOpacity.value=f,a.uOpacity.value=f;const h=n.fov??55;a.uScale.value=l.height*o/(2*Math.tan(y.degToRad(h/2)));const v=Math.min(1,c*4),g=t.getAttribute("aColor"),M=t.getAttribute("aPower");F.forEach((x,A)=>{const ge=p.project===x.key,xe=p.hoverProject===x.key,Xe=xe?.35+.35*Math.sin(i.elapsedTime*6):0;x.power+=((ge?1:.25)+Xe-x.power)*v,x.color.lerp(Eo.copy(ge||xe?x.accent:qe),v),g.setXYZ(A,x.color.r,x.color.g,x.color.b),M.setX(A,x.power)}),g.needsUpdate=!0,M.needsUpdate=!0}),m.jsxs(m.Fragment,{children:[m.jsx("points",{ref:s,geometry:t,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:Bo,fragmentShader:Lo,uniforms:a,transparent:!0,depthWrite:!1,blending:I})}),m.jsx("points",{ref:e,geometry:t,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:Do,fragmentShader:Oo,uniforms:r,transparent:!0,depthWrite:!1,blending:I})})]})}const Oe=170,jo=-150,ee=F.length,ko=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`,No=`
  uniform float uTime;
  uniform vec3 uWater;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform vec3 uLightPos[${ee}];
  uniform vec3 uLightCol[${ee}];
  uniform float uLightPow[${ee}];
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${L}

  // Thin moving filaments, like caustics but from living light below, not the sun above.
  float filaments(vec2 p, float t) {
    float a = vnoise(p + vec2(t * 0.11, -t * 0.07));
    float b = vnoise(p * 1.7 - vec2(t * 0.06, t * 0.09) + 5.3);
    return pow(1.0 - abs(a - b), 10.0);
  }

  void main() {
    vec3 n = normalize(vNormal);
    float grain = fbm(vWorld.xz * 0.35);
    vec3 col = vec3(0.016, 0.019, 0.024) * (0.7 + 0.6 * grain);

    // Bioluminescent light drifting over the rock, pooling in patches.
    float patchy = smoothstep(0.35, 0.75, fbm(vWorld.xz * 0.04 + uTime * 0.01));
    float f = filaments(vWorld.xz * 0.28, uTime) * 0.7 + filaments(vWorld.xz * 0.61 + 9.0, uTime * 1.3) * 0.35;
    col += vec3(0.16, 0.46, 0.5) * f * patchy * (0.35 + 0.65 * max(n.y, 0.0)) * 0.55;

    // The project lights pool on the floor around them.
    for (int i = 0; i < ${ee}; i++) {
      vec3 l = uLightPos[i] - vWorld;
      float d2 = dot(l, l);
      float lambert = max(dot(n, normalize(l)), 0.0) * 0.7 + 0.3;
      col += uLightCol[i] * uLightPow[i] * lambert * 0.55 / (1.0 + d2 * 0.12);
    }

    float d = distance(cameraPosition, vWorld);
    col = mix(col, uWater, smoothstep(uFogNear, uFogFar, d));
    ${q}
  }
`;function Io({seg:o=192}){const e=d.useRef(null),t=d.useMemo(()=>{const a=new me(Oe,Oe,o,o);a.rotateX(-Math.PI/2),a.translate(0,0,jo);const s=a.getAttribute("position");for(let i=0;i<s.count;i++)s.setY(i,Ne(s.getX(i),s.getZ(i)));return a.computeVertexNormals(),a},[o]),r=d.useMemo(()=>({uTime:{value:0},uWater:{value:new b},uFogNear:{value:4},uFogFar:{value:40},uLightPos:{value:F.map(a=>a.pos)},uLightCol:{value:F.map(()=>new b)},uLightPow:{value:F.map(()=>0)}}),[]);return T(({clock:a})=>{const s=e.current;s&&(s.visible=w.under>.5&&w.norm>.78,s.visible&&(r.uTime.value=a.elapsedTime,r.uWater.value.copy(w.display),r.uFogFar.value=56-22*w.norm,F.forEach((i,n)=>{r.uLightCol.value[n].copy(i.color).convertLinearToSRGB(),r.uLightPow.value[n]=i.power})))}),m.jsx("mesh",{ref:e,geometry:t,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:ko,fragmentShader:No,uniforms:r})})}const Be=new S(16,26,16),ue=10,Ho=`
  attribute vec3 aStream;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPx;
  uniform float uOpacity;
  uniform float uBreak;
  uniform vec3 uBox;
  varying float vAlpha;

  void main() {
    // Bubbles rise in streams around the camera, faster than it climbs, and
    // wobble more as they near the surface and break up.
    float rise = uTime * (5.0 + aSeed * 4.0);
    float wob = 0.12 + uBreak * 1.6;
    vec3 p = aStream + vec3(
      sin(uTime * (2.0 + aSeed * 3.0) + aSeed * 40.0) * wob,
      position.y + rise,
      cos(uTime * (1.7 + aSeed * 2.0) + aSeed * 23.0) * wob
    );
    vec3 rel = mod(p + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = viewMatrix * vec4(cameraPosition + rel, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;
    gl_PointSize = clamp((0.6 + aSeed * 1.6) * (1.0 + uBreak) * uPx * 30.0 / max(d, 0.5), 1.0, 14.0 * uPx);
    float edge = 1.0 - smoothstep(0.38, 0.5, abs(rel.y) / uBox.y);
    vAlpha = uOpacity * edge * smoothstep(0.6, 2.5, d) * (1.0 - uBreak * step(0.5, fract(aSeed * 7.0)));
  }
`,$o=`
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    // A thin bright rim with a glint, nearly clear inside.
    float rim = smoothstep(0.5, 0.42, d) * smoothstep(0.28, 0.42, d);
    float glint = smoothstep(0.12, 0.0, length(c - vec2(-0.14, -0.14)));
    float a = (rim * 0.8 + glint + 0.06 * smoothstep(0.5, 0.0, d)) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.82, 0.9, 0.96), a);
    #include <colorspace_fragment>
  }
`;function Go({count:o=520}){const e=_(s=>s.viewport.dpr),t=d.useRef(null),r=d.useMemo(()=>{const s=Array.from({length:ue},(u,f)=>{const h=f/ue*Math.PI*2+Math.random()*.4,v=2.5+Math.random()*5;return[Math.cos(h)*v,0,Math.sin(h)*v-2]}),i=new Float32Array(o*3),n=new Float32Array(o*3),l=new Float32Array(o);for(let u=0;u<o;u++)i.set([0,Math.random()*Be.y,0],u*3),n.set(s[u%ue],u*3),l[u]=Math.random();const c=new O;return c.setAttribute("position",new z(i,3)),c.setAttribute("aStream",new z(n,3)),c.setAttribute("aSeed",new z(l,1)),c},[o]),a=d.useMemo(()=>({uTime:{value:0},uPx:{value:e},uOpacity:{value:0},uBreak:{value:0},uBox:{value:Be}}),[e]);return T((s,i)=>{const n=t.current;if(!n)return;const l=Bt(p.station)*p.under;n.visible=l>.001,n.visible&&(a.uTime.value+=i,a.uOpacity.value=l,a.uBreak.value=1-p.under)}),m.jsx("points",{ref:t,geometry:r,frustumCulled:!1,children:m.jsx("shaderMaterial",{vertexShader:Ho,fragmentShader:$o,uniforms:a,transparent:!0,depthWrite:!1})})}const Vo={snow:400,bio:300,stars:2200,shafts:12,bubbles:220,oceanSeg:160,surfaceSeg:96,seabedSeg:96,bloom:!1},Qo={snow:1200,bio:1400,stars:4500,shafts:22,bubbles:520,oceanSeg:256,surfaceSeg:160,seabedSeg:192,bloom:!0};function qo(o){return o?Vo:Qo}function Zo(o,e){return Math.min(o,e)<768}const Ze="#000000",Ye="#0c0f15",Yo=new b(Ze),Xo=new b(Ye),Ko=new b;function Jo(){const o=_(e=>e.scene);return T(()=>{const e=V(p.depth),t=p.under;if($e(e,w.water),p.sceneAccent){const r=1-y.smoothstep(Math.abs(p.station-5),.3,.9);r>0&&w.water.lerp(Ko.set(p.sceneAccent).multiplyScalar(.08),.25*r)}w.display.copy(w.water).convertLinearToSRGB(),w.norm=e,w.under=t,o.background instanceof b&&o.background.copy(Yo).lerp(w.water,t),o.fog instanceof pt&&(o.fog.color.copy(Xo).lerp(w.water,t),o.fog.near=y.lerp(18,2,t),o.fog.far=y.lerp(70,56-22*e,t))}),null}function ea({isMobile:o}){const e=d.useRef(null);return d.useEffect(()=>{const t=o?.1:.05,r=o?.28:.22;let a=0;const s=()=>{a=0;const n=Math.min(1,window.scrollY/(window.innerHeight*.8));e.current&&(e.current.style.opacity=String(t+(r-t)*n))},i=()=>{a||(a=requestAnimationFrame(s))};return s(),window.addEventListener("scroll",i,{passive:!0}),()=>{window.removeEventListener("scroll",i),cancelAnimationFrame(a)}},[o]),m.jsx("div",{ref:e,className:"pointer-events-none absolute inset-0",style:{background:"#0b0b0d"}})}function ia(){const o=gt(),[e]=d.useState(()=>Zo(window.screen.width,window.screen.height)),t=qo(e);return d.useEffect(wt,[]),m.jsxs("div",{className:"fixed inset-x-0 top-0 -z-10 h-screen supports-[height:100lvh]:h-[100lvh]","aria-hidden":!0,children:[m.jsxs(vt,{flat:e,dpr:[1,e?1.25:1.75],gl:{antialias:!e,powerPreference:"high-performance"},camera:{position:[0,0,9],fov:55,near:.1,far:160},onCreated:()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>Mt.markWorldReady()))},children:[m.jsx("color",{attach:"background",args:[Ze]}),m.jsx("fog",{attach:"fog",args:[Ye,18,70]}),m.jsx(St,{intensity:.9}),m.jsx("ambientLight",{intensity:.3}),m.jsx("directionalLight",{position:[6,8,4],intensity:1.2,color:"#ffffff"}),m.jsx("pointLight",{position:[-10,6,-60],intensity:50,distance:70,color:"#e0213f"}),m.jsx("pointLight",{position:[10,6,-130],intensity:50,distance:70,color:"#d9dee6"}),m.jsx(Ct,{min:e?.75:1,max:e?1.25:1.75}),m.jsx(Ut,{}),m.jsx(Jo,{}),m.jsx(eo,{}),m.jsx($t,{seg:t.oceanSeg}),m.jsx(xo,{seg:t.surfaceSeg}),m.jsx(Xt,{compact:e}),m.jsx(Nt,{count:t.stars}),!B("shafts")&&m.jsx(yo,{count:t.shafts}),!B("shafts")&&m.jsx(Co,{}),!B("snow")&&m.jsx(Ao,{count:t.snow}),!B("bio")&&m.jsx(Wo,{count:t.bio}),!B("seabed")&&m.jsx(Io,{seg:t.seabedSeg}),m.jsx(Uo,{}),m.jsx(Go,{count:t.bubbles}),(t.bloom||!B("waterline"))&&m.jsx(ho,{bloom:t.bloom,waterline:!B("waterline")})]}),m.jsx(ea,{isMobile:o})]})}export{ia as default};
