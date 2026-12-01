import * as THREE from "three";

// Procedural layered paper landscape. All shapes are meshes generated at runtime.
const palette = {
  far: ["#809ca4", "#8ca7a7", "#9aafa5"],
  middle: ["#829b82", "#91a785", "#a4b48a"],
  near: ["#b6b98e", "#c6bd91", "#d0c39a"],
  rock: ["#777f79", "#8d9185", "#a9a18b"],
  pine: ["#345b50", "#477260", "#638b70", "#87a17a"]
};
const material = (THREE, color, roughness=1) =>
  new THREE.MeshStandardMaterial({ color, roughness, flatShading:true, side:THREE.DoubleSide });

function ridge(THREE, scene, {z, width, height, color, seed=0, y=-0.25}) {
  const group = new THREE.Group();
  const points = [];
  const steps = 28;
  for(let i=0;i<=steps;i++){
    const x=-width/2+width*i/steps;
    const wave=Math.sin(i*1.73+seed)*0.08+Math.sin(i*.61+seed*2)*0.045;
    const envelope=Math.pow(Math.max(0,1-Math.abs(x)/(width*.58)),.72);
    points.push(new THREE.Vector3(x,y+Math.max(0,envelope)*(height+wave*height),0));
  }
  const vertices=[];
  for(let i=0;i<steps;i++){
    const a=points[i], b=points[i+1];
    vertices.push(a.x,a.y,a.z, b.x,b.y,b.z, b.x,y-1.4,0,
                  a.x,a.y,a.z, b.x,y-1.4,0, a.x,y-1.4,0);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  const face=new THREE.Mesh(geo,material(THREE,color));
  face.castShadow=true; face.receiveShadow=true; group.add(face);
  // Angular facet planes make each ridge read like folded cardstock.
  for(let i=2;i<steps-2;i+=4){
    const a=points[i], b=points[i+2];
    const facetGeo=new THREE.BufferGeometry();
    const mid=(a.x+b.x)/2;
    const arr=[a.x,a.y,a.z+.015,mid,y+height*.18,.04,b.x,b.y,b.z+.015];
    facetGeo.setAttribute("position",new THREE.Float32BufferAttribute(arr,3));
    facetGeo.computeVertexNormals();
    group.add(new THREE.Mesh(facetGeo,material(THREE,new THREE.Color(color).offsetHSL(.015, -.05, i%2?.07:-.06))));
  }
  group.position.z=z; scene.add(group); return group;
}

function pine(THREE, scene, x,z,scale,tint=0){
  const group=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,1.25,5),material(THREE,"#795640"));
  trunk.position.y=.62; trunk.castShadow=true; group.add(trunk);
  const shades=palette.pine;
  for(let i=0;i<4;i++){
    const layer=new THREE.Mesh(new THREE.ConeGeometry(1.02-i*.13,1.65,6),material(THREE,new THREE.Color(shades[(i+tint)%shades.length]).offsetHSL(0,0,(i%2)*.025)));
    layer.position.set((i%2?-.06:.06),1.2+i*.57,(i%2)*-.08);
    layer.rotation.y=i*.42; layer.castShadow=true; group.add(layer);
    // One paper facet on the lit side of each tier.
    const facet=new THREE.Mesh(new THREE.ConeGeometry(.58-i*.075,1.25,3),material(THREE,new THREE.Color(shades[(i+tint+1)%shades.length]).offsetHSL(0,0,.08)));
    facet.scale.set(.9,1,.35); facet.position.set(.25,1.22+i*.57,.18); facet.rotation.z=-.08; group.add(facet);
  }
  group.position.set(x,0,z); group.scale.setScalar(scale); group.rotation.y=(x+z)*.035;
  group.traverse(o=>{if(o.isMesh)o.castShadow=true;}); scene.add(group); return group;
}

function rockCluster(THREE,scene,x,z,scale=1){
  const group=new THREE.Group();
  for(let i=0;i<5;i++){
    const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+(i%3)*.16,0),material(THREE,palette.rock[i%3]));
    rock.position.set((i-2)*.48,.35+(i%2)*.12,(i%2)*.42);
    rock.scale.set(1.2,.7+(i%3)*.12,.85); rock.rotation.set(.1*i,.3*i,.08*i);
    rock.castShadow=true; rock.receiveShadow=true; group.add(rock);
  }
  group.position.set(x,0,z); group.scale.setScalar(scale); scene.add(group); return group;
}

function paperReeds(THREE,scene,x,z,side=1){
  const group=new THREE.Group();
  for(let i=0;i<5;i++){
    const h=.45+(i%3)*.18;
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.03,h,4),material(THREE,"#718263"));
    stem.position.set((i-2)*.16,h/2,0); stem.rotation.z=side*(.12+i*.025); group.add(stem);
    const blade=new THREE.Mesh(new THREE.ConeGeometry(.09,h*.48,3),material(THREE,i%2?"#87966e":"#a0a276"));
    blade.position.set((i-2)*.16,h*.86,0); blade.rotation.z=side*.38; group.add(blade);
  }
  group.position.set(x,0,z); scene.add(group); return group;
}

export function createPaperWorld(THREE,scene){
  const groups=[];
  const treeGroups=[];
  const reedGroups=[];
  // Three overlapping depth bands; distant peaks stay low contrast through haze.
  ridge(THREE,scene,{z:-39,width:78,height:16,color:palette.far[0],seed:2});
  ridge(THREE,scene,{z:-31,width:68,height:12,color:palette.far[1],seed:7});
  ridge(THREE,scene,{z:-22,width:58,height:8,color:palette.middle[0],seed:4});
  ridge(THREE,scene,{z:-13,width:52,height:4.8,color:palette.middle[1],seed:9});
  // Raised paper escarpments and broken rock shelves frame the flight corridor.
  const cliffLeft=ridge(THREE,scene,{z:-5,width:18,height:5.2,color:"#9a9b7c",seed:11});
  cliffLeft.position.x=-24; cliffLeft.rotation.y=.1;
  const cliffRight=ridge(THREE,scene,{z:-7,width:17,height:4.4,color:"#a7a181",seed:15});
  cliffRight.position.x=25; cliffRight.rotation.y=-.12;
  [[-21,-4,1.5],[-18,-9,1.1],[-14,-12,.8],[21,-6,1.4],[18,-11,1],[14,-14,.75],[-8,-18,.65],[9,-20,.7]].forEach(v=>groups.push(rockCluster(THREE,scene,...v)));
  // Forests in staggered rows establish scale and parallax.
  const treeRows=[
    [-27,-2,1.55],[-23,1,1.2],[-19,-3,.92],[-16,-7,.78],[-12,-10,.72],
    [27,-1,1.5],[23,2,1.18],[19,-3,.96],[16,-7,.78],[12,-10,.7],
    [-30,-13,.9],[-25,-16,.82],[-20,-18,.7],[30,-12,.9],[25,-16,.82],[20,-19,.7],
    [-8,-24,.72],[-3,-26,.62],[5,-25,.68],[10,-23,.72]
  ];
  treeRows.forEach(([x,z,s],i)=>{
    const treeGroup=pine(THREE,scene,x,z,s,i%4);
    groups.push(treeGroup);
    treeGroups.push({group:treeGroup,phase:i*0.73,amount:0.006+(i%3)*0.002});
  });
  // Riverbank paper reeds and small stone bars.
  [[-17,5,1],[-13,3,-1],[-8,5,1],[4,2,-1],[10,-1,1],[17,-3,-1]].forEach(v=>{
    const reeds=paperReeds(THREE,scene,...v);
    reedGroups.push({group:reeds,phase:reedGroups.length*1.4,side:v[2]});
  });
  // A distant folded-cardboard arch/bridge gives the river a readable crossing.
  const bridge=new THREE.Group();
  const deck=new THREE.Mesh(new THREE.BoxGeometry(7,.28,1.15),material(THREE,"#c8a978"));
  deck.position.y=.65; deck.castShadow=true; bridge.add(deck);
  const arch=new THREE.Mesh(new THREE.TorusGeometry(2.6,.18,5,16,Math.PI),material(THREE,"#9b7959"));
  arch.rotation.z=Math.PI; arch.scale.y=.8; arch.position.y=.55; bridge.add(arch);
  for(const x of [-2.9,2.9]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.22,1.3,.25),material(THREE,"#8c6d53"));
    post.position.set(x,.25,0); bridge.add(post);
  }
  bridge.position.set(2,.05,-9); bridge.rotation.y=-.16; scene.add(bridge); groups.push(bridge);
  return {
    update(time){
      // The forest answers the take-off with a brief gust, then settles into the glide.
      // Near the beacon, the wind turns down the valley toward the horizon.
      const launchGust=THREE.MathUtils.smoothstep(time,1.1,2.8)*(1-THREE.MathUtils.smoothstep(time,5.2,7.4));
      const beaconWind=THREE.MathUtils.smoothstep(time,22,29);
      treeGroups.forEach(({group,phase,amount})=>{
        const sway=Math.sin(time*.55+phase)*amount;
        const gust=Math.sin(time*2.8+phase)*launchGust*.018;
        const guidingLean=beaconWind*.012;
        group.rotation.z=sway+gust+guidingLean;
      });
      reedGroups.forEach(({group,phase,side})=>{
        const breeze=Math.sin(time*1.15+phase)*.022;
        const gust=Math.sin(time*2.4+phase)*launchGust*.035;
        group.rotation.z=side*(.018+breeze+gust+beaconWind*.028);
      });
    }
  };
}
