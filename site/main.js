import GLYPH from './glyphs.js';
/* ---------- things worth tuning ---------- */
const TUNE={
  run:1000,      // top running speed
  follow:9,      // how eagerly the sheep chases the finger
  knock:210,     // softest hit that counts
  fly:950,       // slowest speed of a knocked-out letter
  leap:.34,      // seconds for a tap-leap
  charge:1.1,    // seconds to a full charge
  help:10,       // seconds without progress before the letters get lighter
  sleep:14,      // idle seconds before the sheep naps
  gold:.05       // chance of a golden sheep
};
const LIVE=(()=>{try{return self===top&&/^https?:$/.test(location.protocol)}catch{return false}})(); // the Share button only shows on the real site

/* ---------- words ---------- */
const T={
  en:{stage:'Playable card. Use arrow keys to run, hold space to charge a jump.',play:'Play with the sheep',tips:['Tap a letter to aim','Flick the sheep to throw it','Hold the sheep to charge up'],call:['Tap me!','Pull me!','Play with me!'],left:n=>n+' left',skip:'Skip to the message',
    t1:'You cleared the way for a brand-new year.',t2:'Thanks for stopping by, and for playing to the very end. May 2027 be light, warm and full of bounce.',
    again:'Play again',share:'Share',copied:'Link copied',on:'Sound',lang:'日本語に切り替える',
    count:n=>(['One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n-1]||n)+' sheep…',ear:'All ears!',ewe:'Ewe found a friend!',bare:'Eek!',ring:'Hoop!',gold:'Lucky you!'},
  ja:{stage:'遊べるカードです。矢印キーで走り、スペース長押しで溜めてジャンプします。',play:'羊とあそぶ',tips:['文字をタップして狙い撃ち','羊をフリックして投げる','羊を長押しして溜める'],call:['タップして〜','引っ張って〜','遊んで〜'],left:n=>'あと'+n+'個',skip:'メッセージを見る',
    t1:'新しい一年への道が、きれいにひらけました。',t2:'見に来てくれて、最後まで遊んでくれて、ありがとうございます。2027年が、軽やかであたたかく、心はずむ一年になりますように。',
    again:'もう一度あそぶ',share:'共有する',copied:'リンクをコピーしました',on:'音',lang:'Switch to English',
    count:n=>'羊が'+n+'匹…',ear:'耳がのびた！',ewe:'ともだちが来た！',bare:'きゃっ！',ring:'くるりん！',gold:'いいことありそう！'}
};
const $=s=>document.querySelector(s),store={get:k=>{try{return localStorage.getItem(k)}catch{}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
// Japanese first; ?lang=en or #en opens in English, otherwise the last choice on this device
let lang=new URLSearchParams(location.search).get('lang')||location.hash.slice(1);
if(!T[lang])lang=store.get('sheep-lang-v2');if(!T[lang])lang='ja';
let started=false,left=17,used=[false,false,false];
$('#pips').innerHTML=[4,5,3,5].map(n=>'<i></i>'.repeat(n)).join('<b></b>');const pips=[...document.querySelectorAll('#pips i')];
const use=k=>{if(!used[k]){used[k]=true;words()}};
$('#thanks h2').innerHTML=['THANK','YOU.'].map((w,k)=>'<span aria-hidden="true" style="white-space:nowrap">'+[...w].map((c,i)=>`<i style="--i:${i+k*5}">${c}</i>`).join('')+'</span>').join(' ');
function words(){
  const t=T[lang];document.documentElement.lang=lang;
  $('#hint').textContent=t.play;$('#hint').hidden=started;$('#left').hidden=!started;$('#count').textContent=t.left(left);$('#skip').textContent=t.skip;
  const k=used.indexOf(false);$('#tip').textContent=started&&k>=0?t.tips[k]:'';
  $('#t1').textContent=t.t1;$('#t2').textContent=t.t2;$('#again').textContent=t.again;$('#share').textContent=t.share;
  $('#snd').setAttribute('aria-label',t.on);$('#stage').setAttribute('aria-label',t.stage);$('#lang').setAttribute('aria-label',t.lang);
  document.querySelectorAll('#lang span').forEach(s=>s.classList.toggle('on',s.dataset.l===lang));
}
words();
$('#lang').onclick=()=>{lang=lang==='en'?'ja':'en';store.set('sheep-lang-v2',lang);words()};
$('#share').hidden=!LIVE;
$('#share').onclick=async()=>{
  const url=location.origin+location.pathname+(lang==='en'?'?lang=en':'');
  try{if(navigator.share)return await navigator.share({title:'SHEEP POP! 2027',url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);$('#share').textContent=T[lang].copied;setTimeout(words,1800)}catch{}
};

/* ---------- sound: all synthesised ---------- */
let ac,master,sound=store.get('sheep-sound')!=='off';
$('#snd').setAttribute('aria-pressed',sound);
$('#snd').onclick=()=>{sound=!sound;store.set('sheep-sound',sound?'on':'off');$('#snd').setAttribute('aria-pressed',sound);wake();if(master)master.gain.value=sound?.5:0;if(sound)sfx.pop(1)};
function wake(){try{if(!ac){ac=new AudioContext();master=ac.createGain();master.gain.value=sound?.5:0;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume()}catch{}}
function tone(f0,f1,len,vol=.3,type='sine',at=0){
  if(!ac||!sound)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g).connect(master);o.start(t);o.stop(t+len+.02);
}
const scale=[0,2,4,7,9],note=n=>330*2**((scale[n%5]+12*Math.floor(n/5))/12);
const sfx={
  pop:p=>tone(210*p,70*p,.16,.4),
  hop:()=>tone(260,520,.12,.16),
  ding:n=>{tone(note(n),note(n),.5,.2,'triangle');tone(note(n)*2,note(n)*2,.3,.06)},
  boom:()=>{tone(150,38,.5,.6);tone(700,120,.2,.15,'square')},
  baa(p=1){
    if(!ac||!sound)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain(),am=ac.createGain();
    o.type='sawtooth';o.frequency.setValueAtTime(330*p,t);o.frequency.linearRampToValueAtTime(270*p,t+.55);
    l.frequency.value=9;lg.gain.value=.4;l.connect(lg).connect(am.gain);am.gain.value=.6;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.05);g.gain.setValueAtTime(.3,t+.38);g.gain.linearRampToValueAtTime(0,t+.6);
    for(const[f,q]of[[780,6],[1650,8]]){const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;o.connect(b).connect(am)}
    am.connect(g).connect(master);o.start(t);l.start(t);o.stop(t+.62);l.stop(t+.62);
  },
  fan(){[0,2,4,5,7,9].forEach((n,i)=>{tone(note(n),note(n),.7,.16,'triangle',i*.07)})}
};
const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};

try{
const THREE=await import('./vendor/three.module.min.js');
const C={red:0xE2371F,cream:0xFAF3E6,yellow:0xFFD92B,ink:0x231F1C},{sin,cos,abs,min,max,hypot,PI,random,exp,atan2,sqrt}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+random()*(b-a),ease=t=>1-(1-t)**3;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const stage=$('#stage'),gl=new THREE.WebGLRenderer({canvas:stage,alpha:true,antialias:true,powerPreference:'high-performance'});
gl.setClearColor(0,0);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,10,9000);
scene.add(new THREE.HemisphereLight(0xffffff,0xf3cdbd,2.45));
const sunL=new THREE.DirectionalLight(0xffffff,1.7);scene.add(sunL,sunL.target);
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;sunL.castShadow=true;sunL.shadow.radius=5;sunL.shadow.bias=-.0006;
// the poster itself: invisible, but it catches every shadow
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({color:0x7d1206,opacity:.5}));ground.receiveShadow=true;scene.add(ground);let gz=-20;

/* ---------- the sheep ---------- */
const ball=new THREE.SphereGeometry(1,32,24),pill=new THREE.CapsuleGeometry(1,1.6,6,14),disc=new THREE.CircleGeometry(1,40);
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:1,...o});
const mWool=mat(0xfdf2e2),mGold=mat(0xffc93a,{roughness:.35,metalness:.25}),mGoldT=mat(0xffc93a,{roughness:.35,metalness:.25}),mInk=mat(0x2a2522,{roughness:.55}),mSkin=mat(0xf2b9a0),mEye=new THREE.MeshBasicMaterial({color:0xffffff}),mShade=new THREE.MeshBasicMaterial({color:0x8f1a0c,transparent:true,opacity:.55,depthWrite:false});
const PUFF=[[-.62,-.02,0,.46],[-.3,.36,.1,.5],[.2,.46,-.05,.5],[-.34,-.28,.22,.48],[.3,-.26,.2,.5],[0,.02,.12,.66],[.5,.14,-.05,.46],[-.3,-.24,-.28,.46],[.3,-.2,-.28,.48],[-.05,.25,-.32,.5]];
// one mesh for all the wool; the shader blends the light across neighbouring balls so the seams go soft
const fleeceGeo=(()=>{const P=[],Nn=[],I=[],b=new THREE.SphereGeometry(1,36,26),p=b.attributes.position,ix=b.index;
  PUFF.forEach(([x,y,z,r],k)=>{for(let i=0;i<p.count;i++){P.push(x+p.getX(i)*r,y+p.getY(i)*r,z+p.getZ(i)*r);Nn.push(p.getX(i),p.getY(i),p.getZ(i))}for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+k*p.count)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setIndex(I);return g})();
for(const m of[mWool,mGold])m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  s.fragmentShader=`varying vec3 vW;uniform mat3 normalMatrix;
  float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float curl(vec3 p){return ns(p*9.)*.6+ns(p*21.)*.4;}
  vec4 wool(vec3 p){vec3 n=vec3(0);float a=9.,b=9.;${PUFF.map(q=>`{vec3 v=p-vec3(${q.slice(0,3).map(x=>x.toFixed(3))});float l=length(v),d=l-${q[3].toFixed(3)};n+=v/l*exp(-34.*d);if(d<a){b=a;a=d;}else b=min(b,d);}`).join('')}return vec4(normalize(n),b-a);}
  `+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    vec4 wl=wool(vW);float c0=curl(vW);vec2 h=vec2(.012,0.);
    vec3 gr=vec3(curl(vW+h.xyy)-c0,curl(vW+h.yxy)-c0,curl(vW+h.yyx)-c0)/h.x;
    normal=normalize(normalMatrix*normalize(wl.xyz-gr*BUMP));`.replace('BUMP',m===mGold?'.007':'.012'))
  .replace('#include <opaque_fragment>',`float seam=smoothstep(-.02,.17,wl.w),rim=pow(1.-clamp(normal.z,0.,1.),3.);
    outgoingLight*=mix(vec3(.74,.64,.58),vec3(1.),seam)*(.96+.08*c0);
    outgoingLight+=diffuseColor.rgb*rim*vec3(.26,.20,.16);
    #include <opaque_fragment>`)};
const mTuft=mat(0xfffaf0),smileG=new THREE.TorusGeometry(.058,.019,8,18,PI);
function makeSheep(){
  const root=new THREE.Group(),body=new THREE.Group(),turn=new THREE.Group(),fleece=new THREE.Group(),head=new THREE.Group();
  const add=(p,g,m,x,y,z,sx,sy=sx,sz=sx)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o};
  const puffs=[add(fleece,fleeceGeo,mWool,0,0,0,1)];
  const skin=add(turn,ball,mSkin,0,-.05,0,.62,.46,.44);
  add(head,ball,mInk,0,0,0,.35,.37,.33);
  const tufts=[[-.02,.31,0,.16],[-.06,.27,.15,.13],[-.06,.27,-.15,.13],[.1,.3,.04,.1]].map(p=>add(head,ball,mTuft,...p));
  const eyes=[-1,1].map(s=>add(head,ball,mEye,.305,.05,s*.125,.026,.052,.043));
  const smile=[-1,1].map(s=>{const e=add(head,smileG,mEye,.325,.035,s*.13,1);e.rotation.y=PI/2+s*.3*-1;return e});
  const ears=[-1,1].map(s=>{const h=new THREE.Group();h.position.set(-.04,.14,s*.27);const e=add(h,pill,mInk,0,0,s*.2,.105,.12,.085);e.rotation.x=PI/2;h.rotation.x=s*.22;head.add(h);h.side=s;return h});
  head.position.set(.74,.12,0);
  const legs=[[-.36,.24],[.36,.24],[-.36,-.24],[.36,-.24]].map(([x,z],i)=>{const h=new THREE.Group();h.position.set(x,-.5,z);add(h,pill,mInk,0,-.27,0,.1,.13,.1);turn.add(h);h.ph=i===0||i===3?0:PI;return h});
  turn.add(fleece,head);turn.rotation.y=-.7;body.add(turn);root.add(body);
  const shade=new THREE.Mesh(disc,mShade);shade.renderOrder=-1;scene.add(root,shade);
  return{root,body,turn,fleece,head,ears,eyes,smile,tufts,legs,puffs,skin,shade,x:0,y:0,z:0,vx:0,vy:0,r:60,face:1,yaw:-.7,sq:1,sqv:0,walk:0,roll:0,blink:2,ear:1,fl:1,seed:random()*9,
    show(v){root.visible=shade.visible=v}};
}
const dress=(s,m)=>{s.puffs[0].material=m;s.tufts.forEach(p=>p.material=m===mGold?mGoldT:mTuft)};
/* pose: everything visual about a sheep comes from its state here */
function pose(s,dt,t,o={}){
  s.sqv+=((1-s.sq)*260-s.sqv*15)*dt;s.sq=clamp(s.sq+s.sqv*dt,.45,1.6);
  const sp=hypot(s.vx,s.vy)/s.r;
  if(abs(s.vx)>s.r*.4)s.face=s.vx>0?1:-1;
  const want=o.front?-PI/2:s.face>0?-.7:-PI+.7;s.yaw+=(want-s.yaw)*(1-exp(-dt*11));
  s.walk+=dt*clamp(sp*2.1,0,24);
  const moving=o.air?0:clamp(sp/3,0,1),hop=abs(sin(s.walk))*moving*.22*s.r,breath=calm.matches?0:sin(t*2.4+s.seed)*.018;
  const k=s.r*(1+(o.big||0)),q=s.sq+breath-(o.sleep?.1:0);
  s.root.position.set(s.x+(o.shake||0),s.y+hop+s.z-(o.sleep?s.r*.2:0),s.r*.7+s.z*.4);
  s.root.scale.set(k/sqrt(q),k*q,k/sqrt(q));
  s.body.rotation.z=s.roll+(o.air?0:-s.face*moving*.1);
  s.turn.rotation.y=s.yaw;s.turn.rotation.x=.08;
  s.legs.forEach(l=>{l.rotation.z=o.air?(l.position.x<0?-.7:.7):sin(s.walk+l.ph)*.7*moving;l.scale.y=o.sleep?.25:1});
  s.blink-=dt;if(s.blink<-.12)s.blink=rnd(1.5,4.5);
  const eye=o.sleep||s.blink<0?.12:1;s.eyes.forEach(e=>{e.scale.y=.052*eye;e.visible=!o.happy});s.smile.forEach(e=>e.visible=!!o.happy);
  s.ear+=((o.ears||1)-s.ear)*(1-exp(-dt*9));
  const flap=o.ears?sin(t*17)*.75:(sin(t*3.1+s.seed)>.93?.25:0)-s.sqv*.03;
  s.ears.forEach(e=>{e.scale.setScalar(s.ear);e.rotation.x=e.side*(.22-flap)});
  s.head.position.y=.12+(o.sleep?-.22:0)+breath;
  s.fl+=((o.bare?0:1)-s.fl)*(1-exp(-dt*(o.bare?30:10)));s.fleece.scale.setScalar(max(.001,s.fl));s.skin.visible=s.fl<.95;
  const h=clamp(1-(s.z+hop)/(s.r*6),.3,1);
  s.shade.position.set(s.x,s.y-s.r*.92,.5);s.shade.scale.set(s.r*.85*h,s.r*.13*h,1);
}
const hero=makeSheep(),pal=makeSheep(),lambs=Array.from({length:6},()=>makeSheep());

/* ---------- the letters ---------- */
const area=c=>{let a=0;for(let i=0;i<c.length;i+=2){const j=(i+2)%c.length;a+=c[i]*c[j+1]-c[j]*c[i+1]}return a};
function glyph(ch){
  const g=GLYPH[ch],xs=g.c.flatMap(c=>c.filter((_,i)=>i%2===0)),ys=g.c.flatMap(c=>c.filter((_,i)=>i%2)),cx=(min(...xs)+max(...xs))/2,cy=(min(...ys)+max(...ys))/2;
  const cs=g.c.map(c=>c.map((v,i)=>v-(i%2?cy:cx))),sign=Math.sign(area(cs.reduce((a,b)=>abs(area(a))>abs(area(b))?a:b)));
  const pts=c=>Array.from({length:c.length/2},(_,i)=>new THREE.Vector2(c[i*2],c[i*2+1])),outer=cs.filter(c=>area(c)*sign>0),shape=new THREE.Shape(pts(outer[0]));
  cs.filter(c=>area(c)*sign<0).forEach(c=>shape.holes.push(new THREE.Path(pts(c))));
  const dg='027'.includes(ch),b=dg?.03:.05,geo=new THREE.ExtrudeGeometry(shape,{depth:dg?.2:.26,bevelThickness:b,bevelSize:b*.8,bevelOffset:-b*.45,bevelSegments:4,curveSegments:1});
  geo.translate(0,0,dg?-.1:-.13);
  return{geo,poly:outer[0],cx,cy,w:g.w,hw:(max(...xs)-min(...xs))/2,hh:(max(...ys)-min(...ys))/2};
}
const GL={};for(const c of'2027HAPYNEWR.')GL[c]??=glyph(c);
const letters=[..."2027HAPPYNEWYEAR."].map((ch,i)=>{
  const u={uHit:{value:new THREE.Vector4(0,0,9,0)},uTint:{value:0}},m=new THREE.MeshStandardMaterial({color:0xfff1da,roughness:.42});
  // a yellow wave runs through the letter from the point of impact
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vP,vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vO=normal;');
    s.fragmentShader='varying vec3 vP,vO;uniform vec4 uHit;uniform float uTint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float d=distance(vP.xy,uHit.xy),e=uHit.z*2.6;
      float inside=1.-smoothstep(e-.05,e,d);
      float ring=inside*smoothstep(e-.5,e-.1,d)*uHit.w;
      vec3 sunY=vec3(1.,.693,.024);
      diffuseColor.rgb=mix(diffuseColor.rgb,sunY,clamp(max(ring,uTint*inside),0.,1.));
      diffuseColor.rgb=mix(vec3(.24,.018,.006),diffuseColor.rgb,smoothstep(.12,.3,vO.z));`)};
  const mesh=new THREE.Mesh(GL[ch].geo,m);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  return{ch,i,g:GL[ch],mesh,u,big:i<4,word:i<4?0:i<9?1:i<12?2:3};
});
const home=l=>l.st==='home';
function inPoly(p,x,y){let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c}
// nearest point of a letter's outline to a world point: distance (negative inside) and outward normal
function near(l,wx,wy){
  const c=cos(l.a),s=sin(l.a),dx=wx-l.x,dy=wy-l.y,x=c*dx+s*dy,y=-s*dx+c*dy,p=l.g.poly;let b=1e9,bx=0,by=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const ax=p[j]*l.sx,ay=p[j+1]*l.sy,ex=p[i]*l.sx-ax,ey=p[i+1]*l.sy-ay,t=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey||1),0,1),qx=ax+ex*t,qy=ay+ey*t,d=(x-qx)**2+(y-qy)**2;
    if(d<b){b=d;bx=qx;by=qy}
  }
  const ins=inPoly(p,x/l.sx,y/l.sy),d=sqrt(b)||.01,g=ins?-1:1,nx=g*(x-bx)/d,ny=g*(y-by)/d;
  return{d:ins?-d:d,nx:c*nx-s*ny,ny:s*nx+c*ny,lx:bx/l.sx,ly:by/l.sy};
}

/* ---------- confetti: poster shapes ---------- */
const starS=new THREE.Shape();for(let i=0;i<4;i++){const a=i*PI/2,b=a+PI/2;if(!i)starS.moveTo(1,0);starS.quadraticCurveTo(.12*(cos(a)+cos(b)),.12*(sin(a)+sin(b)),cos(b),sin(b))}
const N=150,kinds=[disc,new THREE.ShapeGeometry(starS,8),new THREE.PlaneGeometry(.55,2.4)].map(g=>{
  const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),N);m.frustumCulled=false;m.setColorAt(0,new THREE.Color());scene.add(m);
  return{m,next:0,p:Array.from({length:N},()=>({life:0}))}});
const dum=new THREE.Object3D(),col=new THREE.Color();
function bit(kind,x,y,o){const k=kinds[kind],i=k.next++%N;Object.assign(k.p[i],{x,y,z:80,vx:0,vy:0,g:0,drag:2,s:8,rx:rnd(0,6),ry:rnd(0,6),rz:rnd(0,6),wx:rnd(-6,6),wz:rnd(-6,6),life:1,max:1,...o});k.p[i].max=k.p[i].life;k.m.setColorAt(i,col.set(o.c??C.cream));k.m.instanceColor.needsUpdate=true}
function spray(x,y,n,v,o={}){if(calm.matches)n=min(n,4);for(let i=0;i<n;i++){const a=rnd(0,PI*2),q=v*rnd(.35,1);bit(o.kind??(i%3),x,y,{vx:cos(a)*q,vy:sin(a)*q,s:S*rnd(5,12),life:rnd(.5,1),c:[C.yellow,C.cream,C.yellow,C.ink][i%4],...o})}}
function bits(dt){for(const k of kinds){k.p.forEach((p,i)=>{
  if(p.life>0){p.life-=dt;const f=exp(-p.drag*dt);p.vx*=f;p.vy=p.vy*f-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rx+=p.wx*dt;p.rz+=p.wz*dt;
    dum.position.set(p.x,p.y,p.z);dum.rotation.set(p.flat?0:p.rx,p.flat?0:p.ry,p.rz);dum.scale.setScalar(p.s*min(1,p.life/p.max*3))}
  else dum.scale.setScalar(0);
  dum.updateMatrix();k.m.setMatrixAt(i,dum.matrix)});k.m.instanceMatrix.needsUpdate=true}}
const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,64),new THREE.MeshBasicMaterial({color:C.yellow,transparent:true}));ring.visible=false;scene.add(ring);let ringT=1,ringR=0;
const sun=new THREE.Mesh(new THREE.CircleGeometry(1,120),new THREE.MeshLambertMaterial({color:0xffd92b}));sun.receiveShadow=true;sun.visible=false;scene.add(sun);
const rays=new THREE.Mesh((()=>{const v=[];for(let i=0;i<18;i++){const a=i/18*2*PI,b=a+PI/18;v.push(0,0,0,cos(a),sin(a),0,cos(b),sin(b),0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));return g})(),new THREE.MeshBasicMaterial({color:0xF2553B,transparent:true,opacity:0}));rays.visible=false;rays.renderOrder=-3;scene.add(rays);
const meter=new THREE.Mesh(new THREE.RingGeometry(1,1.09,72,1,PI/2,-2*PI),new THREE.MeshBasicMaterial({color:C.yellow,side:THREE.DoubleSide}));meter.visible=false;scene.add(meter);
// two speed lines behind a fast sheep
const TN=22,trail=[-1,1].map(k=>{const g=new THREE.BufferGeometry(),ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TN*6),3));for(let i=0;i<TN-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:C.cream,side:THREE.DoubleSide}));m.frustumCulled=false;m.k=k;scene.add(m);return m});
let path=[],pathT=0;
function trails(dt){
  const h=hero,y=h.y+h.z*.9,p=path[0],v=p?hypot(h.x-p.x,y-p.y)/max(dt,1e-4):0;pathT+=dt;
  if(!p||pathT>.012){pathT=0;path.unshift({x:h.x,y,on:v>620*S&&!calm.matches&&phase==='play'&&!(leap&&hypot(leap.x-leap.x0,leap.y-leap.y0)<4)?1:0});path.length=min(path.length,TN+6)}
  for(const m of trail){const a=m.geometry.attributes.position;let ux=0,uy=0,seen=-1;for(let i=0;i<TN;i++){
      const q=path[min(i+5,path.length-1)],n=path[min(i+6,path.length-1)],dx=q.x-n.x,dy=q.y-n.y,d=hypot(dx,dy),o=h.r*.36*m.k,w=(q.on&&n.on)*h.r*.055*sin(PI*min(1,(i+1)/TN));if(d>.5){ux=dx/d;uy=dy/d}
      if(!w){if(seen<0){a.setXYZ(i*2,q.x,q.y,-1e4);a.setXYZ(i*2+1,q.x,q.y,-1e4);continue}const z=a.array,j=(i-1)*6;a.setXYZ(i*2,z[j],z[j+1],z[j+2]);a.setXYZ(i*2+1,z[j],z[j+1],z[j+2]);continue}
      const cx=q.x-uy*o,cy=q.y+ux*o;a.setXYZ(i*2,cx-uy*w,cy+ux*w,4);a.setXYZ(i*2+1,cx+uy*w,cy-ux*w,4);if(seen<0){seen=i;for(let j=0;j<i*2;j++)a.setXYZ(j,cx,cy,4)}}if(seen<0)for(let j=0;j<TN*2;j++)a.setXYZ(j,0,0,4);a.needsUpdate=true}
}
// paper cut-outs on the poster: they wobble when the sheep brushes past
let decor=[];
const mPaper=[0xfff0d8,0xffd62a].map(c=>{const m=new THREE.MeshLambertMaterial({color:c});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=normal;');s.fragmentShader='varying vec3 vO;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.55,.32,.25),vec3(1.),step(.5,vO.z));')};return m});
const round=new THREE.Shape();round.absarc(0,0,1,0,2*PI);
const slant=(w,h,k)=>{const s=new THREE.Shape();s.moveTo(-w/2+k/2,h/2);s.lineTo(w/2+k/2,h/2);s.lineTo(w/2-k/2,-h/2);s.lineTo(-w/2-k/2,-h/2);return s};
function cut(shape,yellow,x,y,k,o={}){const g=new THREE.ExtrudeGeometry(shape,{depth:12*S/k,bevelEnabled:false,curveSegments:48}),m=new THREE.Mesh(g,mPaper[+yellow]);m.castShadow=m.receiveShadow=true;m.scale.setScalar(k);scene.add(m);decor.push({m,hx:x,hy:y,x:0,y:0,vx:0,vy:0,a:0,va:0,ta:0,k,s:1,cool:0,rad:k,...o})}
function moveDecor(dt){const end=phase==='finale'&&mark.b||phase==='thanks';
  decor.forEach((d,i)=>{d.cool-=dt;const dx=d.hx-hero.x,dy=d.hy-hero.y,q=hypot(dx,dy)||1,v=hypot(hero.vx,hero.vy)+(leap?500*S:0);
    if(!d.still&&!end&&phase==='play'&&q<d.rad+hero.r*.6&&v>200*S&&d.cool<0){d.cool=.7;d.pop=1;d.vx+=dx/q*420*S;d.vy+=dy/q*420*S;if(d.star){d.ta+=PI/2;sfx.ding(9+i)}else{d.va+=dx>0?-3:3;sfx.pop(1.5)}}
    d.vx+=(-d.x*150-d.vx*9)*dt;d.vy+=(-d.y*150-d.vy*9)*dt;d.va+=((d.ta-d.a)*90-d.va*8)*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.va*dt;
    const go=end&&(!d.still||d.fade)?0:back(clamp((introT-.02*i)/.5,0,1));d.s+=(go-d.s)*(1-exp(-dt*(end?9:40)));
    d.m.position.set(d.hx+d.x,d.hy+d.y,gz);d.m.rotation.z=d.a;d.pop=max(0,(d.pop||0)-dt*.55);d.up=(d.up||0)+(min(1,d.pop*2.5)-(d.up||0))*(1-exp(-dt*16));d.m.scale.set(d.k*max(.001,d.s),d.k*max(.001,d.s),d.k*max(.04,d.up*1.8));d.m.position.z=gz+d.up*14*S;d.m.visible=d.s>.01})}
const back=t=>calm.matches?1:t<=0?0:1+2.2*(t-1)**3+1.2*(t-1)**2;

/* ---------- layout: one world unit is one CSS pixel ---------- */
let W=1,H=1,S=1,wide=true,dpr=1;
function setRow(list,cx,cy,sx,sy,gap){let w=0;list.forEach(l=>w+=l.g.w*sx+gap);w-=gap;let x=cx-w/2;const y0=cy-sy/2;
  list.forEach(l=>{const ox=l.hx,oy=l.hy;l.hx=x+l.g.cx*sx;l.hy=y0+l.g.cy*sy;l.sx=sx;l.sy=sy;x+=l.g.w*sx+gap;if(l.st!=='fly'){l.x=l.hx+(l.ox||0)*S;l.y=l.hy+(l.oy||0)*S}})}
const rowW=(list,gap)=>list.reduce((a,l)=>a+l.g.w+gap,-gap);
const endR=()=>wide?H*.115:min(W*.17,H*.095);
function layout(){
  const ow=W,oh=H;W=innerWidth;H=innerHeight;wide=W>H*1.05;S=clamp(min(W,H)/700,.55,1.5);
  dpr=min(devicePixelRatio||1,2,sqrt(3.2e6/(W*H)));gl.setPixelRatio(dpr);gl.setSize(W,H,false);
  cam.aspect=W/H;cam.position.z=H/2/Math.tan(11*PI/180);cam.far=cam.position.z*2;cam.updateProjectionMatrix();
  const D=letters.slice(0,4),A=letters.slice(4,9),B=letters.slice(9),dw=rowW(D,.03),bar=$('#bar');let start;
  B.forEach(l=>l.sp=0);
  if(wide){
    const colW=W*.62,cx=-W/2+W*.06+colW/2,dh=min(H*.46,colW/dw*1.25),dx=min(colW/dw,dh),tw=rowW([...A,...B],.02)+.7,tx=min(colW/tw,H*.1);
    const total=dh+H*.055+tx,top=total/2-H*.005;
    setRow(D,cx,top-dh/2,dx,dh,dx*.03);
    const y=top-dh-H*.055-tx/2,full=tw*tx,aw=rowW(A,.02)*tx,nw=rowW(B.slice(0,3),.02)*tx,yw=rowW(B.slice(3),.02)*tx,sp=(full-aw-nw-yw)/2;
    setRow(A,cx-full/2+aw/2,y,tx,tx,tx*.02);setRow(B.slice(0,3),cx-full/2+aw+sp+nw/2,y,tx,tx,tx*.02);setRow(B.slice(3),cx+full/2-yw/2,y,tx,tx,tx*.02);
    hero.r=min(H*.185,W*.115);start=[W/2-hero.r*1.75,-H*.01];
    bar.style.left=cx+W/2+'px';bar.style.top=H/2-y+tx/2+H*.05+'px';
  }else{
    const colW=W*.88,dx=colW/dw,dh=min(dx*1.55,H*.27),nw=rowW(B.slice(0,3),.02),yw=rowW(B.slice(3),.02),tx=min(colW/(nw+yw+.35),H*.075),top=H/2-max(64,H*.09);
    setRow(D,0,top-dh/2,dx,dh,dx*.03);
    hero.r=min(W*.205,H*.105);const sy=top-dh-H*(H/W>1.9?.075:.035)-hero.r,y1=sy-hero.r*1.05-H*.045-tx/2,y2=y1-tx*1.18;
    setRow(A,0,y1,tx,tx,tx*.02);const f=(nw+yw+.35)*tx;setRow(B.slice(0,3),-f/2+nw*tx/2,y2,tx,tx,tx*.02);setRow(B.slice(3),f/2-yw*tx/2,y2,tx,tx,tx*.02);
    start=[0,sy];bar.style.left='50%';bar.style.top=H/2-y2+tx/2+H*.03+'px';
  }
  hero.sx=start[0];hero.sy=start[1];
  if(!started||ow===1){hero.x=start[0];hero.y=start[1]}else{hero.x*=W/ow;hero.y*=H/oh}
  const end=phase==='finale'||phase==='thanks';if(end&&mark.b)hero.r=endR();pal.r=hero.r*.85;lambs.forEach((l,i)=>l.r=hero.r*(.42+.05*(i%3)));
  if(phase==='thanks'||phase==='finale')arc(1);
  gz=-letters[0].sx*.14-7*S;ground.position.z=gz;ground.scale.set(W*1.6,H*1.6,1);
  const L=max(W,H)*1.1,q=sunL.shadow,o=q.camera;sunL.position.set(-.5*L,.85*L,1.4*L);Object.assign(o,{left:-L*.62,right:L*.62,top:L*.62,bottom:-L*.62,near:L*.3,far:L*3.2});o.updateProjectionMatrix();
  const ms=min(W,H)<600?1536:2048;if(q.mapSize.x!==ms){q.mapSize.set(ms,ms);q.map?.dispose();q.map=null}
  decor.forEach(d=>{scene.remove(d.m);d.m.geometry.dispose()});decor=[];const u=min(W,H),X=f=>-W/2+W*f,Y=f=>H/2-H*f;
  if(wide){cut(round,0,X(.52),Y(.1),u*.045);cut(slant(u*.055,H*.3,H*.26),1,X(.36),Y(.02),1,{rad:u*.1});cut(starS,1,X(.79),min(Y(.17),H/2-u*.1-62),u*.1,{star:1});cut(round,1,X(1),Y(1),u*.24,{still:1,fade:1})}
  else{cut(slant(u*.05,H*.1,H*.09),1,X(.07),Y(.47),1,{rad:u*.08});cut(round,0,X(.14),Y(.4),u*.05);cut(starS,1,X(.87),Y(.41),u*.095,{star:1});cut(round,1,0,Y(1)-u*(H/W>1.9?.14:.3),u*.25,{still:1,fade:1})}
  for(let i=0;i<3;i++)cut(slant(u*.05,u*.3,u*.25),0,X(0)+u*(-.02+.075*i),Y(1)+u*(.02-.05*i),1,{still:1});
  if(introT>1)decor.forEach(d=>d.s=(phase==='thanks'||phase==='finale')&&d.fade?0:1);
}

/* ---------- game state ---------- */
let phase='intro',clock=0,tF=0,idle=0,stuck=0,mode='free',target=null,leap=null,charge=0,power=false,shake=0,taps=0,tapAt=-9,bareT=0,earT=0,eweT=0,spinT=0,counted=0,gold=false,mark={},freeze=0,lastOut=null,queued=null,introT=0;
const ptr={down:false,x:0,y:0,on:false,t:0,moved:0,log:[]},keys=new Set();
let sayT=0;const say=(s,d=1.6)=>{const e=$('#say');e.textContent=s;e.classList.add('on');sayT=d};
function reset(){
  phase='intro';started=false;left=17;introT=calm.matches?9:0;used=[false,false,false];path=[];rays.visible=false;pips.forEach(p=>p.className='');tF=idle=stuck=charge=shake=bareT=earT=eweT=spinT=counted=taps=0;mode='free';target=leap=queued=lastOut=null;power=false;mark={};
  letters.forEach(l=>{Object.assign(l,{st:'home',hp:l.big?2:1,a:0,ha:0,va:0,vx:0,vy:0,ox:0,oy:0,z:0,puff:1,pv:0,cool:0,rx:0,ry:0,wx:0,wy:0,hrx:0,hry:0,d3:0,dv:0,touch:0,pw:0});l.mesh.visible=true;l.u.uTint.value=0;l.u.uHit.value.set(0,0,9,0)});
  hero.vx=hero.vy=hero.z=hero.roll=0;hero.face=1;hero.show(true);pal.show(false);lambs.forEach(l=>l.show(false));sun.visible=false;
  gold=random()<TUNE.gold;dress(hero,gold?mGold:mWool);
  document.body.classList.remove('end');$('#thanks').classList.remove('on');$('#credit').classList.remove('on');$('#bar').style.opacity=1;$('#skip').disabled=false;$('#skip').style.pointerEvents='';
  layout();words();
  if(!calm.matches){leap={x0:W/2+hero.r*2,y0:hero.sy,x:hero.sx,y:hero.sy,t:-.55,d:.62,h:.9,free:1};hero.x=W/2+hero.r*2}
}
function begin(){idle=0;if(phase!=='intro')return;phase='play';started=true;words();if(gold)say(T[lang].gold)}
const kick=(s,v)=>{s.sqv+=v};
const ticks=(x,y,nx,ny,n=5)=>{if(calm.matches)return;const a0=atan2(ny,nx);for(let i=0;i<n;i++){const a=a0+(i/(n-1)-.5)*2.1,q=620*S;bit(2,x+cos(a)*26*S,y+sin(a)*26*S,{vx:cos(a)*q,vy:sin(a)*q,rz:a-PI/2,wz:0,flat:1,s:S*13,drag:9,life:.3,c:C.yellow,z:220})}};
function hit(l,nx,ny,v,o={}){ // one counted hit; (nx,ny) is the way the letter goes
  if(!home(l)||l.cool>0)return;
  l.cool=.28;l.dv+=9;l.hp-=o.dmg||1;stuck=0;l.u.uHit.value.set(o.lx||0,o.ly||0,0,1);l.pv+=5;buzz(12);ticks(l.x-nx*l.g.hw*l.sx*.6,l.y-ny*l.g.hh*l.sy*.6,-nx,-ny,l.big?7:4);
  if(l.hp>0){
    l.hry=-(abs(nx)>.35?nx:(nx<0?-.5:.5))*.5;l.hrx=ny*.3;l.wy+=l.hry*22;l.wx+=l.hrx*22;l.u.uTint.value=1;l.ha=clamp((nx*-.5+(random()-.5)*.3),-.32,.32)||.2;l.ox=nx*16;l.oy=ny*16+6;l.vx+=nx*v*.35;l.vy+=ny*v*.35;l.va+=-nx*4+rnd(-2,2);
    sfx.pop(.8);spray(l.x-nx*l.sx*.2,l.y-ny*l.sy*.3,7,420*S);shake=max(shake,5);freeze=.035;return;
  }
  pips[l.i].className='on';l.st='fly';l.pw=o.power?1:0;l.u.uTint.value=l.big?1:0;
  const q=clamp(v*1.25,TUNE.fly*S,2300*S);l.vx=nx*q+rnd(-60,60)*S;l.vy=ny*q+rnd(-60,60)*S;l.va=(random()<.5?-1:1)*rnd(4,10);l.wx=rnd(-5,5);l.wy=rnd(-5,5);
  sfx.pop(l.big?.65:1.25);sfx.ding(17-letters.filter(home).length);spray(l.x,l.y,l.big?16:9,620*S);shake=max(shake,l.big?11:5);freeze=l.big?.06:.025;
  lastOut=l;
}
function eggs(){
  const l=lastOut;lastOut=null;if(!l||mark.noegg||phase!=='play')return;
  const at=home,Y=letters;
  if(l.i===12&&!mark.ear&&at(Y[13])&&at(Y[14])&&at(Y[15])){mark.ear=1;earT=4.5;say(T[lang].ear,2.4);sfx.baa(1.25)}
  const rest=Y.slice(4).filter(at).map(x=>x.i).join();
  if(rest==='10,11,13'&&!mark.ewe){mark.ewe=1;eweT=1;pal.x=W/2+pal.r*2;pal.y=hero.y;pal.vx=-1;pal.show(true);say(T[lang].ewe,2.4);sfx.baa(1.5)}
}
function burst(x,y,R,c){
  ringT=0;ringR=R;ring.position.set(x,y,120);sfx.boom();shake=14;buzz(30);spray(x,y,18+c*20,900*S);
  letters.forEach(l=>{if(!home(l))return;const n=near(l,x,y);if(n.d<R){let dx=l.x-x,dy=l.y-y,d=hypot(dx,dy)||1;l.cool=0;hit(l,dx/d,dy/d,(900+700*c)*S,{dmg:c>.75?2:1,power:c>.75,lx:n.lx,ly:n.ly})}});
}
function finish(){if(phase==='finale'||phase==='thanks')return;phase='finale';tF=0;mode='free';target=leap=null;ptr.down=false;charge=0;earT=0;mark.b=0;hero.sqv=0;$('#bar').style.opacity=0;$('#skip').disabled=true;$('#skip').style.pointerEvents='none'}

/* ---------- input ---------- */
// the sheep is bigger than the letters, so a letter showing at its edge wins the touch
const onSheep=(x,y)=>{const d=min(hypot(x-hero.x-ix,y-hero.y-iz),hypot(x-hero.x,y-hero.y),hypot(x-hero.x,y-hero.y-hero.z));return d<hero.r*1.1&&!((d>hero.r*.65||earT>0)&&letters.some(l=>home(l)&&near(l,x,y).d<4))};
const at=e=>[e.clientX-W/2,H/2-e.clientY];
stage.addEventListener('pointerdown',e=>{
  if(ptr.down||e.button)return;wake();if(phase==='finale')return;
  const[x,y]=at(e);try{stage.setPointerCapture(e.pointerId)}catch{}
  Object.assign(ptr,{down:true,id:e.pointerId,x,y,sx:x,sy:y,t:clock,moved:0,on:onSheep(x,y),log:[[performance.now(),x,y]]});
  if(phase==='thanks'){bounce(x,y);ptr.down=false;return}
  begin();
});
stage.addEventListener('pointermove',e=>{if(!ptr.down||e.pointerId!==ptr.id)return;[ptr.x,ptr.y]=at(e);ptr.moved=max(ptr.moved,hypot(ptr.x-ptr.sx,ptr.y-ptr.sy));ptr.log.push([performance.now(),ptr.x,ptr.y]);if(ptr.log.length>12)ptr.log.shift()});
function up(e){
  if(!ptr.down||e.pointerId!==ptr.id)return;ptr.down=false;if(phase!=='play')return;
  const now=performance.now(),L=ptr.log.filter(p=>now-p[0]<110),a=L[0],b=L[L.length-1];let vx=0,vy=0;
  if(a&&b&&b[0]-a[0]>8){vx=(b[1]-a[1])/(b[0]-a[0])*1000;vy=(b[2]-a[2])/(b[0]-a[0])*1000}
  const v=hypot(vx,vy),held=clock-ptr.t;
  if(e.type==='pointercancel'){charge=0;return}
  if(v>650*S&&ptr.moved>18){throwIt(vx,vy,v);return}
  if(charge>.25){release();return}charge=0;
  if(held<.3&&ptr.moved<14){ptr.on?poke():jump(ptr.x,ptr.y)}
}
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('contextmenu',e=>e.preventDefault());
function throwIt(vx,vy,v){use(1);const q=clamp(v*.95,1100*S,2600*S);hero.vx=vx/v*q;hero.vy=vy/v*q;mode='thrown';power=true;charge=0;kick(hero,4);sfx.hop();sfx.baa(1.3)}
function release(){use(2);const c=clamp(charge,0,1);charge=0;kick(hero,9);leap={x0:hero.x,y0:hero.y,x:hero.x,y:hero.y,t:0,d:.42,h:.7};burst(hero.x,hero.y,hero.r*(1.25+.95*c),c)}
function poke(){
  taps=clock-tapAt<.6?taps+1:1;tapAt=clock;kick(hero,-9-min(taps,8));sfx.pop(1+taps*.07);buzz(8);spray(hero.x,hero.y+hero.r*.5,3+taps,(260+taps*40)*S);
  if(!leap)leap={x0:hero.x,y0:hero.y,x:hero.x,y:hero.y,t:0,d:.3,h:.35+taps*.06};
  if(taps===10&&bareT<=0){taps=0;bareT=2.8;say(T[lang].bare,1.6);sfx.baa(1.6);spray(hero.x,hero.y,34,620*S,{kind:0,c:C.cream,s:hero.r*.16,life:1.4,g:240*S})}
}
function jump(x,y){
  let t=null,b=1e9;letters.forEach(l=>{if(!home(l))return;const n=near(l,x,y).d,m=n<0?n-1e3:n;if(m<b&&m<14){b=m;t=l}});
  const zero=t&&t.i===1&&abs(x-t.x)<t.sx*.1&&abs(y-t.y)<t.sy*.33;
  if(leap&&leap.hit){queued=[x,y];return}queued=null;
  if(t){use(0);const dx=t.x-hero.x,dy=t.y-hero.y,d=hypot(dx,dy)||1;if(abs(dx)>4)hero.face=dx>0?1:-1;leap={x0:hero.x,y0:hero.y,x:t.x,y:t.y,t:0,d:TUNE.leap,h:.9,hit:t,nx:dx/d,ny:dy/d,px:x,py:y,zero}}
  else{if(abs(x-hero.x)>4)hero.face=x>hero.x?1:-1;leap={x0:hero.x,y0:hero.y,x:clampX(x),y:clampY(y),t:0,d:TUNE.leap,h:.8}}
  mode='free';hero.vx=hero.vy=0;kick(hero,7);sfx.hop();
}
const clampX=x=>clamp(x,-W/2+hero.r*.55,W/2-hero.r*.55),clampY=y=>clamp(y,-H/2+hero.r*.75,H/2-hero.r*.75);
const KEY={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d',Space:'s'};
addEventListener('keydown',e=>{const k=KEY[e.code];if(!k||e.target.closest?.('button,a')||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();wake();if(phase==='finale')return;if(phase==='thanks'){if(!e.repeat)bounce(hero.x,hero.y);return}begin();keys.add(k)});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k&&keys.delete(k)&&k==='s'&&phase==='play'){if(charge>.25)release();else{charge=0;poke()}}});
addEventListener('blur',()=>{keys.clear();ptr.down=false;charge=0});
$('#skip').onclick=()=>{wake();begin();letters.forEach(l=>{if(home(l)){const d=hypot(l.x-hero.x,l.y-hero.y)||1;l.hp=1;l.cool=0;mark.noegg=1;hit(l,(l.x-hero.x)/d,(l.y-hero.y)/d,1500*S)}});sfx.boom();stage.focus({preventScroll:true})};
$('#hint').onclick=()=>{wake();begin();poke();stage.focus({preventScroll:true})};
$('#again').onclick=()=>{reset();stage.focus({preventScroll:true})};

/* ---------- simulation ---------- */
function shove(s,dt,heavy){ // sheep against letters: only the closest one takes the hit
  let best=null;const R=s.r*.86;
  for(const l of letters){if(!home(l))continue;const reach=R+hypot(l.g.hw*l.sx,l.g.hh*l.sy)+20;if((l.x-s.x)**2+(l.y-s.y)**2>reach*reach)continue;
    const n=near(l,s.x,s.y);if(n.d<R&&(!best||n.d<best.n.d))best={l,n}}
  if(!best)return;const{l,n}=best,v=-(s.vx*n.nx+s.vy*n.ny),pen=R-n.d;
  if(s!==hero||ptr.down||keys.size)l.press=(l.press||0)+dt*2; // only a deliberate push counts
  if((v>TUNE.knock*S||l.press>.35)&&l.cool<=0){l.press=0;
    const gone=l.hp<=1||heavy;hit(l,-n.nx,-n.ny,max(v,300*S),{lx:n.lx,ly:n.ly,power:heavy,dmg:heavy?2:1});kick(s,-7);
    if(gone){const k=heavy?.12:.45;s.vx+=n.nx*v*k;s.vy+=n.ny*v*k}else{s.vx+=n.nx*v*1.5;s.vy+=n.ny*v*1.5}
  }else{ // a soft push: the letter leans and springs back
    l.vx-=n.nx*pen*26*dt*60*.2;l.vy-=n.ny*pen*26*dt*60*.2;l.va+=(n.lx*-n.ny-n.ly*-n.nx)*pen*.02;l.pv+=.12;l.touch=.45;l.wy+=clamp(n.nx*pen*.05,-.5,.5);l.wx-=clamp(n.ny*pen*.05,-.5,.5);s.x+=n.nx*pen*.35;s.y+=n.ny*pen*.35;if(v>0){s.vx+=n.nx*v*.9;s.vy+=n.ny*v*.9}
  }
}
function moveHero(dt){
  const h=hero;
  if(leap){
    const L=leap;L.t+=dt/L.d;const t=clamp(L.t,0,1),fx=L.free?x=>x:clampX;h.vx=h.vy=0;h.x=fx(lerp(L.x0,L.x,t));h.y=clampY(lerp(L.y0,L.y,t));h.z=sin(t*PI)*h.r*2*L.h;h.roll=0;
    if(L.hit&&t>.72){path=[];const l=L.hit;if(home(l)){const n=near(l,L.px,L.py);l.cool=0;
        if(L.zero&&!mark.ring){mark.ring=1;spinT=1.3;l.spin=1;say(T[lang].ring);sfx.fan();l.pv+=6;spray(l.x,l.y,14,500*S,{kind:1,c:C.yellow})}
        else hit(l,L.nx,L.ny,1100*S,{lx:n.lx,ly:n.ly})}
      const keep=.35*h.r*2;L.hit=null;if(queued){h.z*=.5;leap=null;jump(...queued);return}if(!l.big){L.x=clampX(l.x);L.y=clampY(l.y-h.r*1.15)}else if(home(l)&&!L.zero){L.x=clampX(l.x-L.nx*(h.r+l.g.hw*l.sx+keep*.2));L.y=clampY(l.y-L.ny*(h.r+l.g.hh*l.sy))} L.x0=h.x;L.y0=h.y;L.back=1}
    if(L.t>=1){h.z=0;kick(h,-8);leap=null}
    return;
  }
  const kx=(keys.has('r')?1:0)-(keys.has('l')?1:0),ky=(keys.has('u')?1:0)-(keys.has('d')?1:0);
  const hold=ptr.down&&ptr.on&&ptr.moved<18||keys.has('s');
  if(hold&&(keys.has('s')||clock-ptr.t>.16)){charge=min(1,charge+dt/TUNE.charge);mode='free';if(charge<1&&random()<dt*20)tone(200+charge*500,220+charge*520,.05,.06)}else if(!hold)charge=0;
  if(ptr.down&&!hold||kx||ky){
    mode='free';power=false;h.roll*=exp(-dt*14);let tx,ty;const m=TUNE.run*S;
    if(kx||ky){const q=hypot(kx,ky);tx=kx/q*m*.8;ty=ky/q*m*.8}
    else{const dx=ptr.x-h.x,dy=ptr.y-h.y;tx=dx*TUNE.follow;ty=dy*TUNE.follow;const q=hypot(tx,ty);if(q>m){tx*=m/q;ty*=m/q}}
    const a=1-exp(-dt*13);h.vx+=(tx-h.vx)*a;h.vy+=(ty-h.vy)*a;
  }else if(mode==='thrown'){
    const f=exp(-dt*.95);h.vx*=f;h.vy*=f;const v=hypot(h.vx,h.vy);h.roll-=h.face*v/h.r*dt*.8;power=v>900*S;
    if(v<380*S){mode='free';h.roll=((h.roll+PI)%(2*PI)+2*PI)%(2*PI)-PI}
  }else{const f=exp(-dt*7);h.vx*=f;h.vy*=f;h.roll*=exp(-dt*9)}
  h.x+=h.vx*dt;h.y+=h.vy*dt;
  if(!calm.matches&&hypot(h.vx,h.vy)>420*S&&random()<dt*26)bit(0,h.x+rnd(-.4,.4)*h.r,h.y-h.r*.85,{flat:1,vx:-h.vx*.12,vy:rnd(20,70)*S,s:h.r*rnd(.07,.14),life:rnd(.3,.55),c:0xF47A62,z:3});
  const cx=clampX(h.x),cy=clampY(h.y),e=mode==='thrown'?-.8:0;
  if(cx!==h.x){if(e&&abs(h.vx)>300*S){kick(h,-7);sfx.pop(.9);shake=max(shake,5)}h.vx*=e;h.x=cx}
  if(cy!==h.y){if(e&&abs(h.vy)>300*S){kick(h,-7);sfx.pop(.9);shake=max(shake,5)}h.vy*=e;h.y=cy}
  shove(h,dt,mode==='thrown'&&power);
}
function movePal(dt){
  const s=pal,c=letters.filter(home).sort((a,b)=>hypot(a.x-s.x,a.y-s.y)-hypot(b.x-s.x,b.y-s.y))[0],g=c||{x:hero.x-hero.r*2.2*hero.face,y:hero.y};
  let dx=g.x-s.x,dy=g.y-s.y,d=hypot(dx,dy)||1,m=c?380*S:min(380*S,d*3),a=1-exp(-dt*4);s.vx+=(dx/d*m-s.vx)*a;s.vy+=(dy/d*m-s.vy)*a;s.x+=s.vx*dt;s.y+=s.vy*dt;shove(s,dt,false);
}
function moveLetters(dt,t){
  let n=0;const help=stuck>TUNE.help;
  for(const l of letters){
    l.cool-=dt;l.press=max(0,(l.press||0)-dt);const u=l.u.uHit.value;u.z=min(9,u.z+dt);u.w=max(0,1-u.z*1.1);
    l.pv+=((1-l.puff)*300-l.pv*12)*dt;l.puff+=l.pv*dt;
    l.touch-=dt;l.dv+=(((l.st==='fly'||l.touch>0||l.big&&l.hp<2&&!help||l.hry?1:0)-l.d3)*210-l.dv*14)*dt;l.d3=clamp(l.d3+l.dv*dt,0,1.5);
    if(l.st==='home'){n++;if(help)l.hp=1;l.wx+=((l.hrx-l.rx)*120-l.wx*9)*dt;l.wy+=((l.hry-l.ry)*120-l.wy*9)*dt;l.rx+=l.wx*dt;l.ry+=l.wy*dt;
      const tx=l.hx+l.ox*S,ty=l.hy+l.oy*S;l.vx+=((tx-l.x)*170-l.vx*11)*dt;l.vy+=((ty-l.y)*170-l.vy*11)*dt;
      const wig=help&&!calm.matches?sin(t*9+l.i)*.07:0;l.va+=((l.ha+wig-l.a)*150-l.va*9)*dt;if(help)l.u.uTint.value=.5+.5*sin(t*5+l.i);
    }else if(l.st==='fly'){n++;l.z=min(260,l.z+dt*700);l.rx+=l.wx*dt;l.ry+=l.wy*dt;
      if(l.pw)for(const o of letters)if(home(o)&&o.cool<=0&&hypot(o.x-l.x,o.y-l.y)<(l.g.hw*l.sx+o.g.hw*o.sx)*.9){const v=hypot(l.vx,l.vy)||1;hit(o,l.vx/v,l.vy/v,v*.7,{power:false})}
      const m=hypot(l.g.hw*l.sx,l.g.hh*l.sy);if(abs(l.x)>W/2+m||abs(l.y)>H/2+m){l.st='out';l.mesh.visible=false;n--}
    }else continue;
    l.x+=l.vx*dt;l.y+=l.vy*dt;l.a+=l.va*dt;
    const M=l.mesh;M.position.set(l.x,l.y,l.z+gz+3*S+l.d3*(l.sx*(l.big?.13:.2)+16*S)+abs(sin(l.ry))*l.g.hw*l.sx+abs(sin(l.rx))*l.g.hh*l.sy);M.rotation.set(l.rx,l.ry+(l.spin&&spinT>0?ease(1-spinT/1.3)*PI*4:0),l.a);const e=introT<2?back(clamp((introT-.08-l.i*.028)/.5,0,1)):1;if(e!==1)M.position.y+=(1-e)*H*.05;M.scale.set(l.sx*l.puff*max(e,.001),l.sy*l.puff*max(e,.001),l.sx*(l.big?1.08:1)*max(.012,l.d3));
  }
  if(n!==left){left=n;if(started)words();if(!n&&phase==='play')finish()}
}
/* the ending: hush, crouch, burst, sunrise */
let sunR=1,sunY=0;
function arc(k){sunR=max(W*.62,H*.42);const top=-H/2+H*(wide?.19:.23);sunY=top-sunR;const z=gz+2,f=(cam.position.z-z)/cam.position.z;rays.position.set(0,lerp(-H/2-sunR,sunY,k)+sunR*.55,gz-3);rays.scale.setScalar(hypot(W,H)*1.3);rays.material.opacity=.45*k;sun.position.set(0,lerp(-H/2-sunR*1.05,sunY,k)*f,z);sun.scale.setScalar(sunR*f)}
const onArc=(x,r)=>sunY+sqrt(max(0,sunR*sunR-x*x))+r*.82;
function bounce(x,y){[hero,...lambs,...(mark.ewe?[pal]:[])].forEach(s=>{if(!s.root.visible||hypot(s.x-x,s.y-y)>s.r*1.7)return;s.hop=0;kick(s,8);sfx.baa(s===hero?1:rnd(1.4,1.8))});spray(x,y,10,480*S)}
function finale(dt){
  tF+=dt;const fast=calm.matches,B=fast?.05:1.15;
  if(tF<B){hero.x+=(0-hero.x)*(1-exp(-dt*5));hero.y+=(-H*.06-hero.y)*(1-exp(-dt*5));hero.z*=.9;hero.roll*=.85;hero.vx=hero.vy=0;if(tF>.65&&!fast)hero.sq+=(.62-hero.sq)*.2;return}
  if(!mark.b){mark.b=1;hero.r0=hero.r;hero.x0=hero.x;hero.y0=hero.y;sun.visible=rays.visible=true;kick(hero,16);sfx.boom();sfx.fan();document.body.classList.add('end');shake=fast?0:18;buzz(60);
    if(!fast){ringT=0;ringR=max(W,H)*.7;ring.position.set(hero.x,hero.y,60);
      for(let i=0;i<210;i++){const a=rnd(0,PI*2),v=rnd(300,1750)*S;bit(i%3,hero.x,hero.y,{vx:cos(a)*v,vy:sin(a)*v+500*S,g:620*S,drag:1.5,s:S*rnd(7,17),life:rnd(1.6,3.4),z:rnd(20,240),c:[C.yellow,C.cream,C.yellow,C.cream,C.ink][i%5]})}}
    lambs.forEach((l,i)=>l.r=endR()*(.46+.05*(i%3)));pal.r=endR()*.85;const sp=min(W*.86,H*1.5);lambs.forEach((l,i)=>{l.x=(i-2.5)/6*sp+(i<3?-1:1)*hero.r*.55;l.face=i<3?1:-1;l.hop=-1;l.vx=l.vy=0});pal.gx=hero.r*1.7}
  const t=tF-B;arc(fast?1:ease(clamp((t-.1)/1.1,0,1)));
  const j=clamp(t/1.15,0,1);hero.r=lerp(hero.r0,endR(),fast?1:j);if(j<1&&!fast){hero.x=lerp(hero.x0,0,j);hero.y=lerp(hero.y0,onArc(0,hero.r),j);hero.z=sin(j*PI)*H*(wide?.27:.12);hero.roll=-ease(j)*PI*2}
  else{hero.x=0;hero.y=onArc(0,hero.r);hero.roll=0;if(!mark.land){mark.land=1;hero.z=0;kick(hero,-9);sfx.pop(.7);sfx.baa()}}
  if(t>(fast?0:.75)&&!mark.t){mark.t=1;$('#thanks').classList.add('on');$('#credit').classList.add('on')}
  if(t>2.2||fast)phase='thanks';lambUp(dt,t);
}
function lambUp(dt,t){
  lambs.forEach((l,i)=>{const d=calm.matches?0:.8+i*.09;if(t<d)return;if(!l.root.visible){l.show(true);l.sq=.45;kick(l,10);l.hop=0;if(i%2)sfx.pop(1.4+i*.1)}l.y=onArc(l.x,l.r)});
  [hero,...lambs].forEach((s,i)=>{if(i===0&&!mark.land)return;if(s.hop>=0){s.hop+=dt/.5;s.z=sin(min(1,s.hop)*PI)*s.r*1.5;if(s.hop>=1){s.hop=-1;s.z=0;kick(s,-7)}}else if(!calm.matches&&random()<dt*.35)s.hop=0});
}
function nap(dt,t){ // count sheep over the sleeping hero
  const n=idle-TUNE.sleep;if(n<.8)return;const k=(n-.8)/1.5,i=Math.floor(k),f=k-i,l=lambs[i%3];
  lambs.forEach(o=>{if(o!==l)o.show(false)});if(calm.matches)return;
  if(i+1>counted){counted=i+1;l.show(true);sfx.hop();kick(l,7)}
  if(f>.45&&mark.said!==i){mark.said=i;say(T[lang].count(i+1),.9)}
  l.vx=400;l.face=1;l.r=hero.r*.45;l.x=lerp(hero.x-hero.r*2.6,hero.x+hero.r*2.6,f);l.y=hero.y-hero.r*.45;l.z=sin(clamp((f-.12)/.76,0,1)*PI)*hero.r*2.1;l.shade.visible=l.root.visible=f<.97;
}
/* the invitation: until someone joins in, the sheep asks and acts out each move with a pointing hand */
let inv=0,ix=0,iz=0,invBeat=-1,joy=false,pressed=false;
const lerpS=(a,b,t)=>{t=clamp(t,0,1);return lerp(a,b,t*t*(3-2*t))},arch=(t,a,b)=>t>a&&t<b?sin((t-a)/(b-a)*PI):0;
function invite(dt){
  const h=hero,call=$('#call'),hand=$('#hand'),want=!ptr.down&&!keys.size&&!leap&&idle<TUNE.sleep-.6&&(phase==='intro'?introT>1.35:phase==='play'&&idle>4.5&&earT<=0&&bareT<=0);
  joy=false;if(!want){inv=0;invBeat=-1;const f=exp(-dt*14);ix*=f;iz*=f;call.classList.remove('on');hand.classList.remove('on');return}
  inv+=dt;const B=2.2,k=Math.floor(inv/B),m=k%3,t=inv-k*B,still=calm.matches;
  if(k!==invBeat){invBeat=k;pressed=false;call.firstElementChild.textContent=T[lang].call[m]}
  call.classList.toggle('on',t<B-.22);hand.classList.toggle('on',!still&&m<2&&t>.12&&t<B-.35);
  let hx=h.r*.35,hy=-h.r*.1,press=0;ix=iz=0;
  if(!still){
    if(m===0){ // tap: finger comes down, sheep squashes and springs up
      press=arch(t,.45,.85);hy-=h.r*.45*(1-lerpS(0,1,t/.5));if(t>.62&&!pressed){pressed=true;kick(h,-10);spray(h.x+hx,h.y+hy,5,260*S)}
      iz=arch(t,.76,1.2)*h.r*.62+arch(t,1.24,1.56)*h.r*.26;if(t>1.2&&t<1.2+dt)kick(h,-6)}
    else if(m===1){ // pull: dragged aside, then it snaps back
      const out=lerpS(0,1,(t-.45)/.75),dir=wide?-1:1,A=h.r*(wide?.5:.62);press=t>.35&&t<1.32?1:0;
      const q=t-1.32;ix=dir*A*(q<0?out:cos(q*17)*exp(-q*6));hx+=dir*A*out;h.sq+=(1-.1*out*(q<0)-h.sq)*.02;if(q>0&&!pressed){pressed=true;kick(h,7)}}
    else{joy=true;iz=arch(t,.15,.55)*h.r*.5+arch(t,.62,1.02)*h.r*.5+arch(t,1.1,1.62)*h.r*.8;for(const a of[.55,1.02,1.62])if(t>a&&t<a+dt)kick(h,-7)}
  }
  const w=call.offsetWidth/2+10,cx=clamp(h.x+ix+W/2,w,W-w),cy=max(H/2-h.y-iz*.55-h.r*1.38,106);
  call.style.transform=`translate(${cx}px,${cy}px) translate(-50%,-100%)`;
  hand.style.transform=`translate(${h.x+hx+W/2}px,${H/2-h.y-hy}px) translate(-46%,-6%) rotate(-14deg) scale(${1-press*.16})`;
}
let last=0,slow=0;
function step(dt){
  clock+=dt;const t=clock;
  if(freeze>0){freeze-=dt;dt*=.12}
  const active=ptr.down||keys.size||leap||mode==='thrown'||phase==='finale'||phase==='thanks';
  idle=active?0:idle+dt;if(phase==='play')stuck+=dt;
  const asleep=(phase==='intro'||phase==='play')&&idle>TUNE.sleep;
  if(phase==='intro'||phase==='play'){moveHero(dt);if(mark.ewe)movePal(dt);
    if(asleep){stuck=min(stuck,TUNE.help);nap(dt,t)}else if(counted){counted=0;mark.said=-1;lambs.forEach(l=>l.show(false));sfx.baa()}}
  else if(phase==='finale')finale(dt);else{tF+=dt;lambUp(dt,9)}
  if((phase==='finale'||phase==='thanks')&&mark.ewe){pal.vx=pal.vy=0;const go=mark.b&&tF>2.3;pal.x=hero.r*1.75*(1);pal.y=onArc(pal.x,pal.r);pal.face=-1;pal.show(!!go)}
  introT+=dt;eggs();moveLetters(dt,t);moveDecor(dt);trails(dt);
  spinT-=dt;bareT-=dt;earT-=dt;if(rays.visible&&!calm.matches)rays.rotation.z+=dt*.035;
  if(earT>0)hero.z+=(min(hero.r*(1+.25*sin(t*6)),max(0,H/2-hero.r*1.2-hero.y))-hero.z)*(1-exp(-dt*6));else if(!leap&&phase==='play')hero.z*=exp(-dt*8);
  invite(dt);const hx0=hero.x,hz0=hero.z,hr0=hero.roll;hero.x+=ix;hero.z+=iz;hero.roll+=-ix/hero.r*.32+(joy?sin(t*9)*.07:0);
  const air=iz>hero.r*.1||!!leap||mode==='thrown'||earT>0||phase==='finale'&&mark.b&&!mark.land;
  pose(hero,dt,t,{air,sleep:asleep,big:charge*.42,shake:charge>.4?sin(t*70)*charge*4*S:0,ears:earT>0?2.7:0,bare:bareT>0,happy:joy||phase==='thanks'||phase==='finale'&&mark.b||spinT>0,front:(phase==='finale'&&!mark.land)||bareT>0||charge>0||phase==='thanks'});
  hero.x=hx0;hero.z=hz0;hero.roll=hr0;
  if(pal.root.visible)pose(pal,dt,t,{});
  lambs.forEach(l=>{if(l.root.visible)pose(l,dt,t,{air:l.z>4,happy:phase==='thanks'})});
  meter.visible=charge>.05;if(meter.visible){const R=hero.r*(1.25+charge*.42);meter.position.set(hero.x,hero.y,hero.r*2.4);meter.scale.setScalar(R*.9);meter.geometry.setDrawRange(0,6*Math.ceil(72*charge));meter.material.color.set(charge>=1?C.cream:C.yellow)}
  if(ringT<1){ringT+=dt/.45;ring.visible=ringT<1;ring.scale.setScalar(ringR*ease(min(1,ringT))||.01);ring.material.opacity=1-ringT}
  bits(dt);
  shake*=exp(-dt*9);const q=calm.matches?0:shake*S;cam.position.x=sin(t*71)*q;cam.position.y=cos(t*83)*q;
  if(sayT>0){sayT-=dt;const e=$('#say');const w=e.offsetWidth/2+10;e.style.transform=`translate(${clamp(hero.x+W/2,w,W-w)}px,${clamp(H/2-hero.y-hero.z-hero.r*1.55,70,H-30)}px) translate(-50%,-50%)`;if(sayT<=0)e.classList.remove('on')}
}
function frame(ms){
  requestAnimationFrame(frame);const raw=(ms-last)/1000;last=ms;if(__sheep.hold)return;const dt=clamp(raw,0,.05);
  if(raw<.2){slow=slow*.97+raw*.03;if(slow>.026&&dpr<=1&&clock>6&&sunL.castShadow){sunL.castShadow=false;slow=.016}if(slow>.024&&dpr>1&&clock>3){dpr=max(1,dpr*.8);gl.setPixelRatio(dpr);gl.setSize(W,H,false);slow=.016}}
  const n=Math.ceil(dt/.0084);for(let i=0;i<n;i++)step(dt/n);
  gl.render(scene,cam);
}
addEventListener('resize',layout);
stage.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.add('nogl')});
stage.addEventListener('webglcontextrestored',()=>document.body.classList.remove('nogl'));
reset();window.__sheep={letters,hero,get phase(){return phase},get left(){return left},get clock(){return clock},get mark(){return mark},run(sec){this.hold=1;for(let i=0;i<sec*120;i++)step(1/120);gl.render(scene,cam)}};
requestAnimationFrame(frame);
}catch(e){console.error(e);document.body.classList.add('nogl')}
