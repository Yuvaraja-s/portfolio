import{r as p,j as c}from"./motion-Cn3obZmj.js";import{u as E,C as ne,V as M,a as T,b as P,M as b,c as y,B as ce,d as F,A as J,L as Qe,F as Ze,S as $e,E as Ke,e as xe,O as Ye,f as qe,g as L,T as Me,h as Xe,i as Je,P as et,I as tt,j as ot,k as st,l as lt,m as we,U as X,W as K,H as Y,N as at,n as it,R as rt,o as nt,p as ct,q as qt,r as ut,s as ht,t as mt,v as ft,w as dt,x as pt}from"./three-DpuQuRqS.js";import{s as R,r as vt,w as g,M as ye,a as gt,u as xt,b as Mt,c as wt,i as be,d as _e}from"./index-DTc5mJ-e.js";import{R as yt,A as bt}from"./AdaptiveQuality-B7O-rarZ.js";import{m as Ne}from"./BufferGeometryUtils-BU2Bvi6B.js";const C=new M,j=new M,se=new M,Te=new M,_t=new M(0,1,0),Tt=-2.8,le=[{rise:3.2,tilt:-.8,swing:0,pullBack:5,bank:.04},{rise:-2.2,tilt:-.6,swing:0,pullBack:2.5,bank:.12},{rise:.8,tilt:0,swing:6,pullBack:3,bank:.07},{rise:5,tilt:-2,swing:0,pullBack:4,bank:.03}];function St(){const s=E(r=>r.camera),e=R.length-1,{posCurve:t,lookCurve:a}=p.useMemo(()=>({posCurve:new ne(R.map(r=>new M(...r.pos)),!1,"catmullrom",.5),lookCurve:new ne(R.map(r=>new M(...r.look)),!1,"catmullrom",.5)}),[]),i=p.useRef(0),o=p.useRef(new T),l=p.useRef(0);return P((r,n)=>{const q=Math.min(n,.05),h=vt(),u=i.current,f=b.damp(u,h,3.2,q);i.current=f,g.station=f;const m=Math.abs(f-u)/Math.max(q,1e-4);l.current=b.damp(l.current,m,4,q);const x=b.clamp(f/e,0,1);t.getPoint(x,C),a.getPoint(x,j),o.current.x=b.damp(o.current.x,g.pointer.x,2.5,q),o.current.y=b.damp(o.current.y,g.pointer.y,2.5,q),C.x+=o.current.x*.9,C.y+=o.current.y*.55,j.x+=o.current.x*.25,j.y+=o.current.y*.15;const v=f-Math.floor(f),d=Math.sin(v*Math.PI);g.warp=d;const w=b.clamp(f*2,0,1)*(1-d);g.reading=b.damp(g.reading,w,3,q),se.subVectors(j,C).normalize();const S=Math.floor(f),_=le[S%le.length],z=Math.floor(S/le.length)%2===0?1:-1;C.y+=_.rise*d,j.y+=_.tilt*d,_.swing&&(Te.crossVectors(se,_t).normalize(),C.addScaledVector(Te,_.swing*z*d)),C.addScaledVector(se,-d*_.pullBack),C.y=Math.max(C.y,Tt),s.position.copy(C),s.lookAt(j);const B=S%2===0?1:-1;s.rotateZ(d*_.bank*B+o.current.x*-.015);const A=Math.min(l.current*6,9)+(g.touring?2:0),W=Math.sin(r.clock.elapsedTime*.3)*1.2,k=b.damp(s.fov,53+d*16+A+W,3,q);Math.abs(k-s.fov)>.01&&(s.fov=k,s.updateProjectionMatrix())},-1),null}const ue=s=>new y(s).convertLinearToSRGB(),he=new M(.08,.3,-1).normalize(),ee=ue("#eef2f7"),me=ue("#040507"),te=ue("#10141c"),fe=-6,Oe=`
  vec3 applyHaze(vec3 col, vec3 haze, float d) {
    return mix(col, haze, smoothstep(30.0, 125.0, d) * 0.96);
  }
`,de=`
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(2.2)), 1.0);
  #include <colorspace_fragment>
`,pe=`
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
`,Q=(s,e)=>s.set(e).convertLinearToSRGB(),Se=new y,ae=new y,Ce=new y,ie=new y,re=new y;function Ct(){const s=E(e=>e.scene.fog);return P((e,t)=>{const a=ye[g.mood]??ye.noir;Q(Se,a.zenith),Q(ae,a.horizon),Q(Ce,a.moon),ie.set(a.fog);const i=g.accent??g.sceneAccent;i&&(Q(re,i).multiplyScalar(.32),ae.lerp(re,.45),ie.lerp(re.set(i).multiplyScalar(.12),.4));const o=1-Math.exp(-2.2*t);me.lerp(Se,o),te.lerp(ae,o),ee.lerp(Ce,o),s?.color.lerp(ie,o)}),null}const Pt=`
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
`,zt=`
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
`,Pe=["#ffffff","#f2f4f7","#f2f4f7","#eef2f7","#d9dee6","#ffffff","#ffffff"];function Et({count:s=4e3}){const e=E(o=>o.viewport.dpr),t=p.useRef(null),a=p.useMemo(()=>{const o=new Float32Array(s*3),l=new Float32Array(s*3),r=new Float32Array(s),n=new Float32Array(s),q=new y;for(let u=0;u<s;u++){const f=Math.random()*Math.PI*2,m=4+Math.pow(Math.random(),.7)*70;o[u*3]=Math.cos(f)*m,o[u*3+1]=Math.sin(f)*m*.6,o[u*3+2]=20-Math.random()*250,q.set(Pe[Math.floor(Math.random()*Pe.length)]),l.set([q.r,q.g,q.b],u*3),r[u]=.8+Math.pow(Math.random(),6)*3.4,n[u]=Math.random()}const h=new ce;return h.setAttribute("position",new F(o,3)),h.setAttribute("aColor",new F(l,3)),h.setAttribute("aSize",new F(r,1)),h.setAttribute("aSeed",new F(n,1)),h},[s]),i=p.useMemo(()=>({uTime:{value:0},uPx:{value:e},uWarp:{value:0},uDim:{value:1},uPointer:{value:new T(9,9)},uAspect:{value:1},uShock:{value:new M(0,0,99)}}),[e]);return P((o,l)=>{const r=t.current;if(!r)return;const n=r.uniforms;n.uTime.value+=l,n.uWarp.value=g.warp,n.uDim.value=1-.35*g.reading,n.uAspect.value=window.innerWidth/Math.max(1,window.innerHeight);const q=g.touring?9:g.pointer.x,h=g.touring?9:g.pointer.y;n.uPointer.value.x+=(q-n.uPointer.value.x)*.15,n.uPointer.value.y+=(h-n.uPointer.value.y)*.15,n.uShock.value.set(g.shock.x,g.shock.y,(performance.now()-g.shock.at)/1e3)}),c.jsx("points",{geometry:a,frustumCulled:!1,children:c.jsx("shaderMaterial",{ref:t,vertexShader:Pt,fragmentShader:zt,uniforms:i,transparent:!0,depthWrite:!1,blending:J})})}const Rt="a, button, input, select, textarea, label, [role=button], [role=dialog], [data-tour], .glass, .glow-card, .tilt-host";function At(){return p.useEffect(()=>{const s=document.documentElement,e=t=>{t.pointerType!=="mouse"||t.button!==0||s.classList.contains("touring")||s.classList.contains("booting")||t.target?.closest?.(Rt)||(g.shock={x:t.clientX/window.innerWidth*2-1,y:-(t.clientY/window.innerHeight)*2+1,at:performance.now()},gt.whoosh())};return window.addEventListener("pointerdown",e),()=>window.removeEventListener("pointerdown",e)},[]),null}class kt extends Qe{constructor(e){super(e)}load(e,t,a,i){const o=this,l=new Ze(this.manager);l.setPath(this.path),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(r){const n=o.parse(JSON.parse(r));t&&t(n)},a,i)}parse(e){return new Ft(e)}}class Ft{constructor(e){this.isFont=!0,this.type="Font",this.data=e}generateShapes(e,t=100){const a=[],i=Lt(e,t,this.data);for(let o=0,l=i.length;o<l;o++)a.push(...i[o].toShapes());return a}}function Lt(s,e,t){const a=Array.from(s),i=e/t.resolution,o=(t.boundingBox.yMax-t.boundingBox.yMin+t.underlineThickness)*i,l=[];let r=0,n=0;for(let q=0;q<a.length;q++){const h=a[q];if(h===`
`)r=0,n-=o;else{const u=Bt(h,i,r,n,t);r+=u.offsetX,l.push(u.path)}}return l}function Bt(s,e,t,a,i){const o=i.glyphs[s]||i.glyphs["?"];if(!o){console.error('THREE.Font: character "'+s+'" does not exists in font family '+i.familyName+".");return}const l=new $e;let r,n,q,h,u,f,m,x;if(o.o){const v=o._cachedOutline||(o._cachedOutline=o.o.split(" "));for(let d=0,w=v.length;d<w;)switch(v[d++]){case"m":r=v[d++]*e+t,n=v[d++]*e+a,l.moveTo(r,n);break;case"l":r=v[d++]*e+t,n=v[d++]*e+a,l.lineTo(r,n);break;case"q":q=v[d++]*e+t,h=v[d++]*e+a,u=v[d++]*e+t,f=v[d++]*e+a,l.quadraticCurveTo(u,f,q,h);break;case"b":q=v[d++]*e+t,h=v[d++]*e+a,u=v[d++]*e+t,f=v[d++]*e+a,m=v[d++]*e+t,x=v[d++]*e+a,l.bezierCurveTo(u,f,m,x,q,h);break}}return{offsetX:o.ha*e,path:l}}class jt extends Ke{constructor(e,t={}){const a=t.font;if(a===void 0)super();else{const i=a.generateShapes(e,t.size);t.depth===void 0&&t.height!==void 0&&console.warn("THREE.TextGeometry: .height is now depreciated. Please use .depth instead"),t.depth=t.depth!==void 0?t.depth:t.height!==void 0?t.height:50,t.bevelThickness===void 0&&(t.bevelThickness=10),t.bevelSize===void 0&&(t.bevelSize=8),t.bevelEnabled===void 0&&(t.bevelEnabled=!1),super(i,t)}this.type="TextGeometry"}}const Nt={0:{ha:474,x_min:40,x_max:525,o:"m 212 1 l 212 1 q 113 31 151 1 q 58 110 75 60 q 40 219 40 159 l 40 219 q 66 386 40 296 q 141 558 91 476 l 141 558 q 251 685 189 635 q 380 735 313 735 l 380 735 q 462 703 430 735 q 510 615 494 670 q 525 492 525 560 l 525 492 q 505 324 525 408 q 444 166 484 240 l 444 166 q 345 47 404 93 q 212 1 285 1 m 242 169 l 242 169 q 311 194 280 169 q 363 257 341 218 q 397 340 385 296 q 409 423 409 384 l 409 423 q 393 496 409 466 q 340 526 376 526 l 340 526 q 284 499 311 526 q 236 429 257 471 q 203 339 215 386 q 190 252 190 291 l 190 252 q 202 192 190 215 q 242 169 214 169"},1:{ha:320,x_min:73,x_max:399,o:"m 91 4 l 91 4 l 130 184 q 145 258 136 214 q 164 349 154 301 q 181 440 173 397 q 194 513 189 483 l 194 513 q 147 507 169 511 l 147 507 l 108 501 q 73 495 88 497 l 73 495 q 76 513 74 502 q 79 538 77 524 l 79 538 l 88 596 q 93 632 90 613 q 98 670 95 650 l 98 670 q 126 676 109 672 q 162 683 142 679 l 162 683 l 255 698 q 320 709 284 703 q 399 721 356 714 l 399 721 q 328 387 359 553 q 269 43 297 221 l 269 43 q 216 29 246 36 q 157 17 186 22 l 157 17 q 125 10 141 13 q 91 4 108 7"},2:{ha:467,x_min:1,x_max:538,o:"m 170 21 l 1 9 l 18 135 q 49 200 21 165 q 116 270 76 234 q 196 335 156 305 l 196 335 q 276 397 238 367 q 338 453 314 427 q 362 497 362 479 l 362 497 q 351 544 362 527 q 322 560 339 560 l 322 560 q 275 535 289 560 q 261 479 261 510 l 261 479 l 261 469 q 262 465 261 466 l 262 465 q 235 463 249 464 q 206 460 220 462 l 206 460 q 180 458 193 459 q 151 455 166 457 l 151 455 q 120 452 135 453 q 90 448 105 450 l 90 448 q 89 465 89 456 q 88 480 88 473 l 88 480 q 111 586 88 539 q 171 664 133 632 q 254 713 208 696 q 346 729 300 729 l 346 729 q 441 708 397 729 q 511 642 484 686 q 538 529 538 597 l 538 529 q 512 432 538 479 q 440 339 486 384 l 440 339 q 331 250 394 293 q 194 168 268 207 l 194 168 q 302 172 239 168 q 447 183 364 176 l 447 183 l 431 38 q 314 30 384 34 q 170 21 244 26 l 170 21"},3:{ha:458,x_min:10,x_max:518,o:"m 175 -12 l 175 -12 q 92 3 129 -12 q 32 47 54 17 q 10 123 10 77 l 10 123 q 19 174 10 146 l 19 174 l 194 184 q 204 155 194 164 q 229 146 214 146 l 229 146 q 267 157 247 146 q 302 187 287 168 q 316 226 316 205 l 316 226 q 293 270 316 250 q 217 290 270 290 l 217 290 q 179 289 198 290 q 140 285 159 287 l 140 285 q 105 280 121 282 q 76 277 89 278 l 76 277 l 94 425 q 156 466 124 444 q 214 507 188 487 l 214 507 q 245 530 230 518 q 273 552 259 541 l 273 552 l 112 549 l 124 721 q 212 725 170 723 q 293 729 254 727 l 293 729 q 420 733 367 729 q 518 736 472 736 l 518 736 l 494 523 l 294 418 q 439 355 397 399 q 480 256 480 310 l 480 256 q 455 162 480 209 q 387 75 430 114 q 290 12 344 36 q 175 -12 235 -12"},4:{ha:459,x_min:22,x_max:503,o:"m 402 30 l 218 -2 l 238 158 l 66 145 l 22 235 l 85 424 q 138 586 114 509 q 180 712 162 662 l 180 712 q 260 715 222 712 q 340 723 297 717 l 340 723 q 272 536 303 630 q 210 345 240 442 l 210 345 q 205 321 209 332 l 205 321 l 276 321 q 290 400 282 362 q 305 477 298 437 l 305 477 q 316 538 310 506 q 329 604 322 570 l 329 604 l 394 613 q 450 620 421 617 q 500 625 479 623 l 500 625 q 491 570 499 609 q 474 473 483 530 l 474 473 q 461 397 468 438 q 446 321 453 355 l 446 321 l 503 321 l 462 161 l 411 161 l 402 30"},5:{ha:450,x_min:44,x_max:516,o:"m 206 -5 l 206 -5 q 87 44 130 -5 q 44 173 44 93 l 44 173 q 46 213 44 192 q 49 257 47 234 l 49 257 l 203 245 q 198 221 198 228 l 198 221 q 210 192 198 201 q 238 183 222 183 l 238 183 q 291 207 266 183 q 315 278 315 231 l 315 278 q 295 322 315 304 q 209 340 274 340 l 209 340 q 185 339 198 340 q 145 335 171 338 q 69 322 119 331 l 69 322 q 96 495 80 397 q 135 715 112 592 l 135 715 l 516 729 l 496 566 q 440 564 468 565 q 383 562 412 563 l 383 562 q 325 560 354 561 q 265 557 295 559 l 265 557 l 255 473 q 364 461 319 473 q 437 428 409 449 l 437 428 q 478 379 465 407 q 490 315 490 350 l 490 315 q 466 210 490 266 q 397 103 441 153 l 397 103 q 302 24 352 52 q 206 -5 252 -5"},6:{ha:478,x_min:52,x_max:532,o:"m 261 5 l 261 5 q 157 33 205 5 q 81 116 109 61 q 52 253 52 171 l 52 253 q 85 467 52 375 q 167 619 118 558 l 167 619 q 275 709 217 679 q 383 738 332 738 l 383 738 q 494 689 455 738 q 532 565 532 639 l 532 565 l 395 500 q 358 571 395 571 l 358 571 q 321 544 341 571 q 283 475 301 517 q 252 383 264 432 l 252 383 q 295 393 274 390 q 334 396 315 396 l 334 396 q 427 372 389 396 q 484 308 464 347 q 503 224 503 268 l 503 224 q 476 120 503 170 q 396 38 449 70 q 261 5 342 5 m 278 155 l 278 155 q 345 181 318 155 q 372 235 372 206 l 372 235 q 355 263 372 251 l 355 263 q 294 275 339 275 l 294 275 q 265 273 280 275 q 230 265 249 271 l 230 265 q 229 259 229 262 q 229 253 229 256 l 229 253 l 229 241 q 244 175 229 195 l 244 175 q 278 155 259 155"},7:{ha:339,x_min:29,x_max:462,o:"m 208 25 l 29 9 l 228 556 l 80 534 l 111 710 l 462 740 l 208 25"},8:{ha:518,x_min:20,x_max:588,o:"m 227 -11 l 227 -11 q 121 6 167 -11 q 47 60 74 23 q 20 154 20 96 l 20 154 q 37 249 20 200 q 88 337 53 297 q 180 397 123 377 l 180 397 q 133 453 147 424 q 118 513 118 482 l 118 513 q 144 598 118 557 q 214 672 170 639 q 312 725 258 705 q 419 744 365 744 l 419 744 q 514 723 476 744 q 570 667 551 701 q 588 592 588 632 l 588 592 q 557 489 588 540 q 467 411 525 437 l 467 411 q 518 334 502 374 q 533 253 533 293 l 533 253 q 509 154 533 201 q 443 69 485 106 q 346 11 401 32 q 227 -11 290 -11 m 329 441 l 329 441 q 377 457 354 441 q 416 494 400 472 q 431 533 431 515 l 431 533 q 408 570 431 559 q 361 581 385 581 l 361 581 q 297 555 318 581 q 275 498 275 528 l 275 498 q 290 459 275 476 q 329 441 304 441 m 254 142 l 254 142 q 354 171 325 142 q 383 235 383 200 l 383 235 q 362 307 383 286 q 311 327 340 327 l 311 327 q 244 309 277 327 q 188 262 210 290 q 165 205 165 234 l 165 205 q 185 161 165 180 q 254 142 205 142"},9:{ha:489,x_min:70,x_max:544,o:"m 146 7 l 146 7 l 161 173 q 279 218 229 173 q 348 341 329 263 l 348 341 q 300 320 325 327 q 249 313 274 313 l 249 313 q 163 337 204 313 q 96 406 122 361 q 70 510 70 450 l 70 510 q 105 637 70 585 q 195 716 140 689 q 307 743 249 743 l 307 743 q 422 714 368 743 q 510 624 476 684 q 544 471 544 564 l 544 471 q 510 284 544 369 q 420 137 476 199 l 420 137 q 293 42 364 76 q 146 7 222 7 m 303 466 l 303 466 q 349 480 328 466 q 370 521 370 494 l 370 521 q 354 583 370 567 q 314 598 337 598 l 314 598 q 278 590 297 598 q 246 566 259 581 q 233 529 233 551 l 233 529 q 255 481 233 496 q 303 466 277 466"},A:{ha:433,x_min:-21,x_max:464,o:"m 259 2 l 259 2 q 263 35 261 19 q 267 67 265 51 l 267 67 l 273 123 q 275 149 274 137 q 277 171 276 161 l 277 171 l 190 171 l 150 27 q 98 21 128 24 q 42 14 68 17 l 42 14 q 11 10 26 12 q -21 6 -5 8 l -21 6 l 58 268 q 90 375 72 315 q 127 498 108 435 q 162 617 145 561 q 188 710 178 672 l 188 710 q 327 722 256 715 q 464 741 397 729 l 464 741 q 455 615 459 685 q 447 469 450 544 q 439 321 443 394 l 439 321 q 434 179 437 252 q 428 28 431 105 l 428 28 q 398 24 413 26 q 368 20 383 22 l 368 20 q 313 11 343 16 q 259 2 283 6 m 276 522 l 214 271 q 237 272 220 271 q 268 274 253 273 q 286 275 283 275 l 286 275 q 290 328 286 288 q 298 412 294 368 l 298 412 q 303 466 300 438 q 308 522 305 493 l 308 522 l 314 609 l 299 608 l 276 522"},B:{ha:428,x_min:-1,x_max:512,o:"m 68 -4 l 68 -4 q -1 2 31 -4 l -1 2 q 76 355 47 177 q 130 712 104 532 l 130 712 q 238 732 182 723 q 354 740 294 740 l 354 740 q 424 729 387 740 q 487 688 461 717 q 512 604 512 658 l 512 604 q 491 512 512 554 q 438 440 470 470 q 372 397 406 410 l 372 397 q 405 372 386 390 q 438 324 424 354 q 452 251 452 294 l 452 251 q 417 143 452 191 q 322 62 381 94 l 322 62 q 199 13 265 30 q 68 -4 133 -4 m 246 479 l 246 479 q 305 495 277 485 q 351 518 333 505 q 368 546 368 531 l 368 546 q 353 576 368 565 q 317 592 338 587 q 278 597 296 597 l 278 597 l 268 597 q 255 528 261 557 q 246 479 249 498 m 195 198 l 195 198 q 239 205 215 200 q 285 221 263 210 q 322 249 307 231 q 336 291 336 266 l 336 291 q 320 329 336 315 q 282 350 304 343 q 239 356 259 356 l 239 356 l 231 356 q 223 355 226 356 l 223 355 q 209 277 217 318 q 195 198 201 236"},C:{ha:414,x_min:39,x_max:511,o:"m 182 -2 l 182 -2 q 79 57 119 -2 q 39 219 39 116 l 39 219 q 65 405 39 313 q 138 569 91 496 l 138 569 q 250 687 185 642 q 392 731 314 731 l 392 731 q 476 693 441 731 q 511 591 511 655 l 511 591 l 511 579 q 511 572 511 575 q 510 565 511 569 l 510 565 l 379 530 q 351 555 367 555 l 351 555 q 301 516 327 555 q 250 423 274 477 l 250 423 q 222 349 234 387 q 202 278 209 311 q 195 224 195 245 l 195 224 q 204 179 195 193 l 204 179 q 226 166 211 166 l 226 166 q 259 181 241 166 q 293 217 277 195 q 313 261 308 239 l 313 261 l 427 215 q 311 51 378 103 q 182 -2 243 -2"},D:{ha:441,x_min:4,x_max:509,o:"m 60 -5 l 60 -5 q 32 -3 46 -5 q 4 0 18 -2 l 4 0 l 57 269 q 79 386 67 324 q 101 508 90 447 q 121 620 112 568 q 134 708 129 672 l 134 708 q 221 723 177 716 q 311 730 265 730 l 311 730 q 428 700 385 730 q 490 620 471 669 q 509 511 509 570 l 509 511 q 494 400 509 458 q 452 284 479 341 q 386 175 424 226 l 386 175 q 243 46 327 96 q 60 -5 158 -5 m 179 121 l 179 121 q 246 191 214 144 q 305 304 277 238 l 305 304 q 344 420 330 365 q 358 510 358 474 l 358 510 q 338 568 358 547 q 273 589 317 589 l 273 589 q 241 430 257 503 q 209 283 224 357 q 179 121 193 209"},E:{ha:341,x_min:8,x_max:455,o:"m 331 49 l 8 -1 l 139 710 l 455 737 q 443 692 448 715 l 443 692 q 434 653 438 673 q 426 616 429 632 l 426 616 q 389 615 413 615 q 340 614 365 614 q 297 613 315 613 q 278 613 279 613 l 278 613 l 243 434 l 301 437 q 324 438 312 438 q 346 438 335 438 l 346 438 q 366 438 357 438 q 380 439 375 438 l 380 439 q 377 412 378 425 q 373 384 375 398 l 373 384 l 364 329 q 351 328 359 328 q 332 328 343 328 l 332 328 q 309 327 321 327 q 286 326 297 327 l 286 326 q 259 325 273 325 q 229 324 245 325 l 229 324 l 195 140 l 341 163 l 331 49"},F:{ha:341,x_min:4,x_max:470,o:"m 4 -1 l 4 -1 q 31 109 18 47 q 56 234 44 170 q 77 353 67 298 q 93 444 87 408 l 93 444 q 115 580 104 511 q 135 719 125 648 l 135 719 l 470 736 l 441 613 l 284 613 l 253 435 q 284 436 269 436 q 312 436 298 436 l 312 436 l 359 436 q 380 436 371 436 q 396 437 389 436 l 396 437 q 393 410 395 423 q 389 382 391 396 l 389 382 l 380 328 q 320 330 359 328 q 236 332 280 331 l 236 332 l 190 37 q 157 31 173 34 q 123 24 140 28 l 123 24 q 62 12 95 19 q 4 -1 29 5"},G:{ha:499,x_min:42,x_max:568,o:"m 223 -24 l 223 -24 q 153 -8 186 -24 q 95 41 119 8 l 95 41 q 56 122 70 73 q 42 237 42 171 l 42 237 q 79 462 42 366 q 173 622 116 558 l 173 622 q 294 717 229 686 q 414 748 358 748 l 414 748 q 502 725 468 748 q 552 662 536 701 q 568 575 568 623 l 568 575 l 431 549 q 407 606 422 589 q 373 623 392 623 l 373 623 q 328 599 351 623 q 282 535 304 575 q 241 444 259 494 q 212 341 223 394 q 198 241 200 288 l 198 241 q 217 153 198 179 q 264 126 235 126 l 264 126 q 320 144 292 126 q 366 193 347 162 q 385 261 384 223 l 385 261 l 278 245 l 297 344 l 389 356 q 470 368 427 361 q 544 381 512 375 l 544 381 q 505 203 537 279 q 424 76 472 126 q 324 1 376 26 q 223 -24 271 -24"},H:{ha:442,x_min:9,x_max:547,o:"m 163 30 l 9 -2 q 35 135 22 67 q 60 269 47 202 l 60 269 q 87 425 74 352 q 112 570 99 498 q 136 721 124 642 l 136 721 l 298 732 q 265 586 281 662 q 234 438 248 510 l 234 438 l 333 449 q 347 519 340 484 q 358 587 353 553 l 358 587 q 371 655 363 620 q 387 724 378 689 l 387 724 q 460 734 423 730 q 522 739 497 737 q 547 740 547 740 l 547 740 q 521 646 534 700 q 496 532 508 592 q 473 413 484 472 q 453 302 462 353 l 453 302 q 432 174 442 238 q 412 42 422 109 l 412 42 l 256 24 q 269 84 263 54 q 279 141 274 113 l 279 141 q 300 241 289 189 q 316 330 310 293 l 316 330 l 219 321 q 212 280 215 302 q 203 233 208 258 l 203 233 q 194 185 198 208 q 185 138 189 161 l 185 138 q 174 84 180 111 q 163 30 168 57 l 163 30"},I:{ha:200,x_min:-6,x_max:294,o:"m -6 1 l -6 1 q 28 135 11 60 q 60 289 44 210 q 89 437 75 367 l 89 437 q 114 567 102 501 q 138 700 126 633 l 138 700 l 294 725 q 268 593 281 658 q 242 462 255 527 l 242 462 q 213 314 228 392 q 184 161 198 236 q 158 20 170 85 l 158 20 q 113 18 140 20 q 59 12 86 15 q 14 5 32 8 q -6 1 -5 2"},J:{ha:279,x_min:-27,x_max:400,o:"m 105 -1 l 105 -1 q 45 11 77 -1 q -27 52 12 23 l -27 52 l 42 206 q 62 189 47 196 q 93 181 76 181 l 93 181 q 116 202 106 181 q 133 253 126 223 q 143 310 139 283 q 148 347 147 336 l 148 347 q 167 444 158 396 q 184 541 176 492 l 184 541 q 203 637 192 589 q 224 733 213 685 l 224 733 q 313 746 269 737 q 400 766 356 754 l 400 766 q 369 651 385 715 q 338 517 353 586 q 310 383 323 448 q 286 266 296 318 l 286 266 q 264 178 277 224 q 230 91 251 131 q 179 25 209 50 q 105 -1 148 -1"},K:{ha:462,x_min:7,x_max:603,o:"m 169 23 l 7 -1 q 36 137 22 69 q 63 271 50 205 l 63 271 q 104 507 84 390 q 133 729 124 623 l 133 729 l 185 726 q 213 724 199 725 q 239 722 226 723 l 239 722 q 269 721 254 721 q 299 720 284 720 l 299 720 q 293 688 297 712 q 284 640 288 664 q 277 606 279 615 l 277 606 l 259 507 l 265 508 q 332 612 294 553 q 403 725 370 671 l 403 725 q 503 734 453 729 q 603 747 553 739 l 603 747 q 557 685 580 716 q 512 623 534 654 l 512 623 q 462 553 489 591 q 411 479 435 515 q 370 416 386 442 l 370 416 q 394 317 381 366 q 422 221 407 268 l 422 221 q 452 126 437 174 q 483 29 467 78 l 483 29 q 436 31 460 30 q 389 31 412 31 l 389 31 q 333 31 360 31 q 277 29 306 30 l 277 29 q 268 96 273 61 q 258 166 263 130 l 258 166 q 248 236 253 201 q 238 302 243 270 l 238 302 l 220 281 q 205 207 213 252 l 205 207 q 197 164 201 185 q 188 122 192 142 l 188 122 q 179 74 184 98 q 169 23 174 49 l 169 23"},L:{ha:302,x_min:12,x_max:315,o:"m 12 -2 l 12 -2 q 36 157 23 77 q 62 312 48 237 q 87 446 75 386 l 87 446 q 113 578 100 511 q 140 713 126 645 l 140 713 l 315 736 l 263 510 q 235 384 249 451 q 208 253 220 316 q 189 141 196 190 l 189 141 q 243 144 214 143 q 293 144 271 144 l 293 144 q 297 96 294 121 q 304 52 300 70 q 307 31 307 33 l 307 31 q 300 31 303 31 q 292 32 296 31 l 292 32 l 276 32 q 190 29 237 32 q 96 18 142 25 q 12 -2 49 10"},M:{ha:619,x_min:-30,x_max:688,o:"m 135 17 l -30 6 q 54 267 14 140 l 54 267 q 89 378 71 319 q 125 497 107 437 q 159 611 143 556 q 186 709 175 666 l 186 709 q 290 715 241 709 l 290 715 q 342 721 315 718 q 396 726 368 724 l 396 726 l 390 677 q 386 649 388 663 q 382 619 384 634 l 382 619 q 377 589 380 604 q 372 557 374 573 l 372 557 q 360 471 368 526 q 341 350 352 415 l 341 350 l 354 350 q 402 477 383 426 q 433 559 421 527 l 433 559 q 470 654 450 606 q 503 728 490 702 l 503 728 q 561 735 527 730 q 629 745 594 739 q 688 755 663 751 l 688 755 q 663 586 674 671 q 643 423 651 500 q 628 283 634 345 l 628 283 q 617 161 622 221 q 607 41 612 100 l 607 41 l 433 10 q 436 55 433 12 q 446 162 439 98 l 446 162 q 460 284 453 226 q 474 378 467 341 l 474 378 l 465 378 q 405 212 440 302 q 335 13 369 122 l 335 13 q 275 11 300 12 q 217 7 250 9 l 217 7 l 249 378 l 234 378 q 225 336 233 367 q 206 264 217 304 q 183 183 195 223 l 183 183 q 135 17 138 26 l 135 17"},N:{ha:453,x_min:6,x_max:558,o:"m 152 29 l 6 -5 q 34 135 20 66 q 60 270 47 203 l 60 270 q 89 428 74 348 q 116 584 103 508 q 135 725 128 660 l 135 725 q 166 727 151 726 q 195 729 181 728 l 195 729 q 222 731 208 730 q 248 733 235 732 l 248 733 l 296 736 q 309 661 303 698 q 319 589 314 624 l 319 589 q 329 533 323 565 q 340 468 334 501 q 351 405 345 434 q 360 358 356 376 l 360 358 q 377 446 370 411 q 390 513 383 480 q 405 589 396 545 l 405 589 l 436 735 l 558 750 q 526 604 541 675 q 498 466 511 533 l 498 466 q 454 240 473 345 q 425 55 435 134 l 425 55 l 262 17 l 247 171 q 241 227 245 194 q 233 294 237 259 q 225 357 229 328 q 219 399 221 385 l 219 399 q 200 285 209 340 q 180 177 191 229 l 180 177 q 167 105 173 142 q 152 29 160 67 l 152 29"},O:{ha:493,x_min:31,x_max:560,o:"m 181 -4 l 181 -4 q 73 47 115 -4 q 31 201 31 98 l 31 201 q 45 321 31 258 q 84 445 59 384 q 142 558 109 506 l 142 558 q 264 695 195 642 q 409 748 333 748 l 409 748 q 502 718 469 748 q 547 640 534 687 q 560 541 560 592 l 560 541 q 524 320 560 422 q 429 146 487 217 l 429 146 q 306 35 371 73 q 181 -4 240 -4 m 235 161 l 235 161 q 315 191 280 161 q 373 268 349 221 q 409 365 397 314 q 421 457 421 416 l 421 457 q 418 492 421 473 q 405 524 415 510 q 374 538 395 538 l 374 538 q 291 505 328 538 q 229 420 254 471 l 229 420 q 192 318 204 368 q 180 227 180 268 l 180 227 q 195 184 180 206 q 235 161 210 161"},P:{ha:379,x_min:-3,x_max:468,o:"m 170 33 l -3 -1 q 54 263 27 134 l 54 263 q 77 375 65 315 q 100 495 88 434 q 122 611 112 556 q 138 706 132 665 l 138 706 q 225 728 178 718 q 308 738 271 738 l 308 738 q 403 713 368 738 q 453 644 438 687 q 468 550 468 601 l 468 550 q 448 443 468 494 q 393 350 427 391 q 314 285 358 309 q 221 261 269 261 l 221 261 l 210 261 q 195 187 202 227 q 183 113 188 147 l 183 113 q 176 73 179 93 q 170 33 173 53 l 170 33 m 230 366 l 230 366 q 276 397 253 372 q 314 459 299 421 q 329 542 329 497 l 329 542 q 313 598 329 579 q 276 617 296 617 l 276 617 q 254 492 265 551 q 230 366 243 433"},Q:{ha:525,x_min:31,x_max:569,o:"m 451 -48 l 451 -48 q 431 -19 441 -34 q 410 9 421 -5 l 410 9 q 389 38 399 23 q 368 68 378 53 l 368 68 l 363 76 q 181 -4 269 -4 l 181 -4 q 73 47 115 -4 q 31 201 31 98 l 31 201 q 45 321 31 258 q 84 445 59 384 q 142 558 109 506 l 142 558 q 264 695 195 642 q 409 748 333 748 l 409 748 q 502 718 469 748 q 547 640 534 687 q 560 541 560 592 l 560 541 q 536 361 560 443 q 474 212 512 278 l 474 212 l 569 100 q 547 72 558 86 q 525 44 536 58 l 525 44 q 487 -4 507 21 q 451 -48 466 -30 m 235 161 l 235 161 q 299 180 271 161 l 299 180 l 259 246 q 297 275 280 262 q 324 296 313 287 l 324 296 q 343 312 335 305 q 356 322 351 318 l 356 322 l 370 334 l 392 309 q 413 385 405 346 q 421 457 421 424 l 421 457 q 418 492 421 473 q 405 524 415 510 q 374 538 395 538 l 374 538 q 291 505 328 538 q 229 420 254 471 l 229 420 q 192 318 204 368 q 180 227 180 268 l 180 227 q 195 184 180 206 q 235 161 210 161"},R:{ha:444,x_min:4,x_max:513,o:"m 166 41 l 4 -1 l 56 259 q 82 407 68 331 q 109 557 96 483 q 128 696 121 631 l 128 696 q 251 723 185 714 q 382 731 317 731 l 382 731 q 486 698 458 731 q 513 609 513 665 l 513 609 q 489 507 513 558 q 427 414 465 455 q 342 348 388 372 l 342 348 q 381 261 360 308 q 419 170 401 213 l 419 170 q 440 120 429 145 q 460 70 450 95 l 460 70 l 305 16 q 286 83 295 51 q 269 146 277 115 l 269 146 q 250 218 259 183 q 235 279 241 252 q 227 317 228 306 l 227 317 l 214 313 q 200 235 208 281 q 184 146 191 189 l 184 146 l 166 41 m 271 592 l 239 433 q 284 449 257 435 q 337 482 310 462 q 381 523 363 502 q 399 560 399 544 l 399 560 q 376 587 399 580 q 314 593 352 593 l 314 593 l 292 593 q 281 592 286 592 q 271 592 276 592 l 271 592"},S:{ha:430,x_min:14,x_max:517,o:"m 171 -2 l 171 -2 q 91 20 131 -2 q 14 88 51 41 l 14 88 l 88 233 q 121 197 99 214 q 166 170 142 180 q 207 160 190 160 l 207 160 q 257 176 233 160 q 280 219 280 192 l 280 219 q 248 283 280 254 q 176 340 216 312 l 176 340 q 105 404 137 368 q 72 485 72 439 l 72 485 q 102 582 72 537 q 180 660 132 626 q 283 712 228 693 q 386 730 337 730 l 386 730 q 451 719 421 730 q 499 681 481 707 q 517 611 517 655 l 517 611 q 517 597 517 604 q 515 583 516 590 l 515 583 q 513 569 514 576 q 510 553 511 561 l 510 553 l 365 511 q 369 527 367 519 q 370 543 370 535 l 370 543 q 360 587 370 573 q 332 600 349 600 l 332 600 q 306 591 323 600 q 276 565 289 581 q 262 528 262 548 l 262 528 q 290 474 262 495 q 353 430 317 452 l 353 430 q 391 399 370 420 q 428 341 412 377 q 443 247 443 304 l 443 247 q 407 117 443 173 q 308 30 370 61 q 171 -2 246 -2"},T:{ha:362,x_min:90,x_max:477,o:"m 270 27 l 90 -1 q 113 109 101 54 q 134 216 124 163 l 134 216 q 196 580 172 406 l 196 580 q 173 583 185 582 q 150 582 161 583 l 150 582 q 103 588 126 580 l 103 588 q 104 606 104 596 q 104 625 104 615 l 104 625 q 104 647 104 636 q 105 667 104 657 l 105 667 q 106 691 106 678 q 107 716 106 703 l 107 716 q 159 713 133 714 q 211 712 185 712 l 211 712 q 353 717 285 712 q 477 729 420 722 l 477 729 l 466 675 l 457 628 q 448 587 452 602 l 448 587 q 426 582 437 584 q 404 579 415 580 l 404 579 q 382 576 393 578 q 359 572 370 574 l 359 572 q 335 444 344 498 q 318 341 325 390 q 300 232 310 291 l 300 232 q 270 27 283 131 l 270 27"},U:{ha:419,x_min:31,x_max:519,o:"m 165 -18 l 165 -18 q 104 -5 135 -18 q 52 35 73 8 q 31 104 31 62 l 31 104 l 31 112 q 32 120 31 117 l 32 120 q 41 188 35 146 q 54 280 46 230 q 71 378 62 329 q 86 467 79 427 l 86 467 q 110 596 101 547 q 125 672 119 645 q 133 711 130 698 l 133 711 l 298 727 q 274 612 285 666 q 252 508 262 557 l 252 508 l 206 287 q 197 245 200 262 l 197 245 q 189 205 193 229 q 184 160 184 180 l 184 160 q 192 134 184 144 q 212 123 200 123 l 212 123 q 240 136 229 123 q 258 168 251 149 q 269 207 265 187 q 276 238 273 226 l 276 238 q 295 328 286 284 q 313 420 303 371 q 334 533 322 469 l 334 533 q 351 623 342 577 q 367 715 359 668 l 367 715 l 519 725 l 484 532 q 469 449 477 495 q 450 356 460 403 q 432 267 440 309 q 416 195 423 225 l 416 195 q 354 67 396 113 q 262 1 312 20 q 165 -18 211 -18"},V:{ha:379,x_min:59,x_max:499,o:"m 318 30 l 59 -9 q 72 130 66 61 q 83 266 78 199 l 83 266 q 101 506 94 388 q 109 727 107 624 l 109 727 q 226 731 187 727 q 265 734 265 734 l 265 734 q 255 629 260 676 q 246 544 250 581 l 246 544 l 234 423 q 226 330 229 368 q 219 260 222 292 q 211 190 216 228 l 211 190 l 229 190 l 341 722 l 396 725 q 422 727 409 726 q 449 728 435 727 l 449 728 q 476 730 463 729 q 499 732 488 731 l 499 732 q 461 600 480 673 q 422 449 441 527 q 382 295 402 371 l 382 295 q 350 165 366 231 q 318 30 334 98 l 318 30"},W:{ha:601,x_min:41,x_max:724,o:"m 249 33 l 41 -4 l 117 706 q 163 710 140 707 q 206 716 185 712 l 206 716 q 247 723 226 720 q 288 726 268 725 l 288 726 l 285 706 q 282 684 284 696 q 277 655 279 671 l 277 655 q 265 575 272 620 q 249 475 258 530 l 249 475 q 236 393 243 441 q 218 284 228 345 l 218 284 l 233 284 q 257 368 246 330 q 276 435 268 406 l 276 435 q 292 488 284 464 q 304 530 299 511 l 304 530 q 338 651 325 604 q 355 712 351 698 l 355 712 l 364 712 q 419 716 390 712 q 470 725 447 720 l 470 725 q 466 692 469 721 q 459 621 463 663 q 451 534 455 579 l 451 534 q 439 386 444 449 q 429 284 433 323 l 429 284 l 447 284 l 542 714 l 609 723 q 638 727 623 725 q 669 731 653 729 l 669 731 q 724 740 698 735 l 724 740 q 664 542 694 656 q 604 311 634 428 l 604 311 q 573 182 588 247 q 542 48 557 116 l 542 48 l 316 10 l 360 396 l 348 396 l 249 33"},X:{ha:411,x_min:-36,x_max:521,o:"m 234 -10 l 234 -10 q 232 30 233 10 q 229 68 230 49 l 229 68 q 227 102 228 85 q 225 134 226 118 l 225 134 q 223 165 224 151 q 221 189 222 178 l 221 189 l 198 134 q 184 102 191 118 q 169 69 176 85 l 169 69 q 152 32 161 50 q 134 -6 143 13 l 134 -6 l -36 9 q 14 98 -11 53 q 64 185 39 142 l 64 185 q 112 275 89 229 q 156 367 135 320 l 156 367 q 145 447 150 412 q 132 516 139 482 l 132 516 q 117 586 125 548 q 101 663 109 623 l 101 663 l 261 729 q 273 625 266 681 l 273 625 q 279 571 276 597 q 284 520 282 544 l 284 520 l 330 620 q 353 670 341 645 q 376 719 364 694 l 376 719 l 521 680 q 460 573 486 621 q 409 476 433 525 q 355 364 385 427 l 355 364 q 387 203 366 288 q 426 46 408 118 l 426 46 q 402 40 424 45 q 343 23 380 34 l 343 23 q 278 5 307 13 q 234 -10 248 -4"},Y:{ha:384,x_min:77,x_max:522,o:"m 248 36 l 77 15 l 123 216 q 120 362 123 287 q 111 510 116 436 l 111 510 q 104 629 107 584 q 100 674 100 674 l 100 674 l 263 736 l 263 614 q 263 510 263 556 q 262 428 262 463 l 262 428 q 294 512 275 462 q 328 609 312 562 l 328 609 q 348 666 338 637 q 367 725 357 694 l 367 725 l 522 690 q 438 519 479 605 l 438 519 q 386 408 414 466 q 333 299 357 349 q 294 218 308 248 l 294 218 q 282 161 289 192 q 267 102 274 130 l 267 102 q 258 70 263 86 q 248 36 253 53 l 248 36"},Z:{ha:431,x_min:8,x_max:532,o:"m 8 9 l 8 9 l 8 155 l 293 542 q 241 540 264 542 q 187 533 217 537 q 104 521 156 528 l 104 521 l 123 678 l 532 707 l 506 569 l 233 181 q 279 183 247 181 q 352 187 311 184 q 431 192 392 189 l 431 192 l 431 40 q 371 38 419 40 q 239 31 323 36 l 239 31 q 102 21 163 26 q 8 9 40 15"}," ":{ha:195,x_min:0,x_max:0,o:""},".":{ha:209,x_min:-8,x_max:208,o:"m 80 -23 l 80 -23 q 31 -8 50 -23 q 2 28 11 6 q -8 71 -8 49 l -8 71 q 19 141 -8 111 q 92 170 45 170 l 92 170 q 179 143 150 170 q 208 80 208 115 l 208 80 q 175 9 208 40 q 80 -23 142 -23"},",":{ha:197,x_min:-34,x_max:205,o:"m 123 -111 l -34 -111 q -12 -5 -24 -60 q 10 99 0 50 q 24 180 20 148 l 24 180 l 50 180 q 65 179 58 179 q 76 179 72 179 l 76 179 q 124 180 106 179 q 159 181 141 180 q 205 182 176 181 l 205 182 q 169 39 191 115 q 123 -111 146 -37 l 123 -111"},"!":{ha:263,x_min:-4,x_max:389,o:"m 86 231 l 86 231 q 117 354 102 293 q 147 476 132 415 l 147 476 q 177 599 161 537 q 208 721 192 660 l 208 721 q 312 736 265 730 q 389 747 359 742 l 389 747 q 291 494 335 621 q 202 237 246 366 l 202 237 q 144 235 173 237 q 86 231 115 233 m 84 -23 l 84 -23 q 35 -8 54 -23 q 6 28 15 6 q -4 71 -4 49 l -4 71 q 23 141 -4 111 q 96 170 49 170 l 96 170 q 183 143 154 170 q 212 80 212 115 l 212 80 q 179 9 212 40 q 84 -23 146 -23"},"?":{ha:438,x_min:96,x_max:512,o:"m 267 248 l 149 236 q 165 333 149 290 q 204 408 180 375 q 253 465 228 441 l 253 465 q 323 530 291 502 q 355 580 355 558 l 355 580 q 347 597 355 586 q 322 607 339 607 l 322 607 q 276 592 304 607 q 218 555 248 577 q 162 508 188 532 l 162 508 l 109 631 q 224 704 160 677 q 354 730 288 730 l 354 730 q 431 718 395 730 q 490 678 467 706 q 512 602 512 650 l 512 602 q 480 488 512 533 q 404 410 447 442 l 404 410 q 320 339 359 377 q 267 248 280 301 l 267 248 m 174 -23 l 174 -23 q 115 2 134 -23 q 96 60 96 26 l 96 60 q 109 111 96 86 q 147 153 122 136 q 208 170 172 170 l 208 170 q 289 146 263 170 q 314 91 314 122 l 314 91 q 298 37 314 63 q 250 -6 281 10 q 174 -23 218 -23"},"-":{ha:360,x_min:41,x_max:399,o:"m 399 417 l 365 238 q 262 241 310 240 q 180 242 213 242 l 180 242 q 111 241 148 242 q 41 239 74 239 l 41 239 l 89 416 q 169 414 131 415 q 232 412 207 412 l 232 412 q 314 413 270 412 q 399 417 357 414 l 399 417"},"'":{ha:202,x_min:78,x_max:340,o:"m 242 478 l 78 461 l 105 569 q 131 672 117 616 q 155 778 144 728 l 155 778 q 182 776 164 777 q 215 775 200 775 q 233 775 230 775 l 233 775 q 285 780 257 775 q 340 789 312 784 l 340 789 l 242 478"},"&":{ha:535,x_min:20,x_max:604,o:"m 219 -13 l 219 -13 q 107 10 151 -13 q 42 73 63 33 q 20 161 20 112 l 20 161 q 42 261 20 211 q 102 350 63 311 q 194 403 141 389 l 194 403 q 137 449 161 420 q 113 514 113 477 l 113 514 q 151 633 113 582 q 249 713 188 684 q 381 742 310 742 l 381 742 q 468 721 428 742 q 529 661 507 699 l 529 661 l 447 569 q 424 590 434 581 q 396 603 413 598 q 346 608 379 608 l 346 608 q 287 582 306 608 q 267 521 267 556 l 267 521 q 289 456 267 482 q 351 429 311 429 l 351 429 l 361 429 q 367 430 364 429 q 373 431 370 430 l 373 431 q 374 444 373 440 l 374 444 q 375 450 375 447 q 376 457 375 453 l 376 457 q 377 470 376 466 l 377 470 q 416 471 397 470 q 451 472 434 471 l 451 472 q 486 474 468 473 q 523 476 504 475 l 523 476 q 521 461 521 470 l 521 461 l 521 436 q 551 440 532 436 q 593 449 570 444 l 593 449 l 604 347 q 555 340 577 343 q 525 336 533 336 l 525 336 q 495 158 525 237 q 398 33 465 79 q 219 -13 331 -13 m 252 113 l 252 113 q 310 137 288 113 q 343 197 331 161 q 359 270 354 233 q 366 332 364 307 l 366 332 q 224 283 268 325 q 179 185 179 240 l 179 185 q 199 133 179 153 q 252 113 218 113"}},Ot="Bangers",Dt=883,Wt=-181,It=0,Ut=0,Ht={xMin:-150,yMin:-356,xMax:1188,yMax:1392},Gt=1e3,Vt={license:"SIL Open Font License 1.1",name:"Bangers"},Qt="normal",Zt="normal",$t={glyphs:Nt,familyName:Ot,ascender:Dt,descender:Wt,underlinePosition:It,underlineThickness:Ut,boundingBox:Ht,resolution:Gt,original_font_information:Vt,cssFontWeight:Qt,cssFontStyle:Zt},Kt=.84,Yt=1.1,Xt=new M;function Jt(){const s=document.querySelector('[data-tour="hero-name"]');if(!s)return null;const e=s.getBoundingClientRect(),t=e.top+window.scrollY,a=e.bottom+window.scrollY,i=window.innerHeight;return a-t<12?null:{center:1-(t+a)/i,height:2*(a-t)/i}}const e2=new kt().parse($t);function t2({size:s=4.6,maxOpacity:e=.7,fit:t=!1}){const a=p.useRef(null),i=p.useRef(null);p.useEffect(()=>{if(!t)return;const r=()=>i.current=Jt();r();const n=[400,1500,4e3].map(q=>window.setTimeout(r,q));return window.addEventListener("resize",r),()=>{n.forEach(clearTimeout),window.removeEventListener("resize",r)}},[t]);const o=p.useMemo(()=>R.map((r,n)=>{const q=new jt(r.word,{font:e2,size:s,depth:s*.28,curveSegments:5,bevelEnabled:!0,bevelThickness:s*.04,bevelSize:s*.025,bevelSegments:2});q.center(),q.computeBoundingBox();const h=new xe({color:r.edge,emissive:r.edge,emissiveIntensity:.85,metalness:.1,roughness:.6,envMapIntensity:.3,transparent:!0}),u=new xe({color:new y(r.edge).multiplyScalar(.28),emissive:new y(r.edge).multiplyScalar(.18),metalness:.2,roughness:.5,transparent:!0}),f=new M(...r.pos),m=new M(...r.look),x=m.clone().sub(f).normalize(),v=m.clone().addScaledVector(x,17);v.y+=2.2;const d=new Ye;d.position.copy(v),d.lookAt(f);const w=q.boundingBox,S=w.max.x-w.min.x,_=w.max.y-w.min.y;return{geometry:q,materials:[h,u],position:v,quaternion:d.quaternion.clone(),index:n,width:S,height:_}}),[s]),l=p.useMemo(()=>new qe({colorWrite:!1,depthWrite:!0,transparent:!0}),[]);return p.useEffect(()=>()=>l.dispose(),[l]),p.useEffect(()=>()=>o.forEach(r=>{r.geometry.dispose(),r.materials.forEach(n=>n.dispose())}),[o]),P(r=>{const n=a.current;if(!n)return;const q=r.clock.elapsedTime,h=r.camera,u=Math.tan(b.degToRad(h.fov/2)),f=2*u*h.aspect;n.children.forEach((m,x)=>{const v=o[x].position;m.position.y=v.y+Math.sin(q*.4+x)*.25;let d=t?Math.min(1,h.position.distanceTo(m.position)*f*Kt/o[x].width):1;const w=x===0&&t?i.current:null;if(w){h.updateMatrixWorld();for(let H=0;H<3;H++){const oe=Xt.copy(m.position).project(h).y;m.position.y+=(w.center-oe)*h.position.distanceTo(m.position)*u}const U=h.position.distanceTo(m.position)*u*w.height*Yt;d=Math.min(d,U/o[x].height)}const S=Math.abs(g.station-x),_=b.clamp(1-S/.7,0,1),z=_*_*(3-2*_);m.visible=z>.01;const[B,A]=m.children[1].material,W=x===0?w?.24:.12:1,k=z*e*W*(1-.2*g.reading);B.opacity=k,A.opacity=k,A.emissiveIntensity=.45+z*.6,m.scale.setScalar((.92+z*.08)*d)})}),c.jsx("group",{ref:a,children:o.map(r=>c.jsxs("group",{position:r.position,quaternion:r.quaternion,children:[c.jsx("mesh",{geometry:r.geometry,material:l,renderOrder:1}),c.jsx("mesh",{geometry:r.geometry,material:r.materials,renderOrder:2})]},r.index))})}const ze=6,o2=.065,De=.065,s2=.24,We=(s,e,t=0,a=72)=>Array.from({length:a},(i,o)=>{const l=o/a*Math.PI*2,[r,n]=[Math.cos(l)*s,Math.sin(l)*e];return[r*Math.cos(t)-n*Math.sin(t),r*Math.sin(t)+n*Math.cos(t)]}),Z=(s,e,t)=>({pts:We(t,t,0,28).map(([a,i])=>[a+s,i+e]),closed:!0,smooth:!0}),l2=s=>s.map(([e,t])=>[-e,t]),Ee=[[-.5,1.15],[-.92,1.02],[-.98,.38],[-1.32,0],[-.98,-.38],[-.92,-1.02],[-.5,-1.15]],Re=s=>[[-1.6,s],[0,s-.6],[1.6,s]],a2=[{strokes:[{pts:[[-.75,.85],[-1.65,0],[-.75,-.85]]},{pts:[[.75,.85],[1.65,0],[.75,-.85]]},{pts:[[.4,1.05],[-.4,-1.05]]}]},{strokes:[0,Math.PI/3,-Math.PI/3].map(s=>({pts:We(1.7,.6,s),closed:!0,smooth:!0})),dots:[[0,0,.2]]},{strokes:[{pts:Ee,smooth:!0},{pts:l2(Ee),smooth:!0}],dots:[[-.34,0,.085],[0,0,.085],[.34,0,.085]]},{strokes:[{pts:[[-1.6,.55],[0,1.15],[1.6,.55],[0,-.05]],closed:!0},{pts:Re(0)},{pts:Re(-.55)}]},{strokes:[{pts:[[-1.8,1.2],[1.8,1.2],[1.8,-1.2],[-1.8,-1.2]],closed:!0},{pts:[[-1.8,.72],[1.8,.72]]},{pts:[[-1.25,.3],[-.7,-.1],[-1.25,-.5]]},{pts:[[-.45,-.55],[.45,-.55]]}],dots:[[-1.45,.97,.08],[-1.15,.97,.08],[-.85,.97,.08]]},{strokes:[Z(-1.5,-.5,.22),Z(0,-.5,.22),Z(1.5,-.5,.22),Z(0,.8,.22),{pts:[[-1.28,-.5],[-.22,-.5]]},{pts:[[.22,-.5],[1.28,-.5]]},{pts:[[-1.5,-.28],[-1.3,.45],[-.75,.78],[-.22,.8]],smooth:!0},{pts:[[.22,.8],[.75,.78],[1.3,.45],[1.5,-.28]],smooth:!0}]}],i2=([s,e])=>new M(s,e,0);function Ae(s,e){const t=[],a=(o,l=e)=>t.push(new Je(l,10,8).translate(o.x,o.y,o.z));for(const o of s.strokes){const l=o.pts.map(i2);if(o.smooth){const r=new ne(l,!!o.closed,"centripetal");t.push(new Me(r,o.closed?96:48,e,8,!!o.closed)),o.closed||[l[0],l[l.length-1]].forEach(n=>a(n))}else{const r=o.closed?[...l,l[0]]:l;for(let n=0;n<r.length-1;n++)t.push(new Me(new Xe(r[n],r[n+1]),1,e,8,!1));l.forEach(n=>a(n))}}s.dots?.forEach(([o,l,r])=>a(new M(o,l,0),Math.max(r,e)+(e-De)));const i=Ne(t.map(o=>o.toNonIndexed()));return t.forEach(o=>o.dispose()),i}const r2=`
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`,n2=`
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5);
    gl_FragColor = vec4(uColor, f * uOpacity);
  }
`,c2=new y("#ffffff"),ke=new y("#e0213f"),Fe=new M,Le=new M,q2=new y,Be=s=>{const e=b.clamp(s,0,1);return e*e*(3-2*e)};function u2({compact:s}){const e=E(o=>o.camera),t=p.useRef(null),a=p.useRef(null),i=p.useMemo(()=>a2.map(o=>({core:Ae(o,De),glow:Ae(o,s2),coreMat:new qe({color:c2.clone(),transparent:!0,toneMapped:!1,depthWrite:!1}),glowMat:new L({vertexShader:r2,fragmentShader:n2,uniforms:{uColor:{value:ke.clone()},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:J})})),[]);return p.useEffect(()=>()=>i.forEach(o=>{o.core.dispose(),o.glow.dispose(),o.coreMat.dispose(),o.glowMat.dispose()}),[i]),P((o,l)=>{const r=Math.min(l,.05),n=t.current,q=a.current;if(!n||!q)return;const h=b.clamp(g.station,0,R.length-1),u=Math.floor(h),f=Math.min(u+1,R.length-1),m=h-u,x=R[u],v=R[f],d=e,w=ze*Math.tan(b.degToRad(d.fov/2)),S=w*d.aspect,_=b.lerp(Math.sign(x.core[0])||1,Math.sign(v.core[0])||1,m);Fe.set(_*S*(s?.6:.7),-w*(s?.48:.42),-ze),Le.copy(Fe).applyQuaternion(e.quaternion).add(e.position),n.position.copy(Le);const z=w*2*o2/3.4;n.scale.setScalar(b.damp(n.scale.x,z,6,r)),n.quaternion.copy(e.quaternion);const B=o.clock.elapsedTime;q.rotation.y=Math.sin(B*.5)*.6+g.pointer.x*.3,q.rotation.x=Math.sin(B*.33)*.2-g.pointer.y*.2;const A=x.shape===v.shape,W=A?1:1-Be(m*2),k=A?0:Be(m*2-1),U=g.accent??g.sceneAccent,H=U?q2.set(U):null,oe=1-Math.exp(-5*r);q.children.forEach((G,V)=>{const I=V===x.shape?W:V===v.shape?k:0;if(G.visible=I>.01,!G.visible)return;const Ge=1-I;G.rotation.y=(V===x.shape?-1:1)*Ge*Math.PI*.5,G.scale.setScalar(.7+.3*I);const{coreMat:Ve,glowMat:ge}=i[V];Ve.opacity=I*.5,ge.uniforms.uOpacity.value=I*.3,ge.uniforms.uColor.value.lerp(H??ke,oe)})}),c.jsx("group",{ref:t,children:c.jsx("group",{ref:a,children:i.map((o,l)=>c.jsxs("group",{visible:!1,children:[c.jsx("mesh",{geometry:o.glow,material:o.glowMat,renderOrder:1}),c.jsx("mesh",{geometry:o.core,material:o.coreMat,renderOrder:2})]},l))})})}const h2=`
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
`,m2=`
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha);
  }
`;function f2({count:s=900}){const e=p.useRef(null),t=p.useMemo(()=>{const i=new Float32Array(s*6),o=new Float32Array(s*2),l=new Float32Array(s*2);for(let n=0;n<s;n++){const q=Math.random()*Math.PI*2,h=3+Math.pow(Math.random(),.6)*30,u=Math.cos(q)*h,f=Math.sin(q)*h*.6,m=12-Math.random()*215;i.set([u,f,m,u,f,m],n*6),o.set([0,1],n*2);const x=Math.random();l.set([x,x],n*2)}const r=new ce;return r.setAttribute("position",new F(i,3)),r.setAttribute("aEnd",new F(o,1)),r.setAttribute("aSeed",new F(l,1)),r},[s]),a=p.useMemo(()=>({uWarp:{value:0},uTime:{value:0},uColor:{value:new y("#d9dee6")}}),[]);return P((i,o)=>{const l=e.current;if(!l)return;l.uniforms.uTime.value+=o;const r=Math.max(g.warp,g.touring?g.warp*1.3:0);l.uniforms.uWarp.value+=(r-l.uniforms.uWarp.value)*Math.min(1,o*8)}),c.jsx("lineSegments",{geometry:t,frustumCulled:!1,children:c.jsx("shaderMaterial",{ref:e,vertexShader:h2,fragmentShader:m2,uniforms:a,transparent:!0,depthWrite:!1,blending:J})})}const $=260,d2=`
  uniform float uTime;
  uniform float uStorm;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;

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

  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 q = p;
    q += gerstner(vec4(1.0, 0.55, 0.26, 42.0), p, tangent, binormal);
    q += gerstner(vec4(-0.35, 1.0, 0.24, 26.0), p, tangent, binormal);
    q += gerstner(vec4(0.75, -0.8, 0.2, 16.0), p, tangent, binormal);
    q += gerstner(vec4(-0.9, -0.25, 0.16, 10.0), p, tangent, binormal);
    q += gerstner(vec4(0.3, 0.95, 0.12, 7.0), p, tangent, binormal);
    vHeight = q.y - p.y;
    vNormal = normalize(cross(binormal, tangent));
    vWorld = q;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  }
`,p2=`
  uniform float uTime;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vHeight;
  ${pe}
  ${Oe}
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
    ${de}
  }
`;function v2({compact:s=!1}){const e=p.useRef(null),t=s?160:256,a=$/t,i=p.useMemo(()=>{const l=new et($,$,t,t);return l.rotateX(-Math.PI/2),l},[t]),o=p.useMemo(()=>({uTime:{value:0},uStorm:{value:1},uMoon:{value:he},uMoonColor:{value:ee},uHorizon:{value:te},uZenith:{value:me}}),[]);return P(({camera:l,clock:r})=>{o.uTime.value=r.elapsedTime,o.uStorm.value=b.lerp(o.uStorm.value,1+g.warp*.35,.08);const n=e.current;n&&n.position.set(Math.round(l.position.x/a)*a,fe,Math.round((l.position.z-$*.35)/a)*a)}),c.jsx("mesh",{ref:e,geometry:i,frustumCulled:!1,children:c.jsx("shaderMaterial",{vertexShader:d2,fragmentShader:p2,uniforms:o})})}function N(s,e){const t=Math.sin(s*127.1+e*311.7)*43758.5453;return t-Math.floor(t)}function g2(s,e,t){const a=Math.sin(s*127.1+e*311.7+t*74.7)*43758.5453;return a-Math.floor(a)}function Ie(s,e,t){const a=Math.floor(s),i=Math.floor(e),o=Math.floor(t),l=s-a,r=e-i,n=t-o,q=l*l*(3-2*l),h=r*r*(3-2*r),u=n*n*(3-2*n),f=(x,v,d)=>x+(v-x)*d,m=(x,v,d)=>g2(a+x,i+v,o+d);return f(f(f(m(0,0,0),m(1,0,0),q),f(m(0,1,0),m(1,1,0),q),h),f(f(m(0,0,1),m(1,0,1),q),f(m(0,1,1),m(1,1,1),q),h),u)}function x2(s,e,t){let a=0,i=.5,o=1;for(let l=0;l<4;l++)a+=Ie(s*o,e*o,t*o)*i,o*=2.07,i*=.5;return a}function M2(){const s=[];let e=0;for(let t=4;t>-236;t-=26,e++){const a=e%2===0?-1:1;s.push({x:a*(38+N(e,1)*16),z:t-N(e,2)*10,h:16+N(e,3)*16,r:9+N(e,4)*6,lean:a*(.25+N(e,5)*.25),seed:e+1})}return s.push({x:58,z:-95,h:38,r:22,lean:.55,seed:99}),s}function w2(s,e){const t=new tt(1,e),a=t.attributes.position,i=new M,o=s.seed*7.3;for(let l=0;l<a.count;l++){i.fromBufferAttribute(a,l);const r=(i.y+1)/2,n=1-Math.pow(r,1.6)*.78;let q=i.x*s.r*1.5*n+r*r*s.lean*s.r*1.4,h=i.z*s.r*.75*n,u=r*s.h-s.h*.18;const f=x2(i.x*1.6+o,i.y*2.2,i.z*1.6-o),m=Math.abs(Math.sin(u*.9+f*6))*.35,x=(f-.5)*s.r*.55+m,v=Math.hypot(i.x,i.z)||1;q+=i.x/v*x,h+=i.z/v*x,u+=(Ie(i.x*3+o,i.y*3,i.z*3)-.5)*s.h*.08,a.setXYZ(l,q,u,h)}return t.rotateY(N(s.seed,9)*Math.PI*.6-.3),t.translate(s.x,fe-3,s.z),t.computeVertexNormals(),t}const y2=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`,b2=`
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform vec3 uHaze;
  uniform float uWater;
  varying vec3 vWorld;
  varying vec3 vNormal;
  ${pe}
  ${Oe}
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
    ${de}
  }
`;function _2({compact:s=!1}){const e=p.useMemo(()=>{const a=s?3:4,i=M2().map(l=>w2(l,a)),o=Ne(i,!1);return i.forEach(l=>l.dispose()),o},[s]),t=p.useMemo(()=>({uMoon:{value:he},uMoonColor:{value:ee},uHaze:{value:te},uWater:{value:fe}}),[]);return c.jsx("mesh",{geometry:e,children:c.jsx("shaderMaterial",{vertexShader:y2,fragmentShader:b2,uniforms:t})})}const T2=`
  varying vec3 vDir;
  void main() {
    vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`,S2=`
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uMoon;
  uniform vec3 uMoonColor;
  uniform float uTime;
  varying vec3 vDir;
  ${pe}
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

    ${de}
  }
`;function C2(){const s=p.useRef(null),e=p.useMemo(()=>({uHorizon:{value:te},uZenith:{value:me},uMoon:{value:he},uMoonColor:{value:ee},uTime:{value:0}}),[]);return P(({camera:t,clock:a})=>{s.current?.position.copy(t.position),e.uTime.value=a.elapsedTime}),c.jsxs("mesh",{ref:s,renderOrder:-1,frustumCulled:!1,children:[c.jsx("sphereGeometry",{args:[150,48,24]}),c.jsx("shaderMaterial",{vertexShader:T2,fragmentShader:S2,uniforms:e,side:ot,depthWrite:!1,fog:!1})]})}function P2(){return c.jsxs("svg",{className:"pointer-events-none absolute inset-x-0 bottom-0 h-[55vh] w-full",viewBox:"0 0 1440 500",preserveAspectRatio:"xMidYMax slice","aria-hidden":!0,children:[c.jsx("defs",{children:c.jsxs("linearGradient",{id:"sea",x1:"0",y1:"0",x2:"0",y2:"1",children:[c.jsx("stop",{offset:"0",stopColor:"#10141c"}),c.jsx("stop",{offset:"0.25",stopColor:"#000000"}),c.jsx("stop",{offset:"1",stopColor:"#060709"})]})}),c.jsx("path",{fill:"#0a0c10",d:"M520 300 L610 150 L640 165 L700 70 L850 210 L905 245 L960 205 L1000 260 L1045 250 L1110 300 Z"}),c.jsx("path",{fill:"#151922",opacity:"0.8",d:"M700 70 L760 160 L735 230 L790 300 L850 210 Z"}),c.jsx("path",{fill:"#0a0c10",d:"M150 300 L190 250 L215 262 L240 230 L290 300 Z"}),c.jsx("rect",{y:"290",width:"1440",height:"210",fill:"url(#sea)"}),c.jsx("path",{fill:"#d9dee6",opacity:"0.14",d:"M690 296 L740 296 L790 500 L640 500 Z"}),c.jsxs("g",{fill:"none",stroke:"#f2f4f7",strokeWidth:"1.2",opacity:"0.28",children:[c.jsx("path",{d:"M0 330 Q180 315 360 332 T720 328 T1080 334 T1440 326"}),c.jsx("path",{d:"M0 370 Q200 350 400 372 T800 366 T1200 376 T1440 364"}),c.jsx("path",{d:"M0 425 Q220 395 440 428 T880 418 T1320 432 T1440 420"})]})]})}const Ue={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`};class D{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const z2=new lt(-1,1,1,-1,0,1);class E2 extends ce{constructor(){super(),this.setAttribute("position",new we([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new we([0,2,0,0,2,0],2))}}const R2=new E2;class ve{constructor(e){this._mesh=new st(R2,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,z2)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class A2 extends D{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof L?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=X.clone(e.uniforms),this.material=new L({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new ve(this.material)}render(e,t,a){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=a.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class je extends D{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,a){const i=e.getContext(),o=e.state;o.buffers.color.setMask(!1),o.buffers.depth.setMask(!1),o.buffers.color.setLocked(!0),o.buffers.depth.setLocked(!0);let l,r;this.inverse?(l=0,r=1):(l=1,r=0),o.buffers.stencil.setTest(!0),o.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),o.buffers.stencil.setFunc(i.ALWAYS,l,4294967295),o.buffers.stencil.setClear(r),o.buffers.stencil.setLocked(!0),e.setRenderTarget(a),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),o.buffers.color.setLocked(!1),o.buffers.depth.setLocked(!1),o.buffers.color.setMask(!0),o.buffers.depth.setMask(!0),o.buffers.stencil.setLocked(!1),o.buffers.stencil.setFunc(i.EQUAL,1,4294967295),o.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),o.buffers.stencil.setLocked(!0)}}class k2 extends D{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class F2{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const a=e.getSize(new T);this._width=a.width,this._height=a.height,t=new K(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:Y}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new A2(Ue),this.copyPass.material.blending=at,this.clock=new it}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let a=!1;for(let i=0,o=this.passes.length;i<o;i++){const l=this.passes[i];if(l.enabled!==!1){if(l.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),l.render(this.renderer,this.writeBuffer,this.readBuffer,e,a),l.needsSwap){if(a){const r=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(r.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(r.EQUAL,1,4294967295)}this.swapBuffers()}je!==void 0&&(l instanceof je?a=!0:l instanceof k2&&(a=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new T);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const a=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(a,i),this.renderTarget2.setSize(a,i);for(let o=0;o<this.passes.length;o++)this.passes[o].setSize(a,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class L2 extends D{constructor(e,t,a=null,i=null,o=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=a,this.clearColor=i,this.clearAlpha=o,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new y}render(e,t,a){const i=e.autoClear;e.autoClear=!1;let o,l;this.overrideMaterial!==null&&(l=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(o=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:a),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(o),this.overrideMaterial!==null&&(this.scene.overrideMaterial=l),e.autoClear=i}}const B2={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new y(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`};class O extends D{constructor(e,t,a,i){super(),this.strength=t!==void 0?t:1,this.radius=a,this.threshold=i,this.resolution=e!==void 0?new T(e.x,e.y):new T(256,256),this.clearColor=new y(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let o=Math.round(this.resolution.x/2),l=Math.round(this.resolution.y/2);this.renderTargetBright=new K(o,l,{type:Y}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let u=0;u<this.nMips;u++){const f=new K(o,l,{type:Y});f.texture.name="UnrealBloomPass.h"+u,f.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(f);const m=new K(o,l,{type:Y});m.texture.name="UnrealBloomPass.v"+u,m.texture.generateMipmaps=!1,this.renderTargetsVertical.push(m),o=Math.round(o/2),l=Math.round(l/2)}const r=B2;this.highPassUniforms=X.clone(r.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new L({uniforms:this.highPassUniforms,vertexShader:r.vertexShader,fragmentShader:r.fragmentShader}),this.separableBlurMaterials=[];const n=[3,5,7,9,11];o=Math.round(this.resolution.x/2),l=Math.round(this.resolution.y/2);for(let u=0;u<this.nMips;u++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(n[u])),this.separableBlurMaterials[u].uniforms.invSize.value=new T(1/o,1/l),o=Math.round(o/2),l=Math.round(l/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const q=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=q,this.bloomTintColors=[new M(1,1,1),new M(1,1,1),new M(1,1,1),new M(1,1,1),new M(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const h=Ue;this.copyUniforms=X.clone(h.uniforms),this.blendMaterial=new L({uniforms:this.copyUniforms,vertexShader:h.vertexShader,fragmentShader:h.fragmentShader,blending:J,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new y,this.oldClearAlpha=1,this.basic=new qe,this.fsQuad=new ve(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let a=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(a,i);for(let o=0;o<this.nMips;o++)this.renderTargetsHorizontal[o].setSize(a,i),this.renderTargetsVertical[o].setSize(a,i),this.separableBlurMaterials[o].uniforms.invSize.value=new T(1/a,1/i),a=Math.round(a/2),i=Math.round(i/2)}render(e,t,a,i,o){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const l=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),o&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=a.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=a.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let r=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this.fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=r.texture,this.separableBlurMaterials[n].uniforms.direction.value=O.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[n]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=O.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[n]),e.clear(),this.fsQuad.render(e),r=this.renderTargetsVertical[n];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,o&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(a),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=l}getSeperableBlurMaterial(e){const t=[];for(let a=0;a<e;a++)t.push(.39894*Math.exp(-.5*a*a/(e*e))/e);return new L({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new T(.5,.5)},direction:{value:new T(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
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
				}`})}getCompositeMaterial(e){return new L({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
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
				}`})}}O.BlurDirectionX=new T(1,0);O.BlurDirectionY=new T(0,1);const j2={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`};class N2 extends D{constructor(){super();const e=j2;this.uniforms=X.clone(e.uniforms),this.material=new rt({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new ve(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,a){this.uniforms.tDiffuse.value=a.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},nt.getTransfer(this._outputColorSpace)===ct&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===qt?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ut?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===ht?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===mt?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===ft?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===dt&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}function O2(){const s=E(l=>l.gl),e=E(l=>l.scene),t=E(l=>l.camera),a=E(l=>l.size),{composer:i,bloom:o}=p.useMemo(()=>{const l=new F2(s);l.addPass(new L2(e,t));const r=new O(new T(256,256),.7,.55,.32);return l.addPass(r),l.addPass(new N2),{composer:l,bloom:r}},[s,e,t]);return p.useEffect(()=>{i.setPixelRatio(Math.min(s.getPixelRatio(),1.5)),i.setSize(a.width,a.height)},[i,s,a]),p.useEffect(()=>()=>i.dispose(),[i]),P((l,r)=>{const n=.45+g.warp*.7-g.reading*.2;o.strength+=(n-o.strength)*Math.min(1,r*4),i.render(r)},1),null}const He="#000000";function D2(){return c.jsx("div",{className:"fixed inset-0 -z-10",style:{backgroundColor:He,backgroundImage:"radial-gradient(circle at 54% 14%, rgba(238,242,247,0.2), transparent 22%), linear-gradient(#040507, #10141c 62%, #08090c)"},children:c.jsx(P2,{})})}function W2({isMobile:s}){const e=p.useRef(null);return p.useEffect(()=>{const t=s?.1:.05,a=s?.28:.22;let i=0;const o=()=>{i=0;const r=Math.min(1,window.scrollY/(window.innerHeight*.8));e.current&&(e.current.style.opacity=String(t+(a-t)*r))},l=()=>{i||(i=requestAnimationFrame(o))};return o(),window.addEventListener("scroll",l,{passive:!0}),()=>{window.removeEventListener("scroll",l),cancelAnimationFrame(i)}},[s]),c.jsx("div",{ref:e,className:"pointer-events-none absolute inset-0",style:{background:"#0b0b0d"}})}function Q2(){const s=xt(),e=Mt();return p.useEffect(wt,[]),p.useEffect(()=>{(e||be("world"))&&_e.markWorldReady()},[e]),e||be("world")?c.jsx(D2,{}):c.jsxs("div",{className:"fixed inset-0 -z-10","aria-hidden":!0,children:[c.jsxs(pt,{dpr:[1,s?1.25:1.75],gl:{antialias:!s,powerPreference:"high-performance"},camera:{position:[0,0,9],fov:55,near:.1,far:160},onCreated:()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>_e.markWorldReady()))},children:[c.jsx("color",{attach:"background",args:[He]}),c.jsx("fog",{attach:"fog",args:["#0c0f15",18,70]}),c.jsx(yt,{intensity:.9}),c.jsx("ambientLight",{intensity:.3}),c.jsx("directionalLight",{position:[6,8,4],intensity:1.2,color:"#ffffff"}),c.jsx("pointLight",{position:[-10,6,-60],intensity:50,distance:70,color:"#e0213f"}),c.jsx("pointLight",{position:[10,6,-130],intensity:50,distance:70,color:"#d9dee6"}),c.jsx(bt,{min:s?.75:1,max:s?1.25:1.75}),c.jsx(St,{}),c.jsx(Ct,{}),c.jsx(C2,{}),c.jsx(v2,{compact:s}),c.jsx(_2,{compact:s}),c.jsx(Et,{count:s?2200:4500}),c.jsx(f2,{count:s?350:800}),!s&&c.jsx(O2,{}),c.jsxs(p.Suspense,{fallback:null,children:[c.jsx(At,{}),c.jsx(t2,{size:4.6,maxOpacity:s?.6:.7,fit:s}),c.jsx(u2,{compact:s})]})]}),c.jsx(W2,{isMobile:s})]})}export{Q2 as default};
