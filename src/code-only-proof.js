import * as THREE from "three";
import { createWayfinder } from "./wayfinder.js";
import { sampleFlight } from "./flight-sequence.js";
import { createPaperWorld } from "./paper-world.js";
import { createHorizonBeacon } from "./horizon-beacon.js";
import { createAtmosphere } from "./atmosphere.js";

const mount = document.querySelector("#scene");
const motionButton = document.querySelector("#motion");
const replayButton = document.querySelector("#replay");
const shotLabel = document.querySelector("#shot-label");
const storyLine = document.querySelector("#story-line");
const filmTitle = document.querySelector(".film-title");
const endCard = document.querySelector("#end-card");
const soundButton = document.querySelector("#sound-toggle");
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
// Cap internal resolution for a stable frame rate on 6 GB GPUs and integrated displays.
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = true;
mount.appendChild(renderer.domElement);

const mat = (color, roughness = 1, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...extra });

scene.add(new THREE.HemisphereLight("#dcecf0", "#354657", 1.25));
const key = new THREE.DirectionalLight("#ffd9a5", 2.45);
key.position.set(-9, 15, 9);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -19; key.shadow.camera.right = 19;
key.shadow.camera.top = 17; key.shadow.camera.bottom = -13;
key.shadow.normalBias = 0.045;
key.shadow.bias = -0.00012;
key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight("#8ac8d4", 0.82);
rim.position.set(10, 7, -12);
scene.add(rim);
const fill = new THREE.DirectionalLight("#9bbbd0", 0.32);
fill.position.set(4, 5, 12);
scene.add(fill);

// Dawn sun and a subtle halo, both procedural.
const sunMaterial = new THREE.MeshBasicMaterial({ color: "#ffe6b6", transparent: true, opacity: 0.82, depthWrite: false });
const sun = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), sunMaterial);
sun.position.set(-10, 12, -24);
scene.add(sun);
const haloMaterial = new THREE.MeshBasicMaterial({ color: "#f6d9ad", transparent: true, opacity: 0.12, depthWrite: false });
const halo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), haloMaterial);
halo.position.copy(sun.position); halo.position.z -= 0.05; scene.add(halo);

// Ground plane.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat("#9eaf87"));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; ground.receiveShadow = true; scene.add(ground);

// Expanded layered-paper environment: distant ridges, forest walls, cliffs and riverbank details.
const paperWorld = createPaperWorld(THREE, scene);
const horizonBeacon = createHorizonBeacon(THREE, scene);
const atmosphere = createAtmosphere(THREE, scene);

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

// A winding river built as layered paper ribbons rather than a rounded tube.
const riverCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-19, 0.035, 8), new THREE.Vector3(-12, 0.035, 5),
  new THREE.Vector3(-7, 0.035, 7), new THREE.Vector3(-1, 0.035, 3),
  new THREE.Vector3(6, 0.035, 4), new THREE.Vector3(12, 0.035, -1),
  new THREE.Vector3(20, 0.035, -2)
]);
function paperRibbon(curve, width, color, yOffset = 0) {
  const segments = 120;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const taper = 0.72 + 0.28 * Math.sin(Math.PI * t);
    const half = width * taper * 0.5;
    positions.push(
      point.x + normal.x * half, yOffset, point.z + normal.z * half,
      point.x - normal.x * half, yOffset, point.z - normal.z * half
    );
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color, roughness: 1, flatShading: true, side: THREE.DoubleSide
  }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
paperRibbon(riverCurve, 3.05, "#8eaa91", 0.012); // raised moss-paper riverbanks
paperRibbon(riverCurve, 2.35, "#5f9eaa", 0.027); // blue-green water
paperRibbon(riverCurve, 0.22, "#b5d0c5", 0.041); // narrow folded highlight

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

// Wayfinder is a separately-built procedural character. Its geometry is intentionally
// layered and silhouette-led; no imported meshes or textures are used.
const wayfinder = createWayfinder(THREE);
const bird = wayfinder.root;
bird.scale.setScalar(1.22);
bird.position.set(0, 5.2, -2);
scene.add(bird);

// A few glowing drifting motes to make the spirit feel alive.
const motes=[];
let moteSeed = 731;
const seededRandom = () => { moteSeed = (moteSeed * 16807) % 2147483647; return (moteSeed - 1) / 2147483646; };
for(let i=0;i<34;i++){
  const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.035+(i%3)*.012,1),new THREE.MeshBasicMaterial({color:i%3===0?"#ffe2a4":"#d7e8d8"}));
  m.position.set((seededRandom()-.5)*16,2+seededRandom()*7,-1-seededRandom()*13); scene.add(m);
  motes.push({m,baseY:m.position.y,phase:seededRandom()*6.28,speed:.25+seededRandom()*.35});
}

// Procedural film soundscape. Audio is created only after the viewer presses Enable sound,
// respecting browser autoplay rules. No external audio files or copyrighted recordings are used.
function createFilmSoundscape() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const noiseBuffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  let seed = 1947;
  for (let i = 0; i < noiseData.length; i++) {
    seed = (seed * 16807) % 2147483647;
    noiseData[i] = (seed / 1073741823.5) - 1;
  }
  const windSource = context.createBufferSource();
  windSource.buffer = noiseBuffer;
  windSource.loop = true;
  const windLow = context.createBiquadFilter();
  windLow.type = "lowpass";
  windLow.frequency.value = 480;
  const windHigh = context.createBiquadFilter();
  windHigh.type = "highpass";
  windHigh.frequency.value = 85;
  const windGain = context.createGain();
  windGain.gain.value = 0.12;
  windSource.connect(windLow).connect(windHigh).connect(windGain).connect(master);
  windSource.start();

  const windLfo = context.createOscillator();
  const windDepth = context.createGain();
  windLfo.frequency.value = 0.075;
  windDepth.gain.value = 0.035;
  windLfo.connect(windDepth).connect(windGain.gain);
  windLfo.start();

  const drone = context.createGain();
  drone.gain.value = 0.42;
  const droneFilter = context.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.value = 360;
  droneFilter.connect(drone).connect(master);
  [110, 164.81, 220].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const voiceGain = context.createGain();
    oscillator.type = index === 1 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    voiceGain.gain.value = [0.026, 0.014, 0.009][index];
    oscillator.connect(voiceGain).connect(droneFilter);
    oscillator.start();
  });

  const wingSource = context.createBufferSource();
  wingSource.buffer = noiseBuffer;
  wingSource.loop = true;
  const wingFilter = context.createBiquadFilter();
  wingFilter.type = "bandpass";
  wingFilter.frequency.value = 760;
  wingFilter.Q.value = 0.55;
  const wingGain = context.createGain();
  wingGain.gain.value = 0;
  wingSource.connect(wingFilter).connect(wingGain).connect(master);
  wingSource.start();

  function beaconChime() {
    const now = context.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = now + index * 0.16;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(0.075 / (1 + index * 0.35), start + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 2.1);
      oscillator.connect(envelope).connect(master);
      oscillator.start(start);
      oscillator.stop(start + 2.2);
    });
  }

  return {
    context,
    setEnabled(enabled) {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(enabled ? 0.72 : 0, now, 0.45);
    },
    setWingMotion(amount) {
      wingGain.gain.setTargetAtTime(Math.max(0, Math.min(1, amount)) * 0.075, context.currentTime, 0.09);
    },
    beaconChime
  };
}

let filmAudio = null;
let soundEnabled = false;
let beaconChimePlayed = false;
if (soundButton) soundButton.addEventListener("click", async () => {
  if (!filmAudio) filmAudio = createFilmSoundscape();
  if (!filmAudio) {
    soundButton.textContent = "Audio unavailable";
    soundButton.disabled = true;
    return;
  }
  soundEnabled = !soundEnabled;
  if (soundEnabled) await filmAudio.context.resume();
  filmAudio.setEnabled(soundEnabled);
  soundButton.textContent = soundEnabled ? "Sound on" : "Enable sound";
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
});

// A choreographed 36-second flight: awakening, launch, discovery, and crossing the horizon.
const clock = new THREE.Clock();
const smoothstep=(value,a,b)=>{const x=Math.max(0,Math.min(1,(value-a)/(b-a)));return x*x*(3-2*x);};
let playing = true;
let elapsed = 0;
const cameraTarget = new THREE.Vector3();
const cameraAim = new THREE.Vector3(0, 4, -3);
const cameraPosition = new THREE.Vector3();
motionButton.addEventListener("click",()=>{
  if (elapsed >= 36) {
    elapsed = 0;
    beaconChimePlayed = false;
    if (endCard) endCard.classList.remove("visible");
    if (filmTitle) filmTitle.classList.remove("dismissed");
  }
  playing=!playing;
  motionButton.textContent=playing?"Pause motion":(elapsed >= 36?"Replay film":"Resume motion");
});
if (replayButton) replayButton.addEventListener("click",()=>{elapsed=0; beaconChimePlayed=false; playing=true; motionButton.textContent="Pause motion"; if(endCard) endCard.classList.remove("visible"); if(filmTitle) filmTitle.classList.remove("dismissed");});
let raf = 0;
function animate(){
  raf=requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),0.05);
  if(playing) elapsed = Math.min(36, elapsed + dt);
  if(elapsed >= 36 && playing) {
    playing = false;
    motionButton.textContent = "Replay film";
  }
  const pose=sampleFlight(elapsed);
  const time=elapsed;

  bird.position.set(pose.x,pose.y,pose.z);
  bird.rotation.set(pose.pitch,Math.PI+pose.heading,pose.bank);
  wayfinder.update(time);

  // Flight performance: a quick power stroke, slower recovery, and independently flexing primaries.
  // The downstroke is fast and forceful; the upstroke is slower and folds the primaries.
  // Asymmetric wing cycle: a fast, forceful downstroke and a slower folding recovery.
  const cycle=(time*2.05)%1;
  const strokePhase=cycle<0.34
    ? cycle/0.34
    : 1-(cycle-0.34)/0.66;
  const powerStroke=cycle<0.34
    ? 1-Math.pow(1-strokePhase,2.35)
    : Math.pow(Math.max(0,strokePhase),1.45);
  const recovery=1-powerStroke;
  const flap=pose.flap;
  // Emotional performance beats: hesitation, recognition, wonder, then resolve.
  const remembering = smoothstep(time, 17.7, 18.35) * (1 - smoothstep(time, 19.35, 20.15));
  const wonder = smoothstep(time, 22.1, 23.1) * (1 - smoothstep(time, 25.1, 26.2));
  const resolve = smoothstep(time, 31.8, 33.4);
  const wingEffort=flap*(0.82+0.18*Math.sin(time*0.7+0.4))*(1 - wonder*0.22);
  if (filmAudio && soundEnabled) {
    filmAudio.setWingMotion(playing ? flap * (0.25 + 0.75 * powerStroke) : 0);
    if (time >= 26 && !beaconChimePlayed) {
      filmAudio.beaconChime();
      beaconChimePlayed = true;
    }
  }
  const crouch=1-smoothstep(time,0.55,1.15);
  const airborne=smoothstep(time,1.0,2.65);
  // Absolute pose prevents frame-by-frame accumulation while keeping the breathing offset.
  wayfinder.rig.position.y = Math.sin(time*2.1)*0.035 - 0.13*crouch + 0.025*Math.sin(time*12)*airborne;
  const flightBob = Math.sin(time*4.1+0.3)*0.035*airborne*flap;
  wayfinder.rig.position.y += flightBob;
  wayfinder.rig.rotation.x = 0.13*crouch - 0.035*airborne + 0.025*powerStroke*flap;
  wayfinder.rig.rotation.z = -pose.bank*0.075 + Math.sin(time*2.05)*0.012*airborne;
  wayfinder.wings.forEach(({shoulder,upper,elbow,side,primaries,secondaries})=>{
    const down=powerStroke;
    const tipFan = smoothstep(flap, 0.35, 0.95);
    // Shoulder leads the stroke; elbow and primaries lag slightly behind it.
    shoulder.rotation.z=side*(0.035-(1.02*down+0.12*recovery)*wingEffort);
    shoulder.rotation.x=side*(0.035+0.11*down*wingEffort);
    shoulder.rotation.y=side*(0.045+0.075*recovery*wingEffort);
    upper.rotation.z=0.045+(0.48*down-0.15*recovery)*wingEffort;
    upper.rotation.x=0.025+0.07*down*wingEffort;
    elbow.rotation.z=0.015+(0.31*down-0.13*recovery)*wingEffort;
    elbow.rotation.x=0.035+0.09*recovery*wingEffort;
    primaries.forEach((feather,i)=>{
      const fan=(i/9);
      feather.rotation.z=-0.09-fan*0.2-(0.13*down-0.045*recovery)*wingEffort-fan*tipFan*0.055;
      feather.rotation.x=(recovery*0.105-down*0.035)*wingEffort+fan*0.022*Math.sin(time*2.05+side);
    });
    secondaries.forEach((feather,i)=>{
      const fan=i/8;
      feather.rotation.z=-0.12-fan*0.035+(0.035*down-0.018*recovery)*wingEffort;
      feather.rotation.x=0.025+0.045*recovery*wingEffort;
    });
  });
  // Legs push away from the ground, then draw back into a streamlined flight tuck.
  wayfinder.legs.forEach(({leg,foot,side})=>{
    leg.rotation.x=-0.12*airborne+0.20*crouch;
    leg.rotation.z=side*(0.03+0.035*Math.sin(time*4))*airborne;
    foot.rotation.x=0.22*airborne-0.08*crouch;
  });
  // Tail spreads slightly on launch and trims the body during glide and turns.
  wayfinder.tail.rotation.x=0.035+Math.sin(time*1.4)*0.025+0.055*crouch-0.025*airborne;
  wayfinder.tail.rotation.y=pose.bank*0.12;
  wayfinder.tail.rotation.z=-pose.bank*0.22;
  // Head leads the turn, then settles; tiny pitch changes keep the gaze alive.
  const beaconGaze = wonder * 0.24 + resolve * 0.12;
  const gazeTarget = pose.look - remembering * 0.18 + beaconGaze;
  const gazeAnticipation = THREE.MathUtils.damp(wayfinder.head.rotation.y, gazeTarget, 5.5, dt);
  wayfinder.head.rotation.y=gazeAnticipation;
  wayfinder.head.rotation.x=pose.pitch*0.24 + Math.sin(time*1.25)*0.018 - powerStroke*0.018*flap - wonder*0.075 - resolve*0.035;
  wayfinder.head.rotation.z=-pose.bank*0.12 + Math.sin(time*0.8)*0.012 + remembering*0.035;

  // Two natural blinks in the loop, with a soft close-and-open envelope.
  const blinkPulse = (center, width) => {
    const distance = Math.abs(time - center);
    return 1 - smoothstep(distance, width*0.45, width);
  };
  const blink = Math.max(
    blinkPulse(3.25, 0.19),
    blinkPulse(11.65, 0.17),
    blinkPulse(19.1, 0.2),
    blinkPulse(29.25, 0.18)
  );
  wayfinder.eyes.forEach(eye => { eye.scale.y = 1 - blink*0.88; });
  const beakBreath = Math.max(0, Math.sin(time*1.6+0.5))*0.018;
  // A brief silent call back toward home gives the remembered glance a visible response.
  const call = smoothstep(time, 18.35, 18.52) * (1 - smoothstep(time, 19.05, 19.28));
  wayfinder.lowerBeak.rotation.x = -Math.PI/2 - beakBreath - call*0.16;

  // Dawn warmth slowly gives way to a clearer, brighter horizon as the beacon awakens.
  const dawnLightPulse = 0.5 + 0.5 * Math.sin(time * 0.16);
  key.intensity = 2.25 + dawnLightPulse * 0.22 + smoothstep(time, 22, 30) * 0.28;
  rim.intensity = 0.72 + smoothstep(time, 22, 30) * 0.32;
  sunMaterial.opacity = 0.72 + dawnLightPulse * 0.12;
  haloMaterial.opacity = 0.075 + dawnLightPulse * 0.045 + smoothstep(time, 24, 30) * 0.035;
  paperWorld.update(time);
  horizonBeacon.update(time);
  atmosphere.update(time);
  clouds.forEach(({g,x,y,phase})=>{
    g.position.x=x+Math.sin(time*.12+phase)*.65;
    g.position.y=y+Math.sin(time*.42+phase)*.12;
  });
  treeGroups.forEach((g,i)=>{g.rotation.z=Math.sin(time*.8+i)*.012;});
  motes.forEach(({m,baseY,phase,speed})=>{
    m.position.y=baseY+Math.sin(time*speed+phase)*.35;
    m.position.x+=Math.sin(time*.2+phase)*.0008;
  });

  // Authored camera language: each shot has a composition, lens, and restrained roll.
  // Offsets are relative to the bird; the slow camera easing avoids robotic snapping.
  const cameraShots = [
    { start:0,    end:1.35, name:"ESTABLISHING SHOT", position:[0,7.2,19], target:[0,2.5,-6], fov:38, roll:0 },
    { start:1.35, end:5,    name:"LOW-ANGLE TAKE-OFF", position:[-7,1.2,6], target:[0,0,-2], fov:43, roll:-0.012 },
    { start:5,    end:9,    name:"SIDE TRACKING", position:[-9,1.4,0.8], target:[0,0,-4], fov:36, roll:-0.018 },
    { start:9,    end:12,   name:"THREE-QUARTER TURN", position:[5,2.4,7], target:[0,0,-3], fov:40, roll:0.018 },
    { start:12,   end:15,   name:"WIDE AERIAL", position:[0,9,11], target:[0,0,-5], fov:48, roll:0 },
    { start:15,   end:22,   name:"GLIDE CLOSE-UP", position:[4.6,1.7,7.2], target:[0,0,-3.2], fov:33, roll:0 },
    { start:22,   end:26,   name:"A LIGHT BEYOND THE RIDGE", position:[0,5.5,15], target:[0,1,-13], fov:39, roll:0 },
    { start:26,   end:30,   name:"THE BEACON REVEALED", position:[-7,2.5,8], target:[0,1,-22], fov:34, roll:-0.01 },
    { start:30,   end:33,   name:"CIRCLING THE LIGHT", position:[7,2.8,7], target:[0,0,-3], fov:41, roll:0.025 },
    { start:33,   end:36,   name:"BEYOND THE HORIZON", position:[0,4.2,11], target:[0,0,-8], fov:31, roll:0 }
  ];

  const storyCues = [
    { start:0, end:5, line:"Somewhere between the silence and the sky, a journey begins." },
    { start:5, end:12, line:"A small spirit follows a light it cannot yet understand." },
    { start:12, end:18, line:"The wind carries it farther than fear ever could." },
    { start:18, end:22, line:"For a moment, the little spirit looks back." },
    { start:22, end:26, line:"A distant light answers its silent call." },
    { start:26, end:30, line:"The old beacon remembers its name." },
    { start:30, end:33, line:"It circles once — not to return, but to choose." },
    { start:33, end:36.1, line:"And then, it flies beyond." }
  ];
  const shotIndex=Math.max(0,cameraShots.findIndex((shot,i)=>time>=shot.start && (time<shot.end+0.45 || i===cameraShots.length-1)));
  const shot=cameraShots[shotIndex];
  const nextShot=cameraShots[Math.min(shotIndex+1,cameraShots.length-1)];
  const blend=smoothstep(time,shot.end-0.45,shot.end+0.45);
  const offset=(a,b)=>new THREE.Vector3(
    THREE.MathUtils.lerp(a[0],b[0],blend),
    THREE.MathUtils.lerp(a[1],b[1],blend),
    THREE.MathUtils.lerp(a[2],b[2],blend)
  );
  const activePosition=offset(shot.position,nextShot.position);
  const activeTarget=offset(shot.target,nextShot.target);
  cameraPosition.set(pose.x+activePosition.x,pose.y+activePosition.y,pose.z+activePosition.z);

  // Shot-specific composition keeps the subject readable while preserving the world around it.
  const framing = [
    [0, 0.25, 0], [0, 0.12, 0], [0, 0.18, 0],
    [0.18, 0.2, 0], [0, 0.55, 0], [0.12, 0.28, 0],
    [0, 0.42, 0], [0, 0.3, 0], [0, 0.32, 0], [0, 0.48, 0]
  ][shotIndex];
  cameraTarget.set(
    pose.x+activeTarget.x+framing[0],
    pose.y+activeTarget.y+framing[1],
    pose.z+activeTarget.z+framing[2]
  );
  // Ease the point of attention independently from the camera body to avoid mechanical pans.
  cameraAim.lerp(cameraTarget, 1-Math.exp(-dt*3.1));
  camera.position.lerp(cameraPosition,1-Math.exp(-dt*2.35));
  camera.lookAt(cameraAim);
  const lensFov = THREE.MathUtils.lerp(shot.fov, nextShot.fov, blend);
  camera.fov = THREE.MathUtils.damp(camera.fov, lensFov, 2.2, dt);
  camera.updateProjectionMatrix();
  camera.rotation.z = THREE.MathUtils.lerp(shot.roll, nextShot.roll, blend);
  if(shotLabel) shotLabel.textContent=shot.name;
  if(filmTitle) filmTitle.classList.toggle("dismissed", time > 4.2);
  if(endCard) endCard.classList.toggle("visible", time >= 34.2);
  const cue = storyCues.find(item => time >= item.start && time < item.end);
  if(storyLine) {
    storyLine.textContent = cue ? cue.line : "";
    storyLine.classList.toggle("visible", Boolean(cue) && time > 0.7);
  }
  renderer.render(scene,camera);
}
animate();

function resize(){
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35)); renderer.setSize(innerWidth,innerHeight);
}
addEventListener("resize",resize);
if(import.meta.hot){
  import.meta.hot.dispose(()=>{
    cancelAnimationFrame(raf); removeEventListener("resize",resize);
    renderer.dispose(); renderer.domElement.remove();
  });
}
