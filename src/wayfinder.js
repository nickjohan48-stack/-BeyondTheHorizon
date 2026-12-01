import * as THREE from "three";

// A hand-built, feathered fantasy bird. Forward is +Z; wings extend along +/-X.
// Feathers are thin custom surfaces with a raised central shaft and tapered vane.
function featherGeometry(length, width, arch = 0.08) {
  const rows = 12, cols = 6;
  const positions = [], normals = [], indices = [];
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const taper = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 0.62);
    for (let j = 0; j <= cols; j++) {
      const v = j / cols;
      const across = (v - 0.5) * width * taper;
      const ridge = Math.sin(v * Math.PI) * 0.035 * taper;
      positions.push(u * length, arch * Math.sin(u * Math.PI) + ridge, across);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function standard(color, roughness = 0.92, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, side: THREE.DoubleSide, ...extra });
}

function addFeather(parent, length, width, color, position, rotation = [0,0,0], arch = 0.08) {
  const mesh = new THREE.Mesh(featherGeometry(length, width, arch), standard(color));
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  // A fine raised rachis catches the warm rim light and makes each vane readable.
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.035, 0),
    new THREE.Vector3(length * 0.34, arch * 0.9 + 0.035, 0),
    new THREE.Vector3(length * 0.72, arch * 0.72 + 0.035, 0),
    new THREE.Vector3(length, 0.012, 0)
  ]);
  const shaft = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 8, 0.012, 4, false), standard("#b7a17b"));
  mesh.add(shaft);
  return mesh;
}

export function createWayfinder(THREERef = THREE) {
  const root = new THREE.Group();
  root.name = "Wayfinder — spirit bird";
  const rig = new THREE.Group();
  root.add(rig);

  const ink = standard("#172f43");
  const deep = standard("#20495a");
  const teal = ["#245c68", "#2e7180", "#438b91", "#6aa4a0"];
  const warm = standard("#e5bd7b");
  const ivory = standard("#eadfc9");
  const darkEye = new THREE.MeshPhysicalMaterial({ color: "#07131c", roughness: 0.12, clearcoat: 1 });
  const eyeMeshes = [];
  const glint = new THREE.MeshBasicMaterial({ color: "#fff0c8" });

  // Torso: elongated breast-to-tail volume with a sculpted chest and back.
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), ink);
  torso.name = "torso";
  torso.scale.set(0.72, 0.72, 1.48);
  torso.position.set(0, 0, -0.12);
  torso.castShadow = true; torso.receiveShadow = true; rig.add(torso);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), ivory);
  breast.scale.set(0.57, 0.56, 0.9);
  breast.position.set(0, -0.24, 0.43);
  breast.rotation.x = -0.2;
  rig.add(breast);

  // Layered breast bib: individual overlapping feather plates.
  for (let row = 0; row < 3; row++) {
    const count = row === 0 ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.15;
      const y = -0.22 - row * 0.18;
      const z = 0.94 - Math.abs(x) * 0.38 - row * 0.035;
      const bib = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), standard(row % 2 ? "#e2d4b9" : "#f1e8d7"));
      bib.scale.set(0.72, 1.18, 0.24);
      bib.position.set(x, y, z);
      bib.rotation.z = -x * 0.45;
      rig.add(bib);
    }
  }

  // Long elegant neck, built from a curved tapered tube and overlapping throat feathers.
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.03, 0.66),
    new THREE.Vector3(0, 0.28, 0.92),
    new THREE.Vector3(0, 0.66, 1.02),
    new THREE.Vector3(0, 0.92, 1.05)
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 24, 0.29, 16, false), deep);
  neck.scale.set(1, 1, 0.92); neck.castShadow = true; rig.add(neck);
  for (let i = 0; i < 5; i++) {
    addFeather(rig, 0.48, 0.18, i % 2 ? "#e8dfcd" : "#d4c7ad",
      [-0.22 + i * 0.11, 0.22 - i * 0.045, 0.97], [-0.22, 0, (i - 2) * 0.12], 0.035);
  }

  // Head and facial structure.
  const head = new THREE.Group();
  head.position.set(0, 1.02, 1.12);
  rig.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.48, 28, 20), ink);
  skull.scale.set(0.92, 0.94, 1.08); skull.castShadow = true; head.add(skull);
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), deep);
  cheek.scale.set(1.12, 0.72, 0.42); cheek.position.set(0, -0.2, 0.2); head.add(cheek);

  // Beak: upper hooked bill, lower mandible, and a fine mouth seam.
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.72, 7), warm);
  upperBeak.rotation.x = Math.PI / 2; upperBeak.position.set(0, -0.02, 0.69);
  upperBeak.scale.set(0.82, 1, 0.78); head.add(upperBeak);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.43, 7), standard("#bd925a"));
  lowerBeak.rotation.x = -Math.PI / 2; lowerBeak.position.set(0, -0.16, 0.68);
  lowerBeak.scale.set(0.8, 1, 0.7); head.add(lowerBeak);

  // Large readable eyes: dark glass, amber iris ring and two catchlights.
  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), standard("#b58d5d"));
    eyeSocket.scale.set(1, 1.08, 0.5);
    eyeSocket.position.set(side * 0.34, 0.08, 0.37); head.add(eyeSocket);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), darkEye);
    eye.scale.set(1, 1, 0.62); eye.position.set(side * 0.34, 0.08, 0.435); head.add(eye);
    eyeMeshes.push(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 8), glint);
    shine.position.set(side * 0.34 - 0.025, 0.12, 0.49); head.add(shine);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), warm);
    brow.position.set(side * 0.34, 0.25, 0.36);
    brow.rotation.z = side * -0.28; brow.rotation.x = 0.25; head.add(brow);
  }

  // Small overlapping cheek plumage softens the head-to-neck transition.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const cheekFeather = addFeather(head, 0.34 - i * 0.025, 0.13,
        i % 2 ? "#3b7780" : "#2c6571",
        [side * (0.29 + i * 0.018), -0.25 - i * 0.075, 0.22 - i * 0.045],
        [0.08, 0, side * (0.42 + i * 0.06)], 0.035);
      cheekFeather.castShadow = true;
    }
  }

  // Crown crest: three swept feathers, not a single cone.
  const crest = new THREE.Group(); crest.position.set(0, 0.36, -0.04); head.add(crest);
  for (let i = -1; i <= 1; i++) {
    const f = addFeather(crest, 0.78 - Math.abs(i) * 0.13, 0.22, i === 0 ? "#e9c783" : "#bd9863",
      [i * 0.12, 0, 0], [0.22, 0, i * 0.28], 0.07);
    f.rotation.z += -0.25;
  }

  // Decorative mantle feathers over the shoulders and back.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const f = addFeather(rig, 0.82 - i * 0.045, 0.25, teal[i % teal.length],
        [side * (0.38 + i * 0.045), 0.28 - i * 0.055, 0.42 - i * 0.22],
        [0.08, 0, side * (0.34 + i * 0.045)], 0.065);
      f.scale.set(1, 1, 1);
    }
  }

  // Tail fan: central long feathers and shorter outer feathers, individually layered.
  const tail = new THREE.Group();
  tail.position.set(0, 0.02, -1.25); rig.add(tail);
  for (let i = -3; i <= 3; i++) {
    const spread = i / 3;
    const length = 1.45 - Math.abs(spread) * 0.32;
    const f = addFeather(tail, length, 0.27, teal[(i + 3) % teal.length],
      [spread * 0.12, -Math.abs(spread) * 0.08, 0],
      [0, 0, -spread * 0.2], 0.09);
    f.rotation.y = spread * -0.16;
  }
  const tailFan = tail;
  // Layered tail-root coverts hide the joint and make the fan read as folded plumage.
  for (let i = -2; i <= 2; i++) {
    addFeather(tail, 0.58, 0.2, i % 2 ? "#367681" : "#2b626f",
      [i * 0.13, 0.13, 0.12], [0.05, 0, -i * 0.12], 0.045);
  }

  // Wing rig: shoulder -> elbow -> individual primary and secondary feathers.
  const wings = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.name = side < 0 ? "left wing shoulder" : "right wing shoulder";
    shoulder.position.set(side * 0.56, 0.36, -0.12);
    shoulder.scale.x = side;
    rig.add(shoulder);

    const upper = new THREE.Group();
    shoulder.add(upper);
    const upperMass = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 12), deep);
    upperMass.scale.set(1.5, 0.34, 0.82);
    upperMass.position.set(0.42, 0.02, -0.02); upper.add(upperMass);

    // Secondary feathers form a continuous layered trailing edge.
    const secondaries = [];
    for (let i = 0; i < 9; i++) {
      const x = 0.34 + i * 0.16;
      const f = addFeather(upper, 0.92 - i * 0.035, 0.29, teal[(i + 1) % teal.length],
        [x, -0.08, -0.12 - i * 0.025], [0, 0, -0.14], 0.07);
      f.rotation.y = -0.08;
      secondaries.push(f);
    }

    const elbow = new THREE.Group();
    elbow.position.set(1.62, 0.02, -0.03);
    upper.add(elbow);
    const forearm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), standard("#2b6570"));
    forearm.scale.set(1.55, 0.26, 0.72); forearm.position.x = 0.34; elbow.add(forearm);

    // Ten long primaries create the unmistakable hand/finger silhouette of a bird wing.
    const primaries = [];
    for (let i = 0; i < 10; i++) {
      const spread = i / 9;
      const len = 1.48 - spread * 0.42;
      const f = addFeather(elbow, len, 0.23 - spread * 0.045,
        i % 3 === 0 ? "#6da5a0" : teal[(i + 2) % teal.length],
        [0.18 + spread * 0.18, -0.09, -0.18 - spread * 0.1],
        [0, 0, -0.2 - spread * 0.12], 0.11);
      primaries.push(f);
    }

    // Small overlapping coverts soften the join between the arm and flight feathers.
    for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
      const covert = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), standard(row ? "#3c7c83" : "#2d6975"));
      covert.scale.set(1.45, 0.42, 0.62);
      covert.position.set(0.35 + i * 0.2, 0.13 + row * 0.09, 0.08 - row * 0.17);
      upper.add(covert);
    }

    // Fine gold shoulder marking, a signature visual motif.
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 6, 24, Math.PI * 0.92), warm);
    stripe.rotation.y = Math.PI / 2; stripe.position.set(0.18, 0.12, 0.2); upper.add(stripe);
    wings.push({ shoulder, upper, elbow, side, primaries, secondaries });
  }

  // Leg feathers and tucked feet add believable silhouette below the belly.
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.36, -0.48, 0.12); rig.add(leg);
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), deep);
    thigh.scale.set(0.72, 1.15, 0.72); thigh.position.y = -0.10; leg.add(thigh);
    const foot = new THREE.Group(); foot.position.set(0, -0.34, 0.11); leg.add(foot);
    const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.3, 8), warm);
    tarsus.position.y = -0.08; foot.add(tarsus);
    for (let toe = -1; toe <= 1; toe++) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 7), standard("#bd925f"));
      talon.rotation.x = Math.PI / 2; talon.rotation.z = toe * 0.38;
      talon.position.set(toe * 0.09, -0.2, 0.13); foot.add(talon);
    }
    legs.push({ leg, foot, side });
  }

  // A small amber forehead jewel is the Wayfinder's identifying mark.
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), standard("#f5d18e", 0.25, { metalness: 0.25 }));
  jewel.position.set(0, 0.32, 0.43); head.add(jewel);

  return {
    root,
    rig,
    wings,
    legs,
    eyes: eyeMeshes,
    lowerBeak,
    tail: tailFan,
    head,
    update(time) {
      // Secondary life motion is subtle; the flight director overrides the main wing poses.
      const breathe = Math.sin(time * 2.1);
      rig.position.y = breathe * 0.035;
      rig.rotation.z = Math.sin(time * 0.72) * 0.025;
      tailFan.rotation.x = Math.sin(time * 1.8) * 0.035;
      wings.forEach(({ shoulder, upper, elbow, side }) => {
        shoulder.rotation.z = side * (0.025 + Math.sin(time * 3.8) * 0.045);
        upper.rotation.z = -0.025 + Math.sin(time * 3.8 - 0.45) * 0.055;
        elbow.rotation.z = -0.02 + Math.sin(time * 3.8 - 0.8) * 0.035;
      });
    }
  };
}
