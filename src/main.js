import * as THREE from "three";
import "./style.css";

// -----------------------------------------------------------------------------
// Beyond the Horizon — scene foundation
// One scene, one renderer, one animation loop, and one resize handler.
// -----------------------------------------------------------------------------

const app = document.querySelector("#app");

if (!app) {
  throw new Error('Missing required application mount: <div id="app"></div>');
}

const scene = new THREE.Scene();
const skyColor = new THREE.Color("#b9d9e8");
scene.background = skyColor;
scene.fog = new THREE.Fog(skyColor, 18, 46);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0, 5.5, 14);
camera.lookAt(0, 2.5, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

// Shared paper material helper.
function paper(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    metalness: 0,
    flatShading: true
  });
}

// Lighting: soft sky fill and warm directional sunlight.
scene.add(new THREE.HemisphereLight("#eaf6ff", "#71866b", 1.7));

const sunlight = new THREE.DirectionalLight("#ffe5b5", 2.4);
sunlight.position.set(-6, 10, 7);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
sunlight.shadow.camera.left = -18;
sunlight.shadow.camera.right = 18;
sunlight.shadow.camera.top = 18;
sunlight.shadow.camera.bottom = -18;
sunlight.shadow.normalBias = 0.04;
scene.add(sunlight);

// Ground.
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  paper("#9bbd83")
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

// Layered folded-paper mountains.
function createMountain(x, height, width, z, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, height);
  shape.lineTo(width / 2, 0);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: false
  });
  const mountain = new THREE.Mesh(geometry, paper(color));
  mountain.position.set(x, 0, z);
  mountain.castShadow = true;
  mountain.receiveShadow = true;
  scene.add(mountain);
}

createMountain(-8, 6, 10, -7, "#91b8bd");
createMountain(0, 7, 12, -8, "#789da8");
createMountain(8, 5, 10, -7, "#a0c2c2");
createMountain(-4, 4, 8, -5, "#b0c9a4");
createMountain(6, 3.5, 8, -5, "#c2d1a4");

// Simple layered paper trees.
function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 1, 5),
    paper("#80583d")
  );
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  tree.add(trunk);

  [
    { y: 1.4, size: 1.15, color: "#507d57" },
    { y: 2.1, size: 0.9, color: "#709966" },
    { y: 2.75, size: 0.62, color: "#91b67a" }
  ].forEach(({ y, size, color }) => {
    const layer = new THREE.Mesh(
      new THREE.ConeGeometry(size, 1.5, 5),
      paper(color)
    );
    layer.position.y = y;
    layer.castShadow = true;
    tree.add(layer);
  });

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  scene.add(tree);
}

createTree(-7, 2, 1.2);
createTree(-5, 0, 0.85);
createTree(7, 1, 1.2);
createTree(5, -1, 0.9);
createTree(-9, -2, 0.8);
createTree(9, -3, 0.8);

// Floating paper clouds. Their original positions are retained for stable motion.
const clouds = [];

function createCloud(x, y, z, scale = 1) {
  const cloud = new THREE.Group();
  const cloudMaterial = paper("#fff8e9");

  [
    [-0.7, 0, 0, 0.65],
    [0, 0.2, 0, 0.8],
    [0.7, 0, 0, 0.6]
  ].forEach(([px, py, pz, size]) => {
    const piece = new THREE.Mesh(
      new THREE.SphereGeometry(size, 8, 6),
      cloudMaterial
    );
    piece.position.set(px, py, pz);
    cloud.add(piece);
  });

  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  scene.add(cloud);
  clouds.push({ object: cloud, startX: x, startY: y, phase: clouds.length });
}

createCloud(-5, 7, -4, 1.2);
createCloud(4, 8, -6, 0.9);
createCloud(9, 6, -5, 1);

// Sun disc.
const sun = new THREE.Mesh(
  new THREE.CircleGeometry(1.25, 32),
  new THREE.MeshBasicMaterial({ color: "#ffe3a2" })
);
sun.position.set(-7, 8, -9);
scene.add(sun);

// Winding river and sandy path, built as flattened tube ribbons.
function createRibbon(points, radius, color, height) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, height, z))
  );
  const geometry = new THREE.TubeGeometry(curve, 100, radius, 8, false);
  geometry.scale(1, 0.08, 1);

  const ribbon = new THREE.Mesh(geometry, paper(color));
  ribbon.receiveShadow = true;
  scene.add(ribbon);
  return ribbon;
}

createRibbon(
  [
    [-12, -1], [-7, -2], [-3, -1], [1, -3],
    [5, -2], [9, -4], [13, -3]
  ],
  0.8,
  "#78b9c6",
  0.05
);

createRibbon(
  [
    [-10, 5], [-6, 4], [-3, 5], [0, 3],
    [3, 3.5], [6, 2], [10, 2.5]
  ],
  0.42,
  "#e6c99a",
  0.09
);

// Small paper details.
function createRock(x, z, scale = 1) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.45, 0),
    paper("#a99c85")
  );
  rock.position.set(x, 0.18 * scale, z);
  rock.scale.set(scale, scale * 0.65, scale);
  rock.rotation.y = Math.random() * Math.PI;
  rock.castShadow = true;
  scene.add(rock);
}

createRock(-4, 1, 0.8);
createRock(-3.5, 1.4, 0.55);
createRock(4.5, 0, 0.9);
createRock(5, 0.5, 0.5);

function createFlower(x, z, petalColor) {
  const flower = new THREE.Group();

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.04, 0.65, 5),
    paper("#527c4e")
  );
  stem.position.y = 0.32;
  flower.add(stem);

  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.25, 5),
      paper(petalColor)
    );
    petal.position.set(
      Math.cos(angle) * 0.14,
      0.76,
      Math.sin(angle) * 0.14
    );
    petal.rotation.z = Math.PI / 2;
    flower.add(petal);
  }

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 6, 5),
    paper("#f6ce65")
  );
  center.position.y = 0.76;
  flower.add(center);

  flower.position.set(x, 0, z);
  scene.add(flower);
}

createFlower(-4, 2.5, "#e9a0a0");
createFlower(-3, 2.8, "#f5d17a");
createFlower(3.5, 1.5, "#c5a6df");
createFlower(4.5, 2, "#e9a0a0");

// Wooden footbridge.
function createBridge() {
  const bridge = new THREE.Group();
  const wood = paper("#a8754e");
  const darkWood = paper("#78543b");

  for (let i = 0; i < 7; i += 1) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.12, 0.42),
      wood
    );
    plank.position.set(0, 0.3, -1.5 + i * 0.42);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.65, 3.1),
      darkWood
    );
    rail.position.set(side * 0.48, 0.62, -0.24);
    bridge.add(rail);

    for (let i = 0; i < 3; i += 1) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.17, 0.9, 0.17),
        darkWood
      );
      post.position.set(side * 0.48, 0.45, -1.5 + i * 1.25);
      bridge.add(post);
    }
  }

  bridge.position.set(-1, 0, -2);
  scene.add(bridge);
}

createBridge();

// Spirit bird placeholder — kept procedural until the approved 3D model is ready.
const mysticBird = new THREE.Group();
const birdBodyMaterial = paper("#193d50");
const birdWingMaterial = paper("#267b83");
const birdLightMaterial = new THREE.MeshBasicMaterial({ color: "#f5d58a" });

const birdBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.48, 8, 6),
  birdBodyMaterial
);
birdBody.scale.set(1, 0.85, 1.25);
birdBody.castShadow = true;
mysticBird.add(birdBody);

const birdHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.31, 8, 6),
  birdBodyMaterial
);
birdHead.position.set(0, 0.34, 0.35);
birdHead.castShadow = true;
mysticBird.add(birdHead);

const beak = new THREE.Mesh(
  new THREE.ConeGeometry(0.13, 0.35, 4),
  paper("#d8a75c")
);
beak.rotation.x = Math.PI / 2;
beak.position.set(0, 0.28, 0.72);
mysticBird.add(beak);

for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 6),
    birdLightMaterial
  );
  eye.position.set(side * 0.22, 0.39, 0.59);
  mysticBird.add(eye);
}

const birdWings = [];

for (const side of [-1, 1]) {
  const wing = new THREE.Group();
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(side * 0.95, 0.35);
  wingShape.lineTo(side * 0.85, -0.25);
  wingShape.lineTo(side * 0.25, -0.38);
  wingShape.closePath();

  const wingMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(wingShape),
    birdWingMaterial
  );
  wingMesh.material.side = THREE.DoubleSide;
  wing.add(wingMesh);
  wing.position.set(side * 0.35, 0.05, 0);
  mysticBird.add(wing);
  birdWings.push({ wing, side });
}

for (let i = -1; i <= 1; i += 1) {
  const feather = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.85, 4),
    birdWingMaterial
  );
  feather.rotation.x = -Math.PI / 2;
  feather.rotation.z = i * 0.25;
  feather.position.set(i * 0.18, -0.05, -0.85);
  mysticBird.add(feather);
}

mysticBird.position.set(-1, 2.3, -2);
mysticBird.scale.setScalar(1.15);
scene.add(mysticBird);

// Animation loop: elapsed time drives motion, delta keeps cloud speed frame-rate independent.
const clock = new THREE.Clock();
const baseCameraPosition = new THREE.Vector3(0, 5.5, 14);
const lookTarget = new THREE.Vector3(0, 2.5, 0);

let animationFrameId = 0;

function animate() {
  animationFrameId = requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  clouds.forEach(({ object, startX, startY, phase }) => {
    object.position.x = startX + Math.sin(time * 0.18 + phase) * 0.45;
    object.position.y = startY + Math.sin(time * 0.7 + phase) * 0.12;
  });

  mysticBird.position.y = 2.3 + Math.sin(time * 2.4) * 0.28;
  mysticBird.rotation.z = Math.sin(time * 2.4) * 0.08;
  mysticBird.rotation.y = Math.sin(time * 1.2) * 0.2;

  birdWings.forEach(({ wing, side }) => {
    wing.rotation.z = side * Math.sin(time * 8) * 0.65;
  });

  const orbit = time * 0.12;
  camera.position.x = baseCameraPosition.x + Math.sin(orbit) * 1.8;
  camera.position.y = baseCameraPosition.y + Math.sin(time * 0.5) * 0.12;
  camera.position.z = baseCameraPosition.z + Math.cos(orbit) * 0.7;
  camera.lookAt(lookTarget);

  renderer.render(scene, camera);
}

function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
}

window.addEventListener("resize", handleResize);
animate();

// Keep the renderer and event listener lifecycle tidy if this module is replaced.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener("resize", handleResize);
    cancelAnimationFrame(animationFrameId);
    clock.stop();
    renderer.dispose();
    renderer.domElement.remove();
  });
}
