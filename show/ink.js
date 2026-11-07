/* ── THE INK: ALVVO's own shader. Ink exploding into dark water — curl-advected plumes that burst, curl and dissolve —
   fused with the Chimera silk folds; violet bodies, liquid-chrome rainbow in the fronts and filaments. ── */
(function(){
  const cv=document.getElementById('ink'), gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
  if(!gl){cv.remove();return;}
  const vs='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs=`precision highp float;
  uniform vec2 R; uniform float T; uniform float S;
  float h11(float n){return fract(sin(n*127.1)*43758.5453);}
  float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,-.6,.6,.8);for(int i=0;i<4;i++){v+=a*vn(p);p=r*p*2.03+7.1;a*=.5;}return v;}
  float pot(vec2 p){return vn(p)*.55+vn(p*2.1+3.3)*.28+vn(p*4.3-1.7)*.17;}
  vec2 curl(vec2 p){float e=.02;float a=pot(p+vec2(0.,e))-pot(p-vec2(0.,e));float b=pot(p+vec2(e,0.))-pot(p-vec2(e,0.));return vec2(a,-b)/(2.*e);}
  vec3 vst(float i){
    if(i<1.)return vec3(.16,.10,.58);   // indigo
    if(i<2.)return vec3(.40,.16,1.0);   // ultraviolet
    if(i<3.)return vec3(.78,.36,.95);   // orchid
    if(i<4.)return vec3(.66,.58,1.0);   // lilac
    if(i<5.)return vec3(.95,.22,.66);   // magenta
    if(i<6.)return vec3(.42,.62,1.0);   // periwinkle
    if(i<7.)return vec3(.40,.84,1.0);   // ice blue
    return vec3(.55,.22,.95);}          // violet
  vec3 vio(float x){x=fract(x)*8.;float i=floor(x);float f=smoothstep(0.,1.,x-i);return mix(vst(i),vst(mod(i+1.,8.)),f);}
  vec3 stp(float i){
    if(i<1.)return vec3(.13,.09,.50);
    if(i<2.)return vec3(.36,.14,1.0);
    if(i<3.)return vec3(.38,.80,1.0);
    if(i<4.)return vec3(.28,.95,.70);
    if(i<5.)return vec3(1.0,.74,.42);
    if(i<6.)return vec3(1.0,.36,.20);
    if(i<7.)return vec3(.95,.20,.62);
    if(i<8.)return vec3(.80,.38,.92);
    if(i<9.)return vec3(.62,.50,1.0);
    return vec3(.74,.70,1.0);}
  vec3 ramp(float x){x=fract(x)*10.;float i=floor(x);float f=smoothstep(0.,1.,x-i);return mix(stp(i),stp(mod(i+1.,10.)),f);}
  void main(){
    float asp=R.x/R.y;
    vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; vec2 p=uv*2.; float t=T;
    vec2 q=p*.9;
    q+=curl(q*.8+vec2(t*.02,-t*.015))*.16;
    q+=curl(q*1.3-vec2(t*.025,t*.01)+4.)*.10;
    float f=fbm(q*1.2+t*.015);
    float fold=sin(f*9.+q.x*1.6-q.y*2.2+t*.12);
    float band=pow(abs(fold),5.), hot=pow(max(fold,0.),28.);
    float v=pow(1.-abs(2.*fbm(q*1.5+vec2(5.2,t*.02))-1.),7.);
    float pool=smoothstep(.45,.82,fbm(q*.7+vec2(-t*.01,2.)));
    float D=0., FIL=0., HU=0.; vec3 IR=vec3(0.);
    for(int i=0;i<3;i++){
      float fi=float(i); float per=i<2?7.0:11.3;
      float tt=t/per+(i==0?-.414:(i==1?.086:.37)); float id=floor(tt); float a=fract(tt);
      vec2 c=vec2((h21(vec2(id,fi))-.5)*asp*1.7,(h21(vec2(fi,id+9.))-.5)*1.5);
      if(i==0&&id<.5) c=vec2(asp>1.?asp*.5:0.,asp>1.?0.:.5);
      vec2 d=q-c*.9; float ang=atan(d.y,d.x); float rad=length(d);
      float rr=(i<2?.85:1.)*(.16+1.1*(1.-exp(-a*2.6)))*(1.+.9*(vn(vec2(cos(ang),sin(ang))*1.5+vec2(id*3.+fi*5.,a*1.5))-.5));
      float edge=rad+(fbm(d*3.+vec2(t*.05,id))-.5)*.4*(.3+a);
      float body=smoothstep(rr,rr*.3,edge);
      float env=i<2?.8*smoothstep(0.,.12,a)*(1.-smoothstep(.45,1.,a)):smoothstep(0.,.07,a)*pow(1.-a,1.8);
      float dn=body*env;
      float front=exp(-pow((edge-rr*.96)/(.010+.016*a),2.))*env;
      float irid=pow(.5+.5*sin(edge*34.-t*.5+f*7.),5.)*body*(1.-body)*4.*env;
      D+=dn; FIL+=front; HU+=dn*h11(id*3.1+fi*7.7);
      IR+=ramp(edge*2.2+h11(id*3.1+fi*7.7)+t*.02)*(irid+front*.6);
    }
    float hue=HU/max(D,.001);
    float tex=.3+.95*fbm(q*2.4+D*.8+t*.03);
    float xb=hue+f*.4+p.x*.1+t*.011;
    float x0=f*.55+p.x*.14+p.y*.1+t*.012;
    vec3 col=vec3(.024,.024,.04)+.012*smoothstep(1.8,.2,length(p*vec2(.7,1.)));
    col+=vio(xb)*min(D,1.0)*tex*1.0+vio(xb+.14)*pow(min(D,1.),2.2)*tex*.7;
    col+=vio(x0)*pool*(band*.4+v*.8)*.16;
    vec3 fil=mix(ramp(xb*1.3+.45+f),vec3(1.),.3);
    col+=fil*(FIL*1.3+hot*pool*.3+v*pool*.2);
    col+=IR*.6;
    // hero: full value behind the stage, dimmed behind the text; once scrolled, a calm dim layer behind the boxes
    float m=asp>1.?.36+.64*smoothstep(-.12,.1,uv.x/asp):.34+.66*smoothstep(-.14,.1,uv.y);
    col*=mix(m,.5,S)*mix(1.,.3,S);
    col=1.-exp(-col*1.5);
    col+=(h21(gl_FragCoord.xy)-.5)/255.;
    gl_FragColor=vec4(col,1.);
  }`;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn('ink shader');cv.remove();return;}
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uR=gl.getUniformLocation(pr,'R'),uT=gl.getUniformLocation(pr,'T'),uS=gl.getUniformLocation(pr,'S');
  // a software GPU (no graphics card / blocklisted driver) cannot run this shader live: it froze Chrome on his machine.
  // There the full-screen ink is one still frame; the 3D stage (a small box) keeps animating in its lite mode. ?forceink overrides for testing.
  const dbg=gl.getExtension('WEBGL_debug_renderer_info'), gpu=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):'';
  window.__inkGpu=gpu;
  let still=/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)&&!/forceink/.test(location.search);
  window.__softGpu=still;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches?.4:1; // Reduce Motion = slower ink, never frozen (frozen read as broken on his iPhone, 2026-10-25)
  let sc=0;
  // a still frame dims by opacity on the compositor instead of re-rendering on every scroll event
  const onScroll=()=>{sc=Math.max(0,Math.min(1,scrollY/(innerHeight*.6)));if(still)cv.style.opacity=String(1-.72*sc);};
  let q=1, W=0, H=0; // q: quality, lowered by the governor below when frames run late
  function size(){ // ink is soft: render at ~half the CSS pixels, DPR capped at 1
    const s=Math.min(devicePixelRatio||1,1)*(innerWidth<700?.6:.75)*q*(still?.66:1);
    W=innerWidth;H=innerHeight;
    cv.width=Math.max(2,Math.round(innerWidth*s));cv.height=Math.max(2,Math.round(innerHeight*s));gl.viewport(0,0,cv.width,cv.height);}
  let raf=0,last=0,clock=5,prev=0,slow=0,born=performance.now();
  function draw(){gl.uniform2f(uR,cv.width,cv.height);gl.uniform1f(uT,still?12.5:clock);gl.uniform1f(uS,still?0:sc);gl.drawArrays(gl.TRIANGLES,0,3);}
  function frame(now){
    raf=0; if(document.hidden||window.__inkFreeze||still)return;
    // ~30fps, steady: the 4ms slack keeps every 2nd (60Hz) or 4th (120Hz) vsync instead of randomly skipping a third
    if(now-last>=29){
      const gap=now-(prev||now);
      // governor: a run of late frames means the GPU is drowning. Step quality down, and at the floor settle on a still frame.
      if(now-born>2000){ if(gap>50)slow++; else if(slow>0)slow--;
        if(slow>10){slow=0; if(q>.5){q*=.75;size();} else {still=true;size();draw();onScroll();return;}} }
      clock+=Math.min(gap/1000,.1)*calm; prev=now; last=now; draw();
    }
    raf=requestAnimationFrame(frame);
  }
  function kick(){ if(still||raf||document.hidden)return; prev=0; raf=requestAnimationFrame(frame); }
  // a phone's URL bar sliding away is a height-only resize: the fixed canvas just stretches, no reallocation mid-scroll
  addEventListener('resize',()=>{if(innerWidth===W&&Math.abs(innerHeight-H)<160)return;size();draw();});
  addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('visibilitychange',kick);
  size();onScroll();draw();kick();
  window.__inkScroll=v=>{sc=v;draw();};window.__inkStill=()=>still;window.__inkAt=v=>{window.__inkFreeze=true;clock=v;draw();};
})();
