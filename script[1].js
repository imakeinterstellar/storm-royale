(()=>{
const $=id=>document.getElementById(id);
if(!window.THREE){$('mdesc').textContent='The 3D engine could not load. Check your connection and reload.';$('start').disabled=true;return}
const T=THREE,PI=Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rng=mulberry(20261204),R=(a,b)=>a+Math.random()*(b-a),SR=(a,b)=>a+rng()*(b-a);
function hash(x,z){const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h)}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);return lerp(lerp(hash(xi,zi),hash(xi+1,zi),u),lerp(hash(xi,zi+1),hash(xi+1,zi+1),u),v)}
function fbm(x,z,o=4){let a=.5,f=1,s=0,n=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,z*f);n+=a;a*=.5;f*=2.03}return s/n}
const HALF=300,TOWNS=[{x:-70,z:30},{x:85,z:-75},{x:15,z:120},{x:-40,z:-110}];
function baseH(x,z){const n=fbm(x*.011+10,z*.011+3),r=Math.hypot(x,z),m=1-smooth(185,262,r);return((n-.5)*58+7)*m+(m-1)*14+(vnoise(x*.16,z*.16)-.5)*.7}
TOWNS.forEach(t=>t.y=Math.max(2.5,baseH(t.x,t.z)));
function terrainH(x,z){let h=baseH(x,z);for(const t of TOWNS){const d=Math.hypot(x-t.x,z-t.z);if(d<62){h=lerp(h,t.y,1-smooth(30,60,d))}}return h}
const WATER=-1.4;

// ---------- renderer / scene
const stage=$('stage');
const DEF={sens:1,inv:false,fov:70,vol:.8,diff:1,q:2,map:true,hint:true};
const DEFAULT_BINDS={forward:'KeyW',backward:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',jump:'Space',interact:'KeyE',pickaxe:'Digit1',rifle:'Digit2',shotgun:'Digit3',wall:'KeyZ',floor:'KeyX',ramp:'KeyC'};
let S=Object.assign({},DEF);try{Object.assign(S,JSON.parse(localStorage.getItem('stormSettings')||'{}'))}catch(e){}
const binds=Object.assign({},DEFAULT_BINDS,S.binds||{});S.binds=binds;
let listeningForBind=null;
let paused=false;
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const canvas=renderer.domElement;
const scene=new T.Scene(),HOR=0xc9e3f7;
scene.fog=new T.Fog(HOR,110,520);
const camera=new T.PerspectiveCamera(70,1,.1,1600);
scene.add(camera);
const sunDir=new T.Vector3(.55,.7,.38).normalize();
const sun=new T.DirectionalLight(0xfff0d2,1.25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
const sc=sun.shadow.camera;sc.left=-60;sc.right=60;sc.top=60;sc.bottom=-60;sc.near=1;sc.far=400;sun.shadow.bias=-.0006;
scene.add(sun,sun.target);
scene.add(new T.HemisphereLight(0xd6eaff,0x6b7d4a,.75));
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{sun:{value:sunDir}},
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 vP;uniform vec3 sun;void main(){float h=clamp(vP.y,0.,1.);vec3 hor=vec3(.79,.89,.97);vec3 top=vec3(.16,.42,.86);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(normalize(vP),sun),0.);c+=vec3(1.,.9,.7)*pow(s,500.)*4.+vec3(1.,.85,.6)*pow(s,10.)*.22;gl_FragColor=vec4(c,1.);}'});
const sky=new T.Mesh(new T.SphereGeometry(1000,32,16),skyMat);scene.add(sky);
function resize(){const w=stage.clientWidth||innerWidth,h=stage.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t}
const grassTex=tex(256,256,(g,w,h)=>{g.fillStyle='#d4d4d4';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=150+Math.random()*105|0;g.fillStyle=`rgba(${v},${v},${v},.4)`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,2+Math.random()*4)}},[170,170]);
const sidingTex=tex(128,256,(g,w,h)=>{g.fillStyle='#f2f2f2';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y,w,2);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y+2,w,1)}for(let i=0;i<400;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.06})`;g.fillRect(Math.random()*w,Math.random()*h,Math.random()*30,1)}});
const shingleTex=tex(128,128,(g,w,h)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16)for(let x=((y/16)%2)*10;x<w;x+=20){g.strokeStyle='rgba(0,0,0,.35)';g.strokeRect(x,y,20,16)}},[3,2]);
const plankTex=tex(128,128,(g,w,h)=>{g.fillStyle='#c9a06a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){g.fillStyle='rgba(60,30,10,.55)';g.fillRect(0,y,w,2)}for(let i=0;i<260;i++){g.fillStyle=`rgba(70,40,15,${Math.random()*.15})`;g.fillRect(Math.random()*w,Math.random()*h,Math.random()*40,1)}});
const cloudTex=tex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});

// ---------- terrain
{const SEG=170,geo=new T.PlaneGeometry(HALF*2,HALF*2,SEG,SEG);geo.rotateX(-PI/2);
 const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,terrainH(pos.getX(i),pos.getZ(i)));
 geo.computeVertexNormals();const nor=geo.attributes.normal,col=new Float32Array(pos.count*3),c=new T.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),ny=nor.getY(i),n=vnoise(x*.09,z*.09),m=vnoise(x*.025+50,z*.025);
  if(y<.9)c.setRGB(.78,.7,.46).lerp(new T.Color(.62,.55,.36),n*.5);
  else{c.setRGB(.28,.5,.15).lerp(new T.Color(.42,.62,.2),n);c.lerp(new T.Color(.5,.5,.2),m*.35);if(y>24)c.lerp(new T.Color(.6,.6,.58),smooth(24,38,y))}
  if(ny<.82)c.lerp(new T.Color(.45,.43,.4),smooth(.82,.62,ny));
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 geo.setAttribute('color',new T.BufferAttribute(col,3));
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map:grassTex,roughness:1,metalness:0}));m.receiveShadow=true;scene.add(m);
 const w=new T.Mesh(new T.PlaneGeometry(2400,2400).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x2a7fc4,roughness:.15,metalness:.1,transparent:true,opacity:.86}));w.position.y=-1;scene.add(w);
 var water=w}
// clouds
for(let i=0;i<16;i++){const s=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:.75,fog:false,depthWrite:false}));const a=rng()*PI*2,d=SR(250,800);s.position.set(Math.cos(a)*d,SR(170,260),Math.sin(a)*d);s.scale.set(SR(180,320),SR(50,90),1);scene.add(s)}

// ---------- obstacles
const cols=[],treeGrid=new Map(),trees=[];
const gk=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10);
function addCircle(x,z,r,kind){const o={x,z,r,kind},k=gk(x,z);if(!treeGrid.has(k))treeGrid.set(k,[]);treeGrid.get(k).push(o);if(kind==='tree')trees.push(o);return o}
function nearCircles(x,z,fn){const cx=Math.floor(x/10),cz=Math.floor(z/10);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=treeGrid.get((cx+i)+','+(cz+j));if(a)for(const o of a)fn(o)}}
const nearTown=(x,z,r)=>TOWNS.some(t=>Math.hypot(x-t.x,z-t.z)<r);
// trees
{const pines=[],oaks=[];let tries=0;while(pines.length+oaks.length<520&&tries++<6000){const x=SR(-250,250),z=SR(-250,250),h=terrainH(x,z);if(h<1.2||nearTown(x,z,44))continue;if(fbm(x*.03+7,z*.03+2)<.44&&rng()<.85)continue;
  if(Math.abs(terrainH(x+2,z)-h)>1.6||Math.abs(terrainH(x,z+2)-h)>1.6)continue;(rng()<.62?pines:oaks).push({x,z,h,s:SR(.8,1.5),r:rng()*6})}
 const dummy=new T.Object3D(),tc=new T.Color();
 function inst(geo,mat,list,yOff,sc,cb){const im=new T.InstancedMesh(geo,mat,list.length);list.forEach((t,i)=>{dummy.position.set(t.x,t.h+yOff*t.s,t.z);dummy.rotation.set(0,t.r,0);dummy.scale.set(t.s*sc,t.s*sc,t.s*sc);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);tc.setRGB(...cb(t));im.setColorAt(i,tc)});im.castShadow=true;im.receiveShadow=true;scene.add(im)}
 const bark=new T.MeshStandardMaterial({color:0x5b3d24,roughness:1}),leaf=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true});
 const pc=t=>{const v=.8+hash(t.x,t.z)*.4;return[.12*v,.34*v,.16*v]},oc=t=>{const v=.8+hash(t.z,t.x)*.45;return[.3*v,.52*v,.14*v]};
 inst(new T.CylinderGeometry(.22,.38,4.5,7),bark,pines,2.25,1,()=>[1,1,1]);
 inst(new T.ConeGeometry(2.5,4.2,8),leaf,pines,3.2,1,pc);inst(new T.ConeGeometry(1.9,3.6,8),leaf,pines,5.3,1,pc);inst(new T.ConeGeometry(1.2,3,8),leaf,pines,7.2,1,pc);
 inst(new T.CylinderGeometry(.28,.46,4,7),bark,oaks,2,1,()=>[1,1,1]);
 inst(new T.IcosahedronGeometry(2.6,1),leaf,oaks,5.4,1,oc);
 [...pines,...oaks].forEach(t=>addCircle(t.x,t.z,.5*t.s+.1,'tree'))}
// rocks
{const list=[];let tries=0;while(list.length<90&&tries++<2000){const x=SR(-250,250),z=SR(-250,250),h=terrainH(x,z);if(h<.5||nearTown(x,z,40))continue;list.push({x,z,h,s:SR(1.2,3.4),r:rng()*6})}
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.8+hash(p.getX(i)*9,p.getZ(i)*9+p.getY(i))*.4;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.75,p.getZ(i)*k)}g.computeVertexNormals();
 const im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x8a8a84,roughness:.95,flatShading:true}),list.length),d=new T.Object3D();
 list.forEach((t,i)=>{d.position.set(t.x,t.h+t.s*.2,t.z);d.rotation.set(0,t.r,0);d.scale.set(t.s,t.s,t.s);d.updateMatrix();im.setMatrixAt(i,d.matrix);addCircle(t.x,t.z,t.s*.85,'rock')});im.castShadow=true;im.receiveShadow=true;scene.add(im)}
// grass tufts
{const N=7000,list=[];let tries=0;while(list.length<N&&tries++<30000){const x=SR(-260,260),z=SR(-260,260),h=terrainH(x,z);if(h<1.1)continue;list.push({x,z,h})}
 const im=new T.InstancedMesh(new T.ConeGeometry(.12,.7,3).translate(0,.35,0),new T.MeshLambertMaterial({color:0xffffff}),list.length),d=new T.Object3D(),c=new T.Color();
 list.forEach((t,i)=>{d.position.set(t.x,t.h,t.z);d.rotation.set(R(-.2,.2),rng()*6,R(-.2,.2));const s=SR(.7,1.6);d.scale.set(s,s,s);d.updateMatrix();im.setMatrixAt(i,d.matrix);const v=.75+rng()*.5;c.setRGB(.3*v,.55*v,.14*v);im.setColorAt(i,c)});scene.add(im)}
// houses
const sidingCols=[0xe3d6bd,0xc3d1dc,0xd8b9a0,0xb9cdb4,0xe8e2d5,0xcfa9a0],roofCols=[0x8a3b2e,0x3f4a5a,0x5b4a3a,0x6a2f33];
function addHouse(cx,cz,y,rot){
 const g=new T.Group();g.position.set(cx,y,cz);g.rotation.y=rot*PI/2;scene.add(g);
 const W=9,D=8,H=3.2,TH=.3,mat=new T.MeshStandardMaterial({color:sidingCols[Math.floor(rng()*6)],map:sidingTex,roughness:.9}),rm=new T.MeshStandardMaterial({color:roofCols[Math.floor(rng()*4)],map:shingleTex,roughness:.85}),dark=new T.MeshStandardMaterial({color:0x2c3a46,roughness:.2,metalness:.3}),wood=new T.MeshStandardMaterial({color:0x6b4a2c,roughness:.9});
 const co=Math.cos(rot*PI/2),si=Math.sin(rot*PI/2);
 function box(w,h,d,x,yy,z,m,col){const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,yy,z);b.castShadow=true;b.receiveShadow=true;g.add(b);if(col){const wx=cx+x*co+z*si,wz=cz-x*si+z*co,sw=Math.abs(w*co)+Math.abs(d*si),sd=Math.abs(w*si)+Math.abs(d*co);cols.push({minx:wx-sw/2,maxx:wx+sw/2,minz:wz-sd/2,maxz:wz+sd/2,miny:y,maxy:y+H,kind:'house'})}return b}
 box(W,.2,D,0,.02,0,wood);
 box(W,H,TH,0,H/2,-D/2,mat,1);box(TH,H,D,-W/2,H/2,0,mat,1);box(TH,H,D,W/2,H/2,0,mat,1);
 box(3.6,H,TH,-2.7,H/2,D/2,mat,1);box(3.6,H,TH,2.7,H/2,D/2,mat,1);box(1.8,H-2.4,TH,0,2.4+(H-2.4)/2,D/2,mat,0);
 for(const sx of[-1,1])box(.06,1.1,1.4,sx*(W/2+.16),1.8,-1,dark);box(2,1.1,.06,-2.6,1.8,-D/2-.16,dark);box(2,1.1,.06,2.6,1.8,-D/2-.16,dark);
 const roof=new T.Mesh(new T.ConeGeometry(1,2.8,4),rm);roof.rotation.y=PI/4;roof.scale.set((W+1.4)/1.414,1,(D+1.4)/1.414);roof.position.y=H+1.4;roof.castShadow=true;g.add(roof);
 box(.9,.8,.9,2.8,.5,-2.4,wood);box(1.6,.06,1,-2.5,.8,-2.8,wood);
 return {x:cx,z:cz,y,co,si}}
const houses=[];TOWNS.forEach((t,ti)=>{const offs=[[-17,-14],[0,-16],[17,-13],[-17,6],[17,6],[0,20]];offs.forEach((o,i)=>{if(ti===3&&i>3)return;const x=t.x+o[0]+SR(-2,2),z=t.z+o[1]+SR(-2,2);houses.push(addHouse(x,z,t.y,Math.floor(rng()*4)))})});

// ---------- audio
let actx;function sfx(type,vol=1){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const t=actx.currentTime,g=actx.createGain();if(!actx._m){actx._m=actx.createGain();actx._m.connect(actx.destination)}actx._m.gain.value=S.vol;g.connect(actx._m);
 if(type==='shot'||type==='shotgun'){const len=type==='shot'?.1:.22,b=actx.createBuffer(1,actx.sampleRate*len,actx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);const s=actx.createBufferSource();s.buffer=b;const f=actx.createBiquadFilter();f.type='lowpass';f.frequency.value=type==='shot'?2400:1400;s.connect(f);f.connect(g);g.gain.value=.22*vol;s.start(t)}
 else{const o=actx.createOscillator();o.type='sine';const fr={hit:900,head:1400,build:200,pick:140,loot:620,hurt:90}[type]||300;o.frequency.setValueAtTime(fr,t);o.frequency.exponentialRampToValueAtTime(fr*(type==='loot'?1.6:.5),t+.12);g.gain.setValueAtTime(.12*vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(g);o.start(t);o.stop(t+.15)}}catch(e){}}

// ---------- characters
function makeHuman(c){
 const g=new T.Group();g.rotation.order='YXZ';const body=new T.Group();body.position.y=-.9;g.add(body);
 const M=(col,r=.8,m=0)=>new T.MeshStandardMaterial({color:col,roughness:r,metalness:m});
 const skin=M(c.skin),top=M(c.top),pants=M(c.pants),boot=M(0x222222),pack=M(c.pack),hat=M(c.hat,.5);
 const add=(geo,m,x,y,z,p=body)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
 add(new T.BoxGeometry(.52,.62,.3),top,0,1.2,0);add(new T.BoxGeometry(.5,.22,.3),pants,0,.84,0);
 add(new T.SphereGeometry(.15,14,12),skin,0,1.68,0);const cap=add(new T.SphereGeometry(.175,14,10,0,PI*2,0,PI*.55),hat,0,1.71,0);cap.rotation.x=-.12;
 add(new T.BoxGeometry(.28,.07,.04),M(0x15202a,.2,.4),0,1.68,-.15);
 add(new T.BoxGeometry(.4,.5,.2),pack,0,1.25,.25);
 const legs=[],arms=[];
 for(const s of[-1,1]){const lp=new T.Group();lp.position.set(s*.13,.8,0);body.add(lp);add(new T.BoxGeometry(.2,.8,.22),pants,0,-.4,0,lp);add(new T.BoxGeometry(.22,.16,.32),boot,0,-.75,-.04,lp);legs.push(lp);
  const ap=new T.Group();ap.position.set(s*.34,1.46,0);body.add(ap);add(new T.BoxGeometry(.14,.55,.15),top,0,-.27,0,ap);add(new T.SphereGeometry(.075,8,8),skin,0,-.58,0,ap);arms.push(ap)}
 const gunG=new T.Group();gunG.position.set(.2,1.2,-.3);body.add(gunG);
 const dk=M(0x2b2f33,.5,.5),wd=M(0x6b4a2c,.8);
 const rifle=new T.Group(),shot=new T.Group(),pick=new T.Group();gunG.add(rifle,shot,pick);
 add(new T.BoxGeometry(.07,.12,.7),dk,0,0,-.25,rifle);add(new T.BoxGeometry(.06,.14,.25),dk,0,-.02,.22,rifle);add(new T.BoxGeometry(.05,.2,.08),M(0x555b61),0,-.14,-.15,rifle);add(new T.CylinderGeometry(.02,.02,.35,8).rotateX(PI/2),dk,0,.02,-.75,rifle);add(new T.BoxGeometry(.05,.07,.18),M(0x111111),0,.1,-.2,rifle);
 add(new T.BoxGeometry(.08,.1,.85),wd,0,0,-.25,shot);add(new T.CylinderGeometry(.035,.035,.8,8).rotateX(PI/2),dk,0,.04,-.35,shot);add(new T.BoxGeometry(.1,.08,.25),dk,0,-.06,-.4,shot);add(new T.BoxGeometry(.07,.13,.3),wd,0,-.03,.3,shot);
 add(new T.CylinderGeometry(.025,.025,1.1,8).rotateX(PI/2),wd,0,0,-.2,pick);add(new T.BoxGeometry(.6,.05,.07),M(0xb7bcc2,.3,.8),0,0,-.75,pick);add(new T.BoxGeometry(.06,.08,.2),M(0xb7bcc2,.3,.8),.3,0,-.7,pick);add(new T.BoxGeometry(.06,.08,.2),M(0xb7bcc2,.3,.8),-.3,0,-.7,pick);
 const glider=new T.Mesh(new T.SphereGeometry(2.4,20,8,0,PI*2,0,PI/2),new T.MeshStandardMaterial({color:c.glider,roughness:.6,side:T.DoubleSide}));glider.scale.y=.55;glider.position.y=3.4;glider.visible=false;glider.castShadow=true;body.add(glider);
 const muzzle=new T.Mesh(new T.SphereGeometry(.09,8,8),new T.MeshBasicMaterial({color:0xffe08a,fog:false}));muzzle.position.set(0,.02,-.95);muzzle.visible=false;gunG.add(muzzle);
 return{g,body,legs,arms,gunG,guns:{rifle,shot,pick},glider,muzzle}}
const SKINS=[0xe0b08c,0xc68863,0x8d5a3b,0xf0c8a0,0x6e4630];
const OUTFITS=[{top:0xd83a3a,pants:0x2a3550,pack:0x3a3a3a,hat:0x3a3a3a,glider:0xd83a3a},{top:0x2f8f5a,pants:0x3a3a2a,pack:0x4a3f2a,hat:0x2a4a2a,glider:0x2f8f5a},{top:0x8a4fe0,pants:0x222222,pack:0x333355,hat:0xb084ff,glider:0x8a4fe0},{top:0xe08a2f,pants:0x2a2a40,pack:0x333333,hat:0xe08a2f,glider:0xe08a2f},{top:0x2fb3b0,pants:0x2a3040,pack:0x303a40,hat:0x1f7a78,glider:0x2fb3b0},{top:0xe0d0a0,pants:0x4a3a2a,pack:0x5a4a35,hat:0x6a5a3a,glider:0xe0d0a0}];
const PLAYER_OUT={top:0x1f6fe0,pants:0x1b2a55,pack:0xffd21f,hat:0xffd21f,glider:0xffd21f,skin:0xe0b08c};
const NAMES=['Blaze','Nova','Rex','Pixel','Vex','Juno','Orbit','Zed','Mako','Tango','Echo'];

// ---------- state
const builds=[],items=[],chests=[],bots=[],fx=[],tracers=[],feed=[];
let P=null,playing=false,zone,timeNow=0;
const keys={},mouse={down:false,aim:false,nx:0,ny:0,locked:false};
let yaw=0,pitch=-.4,sel=2,buildMode=null,lastGround=0,buildHeight=0;
const BUILD_GRID_SIZE=4,MAX_BUILD_HEIGHT=40;
function snapBuildPosition(position,originY=0){
 return new T.Vector3(
  Math.round(position.x/BUILD_GRID_SIZE)*BUILD_GRID_SIZE,
  originY+Math.round((position.y-originY)/BUILD_GRID_SIZE)*BUILD_GRID_SIZE,
  Math.round(position.z/BUILD_GRID_SIZE)*BUILD_GRID_SIZE
 );
}
const WEAPONS=[{id:'pick',name:'Pickaxe',key:'1'},{id:'rifle',name:'Assault Rifle',key:'2',dmg:15,rate:.115,spread:.012,range:170,pellets:1,auto:true},{id:'shot',name:'Shotgun',key:'3',dmg:11,rate:.9,spread:.07,range:45,pellets:8,auto:false}];
const BUILDS=[{id:'wall',name:'Wall',key:'Z'},{id:'floor',name:'Floor',key:'X'},{id:'ramp',name:'Ramp',key:'C'}];
const BCOST=10;

function groundAt(x,z,y){let g=Math.max(terrainH(x,z),WATER);for(const b of builds){if(b.type==='wall')continue;const lx=x-b.x,lz=z-b.z;if(Math.abs(lx)>2||Math.abs(lz)>2)continue;const s=b.type==='floor'?b.base:b.base+lx*b.dx+lz*b.dz+2;if(s<=y+1.3&&s>g)g=s}return g}
function blockedAt(x,z,y,r=.45){
 if(terrainH(x,z)<-3.5||Math.hypot(x,z)>HALF-8)return true;
 for(const c of cols){if(y+1.7<c.miny+.05||y>c.maxy-.25)continue;const px=clamp(x,c.minx,c.maxx),pz=clamp(z,c.minz,c.maxz);if((x-px)**2+(z-pz)**2<r*r)return true}
 let hit=false;nearCircles(x,z,o=>{if((x-o.x)**2+(z-o.z)**2<(o.r+r)**2)hit=true});return hit}
function moveActor(a,dx,dz,grounded=true){
 const st=Math.hypot(dx,dz);if(st<1e-6)return;
 for(const [mx,mz] of [[dx,0],[0,dz]]){if(!mx&&!mz)continue;const nx=a.x+mx,nz=a.z+mz;if(blockedAt(nx,nz,a.y))continue;
  if(grounded&&a.vy<=0.01){const g=groundAt(nx,nz,a.y);if((g-a.y)/Math.hypot(mx,mz)>1.7)continue}
  a.x=nx;a.z=nz}}
function castRay(ox,oy,oz,dx,dy,dz,range,owner,t0=.5){
 const step=.4;let x,y,z;
 for(let t=t0;t<=range;t+=step){x=ox+dx*t;y=oy+dy*t;z=oz+dz*t;
  if(y<terrainH(x,z))return{t,x,y,z,kind:'terrain'};
  if(y<WATER+.4&&terrainH(x,z)<WATER)return{t,x,y,z,kind:'water'};
  for(const a of allActors()){if(a===owner||!a.alive)continue;const ex=x-a.x,ez=z-a.z;if(ex*ex+ez*ez<.3&&y>a.y&&y<a.y+1.85)return{t,x,y,z,kind:'actor',actor:a,head:y>a.y+1.5}}
  for(const c of cols){if(x>c.minx&&x<c.maxx&&z>c.minz&&z<c.maxz&&y>c.miny&&y<c.maxy)return{t,x,y,z,kind:'col',col:c}}
  let o=null;nearCircles(x,z,k=>{if((x-k.x)**2+(z-k.z)**2<k.r*k.r&&y<terrainH(k.x,k.z)+(k.kind==='tree'?9:k.r*1.1))o=k});if(o)return{t,x,y,z,kind:o.kind}}
 return{t:range,x:ox+dx*range,y:oy+dy*range,z:oz+dz*range,kind:'none'}}
const allActors=()=>P?[P,...bots]:bots;

// ---------- effects
const partGeo=new T.BoxGeometry(.09,.09,.09),partMats={};
function burst(x,y,z,color,n=6,spd=3){const m=partMats[color]||(partMats[color]=new T.MeshBasicMaterial({color,fog:true}));for(let i=0;i<n;i++){const p=new T.Mesh(partGeo,m);p.position.set(x,y,z);scene.add(p);fx.push({m:p,vx:R(-spd,spd),vy:R(0,spd),vz:R(-spd,spd),life:R(.25,.6)})}}
const tracerGeo=new T.BoxGeometry(.035,.035,1),tracerMat=new T.MeshBasicMaterial({color:0xffe6a0,transparent:true,opacity:.9,fog:false});
function tracer(a,b){const m=new T.Mesh(tracerGeo,tracerMat),d=a.distanceTo(b);m.position.copy(a).lerp(b,.5);m.scale.z=d;m.lookAt(b);scene.add(m);tracers.push({m,life:.06})}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('show'),2200)}
function addFeed(t){const d=document.createElement('div');d.textContent=t;$('feed').prepend(d);setTimeout(()=>d.remove(),5000);while($('feed').children.length>4)$('feed').lastChild.remove()}

// ---------- loot
const lootGeo={box:new T.BoxGeometry(.4,.28,.3),pot:new T.CylinderGeometry(.14,.18,.4,10),log:new T.CylinderGeometry(.09,.09,.5,8).rotateZ(PI/2),cross:new T.BoxGeometry(.28,.08,.04)};
function lootMesh(type){const g=new T.Group(),M=(c,e=0)=>new T.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:e});
 if(type==='ammo'){g.add(new T.Mesh(lootGeo.box,M(0xe6b422,.25)))}
 else if(type==='med'){g.add(new T.Mesh(lootGeo.box,M(0xf2f2f2,.15)));const a=new T.Mesh(lootGeo.cross,M(0xe02020,.4));a.position.set(0,0,.16);const b=a.clone();b.rotation.z=PI/2;g.add(a,b)}
 else if(type==='shield'){const p=new T.Mesh(lootGeo.pot,new T.MeshStandardMaterial({color:0x35b8ff,roughness:.1,emissive:0x1a90ff,emissiveIntensity:.8,transparent:true,opacity:.9}));g.add(p)}
 else{for(let i=0;i<3;i++){const l=new T.Mesh(lootGeo.log,M(0x8a5a30));l.position.set(0,i===2?.16:0,i===0?-.1:i===1?.1:0);g.add(l)}}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function spawnItem(type,x,z,y){const m=lootMesh(type);const gy=y??groundAt(x,z,99);m.position.set(x,gy+.5,z);scene.add(m);items.push({type,m,x,z,y:gy,t:Math.random()*6})}
const LOOT_T=['ammo','ammo','med','shield','wood','wood','shield'];
function spawnChest(x,z,y){const g=new T.Group(),gold=new T.MeshStandardMaterial({color:0xd9a521,roughness:.35,metalness:.7,emissive:0x6a4a00,emissiveIntensity:.5}),base=new T.Mesh(new T.BoxGeometry(1,.55,.6),gold),lid=new T.Mesh(new T.CylinderGeometry(.3,.3,1,12,1,false,0,PI).rotateZ(PI/2).rotateY(PI/2),gold);
 lid.position.y=.28;base.position.y=.28;base.castShadow=lid.castShadow=true;g.add(base,lid);
 const beam=new T.Mesh(new T.CylinderGeometry(.5,.5,14,12,1,true),new T.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,fog:false}));beam.position.y=7;g.add(beam);
 g.position.set(x,y,z);g.rotation.y=rng()*6;scene.add(g);chests.push({g,x,z,y,open:false,beam,lid})}
function openChest(c){c.open=true;c.beam.visible=false;c.lid.rotation.x=-1.1;sfx('loot');for(let i=0;i<3;i++){const a=Math.random()*6.28;spawnItem(LOOT_T[Math.floor(Math.random()*LOOT_T.length)],c.x+Math.cos(a)*1.3,c.z+Math.sin(a)*1.3,c.y)}}

// ---------- building
const woodMat=new T.MeshStandardMaterial({color:0xffffff,map:plankTex,roughness:.85}),rampMat=new T.MeshStandardMaterial({color:0xb98a52,roughness:.8,side:T.DoubleSide});
const ghostOK=new T.MeshBasicMaterial({color:0x35b8ff,transparent:true,opacity:.4,depthWrite:false,fog:false,side:T.DoubleSide}),ghostBad=new T.MeshBasicMaterial({color:0xff3b3b,transparent:true,opacity:.4,depthWrite:false,fog:false,side:T.DoubleSide});
const wedgeGeo=(()=>{const v=[-2,0,-2, 2,0,-2, 2,0,2, -2,0,2, -2,4,2, 2,4,2],i=[0,2,1,0,3,2, 3,5,2,3,4,5, 0,1,5,0,5,4, 0,4,3, 1,2,5],p=[];i.forEach(k=>p.push(v[k*3],v[k*3+1],v[k*3+2]));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})();
const wallGeo=new T.BoxGeometry(4,7,.5),floorGeo=new T.BoxGeometry(4,.4,4);
function pieceXform(type){
 const fx_=-Math.sin(yaw),fz_=-Math.cos(yaw);let dx=0,dz=0;if(Math.abs(fx_)>Math.abs(fz_))dx=Math.sign(fx_);else dz=Math.sign(fz_);
 const baseGround=groundAt(P.x,P.z,P.y),snapped=snapBuildPosition(V(P.x,baseGround+buildHeight,P.z),baseGround);
 const cx=snapped.x,cz=snapped.z,base=snapped.y;
 if(type==='wall')return{type,dx,dz,x:cx+dx*2,z:cz+dz*2,base};
 return{type,dx,dz,x:cx+dx*4,z:cz+dz*4,base}}
function pieceMesh(t,mat){let m;if(t.type==='wall'){m=new T.Mesh(wallGeo,mat||woodMat);m.position.set(t.x,t.base+.5,t.z);if(t.dx)m.rotation.y=PI/2}
 else if(t.type==='floor'){m=new T.Mesh(floorGeo,mat||woodMat);m.position.set(t.x,t.base-.2,t.z)}
 else{m=new T.Mesh(wedgeGeo,mat||rampMat);m.position.set(t.x,t.base,t.z);m.rotation.y=Math.atan2(t.dx,t.dz)}
 m.castShadow=!mat;m.receiveShadow=!mat;return m}
function pieceValid(t){if(P.wood<BCOST)return'Need '+BCOST+' wood';if(builds.some(b=>b.type===t.type&&Math.abs(b.x-t.x)<.5&&Math.abs(b.z-t.z)<.5&&Math.abs(b.base-t.base)<1.5))return'Already built';
 if(t.type==='wall'){const hx=t.dx?.8:2.2,hz=t.dx?2.2:.8;for(const a of allActors())if(a.alive&&Math.abs(a.x-t.x)<hx&&Math.abs(a.z-t.z)<hz&&a.y>t.base-2&&a.y<t.base+4)return'Someone is in the way'}
 if(Math.hypot(t.x,t.z)>HALF-14)return'Too close to the edge';return''}
function placePiece(){const t=pieceXform(buildMode),why=pieceValid(t);if(why){toast(why);return}
 P.wood-=BCOST;const m=pieceMesh(t);scene.add(m);const b={...t,mesh:m,hp:t.type==='wall'?160:120};
 if(t.type==='wall'){const hx=t.dx?.25:2,hz=t.dx?2:.25;b.col={minx:t.x-hx,maxx:t.x+hx,minz:t.z-hz,maxz:t.z+hz,miny:t.base-3,maxy:t.base+4,kind:'build',b};cols.push(b.col)}
 builds.push(b);sfx('build');burst(t.x,t.base+1,t.z,0xd2a46a,8,2.5)}
function damageBuild(b,n){b.hp-=n;if(b.hp<=0){scene.remove(b.mesh);const i=builds.indexOf(b);if(i>=0)builds.splice(i,1);if(b.col){const j=cols.indexOf(b.col);if(j>=0)cols.splice(j,1)}burst(b.x,b.base+1.5,b.z,0xd2a46a,14,4)}}
const ghost={m:null,type:null};
function updateGhost(){if(!buildMode||!P||!P.alive||P.state!=='ground'){if(ghost.m)ghost.m.visible=false;return}
 const t=pieceXform(buildMode),ok=!pieceValid(t);if(!ghost.m||ghost.type!==buildMode){if(ghost.m)scene.remove(ghost.m);ghost.m=pieceMesh(t,ghostOK);ghost.type=buildMode;scene.add(ghost.m)}
 const m=ghost.m;m.visible=true;m.material=ok?ghostOK:ghostBad;
 if(t.type==='wall'){m.position.set(t.x,t.base+.5,t.z);m.rotation.y=t.dx?PI/2:0}else if(t.type==='floor'){m.position.set(t.x,t.base-.2,t.z)}else{m.position.set(t.x,t.base,t.z);m.rotation.y=Math.atan2(t.dx,t.dz)}}

// ---------- actors
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),_v=V(),_w=V();
function mkActor(name,bot,outfit){const model=makeHuman({...outfit,skin:SKINS[Math.floor(Math.random()*SKINS.length)]});scene.add(model.g);
 return{name,bot,model,x:0,y:0,z:0,vy:0,theta:0,hp:100,sh:0,alive:true,state:'ground',grounded:true,cool:0,wood:0,ammo:0,elims:0,anim:0,swing:0,flash:0,scan:0,t:0,tx:0,tz:0,target:null,stuck:0,weapon:'rifle',speed:0}}
const aliveCount=()=>allActors().filter(a=>a.alive).length;
function angTo(a,b,k){let d=((b-a+PI)%(2*PI)+2*PI)%(2*PI)-PI;return a+d*Math.min(1,k)}
function damage(a,n,by,head){if(!a.alive)return;if(a.sh>0){const t=Math.min(a.sh,n);a.sh-=t;n-=t}a.hp-=n;if(a===P){$('hurtfx').style.opacity=1;setTimeout(()=>$('hurtfx').style.opacity=0,130);sfx('hurt')}
 if(a.hp<=0)kill(a,by)}
function kill(a,by){if(!a.alive)return;a.alive=false;a.hp=0;a.model.g.visible=false;burst(a.x,a.y+1,a.z,0xffffff,20,4);burst(a.x,a.y+1,a.z,a.bot?0xff5a5f:0xffe21f,10,3);
 if(a.bot){spawnItem(Math.random()<.5?'med':'ammo',a.x+.5,a.z,a.y);spawnItem('wood',a.x-.5,a.z,a.y)}
 addFeed((by?by.name:'The Storm')+'  eliminated  '+a.name);
 if(by===P&&a!==P){P.elims++;toast('Eliminated '+a.name+'!');sfx('head')}
 if(a===P)endGame(false);else if(P.alive&&!bots.some(b=>b.alive))endGame(true)}
function stepVertical(a,dt){const g=groundAt(a.x,a.z,a.y);if(a.vy<=0&&a.y-g<.45){a.y=g;a.vy=0;a.grounded=true;return}a.vy=Math.max(a.vy-26*dt,-50);a.y+=a.vy*dt;if(a.y<=g){a.y=g;a.vy=0;a.grounded=true}else a.grounded=false}
function poseActor(a,dt){const m=a.model;m.g.position.set(a.x,a.y+.9,a.z);const air=a.state==='air';m.g.rotation.set(air?-PI/2:0,a.theta,0);
 a.anim+=a.speed*dt*1.7;const sw=Math.sin(a.anim)*Math.min(1,a.speed/5)*.9,wid=a.weapon;
 m.legs[0].rotation.x=air?.2:sw;m.legs[1].rotation.x=air?-.2:-sw;
 for(const k in m.guns)m.guns[k].visible=k===wid;
 const hold=(wid!=='pick'&&a.state==='ground')||a.aimed;
 if(air){m.arms[0].rotation.set(2.9,0,-.5);m.arms[1].rotation.set(2.9,0,.5)}
 else if(a.state==='glide'){m.arms[0].rotation.set(3,0,-.2);m.arms[1].rotation.set(3,0,.2)}
 else if(hold){m.arms[0].rotation.set(1.35,0,-.12);m.arms[1].rotation.set(1.35,0,.12)}
 else{m.arms[0].rotation.set(-sw,0,0);m.arms[1].rotation.set(sw,0,0)}
 if(a.swing>0){a.swing-=dt;m.gunG.rotation.x=-Math.sin((1-a.swing/.35)*PI)*1.3}else m.gunG.rotation.x=0;
 m.gunG.visible=a.state==='ground';m.glider.visible=a.state==='glide';
 if(a.flash>0){a.flash-=dt;m.muzzle.visible=a.flash>0}else m.muzzle.visible=false}

// ---------- shooting
function fireWeapon(a,W,ox,oy,oz,d,t0,spreadMul=1){
 const muz=a.model.muzzle.getWorldPosition(_w).clone();a.flash=.05;
 for(let i=0;i<W.pellets;i++){const s=W.spread*spreadMul;_v.set(d.x+R(-s,s),d.y+R(-s,s),d.z+R(-s,s)).normalize();
  const h=castRay(ox,oy,oz,_v.x,_v.y,_v.z,W.range,a,t0),end=V(h.x,h.y,h.z);tracer(a===P?muz:V(ox,oy,oz).addScaledVector(_v,.8),end);
  if(h.kind==='actor'){const dm=a.bot?(h.actor===P?6:9):W.dmg*(h.head?2:1);damage(h.actor,a.bot&&h.actor===P?dm*S.diff:dm,a,h.head);burst(h.x,h.y,h.z,0xff4040,5,2.5);if(a===P){const e=$('hit');e.className='show'+(h.head?' head':'');setTimeout(()=>e.className='',90);sfx(h.head?'head':'hit',.8)}}
  else if(h.kind==='col'){if(h.col.kind==='build')damageBuild(h.col.b,W.dmg*(a.bot?.5:1));burst(h.x,h.y,h.z,0xd8d0b8,4,2)}
  else if(h.kind==='tree'||h.kind==='rock')burst(h.x,h.y,h.z,h.kind==='tree'?0x6b4a2c:0xaaaaaa,4,2);
  else if(h.kind==='terrain')burst(h.x,h.y,h.z,0x8a7a50,4,2);else if(h.kind==='water')burst(h.x,WATER+.5,h.z,0xbfe6ff,5,2)}
 sfx(W.pellets>1?'shotgun':'shot',a===P?1:.35)}
function playerAttack(){const p=P,W=WEAPONS[sel];
 if(W.id==='pick'){if(p.cool>0)return;p.cool=.45;p.swing=.35;sfx('pick');let got=false;
  const fx_=-Math.sin(p.theta),fz_=-Math.cos(p.theta),px=p.x+fx_*1.6,pz=p.z+fz_*1.6;
  nearCircles(px,pz,o=>{if(o.kind==='tree'&&!got&&Math.hypot(o.x-px,o.z-pz)<o.r+1.6){got=true;const n=Math.floor(R(9,15));p.wood=Math.min(999,p.wood+n);toast('+'+n+' wood');burst(o.x,p.y+1.5,o.z,0x7a5230,8,3)}});
  if(!got)for(const b of bots)if(b.alive&&Math.hypot(b.x-px,b.z-pz)<1.5&&Math.abs(b.y-p.y)<2){damage(b,20,p);burst(b.x,b.y+1,b.z,0xff4040,6,2.5);got=true}
  return}
 if(p.cool>0)return;if(p.ammo<=0){p.cool=.3;toast('Out of ammo');return}
 p.cool=W.rate;p.ammo--;const f=V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 const mv=p.speed>1?1.6:1,ads=mouse.aim?.55:1;fireWeapon(p,W,camera.position.x,camera.position.y,camera.position.z,f,3.2,mv*ads);pitch=clamp(pitch+(W.pellets>1?.045:.006),-1.2,1.2)}

// ---------- player
function updatePlayer(dt){const p=P;if(!p.alive)return;
 if(!mouse.locked&&playing){const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.18)/.82;yaw-=dz(mouse.nx)*2.4*dt;pitch=clamp(pitch-dz(mouse.ny)*1.5*dt,-1.2,1.2)}
 const ix=(keys.right?1:0)-(keys.left?1:0),iz=(keys.forward?1:0)-(keys.backward?1:0),fx_=-Math.sin(yaw),fz_=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
 let mx=fx_*iz+rx*ix,mz=fz_*iz+rz*ix;const ml=Math.hypot(mx,mz);if(ml>0){mx/=ml;mz/=ml}
 p.cool-=dt;p.aimed=mouse.aim&&p.state==='ground';
 const jump=keys.spacePressed;keys.spacePressed=false;
 if(p.state==='air'){const sp=ml>0?17:6;moveActor(p,(ml>0?mx:fx_)*sp*dt*(ml>0?1:.4),(ml>0?mz:fz_)*sp*dt*(ml>0?1:.4),false);p.vy=Math.max(p.vy-30*dt,-46);p.y+=p.vy*dt;p.speed=0;
  const g=groundAt(p.x,p.z,p.y);if(jump||p.y-g<30){p.state='glide';p.vy=-4;toast('Glider deployed');}
  p.theta=angTo(p.theta,yaw,dt*8)}
 else if(p.state==='glide'){const sp=ml>0?14:7;moveActor(p,(ml>0?mx:fx_)*sp*dt,(ml>0?mz:fz_)*sp*dt,false);p.vy=lerp(p.vy,-5.5,dt*3);p.y+=p.vy*dt;p.speed=0;const g=groundAt(p.x,p.z,p.y);p.theta=angTo(p.theta,yaw,dt*8);
  if(p.y<=g+.05){p.y=g;p.vy=0;p.state='ground';toast('Landed. Find a chest!')}}
 else{const sprint=keys.sprint&&iz>0&&!p.aimed&&!buildMode,sp=(sprint?8.8:6)*(p.aimed?.6:1);
  moveActor(p,mx*sp*dt,mz*sp*dt,true);p.speed=ml>0?sp:0;
  if(jump&&p.grounded){p.vy=8.2;p.grounded=false}stepVertical(p,dt);
  const act=mouse.down||p.aimed||buildMode;if(act)p.theta=angTo(p.theta,yaw,dt*14);else if(ml>0)p.theta=angTo(p.theta,Math.atan2(-mx,-mz),dt*12);
  p.weapon=buildMode?'pick':WEAPONS[sel].id;
  if(buildMode){if(mouse.pressed)placePiece()}
  else{const W=WEAPONS[sel];if(mouse.down&&(W.auto||W.id==='pick'||mouse.pressed))playerAttack()}}
 if(p.state!=='ground')p.weapon='rifle';
 mouse.pressed=false;
 // pickups
 for(let i=items.length-1;i>=0;i--){const it=items[i];it.t+=dt;it.m.position.y=it.y+.5+Math.sin(it.t*2.2)*.1;it.m.rotation.y+=dt*1.5;
  if(p.state==='ground'&&Math.abs(it.x-p.x)<1.7&&Math.abs(it.z-p.z)<1.7&&Math.abs(it.y-p.y)<2){const t=it.type;
   if(t==='ammo'){p.ammo=Math.min(300,p.ammo+30);toast('+30 ammo')}else if(t==='med'){if(p.hp>=100)continue;p.hp=Math.min(100,p.hp+40);toast('+40 health')}else if(t==='shield'){if(p.sh>=100)continue;p.sh=Math.min(100,p.sh+50);toast('+50 shield')}else{p.wood=Math.min(999,p.wood+30);toast('+30 wood')}
   scene.remove(it.m);items.splice(i,1);sfx('loot')}}
 let near=null;if(p.state==='ground')for(const c of chests)if(!c.open&&Math.hypot(c.x-p.x,c.z-p.z)<2.8&&Math.abs(c.y-p.y)<2.5)near=c;
 $('prompt').style.display=near?'block':'none';p.nearChest=near;
 // storm
 const out=Math.hypot(p.x-zone.x,p.z-zone.z)>zone.r;$('stormfx').style.opacity=out?1:0;
}
function updateBot(b,dt){if(!b.alive)return;b.cool-=dt;b.t-=dt;b.scan-=dt;
 const zd=Math.hypot(b.x-zone.x,b.z-zone.z);
 if(b.scan<=0){b.scan=.4;b.target=null;let best=52;for(const a of allActors()){if(a===b||!a.alive||a.state!=='ground')continue;const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<best){const dx=a.x-b.x,dy=a.y+1.3-(b.y+1.4),dz=a.z-b.z,L=Math.hypot(dx,dy,dz),h=castRay(b.x,b.y+1.4,b.z,dx/L,dy/L,dz/L,L+.5,b,.9);if(h.kind==='actor'&&h.actor===a){best=d;b.target=a}}}}
 let tx,tz,sp=3.6,face=null;
 if(zd>zone.r-10){tx=zone.x;tz=zone.z;sp=6.4}
 else if(b.target&&b.target.alive){const a=b.target,d=Math.hypot(a.x-b.x,a.z-b.z);face=Math.atan2(-(a.x-b.x),-(a.z-b.z));const ang=Math.atan2(a.z-b.z,a.x-b.x);
  if(d>20){tx=a.x;tz=a.z;sp=5}else if(d<8){tx=b.x-Math.cos(ang)*5;tz=b.z-Math.sin(ang)*5;sp=4}else{const s=Math.sin(timeNow*.9+b.name.length)>0?1:-1;tx=b.x-Math.sin(ang)*5*s;tz=b.z+Math.cos(ang)*5*s;sp=3.8}
  if(b.cool<=0){b.cool=R(.35,.75);b.weapon='rifle';const dx=a.x-b.x,dy=a.y+1.3-(b.y+1.4),dz=a.z-b.z,L=Math.hypot(dx,dy,dz);b.model.g.rotation.y=face;fireWeapon(b,{pellets:1,spread:.028+L*.0016,range:60,dmg:9},b.x,b.y+1.4,b.z,V(dx/L,dy/L,dz/L),.9)}}
 else{if(b.t<=0||Math.hypot(b.tx-b.x,b.tz-b.z)<2){let k=0;do{const a=Math.random()*6.28,r=R(20,70);b.tx=clamp(b.x+Math.cos(a)*r,-230,230);b.tz=clamp(b.z+Math.sin(a)*r,-230,230)}while(terrainH(b.tx,b.tz)<1&&k++<8);b.t=R(5,9)}tx=b.tx;tz=b.tz}
 const ang=Math.atan2(tz-b.z,tx-b.x),ox=b.x,oz=b.z;moveActor(b,Math.cos(ang)*sp*dt,Math.sin(ang)*sp*dt,true);
 if(Math.hypot(b.x-ox,b.z-oz)<sp*dt*.3){b.stuck+=dt;if(b.grounded&&b.stuck>.25){b.vy=7.5;b.grounded=false}if(b.stuck>1.2){b.t=0;b.stuck=0}}else b.stuck=0;
 stepVertical(b,dt);b.speed=Math.hypot(b.x-ox,b.z-oz)/dt;
 b.theta=face!==null?angTo(b.theta,face,dt*10):angTo(b.theta,Math.atan2(-Math.cos(ang),-Math.sin(ang)),dt*8);b.aimed=!!b.target;
 b.weapon='rifle';
 if(zd>zone.r)damage(b,zoneDps()*dt,null)}

// ---------- zone / camera
const stormTex=tex(256,16,(g,w,h)=>{g.clearRect(0,0,w,h);for(let x=0;x<w;x+=2){g.fillStyle=`rgba(255,255,255,${.25+Math.random()*.75})`;g.fillRect(x,0,2,h)}},[28,1]);
const storm=new T.Mesh(new T.CylinderGeometry(1,1,320,96,1,true),new T.MeshBasicMaterial({map:stormTex,color:0xa855ff,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false,fog:false}));storm.position.y=100;storm.visible=false;scene.add(storm);
const zoneDps=()=>[1,2,3,5,8,12][Math.min(5,zone.phase)];
function updateZone(dt){zone.age+=dt;if(!zone.shrinking){zone.timer-=dt;if(zone.timer<=0){zone.shrinking=true;zone.from=zone.r;zone.to=Math.max(12,zone.r*.6);zone.st=0;toast('The storm is closing in!')}}
 else{zone.st+=dt;const k=clamp(zone.st/32,0,1);zone.r=lerp(zone.from,zone.to,k);if(k>=1){zone.shrinking=false;zone.timer=24;zone.phase++}}
 storm.scale.set(zone.r,1,zone.r);storm.position.x=zone.x;storm.position.z=zone.z;stormTex.offset.x+=dt*.02;
 if(P.alive&&Math.hypot(P.x-zone.x,P.z-zone.z)>zone.r)damage(P,zoneDps()*dt,null);
 const m=Math.floor(Math.max(0,zone.timer)/60),s=Math.floor(Math.max(0,zone.timer)%60);$('zonetxt').textContent=zone.shrinking?'Storm shrinking · '+Math.round(zone.r)+' m':'Storm closes in '+m+':'+String(s).padStart(2,'0')}
function updateCamera(dt,idle){
 if(idle){const a=timeNow*.05;camera.position.set(TOWNS[0].x+Math.cos(a)*95,terrainH(TOWNS[0].x,TOWNS[0].z)+38,TOWNS[0].z+Math.sin(a)*95);camera.lookAt(TOWNS[0].x,terrainH(TOWNS[0].x,TOWNS[0].z)+4,TOWNS[0].z);return}
 const p=P,aim=mouse.aim&&p.state==='ground',dist=aim?2.2:p.state==='ground'?3.4:6,side=aim?.55:.9,pv=V(p.x,p.y+(p.state==='ground'?1.55:1.1),p.z);
 const f=V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)),r=V(Math.cos(yaw),0,-Math.sin(yaw));
 let d=dist;for(let k=dist;k>.5;k-=.35){const x=pv.x-f.x*k+r.x*side,y=pv.y-f.y*k,z=pv.z-f.z*k+r.z*side;let bad=y<terrainH(x,z)+.4;if(!bad)for(const c of cols)if(x>c.minx&&x<c.maxx&&z>c.minz&&z<c.maxz&&y>c.miny&&y<c.maxy){bad=true;break}if(!bad)break;d=k-.35}
 d=Math.max(.6,d);camera.position.set(pv.x-f.x*d+r.x*side*(d/dist),pv.y-f.y*d,pv.z-f.z*d+r.z*side*(d/dist));
 camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
 const fov=(aim?52:p.state==='air'?85:70)+(S.fov-70)*(aim?.4:1);if(Math.abs(camera.fov-fov)>.1){camera.fov=lerp(camera.fov,fov,dt*8);camera.updateProjectionMatrix()}}

// ---------- HUD
const slotDefs=[{k:'1',n:'Pickaxe'},{k:'2',n:'Rifle'},{k:'3',n:'Shotgun'},{k:'Z',n:'Wall'},{k:'X',n:'Floor'},{k:'C',n:'Ramp'}];
slotDefs.forEach((s,i)=>{const d=document.createElement('div');d.className='slot';d.innerHTML='<kbd>'+s.k+'</kbd><span>'+s.n+'</span><small></small>';$('hotbar').appendChild(d)});
const slotEls=[...$('hotbar').children],hudC={};
function setTxt(id,v){if(hudC[id]!==v){hudC[id]=v;$(id).textContent=v}}
function updateHud(){const p=P;setTxt('hpt',Math.ceil(p.hp));setTxt('sht',Math.ceil(p.sh));$('hpb').style.transform='scaleX('+clamp(p.hp/100,0,1)+')';$('shb').style.transform='scaleX('+clamp(p.sh/100,0,1)+')';
 setTxt('wood',p.wood);setTxt('ammo',p.ammo);setTxt('alive',aliveCount());setTxt('elims',p.elims);
 slotEls.forEach((e,i)=>{const on=buildMode?i===3+['wall','floor','ramp'].indexOf(buildMode):i===sel;e.classList.toggle('sel',on);e.lastChild.textContent=i===1||i===2?p.ammo+' ammo':i>2?BCOST+' wood':''})}
const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=220;
{const g=mapBase.getContext('2d'),im=g.createImageData(220,220);for(let py=0;py<220;py++)for(let px=0;px<220;px++){const x=(px/220-.5)*HALF*2,z=(py/220-.5)*HALF*2,h=terrainH(x,z),i=(py*220+px)*4;let c;
 if(h<-3)c=[28,92,160];else if(h<.4)c=[58,148,214];else if(h<1.3)c=[218,200,140];else if(h>26)c=[150,150,146];else{const k=clamp(h/26,0,1);c=[84-k*30|0,150-k*40|0,60-k*10|0]}
 im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=255}g.putImageData(im,0,0);g.fillStyle='#fff';houses.forEach(h=>g.fillRect((h.x/HALF/2+.5)*220-2,(h.z/HALF/2+.5)*220-2,4,4))}
const mg=$('map').getContext('2d');
function drawMap(){const S=220/(HALF*2),w=220;mg.drawImage(mapBase,0,0);mg.save();mg.fillStyle='rgba(120,40,230,.5)';mg.beginPath();mg.rect(0,0,w,w);mg.arc((zone.x+HALF)*S,(zone.z+HALF)*S,zone.r*S,0,PI*2,true);mg.fill('evenodd');mg.strokeStyle='#fff';mg.lineWidth=2;mg.beginPath();mg.arc((zone.x+HALF)*S,(zone.z+HALF)*S,zone.r*S,0,PI*2);mg.stroke();
 mg.translate((P.x+HALF)*S,(P.z+HALF)*S);mg.rotate(Math.atan2(-Math.cos(yaw),-Math.sin(yaw)));mg.fillStyle='#ffe21f';mg.strokeStyle='#000';mg.lineWidth=2;mg.beginPath();mg.moveTo(9,0);mg.lineTo(-6,6);mg.lineTo(-3,0);mg.lineTo(-6,-6);mg.closePath();mg.fill();mg.stroke();mg.restore()}

// ---------- game flow
function randLand(minD,maxR){for(let i=0;i<60;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*maxR,x=Math.cos(a)*r,z=Math.sin(a)*r;if(terrainH(x,z)>1.5&&!blockedAt(x,z,terrainH(x,z)))return[x,z]}return[0,0]}
function clearWorld(){for(const b of builds)scene.remove(b.mesh);builds.length=0;for(let i=cols.length-1;i>=0;i--)if(cols[i].kind==='build')cols.splice(i,1);for(const i of items)scene.remove(i.m);items.length=0;for(const c of chests)scene.remove(c.g);chests.length=0;for(const b of bots)scene.remove(b.model.g);bots.length=0;if(P)scene.remove(P.model.g);if(ghost.m){scene.remove(ghost.m);ghost.m=null}$('feed').innerHTML=''}
function startGame(){clearWorld();
 houses.forEach(h=>{const lx=-3.2,lz=2.4;spawnChest(h.x+lx*h.co+lz*h.si,h.z-lx*h.si+lz*h.co,h.y+.02)});
 for(let i=0;i<14;i++){const [x,z]=randLand(0,200);spawnChest(x,z,terrainH(x,z))}
 for(let i=0;i<70;i++){const [x,z]=randLand(0,230);spawnItem(LOOT_T[Math.floor(Math.random()*LOOT_T.length)],x,z)}
 P=mkActor('You',false,PLAYER_OUT);const [sx,sz]=randLand(0,120);P.x=sx;P.z=sz;P.y=terrainH(sx,sz)+150;P.state='air';P.wood=100;P.ammo=90;P.vy=0;P.weapon='rifle';
 for(let i=0;i<11;i++){const b=mkActor(NAMES[i],true,OUTFITS[i%OUTFITS.length]);let p;do{p=randLand(0,215)}while(Math.hypot(p[0]-sx,p[1]-sz)<45);b.x=p[0];b.z=p[1];b.y=terrainH(b.x,b.z);b.sh=i%3===0?50:0;b.scan=Math.random();b.weapon='rifle';bots.push(b)}
 zone={x:0,z:0,r:250,from:250,to:150,st:0,timer:40,shrinking:false,phase:0,age:0};storm.visible=true;
 sel=1;buildMode=null;buildHeight=0;yaw=R(0,6.28);pitch=-.55;P.theta=yaw;playing=true;timeNow=0;$('menu').classList.add('hidden');$('hud').classList.add('on');$('hint').style.display='';
 toast('Skydive! Press SPACE to open your glider');lastGround=0;
 try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function endGame(win){playing=false;try{document.exitPointerLock()}catch(e){}$('hud').classList.remove('on');$('stormfx').style.opacity=0;
 const pl=aliveCount()+(win?0:0);
 $('mtitle').innerHTML=win?'#1 Victory<br><em>Royale!</em>':'#'+Math.max(1,pl+(P.alive?0:1)-0)+'<br><em>Eliminated.</em>';
 $('mdesc').textContent=win?'You were the last one standing. '+P.elims+' eliminations.':'You finished #'+Math.max(1,aliveCount()+1)+' with '+P.elims+' eliminations. Drop in and try a new strategy.';
 $('start').textContent='Drop again';$('menu').classList.remove('hidden')}
$('start').addEventListener('click',startGame);

// ---------- input
function actionForCode(code){return Object.keys(binds).find(action=>binds[action]===code)}
function keyLabel(code){const names={Space:'SPACE',ShiftLeft:'LEFT SHIFT',ShiftRight:'RIGHT SHIFT',ControlLeft:'LEFT CTRL',ControlRight:'RIGHT CTRL',AltLeft:'LEFT ALT',AltRight:'RIGHT ALT'};if(names[code])return names[code];return code.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Arrow/,'ARROW ').toUpperCase()}
function refreshBindButtons(){document.querySelectorAll('[data-bind]').forEach(b=>{const action=b.dataset.bind;b.textContent=listeningForBind===action?'PRESS A KEY':keyLabel(binds[action])})}
document.querySelectorAll('[data-bind]').forEach(b=>b.addEventListener('click',()=>{listeningForBind=b.dataset.bind;refreshBindButtons();toast('Press a key for '+b.dataset.bind)}));
addEventListener('keydown',e=>{if(listeningForBind){e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){listeningForBind=null;refreshBindButtons();return}const duplicate=Object.keys(binds).find(a=>a!==listeningForBind&&binds[a]===e.code);if(duplicate){toast('That key is already used');return}binds[listeningForBind]=e.code;S.binds=Object.assign({},binds);try{localStorage.setItem('stormSettings',JSON.stringify(S))}catch(_){}listeningForBind=null;refreshBindButtons();return}},true);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown'].includes(k))e.preventDefault();if(e.repeat)return;const action=actionForCode(e.code);if(action==='forward')keys.forward=true;if(action==='backward')keys.backward=true;if(action==='left')keys.left=true;if(action==='right')keys.right=true;if(action==='sprint')keys.sprint=true;if(!playing||!P)return;
 if(action==='jump')keys.spacePressed=true;
 if(action==='pickaxe'){sel=0;buildMode=null}if(action==='rifle'){sel=1;buildMode=null}if(action==='shotgun'){sel=2;buildMode=null}
 if(action==='wall'||action==='floor'||action==='ramp'){buildMode=buildMode===action?null:action;buildHeight=0;if(buildMode)toast('Build height: ground level · Scroll to raise')}
 if(action==='interact'&&P.nearChest)openChest(P.nearChest)});
addEventListener('keyup',e=>{const action=actionForCode(e.code);if(action==='forward')keys.forward=false;if(action==='backward')keys.backward=false;if(action==='left')keys.left=false;if(action==='right')keys.right=false;if(action==='sprint')keys.sprint=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=mouse.aim=false});
stage.addEventListener('mousedown',e=>{if(!playing)return;if(!mouse.locked){try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(_){}}if(e.button===0){mouse.down=true;mouse.pressed=true}if(e.button===2)mouse.aim=true});
addEventListener('mouseup',e=>{if(e.button===0)mouse.down=false;if(e.button===2)mouse.aim=false});
stage.addEventListener('contextmenu',e=>e.preventDefault());
stage.addEventListener('wheel',e=>{if(!playing||!buildMode)return;e.preventDefault();const dir=e.deltaY<0?1:-1;const next=clamp(buildHeight+dir*BUILD_GRID_SIZE,0,MAX_BUILD_HEIGHT);if(next!==buildHeight){buildHeight=next;toast('Build height: '+buildHeight+' units')}},{passive:false});
addEventListener('mousemove',e=>{if(mouse.locked){yaw-=e.movementX*.0023*S.sens;pitch=clamp(pitch-e.movementY*.0023*S.sens*(S.inv?-1:1),-1.2,1.2)}mouse.nx=(e.clientX/innerWidth-.5)*2;mouse.ny=(e.clientY/innerHeight-.5)*2});
document.addEventListener('pointerlockchange',()=>{mouse.locked=document.pointerLockElement===canvas;$('hint').style.display=mouse.locked?'none':''});


// ---------- settings
function applySettings(){
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,[1,1.25,1.75][S.q]));renderer.setSize(stage.clientWidth||innerWidth,stage.clientHeight||innerHeight,false);
 sun.castShadow=S.q>0;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
 camera.fov=S.fov;camera.updateProjectionMatrix();
 $('mapbox').style.display=S.map?'':'none';$('counts').style.top='';$('hint').style.visibility=S.hint?'':'hidden';
 try{localStorage.setItem('stormSettings',JSON.stringify(S))}catch(e){}}
const SF=[['s_sens','sens',v=>(+v).toFixed(2)+'x'],['s_fov','fov',v=>v+'°'],['s_vol','vol',v=>Math.round(v*100)+'%']];
function syncUI(){for(const [id,k,f] of SF){$(id).value=S[k];$(id).nextElementSibling.textContent=f(S[k])}
 refreshBindButtons();$('s_inv').checked=S.inv;$('s_map').checked=S.map;$('s_hint').checked=S.hint;$('s_diff').value=String(S.diff);$('s_q').value=String(S.q)}
for(const [id,k,f] of SF)$(id).addEventListener('input',e=>{S[k]=+e.target.value;e.target.nextElementSibling.textContent=f(S[k]);applySettings();if(k==='vol')sfx('hurt',.3)});
$('s_inv').onchange=e=>{S.inv=e.target.checked;applySettings()};
$('s_map').onchange=e=>{S.map=e.target.checked;applySettings()};
$('s_hint').onchange=e=>{S.hint=e.target.checked;applySettings()};
$('s_diff').onchange=e=>{S.diff=+e.target.value;applySettings()};
$('s_q').onchange=e=>{S.q=+e.target.value;applySettings()};
function openSet(){syncUI();if(playing){paused=true;try{document.exitPointerLock()}catch(e){}}$('set').classList.add('on')}
function closeSet(){$('set').classList.remove('on');if(paused){paused=false;last=performance.now();try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}}
$('setbtn').onclick=openSet;$('gear').onclick=openSet;$('sdone').onclick=closeSet;
$('sreset').onclick=()=>{S=Object.assign({},DEF,{binds:Object.assign({},DEFAULT_BINDS)});Object.assign(binds,DEFAULT_BINDS);listeningForBind=null;syncUI();applySettings()};
addEventListener('keydown',e=>{if(e.key==='Tab'&&playing){e.preventDefault();$('set').classList.contains('on')?closeSet():openSet()}else if(e.key==='Escape'&&$('set').classList.contains('on'))closeSet()},true);
$('set').addEventListener('mousedown',e=>e.stopPropagation());
applySettings();

// ---------- loop
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||0,.05);last=now;if(paused){renderer.render(scene,camera);return}timeNow+=dt;
 if(playing&&P){updatePlayer(dt);for(const b of bots)updateBot(b,dt);updateZone(dt);
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;f.vy-=12*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;if(f.life<=0){scene.remove(f.m);fx.splice(i,1)}}
  for(let i=tracers.length-1;i>=0;i--){tracers[i].life-=dt;if(tracers[i].life<=0){scene.remove(tracers[i].m);tracers.splice(i,1)}}
  for(const a of allActors())if(a.alive)poseActor(a,dt);
  updateGhost();updateCamera(dt,false);updateHud();drawMap();
  sun.target.position.set(P.x,P.y,P.z);sun.position.set(P.x+sunDir.x*150,P.y+sunDir.y*150,P.z+sunDir.z*150)}
 else{updateCamera(dt,true);sun.target.position.set(camera.position.x,0,camera.position.z);sun.position.copy(sun.target.position).addScaledVector(sunDir,150);
  for(let i=fx.length-1;i>=0;i--){scene.remove(fx[i].m);fx.splice(i,1)}}
 sky.position.copy(camera.position);renderer.render(scene,camera)}
requestAnimationFrame(frame);
})();
