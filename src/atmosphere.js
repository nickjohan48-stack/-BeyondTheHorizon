import * as THREE from "three";

// Lightweight cinematic atmosphere: paper-cut sun shafts, drifting dust and windblown leaves.
// Deliberately avoids volumetric raymarching and post-processing so it stays friendly to modest GPUs.
export function createAtmosphere(THREERef = THREE, scene) {
  const group = new THREERef.Group();
  group.name = "Cinematic Paper Atmosphere";
  scene.add(group);

  const shaftMaterial = new THREERef.MeshBasicMaterial({
    color: "#ffe4b5",
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREERef.DoubleSide,
    blending: THREERef.AdditiveBlending
  });

  // Long tapered paper-light shapes converge toward the distant beacon.
  const shafts = [];
  for (let i = 0; i < 6; i++) {
    const width = 0.65 + (i % 3) * 0.38;
    const geometry = new THREERef.BufferGeometry();
    const x = (i - 2.5) * 1.15;
    const vertices = new Float32Array([
      x - width * 0.18, 0, 0,
      x + width * 0.18, 0, 0,
      x + width, 13, 0,
      x - width, 13, 0
    ]);
    geometry.setAttribute("position", new THREERef.BufferAttribute(vertices, 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    const mesh = new THREERef.Mesh(geometry, shaftMaterial.clone());
    mesh.position.set(-1.5 + i * 0.55, 2.8, -29 - (i % 2) * 1.4);
    mesh.rotation.z = (i - 2.5) * 0.035;
    mesh.material.opacity = 0.025 + (i % 3) * 0.009;
    group.add(mesh);
    shafts.push(mesh);
  }

  // Deterministic dust field: no per-frame allocation and no expensive particle simulation.
  const dustCount = 110;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    const x = Math.sin(i * 127.1) * 8.5;
    const y = 1.2 + (i * 0.61803398875 % 1) * 10;
    const z = -4 - (i * 0.754877666 % 1) * 29;
    dustPositions[i * 3] = x;
    dustPositions[i * 3 + 1] = y;
    dustPositions[i * 3 + 2] = z;
    dustSeeds.push({ x, y, z, phase: i * 2.399963, speed: 0.18 + (i % 7) * 0.025 });
  }
  const dustGeometry = new THREERef.BufferGeometry();
  dustGeometry.setAttribute("position", new THREERef.BufferAttribute(dustPositions, 3));
  const dustMaterial = new THREERef.PointsMaterial({
    color: "#fff0d1",
    size: 0.075,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    sizeAttenuation: true
  });
  const dust = new THREERef.Points(dustGeometry, dustMaterial);
  group.add(dust);

  // A small number of folded-card leaves gives the wind a visible direction.
  const leaves = [];
  const leafMaterial = new THREERef.MeshBasicMaterial({
    color: "#c99b68",
    side: THREERef.DoubleSide,
    transparent: true,
    opacity: 0.72
  });
  for (let i = 0; i < 16; i++) {
    const shape = new THREERef.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.18, 0.17, 0.48, 0);
    shape.quadraticCurveTo(0.18, -0.17, 0, 0);
    const mesh = new THREERef.Mesh(new THREERef.ShapeGeometry(shape), leafMaterial.clone());
    const seed = i * 1.71;
    const startX = Math.sin(seed * 1.7) * 13;
    const startY = 1.1 + (i % 6) * 1.15;
    const startZ = -3 - (i % 8) * 3.1;
    mesh.position.set(startX, startY, startZ);
    mesh.rotation.set(seed * 0.2, seed, seed * 0.6);
    mesh.scale.setScalar(0.45 + (i % 4) * 0.16);
    group.add(mesh);
    leaves.push({ mesh, startX, startY, startZ, phase: seed, drift: 0.28 + (i % 5) * 0.07 });
  }

  return {
    update(time) {
      const beaconReveal = THREERef.MathUtils.smoothstep(time, 21, 29);
      shafts.forEach((shaft, i) => {
        const shimmer = 0.5 + 0.5 * Math.sin(time * 0.32 + i);
        shaft.material.opacity = 0.012 + beaconReveal * (0.012 + 0.022 * shimmer);
        shaft.rotation.z = (i - 2.5) * 0.035 + Math.sin(time * 0.12 + i) * 0.008;
      });

      const positions = dust.geometry.attributes.position.array;
      dustSeeds.forEach((seed, i) => {
        const offset = i * 3;
        positions[offset] = seed.x + Math.sin(time * seed.speed + seed.phase) * 0.22;
        positions[offset + 1] = seed.y + Math.sin(time * seed.speed * 0.8 + seed.phase) * 0.28;
        positions[offset + 2] = seed.z;
      });
      dust.geometry.attributes.position.needsUpdate = true;

      leaves.forEach(({ mesh, startX, startY, startZ, phase, drift }) => {
        const travel = (time * drift + phase) % 19;
        mesh.position.x = startX + travel * 0.52 + Math.sin(time * 0.7 + phase) * 0.45;
        mesh.position.y = startY + Math.sin(time * 1.1 + phase) * 0.55 - travel * 0.12;
        mesh.position.z = startZ - travel * 0.22;
        mesh.rotation.x += 0.002;
        mesh.rotation.y += 0.006;
        mesh.rotation.z = Math.sin(time * 0.8 + phase) * 0.45;
      });
    }
  };
}
