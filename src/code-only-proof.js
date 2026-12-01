import * as THREE from "three";

const mount = document.querySelector("#scene");
const motionButton = document.querySelector("#motion");
if (!mount) throw new Error("Scene mount not found");

// Every visible object below is constructed from Three.js geometry and materials.
// No model files, image textures, fonts, or downloaded assets are used.

const scene = new THREE.Scene();
scene.background = new THREE.Color("#9bb9c7");
scene.fog = new THREE.FogExp2("#9bb9c7", 0.012);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 8.5, 25);
camera.lookAt(0, 4, -3);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

const mat = (color, roughness = 1, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...extra });

scene.add(new THREE.HemisphereLight("#e5f3f3", "#43566a", 1.8));
const key = new THREE.DirectionalLight("#ffe1b0", 3.1);
key.position.set(-9, 15, 9);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -24; key.shadow.camera.right = 24;
key.shadow.camera.top = 22; key.shadow.camera.bottom = -18;
key.shadow.normalBias = 0.035;
scene.add(key);
const rim = new THREE.DirectionalLight("#8ac8d4", 1.1);
rim.position.set(10, 7, -12);
scene.add(rim);

// Dawn sun and a subtle halo, both procedural.
const sun = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), new THREE.MeshBasicMaterial({ color: "#ffe6b6" }));
sun.position.set(-10, 12, -24);
scene.add(sun);
const halo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ color: "#f6d9ad", transparent: true, opacity: 0.12, depthWrite: false }));
halo.position.copy(sun.position); halo.position.z -= 0.05; scene.add(halo);

// Ground plane.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat("#9eaf87"));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; ground.receiveShadow = true; scene.add(ground);

// Triangulated folded-paper mountain silhouettes with contrasting facets.
function mountain(x, y, z, width, height, color, seed = 1) {
  const positions = [
    -width/2, 0, 0,  0, height, 0,  width/2, 0, 0,
    -width/2, 0, 0,  width/2, 0, 0,  0, height*0.48, -0.22,
    0, height, 0,  width/2, 0, 0,  0, height*0.48, -0.22
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  const group = new THREE.Group();
  const base = new THREE.Mesh(g, mat(color, 1, { side: THREE.DoubleSide }));
  base.castShadow = true; base.receiveShadow = true; group.add(base);
  const facet = new THREE.Mesh(new THREE.BufferGeometry(), mat(new THREE.Color(color).offsetHSL(0.025, -0.08, 0.1), 1, { side: THREE.DoubleSide }));
  const p = new Float32Array([0,height,0, width/2,0,0, 0,height*0.48,-0.22]);
  facet.geometry.setAttribute("position", new THREE.BufferAttribute(p,3)); facet.geometry.computeVertexNormals();
  group.add(facet);
  group.position.set(x,y,z); group.rotation.y = (seed % 3) * 0.025; scene.add(group);
  return group;
}
mountain(-16, 0, -25, 17, 11, "#799aa5", 1);
mountain(-3, 0, -28, 19, 14, "#6d8999", 2);
mountain(13, 0, -26, 18, 10, "#89a9a9", 3);
mountain(-21, 0, -19, 13, 7, "#a2b9a5", 2);
mountain(20, 0, -18, 14, 8, "#a9bea7", 1);

// A winding river made from a hand-shaped curve and a flattened tube.
const riverCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-19, 0.035, 8), new THREE.Vector3(-12, 0.035, 5),
  new THREE.Vector3(-7, 0.035, 7), new THREE.Vector3(-1, 0.035, 3),
  new THREE.Vector3(6, 0.035, 4), new THREE.Vector3(12, 0.035, -1),
  new THREE.Vector3(20, 0.035, -2)
]);
const river = new THREE.Mesh(new THREE.TubeGeometry(riverCurve, 100, 1.05, 10, false), mat("#73aeb9"));
river.scale.y = 0.08; river.receiveShadow = true; scene.add(river);

// Paper trees: stacked polygonal layers, individually placed and shaded.
const treeGroups = [];
function tree(x, z, scale = 1, tint = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.25, 5), mat("#76543f"));
  trunk.position.y = 0.62; trunk.castShadow = true; g.add(trunk);
  const greens = ["#416b59", "#58836a", "#79a17a"];
  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i*0.19, 1.65, 5), mat(new THREE.Color(greens[i]).offsetHSL(tint, 0, 0)));
    crown.position.y = 1.25 + i*0.73; crown.rotation.y = (i%2)*0.35; crown.castShadow = true; g.add(crown);
  }
  g.position.set(x, 0, z); g.scale.setScalar(scale); scene.add(g); treeGroups.push(g);
}
[[-13,2,1.35],[-10,-2,.9],[-7,0,.75],[12,1,1.25],[15,-2,.9],[18,3,1.1],[-18,-4,.85],[8,-5,.7]].forEach(v => tree(...v));

// Bushes and flowers, made from low-poly primitives.
function flower(x,z,color) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,.55,5), mat("#527653")); stem.position.y=.27; g.add(stem);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    const petal=new THREE.Mesh(new THREE.SphereGeometry(.105,6,5),mat(color));
    petal.scale.set(1,.7,1); petal.position.set(Math.cos(a)*.13,.57,Math.sin(a)*.13); g.add(petal);
  }
  const core=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5),mat("#f4ce7c")); core.position.y=.58; g.add(core);
  g.position.set(x,0,z); scene.add(g);
}
for(let i=0;i<26;i++) flower(-11+(i%7)*.55, 4+Math.floor(i/7)*.7, ["#e7a0a1","#f0d08b","#c4acd9"][i%3]);

// Distant paper clouds: rounded folded clusters with gentle drifting motion.
const clouds=[];
function cloud(x,y,z,s=1){
  const g=new THREE.Group();
  const cmat=mat("#f7f0df");
  [[-.8,0,0,.62],[0,.18,0,.82],[.78,0,0,.58],[-.28,.35,0,.5]].forEach(([a,b,c,r])=>{
    const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),cmat);
    puff.position.set(a,b,c); g.add(puff);
  });
  g.position.set(x,y,z); g.scale.setScalar(s); scene.add(g);
  clouds.push({g,x,y,phase:clouds.length*1.7});
}
cloud(-12,10,-12,1.2); cloud(1,12,-17,.85); cloud(14,9,-10,1.05); cloud(22,12,-22,.8);

// The Wayfinder spirit bird — custom procedural geometry, not an imported model.
const bird = new THREE.Group();
const midnight = mat("#18394a");
const teal = mat("#276c76");
const tealLight = mat("#4b9292");
const gold = mat("#e6bd78");
const cream = mat("#f1e5c9");
const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.78, 2), midnight);
body.scale.set(1.05,.86,1.55); body.castShadow=true; bird.add(body);
const breast = new THREE.Mesh(new THREE.SphereGeometry(.58,10,8), cream);
breast.scale.set(.78,.75,.85); breast.position.set(0,-.2,.52); bird.add(breast);
const neck = new THREE.Mesh(new THREE.CylinderGeometry(.28,.43,.92,7), midnight);
neck.position.set(0,.55,.52); neck.rotation.x=-.28; bird.add(neck);
const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.48,2), midnight);
head.position.set(0,1.02,.83); head.castShadow=true; bird.add(head);
const crown = new THREE.Mesh(new THREE.ConeGeometry(.28,.72,5), gold);
crown.position.set(0,1.49,.78); crown.rotation.x=-.22; bird.add(crown);
const beak = new THREE.Mesh(new THREE.ConeGeometry(.19,.72,5), gold);
beak.rotation.x=Math.PI/2; beak.position.set(0,.9,1.38); bird.add(beak);
for(const side of [-1,1]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),new THREE.MeshBasicMaterial({color:"#f8d99a"}));
  eye.position.set(side*.39,1.1,1.13); bird.add(eye);
  const brow=new THREE.Mesh(new THREE.BoxGeometry(.24,.045,.08),gold);
  brow.position.set(side*.37,1.23,1.12); brow.rotation.z=side*-.16; bird.add(brow);
}
// Fan-shaped tail feathers.
for(let i=-2;i<=2;i++){
  const f=new THREE.Mesh(new THREE.ConeGeometry(.13,.95,5), i%2?teal:tealLight);
  f.rotation.x=-Math.PI/2; f.rotation.z=i*.16;
  f.position.set(i*.16,-.05,-1.45-Math.abs(i)*.04); bird.add(f);
}
// Each wing is a pivot with five tapered feather blades and a layered shoulder.
const wings=[];
for(const side of [-1,1]){
  const pivot=new THREE.Group(); pivot.position.set(side*.48,.35,-.08); bird.add(pivot);
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.43,8,6),teal); shoulder.scale.set(1.3,.55,1.05); pivot.add(shoulder);
  for(let i=0;i<5;i++){
    const feather=new THREE.Mesh(new THREE.ConeGeometry(.19,.95-i*.075,5),i%2?teal:tealLight);
    feather.rotation.z=side*.95; feather.rotation.x=Math.PI/2;
    feather.position.set(side*(.35+i*.2),-.02,-.18-i*.16); feather.castShadow=true; pivot.add(feather);
  }
  const upper=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.18),gold);
  upper.position.set(side*.42,.2,.02); upper.rotation.z=side*.18; pivot.add(upper);
  wings.push({pivot,side});
}
bird.scale.setScalar(1.22); bird.position.set(0,5.2,-2); scene.add(bird);

// A few glowing drifting motes to make the spirit feel alive.
const motes=[];
for(let i=0;i<34;i++){
  const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.035+(i%3)*.012,1),new THREE.MeshBasicMaterial({color:i%3===0?"#ffe2a4":"#d7e8d8"}));
  m.position.set((Math.random()-.5)*16,2+Math.random()*7,-1-Math.random()*13); scene.add(m);
  motes.push({m,baseY:m.position.y,phase:Math.random()*6.28,speed:.25+Math.random()*.35});
}

// Camera choreography: a slow, cinematic orbit and gradual push toward the bird.
const clock = new THREE.Clock();
let playing = true;
motionButton.addEventListener("click",()=>{playing=!playing; motionButton.textContent=playing?"Pause motion":"Resume motion";});
let raf = 0;
function animate(){
  raf=requestAnimationFrame(animate);
  const t=clock.getElapsedTime();
  const time=playing?t:clock.getElapsedTime();
  if(playing){
    bird.position.y=5.2+Math.sin(time*1.8)*.22;
    bird.rotation.z=Math.sin(time*1.8)*.045;
    bird.rotation.y=Math.sin(time*.55)*.16;
    wings.forEach(({pivot,side})=>{pivot.rotation.z=side*(.15+Math.sin(time*5.4)*.42);});
    clouds.forEach(({g,x,y,phase})=>{g.position.x=x+Math.sin(time*.12+phase)*.65;g.position.y=y+Math.sin(time*.42+phase)*.12;});
    treeGroups.forEach((g,i)=>{g.rotation.z=Math.sin(time*.8+i)*.012;});
    motes.forEach(({m,baseY,phase,speed})=>{m.position.y=baseY+Math.sin(time*speed+phase)*.35;m.position.x+=Math.sin(time*.2+phase)*.0008;});
  }
  const drift=playing?time:0;
  camera.position.x=Math.sin(drift*.11)*1.4;
  camera.position.y=8.1+Math.sin(drift*.35)*.12;
  camera.position.z=25-drift*.025;
  camera.lookAt(0,4.3,-2.5);
  renderer.render(scene,camera);
}
animate();

function resize(){
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6)); renderer.setSize(innerWidth,innerHeight);
}
addEventListener("resize",resize);
if(import.meta.hot){
  import.meta.hot.dispose(()=>{
    cancelAnimationFrame(raf); removeEventListener("resize",resize);
    renderer.dispose(); renderer.domElement.remove();
  });
}
