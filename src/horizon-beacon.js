import * as THREE from "three";

// Procedural story landmark: a distant paper monument that awakens as the bird approaches.
export function createHorizonBeacon(THREERef = THREE, scene) {
  const group = new THREE.Group();
  group.name = "Horizon Beacon";
  group.position.set(0, 8.1, -36.5);
  scene.add(group);

  const stone = new THREE.MeshStandardMaterial({ color: "#b9a783", roughness: 1, flatShading: true });
  const paleStone = new THREE.MeshStandardMaterial({ color: "#e1d0a8", roughness: 1, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: "#d9b56f", roughness: .65, metalness: .12, flatShading: true });
  const glow = new THREE.MeshBasicMaterial({ color: "#ffe7ad", transparent: true, opacity: .72, side: THREE.DoubleSide });
  const softGlow = new THREE.MeshBasicMaterial({ color: "#f5c979", transparent: true, opacity: .11, depthWrite: false, side: THREE.DoubleSide });

  for (const side of [-1, 1]) {
    const pillar = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(.9, .65, .75), stone);
    base.position.y = -2.65; pillar.add(base);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(.58, 4.5, .52), paleStone);
    shaft.position.set(side * .04, -.05, 0); shaft.rotation.z = side * -.035; shaft.castShadow = true; pillar.add(shaft);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.53, .85, 4), gold);
    cap.position.set(0, 2.55, 0); cap.rotation.y = Math.PI / 4; pillar.add(cap);
    pillar.position.x = side * 3.45; group.add(pillar);
  }

  const outer = new THREE.Mesh(new THREE.TorusGeometry(3.15, .27, 8, 48), stone);
  outer.position.y = .15; outer.castShadow = true; group.add(outer);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(2.72, .075, 8, 64), gold);
  inner.position.y = .15; group.add(inner);
  const lightRing = new THREE.Mesh(new THREE.TorusGeometry(2.48, .045, 8, 64), glow);
  lightRing.position.y = .15; group.add(lightRing);

  const veil = new THREE.Mesh(new THREE.CircleGeometry(2.43, 48), softGlow);
  veil.position.set(0, .15, -.06); group.add(veil);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 5.1, .34, 8), stone);
  dais.position.set(0, -3.05, 0); dais.rotation.y = Math.PI / 8; dais.receiveShadow = true; group.add(dais);
  const innerDais = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.9, .18, 8), paleStone);
  innerDais.position.set(0, -2.78, 0); innerDais.rotation.y = Math.PI / 8; group.add(innerDais);

  const runes = [];
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI * (i / 8);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(.11 + (i % 3) * .025, 0), gold);
    rune.position.set(Math.cos(angle) * 3.45, -2.48 + Math.sin(angle) * .18, .18);
    group.add(rune); runes.push(rune);
  }

  const beaconLight = new THREE.PointLight("#ffd995", 0, 20, 2);
  beaconLight.position.set(0, .3, 1.2); group.add(beaconLight);

  const sparks = [];
  for (let i = 0; i < 24; i++) {
    const spark = new THREE.Mesh(
      new THREE.IcosahedronGeometry(.045 + (i % 3) * .018, 1),
      new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? "#fff0c7" : "#e6bd77", transparent: true, opacity: .15 })
    );
    group.add(spark);
    sparks.push({ mesh: spark, phase: i * Math.PI * 2 / 24, radius: 3.3 + (i % 4) * .42, height: (i % 5) * .35 - .7 });
  }

  return {
    group,
    update(time) {
      const awaken = THREERef.MathUtils.smoothstep(time, 22, 28);
      const pulse = .5 + .5 * Math.sin(time * 2.1);
      lightRing.material.opacity = .22 + awaken * (.48 + pulse * .2);
      veil.material.opacity = .025 + awaken * (.14 + pulse * .035);
      beaconLight.intensity = awaken * (1.5 + pulse * 1.2);
      inner.rotation.z = Math.sin(time * .22) * .035;
      runes.forEach((rune, i) => {
        rune.position.y = -2.48 + Math.sin(time * 1.7 + i) * .07;
        rune.rotation.y = time * .4 + i;
      });
      sparks.forEach(({ mesh, phase, radius, height }) => {
        const angle = phase + time * (.24 + (phase % .4));
        mesh.position.set(Math.cos(angle) * radius, height + Math.sin(time * 1.2 + phase) * .32, Math.sin(angle) * .18);
        mesh.material.opacity = .08 + awaken * (.45 + pulse * .35);
        const scale = .65 + awaken * (.5 + .35 * Math.sin(time * 3 + phase));
        mesh.scale.setScalar(scale);
      });
    }
  };
}
