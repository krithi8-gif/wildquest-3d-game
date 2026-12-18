import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const root=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc5cf);
scene.fog=new THREE.Fog(0x9bc5cf,38,125);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,250);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8edff,0x30452b,2.0));
const sun=new THREE.DirectionalLight(0xffefcf,3.1);
sun.position.set(-25,42,18);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;
scene.add(sun);

const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x456b3c),trunkMat=mat(0x60452d),leafMat=mat(0x1e5939),leaf2=mat(0x347447),rockMat=mat(0x777b70),pathMat=mat(0xb5a078);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

// Winding dirt trail
const points=[new THREE.Vector3(-65,.04,55),new THREE.Vector3(-35,.04,25),new THREE.Vector3(-8,.04,30),new THREE.Vector3(18,.04,5),new THREE.Vector3(45,.04,-15),new THREE.Vector3(68,.04,-55)];
const curve=new THREE.CatmullRomCurve3(points);
const path=new THREE.Mesh(new THREE.TubeGeometry(curve,100,3.2,8,false),pathMat);path.position.y=.015;scene.add(path);

// Forest trees, generated deterministically away from start and trail
let seed=17;function random(){seed=(seed*9301+49297)%233280;return seed/233280}
for(let i=0;i<190;i++){
 const x=(random()-.5)*155,z=(random()-.5)*155;
 if(Math.hypot(x+55,z-55)<12)continue;
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,4.2,7),trunkMat);
 trunk.position.set(x,2.1,z);trunk.castShadow=true;trunk.receiveShadow=true;scene.add(trunk);
 const crown=new THREE.Mesh(new THREE.ConeGeometry(2.4+random()*1.3,5.2,7),random()>.5?leafMat:leaf2);
 crown.position.set(x,5.7,z);crown.castShadow=true;scene.add(crown);
}
for(let i=0;i<55;i++){
 const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+random()*1.1,0),rockMat);
 rock.position.set((random()-.5)*145,.3,(random()-.5)*145);rock.rotation.set(random(),random(),random());rock.castShadow=true;scene.add(rock);
}

// Player: simple articulated placeholder explorer; replace with a rigged 3D character later.
const player=new THREE.Group();scene.add(player);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,5,10),mat(0x315b82));body.position.y=1.15;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),mat(0xc78e69));head.position.y=2.0;head.castShadow=true;player.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.48,.6,.25),mat(0x8c5730));pack.position.set(0,1.25,.42);player.add(pack);
const legMat=mat(0x343b3e);
for(const x of [-.2,.2]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.55,4,8),legMat);leg.position.set(x,.43,0);leg.castShadow=true;player.add(leg)}
player.position.set(-55,0,55);

// Food pickups
const pickups=[];
for(let i=0;i<28;i++){
 const x=(random()-.5)*125,z=(random()-.5)*125;
 if(Math.hypot(x+55,z-55)<9)continue;
 const fruit=new THREE.Group();
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.34,14,12),mat(i%3===0?0xffb33f:i%3===1?0xd84a42:0x79b84b));
 orb.position.y=.45;orb.castShadow=true;fruit.add(orb);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.18,6),trunkMat);stem.position.y=.79;fruit.add(stem);
 fruit.position.set(x,0,z);scene.add(fruit);pickups.push({mesh:fruit,active:true});
}

// Home beacon
const home=new THREE.Group();home.position.set(66,0,-57);scene.add(home);
const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.16,10,40),mat(0xffd35b));ring.rotation.x=Math.PI/2;ring.position.y=.15;home.add(ring);
const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,5,12),new THREE.MeshBasicMaterial({color:0xffd35b}));beacon.position.y=2.6;home.add(beacon);

// Snake hazard
const hazards=[];
for(let i=0;i<8;i++){
 const group=new THREE.Group();
 const snake=new THREE.Mesh(new THREE.TorusGeometry(.55,.16,8,18),mat(0x8f9e3a));snake.rotation.x=Math.PI/2;group.add(snake);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),mat(0xb7bd54));head.position.set(.48,.08,0);group.add(head);
 group.position.set((random()-.5)*110,0,(random()-.5)*110);scene.add(group);hazards.push(group);
}

const state={started:false,health:100,lives:5,points:0,food:0,vy:0,onGround:true};
const keys={};let yaw=0,mouseDown=false,lastX=0,camDist=8;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();jump()}if(e.key.toLowerCase()==='e')collect();if(e.key.toLowerCase()==='f')firstAid();if(e.key.toLowerCase()==='r')player.position.set(-55,0,55)});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
renderer.domElement.addEventListener('pointerdown',e=>{mouseDown=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointerup',()=>mouseDown=false);
renderer.domElement.addEventListener('pointermove',e=>{if(mouseDown){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

function say(text){const el=document.querySelector('#message');el.textContent=text;el.style.display='block';clearTimeout(say.timer);say.timer=setTimeout(()=>el.style.display='none',1900)}
window.begin=()=>{state.started=true;document.querySelector('#start').style.display='none';say('Adventure started. Follow the trail and find food!')};
window.collect=()=>{if(!state.started)return;let nearest=null,dist=3.4;for(const p of pickups){if(!p.active)continue;const d=p.mesh.position.distanceTo(player.position);if(d<dist){dist=d;nearest=p}}if(nearest){nearest.active=false;scene.remove(nearest.mesh);state.food++;state.points+=5;state.health=Math.min(100,state.health+2);say('Food collected! +5 points')}else say('Move closer to a fruit to collect it.')};
window.firstAid=()=>{if(state.points<5){say('You need 5 points for first aid.');return}if(state.health>=100){say('Your health is already full.');return}state.points-=5;state.health=Math.min(100,state.health+35);say('First aid used. Health restored.')};
window.jump=()=>{if(state.started&&state.onGround){state.vy=8;state.onGround=false}};
window.resetGame=()=>{state.health=100;state.lives=5;state.points=0;state.food=0;player.position.set(-55,0,55);for(const p of pickups){p.active=true;scene.add(p.mesh)}say('Game restarted.')};
window.touchMove=(x,z)=>{player.position.x+=x*2;player.position.z+=z*2};

const map=document.querySelector('#map'),mctx=map.getContext('2d');
function updateMap(){mctx.clearRect(0,0,140,110);mctx.fillStyle='#17432e';mctx.fillRect(0,0,140,110);mctx.strokeStyle='#b5a078';mctx.lineWidth=3;mctx.beginPath();mctx.moveTo(8,91);mctx.quadraticCurveTo(58,56,72,61);mctx.quadraticCurveTo(104,68,130,10);mctx.stroke();mctx.fillStyle='#f6d17b';mctx.fillRect((home.position.x+90)/180*140-2,(home.position.z+90)/180*110-2,5,5);mctx.fillStyle='#fff';mctx.beginPath();mctx.arc((player.position.x+90)/180*140,(player.position.z+90)/180*110,3.5,0,Math.PI*2);mctx.fill()}

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),time=clock.elapsedTime;
 if(state.started){
  let forward=0,side=0;if(keys.w||keys.arrowup)forward=1;if(keys.s||keys.arrowdown)forward=-1;if(keys.a||keys.arrowleft)side=-1;if(keys.d||keys.arrowright)side=1;
  const speed=(keys.shift?9:5)*dt;
  const dir=new THREE.Vector3(side,0,-forward).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
  player.position.addScaledVector(dir,speed);
  player.position.x=THREE.MathUtils.clamp(player.position.x,-84,84);player.position.z=THREE.MathUtils.clamp(player.position.z,-84,84);
  player.rotation.y=Math.atan2(dir.x,dir.z);
  if(!state.onGround){state.vy-=19*dt;player.position.y+=state.vy*dt;if(player.position.y<=0){player.position.y=0;state.vy=0;state.onGround=true}}
  for(const h of hazards){if(h.position.distanceTo(player.position)<1.35){state.health=Math.max(0,state.health-17*dt);if(state.health===0){state.lives--;state.health=100;if(state.lives<=0){state.started=false;say('Game over! Restart to try again.')}else{player.position.set(-55,0,55);say('A snake hit you! One life lost.')}}}}
  if(player.position.distanceTo(home.position)<3){state.points+=20;home.position.set(66,0,-57);player.position.set(-55,0,55);say('Home checkpoint reached! +20 points. New journey!')}
  document.querySelector('#health').textContent=Math.round(state.health);
  document.querySelector('#lives').textContent=state.lives;
  document.querySelector('#points').textContent=state.points;
  document.querySelector('#food').textContent=state.food;
 }
 const target=new THREE.Vector3(player.position.x,player.position.y+1.3,player.position.z);
 const offset=new THREE.Vector3(Math.sin(yaw)*camDist,3.4,Math.cos(yaw)*camDist);
 camera.position.lerp(target.clone().add(offset),.12);camera.lookAt(target);
 home.children[1].position.y=2.6+Math.sin(time*2)*.35;
 for(const h of hazards)h.rotation.y=time*.5;
 updateMap();renderer.render(scene,camera);
}
animate();
