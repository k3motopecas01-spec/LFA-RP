import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const loading = document.getElementById('loading');
const errorBox = document.getElementById('error');
const message = document.getElementById('message');
const speedLabel = document.getElementById('speed');

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bb7c9);
  scene.fog = new THREE.Fog(0x9bb7c9, 75, 230);

  const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xddeeff, 0x59604f, 2.0));
  const sun = new THREE.DirectionalLight(0xffedcf, 2.0);
  sun.position.set(-35, 65, 30);
  scene.add(sun);

  const mat = (color, roughness=0.9) => new THREE.MeshStandardMaterial({color, roughness});
  const materials = {
    road: mat(0x30343a), sidewalk: mat(0x96999a), line: mat(0xe5dfc7),
    grass: mat(0x526b49), wall1: mat(0xc5b49b), wall2: mat(0xb7c3c5),
    wall3: mat(0xd1c7b8), roof: mat(0x555052), glass: mat(0x253d4b),
    tire: mat(0x17191b), black: mat(0x202326), red: mat(0x9f2929),
    white: mat(0xd8d8d2), skin: mat(0xb77d55), shirt: mat(0x253d63),
    pants: mat(0x252a30), lamp: mat(0x272a2c), tree: mat(0x31583a)
  };

  const box = (w,h,d,material,x,y,z,parent=scene) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260,260), materials.grass);
  ground.rotation.x = -Math.PI/2; ground.position.y=-0.12; scene.add(ground);

  // Ruas e calçadas: pequeno quarteirão original.
  box(18,0.12,150,materials.road,0,0,0);
  box(150,0.12,18,materials.road,0,0,0);
  box(3,0.13,150,materials.sidewalk,-10.5,0.02,0);
  box(3,0.13,150,materials.sidewalk,10.5,0.02,0);
  box(150,0.13,3,materials.sidewalk,0,0.02,-10.5);
  box(150,0.13,3,materials.sidewalk,0,0.02,10.5);
  for(let z=-68;z<=68;z+=12) box(0.18,0.025,5,materials.line,0,0.075,z);
  for(let x=-68;x<=68;x+=12) box(5,0.025,0.18,materials.line,x,0.075,0);

  // Casas e pequenos comércios nas bordas do bairro.
  const buildingBoxes=[];
  function building(x,z,w,d,h,color,shop=false){
    const baseY=h/2+0.1;
    const b=box(w,h,d,mat(color),x,baseY,z);
    box(w+0.25,0.35,d+0.25,materials.roof,x,h+0.28,z);
    box(w*0.28,h*0.22,0.12,materials.glass,x,baseY-0.05,z+d/2+0.07);
    box(w*0.2,h*0.35,0.15,materials.black,x-w*0.28,0.25,z+d/2+0.08);
    if(shop) box(w*0.82,0.35,0.18,materials.red,x,Math.min(h-0.5,2.6),z+d/2+0.12);
    buildingBoxes.push({x,z,w,d});
  }
  const palette=[0xc6b39a,0xb8c4c4,0xd4c8b6,0xaaa9a1,0xc1b0a7];
  for(let i=0;i<5;i++){
    const z=-52+i*25;
    building(-20,z,13,13,6+(i%2)*2,palette[i],i===2);
    building(20,z,13,13,7+(i%3),palette[(i+2)%5],i===1);
  }
  building(-48,-22,18,15,9,0xb6b0a5,true);
  building(48,24,17,15,8,0xc9bba5,true);
  // Árvores simples.
  function tree(x,z){
    const trunk= new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,2.1,6),mat(0x61472f));
    trunk.position.set(x,1,z);scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45,1),materials.tree);
    crown.position.set(x,3,z);scene.add(crown);
  }
  for(let z=-60;z<=60;z+=20){tree(-13,z);tree(13,z);}
  // Postes.
  for(const [x,z] of [[-12,-35],[12,35],[-12,55],[12,-55]]){
    box(.18,5,.18,materials.lamp,x,2.5,z);
    box(1.3,.12,.12,materials.lamp,x+.55,4.9,z);
    box(.35,.18,.35,mat(0xffe4a3),x+1.05,4.8,z);
  }

  // Personagem procedural.
  const player = new THREE.Group(); scene.add(player);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.75,1,.38),materials.shirt); torso.position.y=1.35;player.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.27,10,8),materials.skin);head.position.y=2.05;player.add(head);
  const legL=box(.25,.75,.28,materials.pants,-.2,.48,0,player);
  const legR=box(.25,.75,.28,materials.pants,.2,.48,0,player);
  const armL=box(.2,.75,.22,materials.skin,-.5,1.35,0,player);
  const armR=box(.2,.75,.22,materials.skin,.5,1.35,0,player);
  player.position.set(-5,0,4);

  // Carro compacto original, com rodas giratórias.
  const car = new THREE.Group(); scene.add(car);
  box(2.15,.65,4.1,materials.red,0,.75,0,car);
  box(1.72,.7,2.05,materials.glass,0,1.38,-.25,car);
  box(1.8,.16,1.0,materials.red,0,1.03,1.25,car);
  const wheels=[];
  for(const x of [-1.08,1.08]) for(const z of [-1.25,1.25]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.25,12),materials.tire);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.43,z);car.add(wheel);wheels.push(wheel);
  }
  for(const x of [-.68,.68]) box(.3,.16,.08,materials.white,x,.82,2.08,car);
  car.position.set(4,0,4);

  const keys={}; addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();});
  addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  let driving=false, carSpeed=0, playerSpeed=0;
  const clock=new THREE.Clock();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function enterExit(){
    if(driving){driving=false;player.position.copy(car.position).add(new THREE.Vector3(-2,0,0));player.rotation.y=car.rotation.y;message.textContent='Você saiu do veículo';}
    else if(player.position.distanceTo(car.position)<4){driving=true;message.textContent='Você entrou no veículo';}
    else message.textContent='Chegue perto do carro para entrar';
  }
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&!e.repeat)enterExit();if(e.key.toLowerCase()==='r'){car.position.set(4,0,4);car.rotation.set(0,0,0);carSpeed=0;}});
  const cameraTarget=new THREE.Vector3();
  function collides(x,z){
    if(Math.abs(x)>72||Math.abs(z)>72)return true;
    for(const b of buildingBoxes) if(Math.abs(x-b.x)<b.w/2+1.2 && Math.abs(z-b.z)<b.d/2+1.2)return true;
    return false;
  }
  function update(dt){
    const forward=keys.w||keys.arrowup, back=keys.s||keys.arrowdown;
    const left=keys.a||keys.arrowleft, right=keys.d||keys.arrowright;
    if(driving){
      if(forward)carSpeed+=13*dt;
      if(back)carSpeed-=11*dt;
      carSpeed*=keys[' ']?Math.pow(.08,dt):Math.pow(.985,dt);
      carSpeed=clamp(carSpeed,-8,22);
      const steer=(right?1:0)-(left?1:0);
      car.rotation.y-=steer*dt*(0.9+Math.abs(carSpeed)*.055)*Math.sign(carSpeed||1);
      const nx=car.position.x+Math.sin(car.rotation.y)*carSpeed*dt;
      const nz=car.position.z+Math.cos(car.rotation.y)*carSpeed*dt;
      if(!collides(nx,nz)){car.position.x=nx;car.position.z=nz;}else carSpeed=0;
      wheels.forEach(w=>w.rotation.x+=carSpeed*dt*1.7);
      player.position.copy(car.position);player.position.y=-1;
      speedLabel.textContent=Math.round(Math.abs(carSpeed)*5);
    }else{
      const input=new THREE.Vector3((right?1:0)-(left?1:0),0,(back?1:0)-(forward?1:0));
      if(input.lengthSq()>0){
        input.normalize();player.rotation.y=Math.atan2(input.x,input.z);
        const nx=player.position.x+input.x*6*dt,nz=player.position.z+input.z*6*dt;
        if(!collides(nx,nz)){player.position.x=nx;player.position.z=nz;}
      }
      player.position.y=0;
      speedLabel.textContent='0';
    }
    const focus=driving?car.position:player.position;
    const angle=driving?car.rotation.y:player.rotation.y;
    const desired=new THREE.Vector3(focus.x-Math.sin(angle)*8,focus.y+5.2,focus.z-Math.cos(angle)*8);
    camera.position.lerp(desired,1-Math.pow(.001,dt));
    cameraTarget.set(focus.x,focus.y+1.2,focus.z);
    camera.lookAt(cameraTarget);
  }
  function animate(){
    requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),.05);
    update(dt);renderer.render(scene,camera);
  }
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
  loading.remove();
  animate();
} catch (err) {
  console.error(err);
  loading.hidden=true;
  errorBox.hidden=false;
  errorBox.textContent='Não foi possível iniciar o jogo. Verifique se o navegador permite WebGL e se há conexão com a internet para carregar o Three.js. Detalhe: '+err.message;
}
