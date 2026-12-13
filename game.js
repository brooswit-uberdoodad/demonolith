import {generate,rooms} from './level.js'
import * as T from './three.js'
import {World,readVox,compile,walker} from './engine.js'
const $=s=>document.querySelector(s)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(73,1,.04,70)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
window.onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
window.onresize()
scene.background=new T.Color(0x100e1b)
scene.fog=new T.FogExp2(0x171327,.045)
scene.add(new T.HemisphereLight(0xbacfff,0x674462,.72))
const world=new World(), models={}, stone={model:'stone'},pillar={model:'pillar'}
for(const name of ['stone','pillar']) models[name]=readVox(new Uint8Array(await (await fetch(name+'.vox')).arrayBuffer()))
const levelSeed=Number(location.hash.slice(1)||Math.floor(Math.random()*1e9))>>>0
const layout=generate(levelSeed)
if(!location.hash&&typeof history!=='undefined')history.replaceState(null,'','#'+levelSeed)
const defs=new Map(), lamps=[]
const block=(offset,scale,solid=true,rotation=0,object=stone)=>({object,offset:[offset[0],offset[1]+1,offset[2]],scale,solid,rotation})
function tile(mask,col,stairs,row,level,dais){
  const id=[dais,level,mask,col,stairs,stairs===1?row:0].join()
  if(defs.has(id))return defs.get(id)
  const parts=[]
  if(!stairs)parts.push(block([0,-1.1,0],[2,.2,2]))
  if(stairs!==1)parts.push(block([0,2.88,0],[2,.2,2]))
  if(dais)for(let n=0;n<3;n++){
    const width=4.8-n*1.4
    parts.push(block([0,-.9+n*.2,0],[width,.2,width]))
  }
  if(stairs===1)for(let k=0;k<4;k++){
    const h=(row*4+k+1)*.2
    parts.push(block([0,-1+h/2,.75-k*.5],[2,h,.5]))
  }
  for(let i=0;i<4;i++)if(mask&(1<<i)){
    const t=i*Math.PI/2
    parts.push(block([-.91*Math.sin(t),1,-.91*Math.cos(t)],[2,4,.18],true,t))
  }
  if(col)parts.push(block([0,1,0],[.1,.1,.1],true,0,pillar))
  defs.set(id,parts)
  return parts
}
rooms.forEach(([rx,ry,rz],i)=>{
  const sockets=layout.masks[i],stairs=sockets>>4
  const cells=layout.tiles[i]
  for(const [a,b] of cells){
    const x=rx*5+a,z=rz*5+b
    const mask=[[0,-1],[-1,0],[0,1],[1,0]].reduce((m,[da,db],d)=>{
      if(cells.some(([u,v])=>u===a+da&&v===b+db))return m
      if((sockets&1<<d)&&a===2*da&&b===2*db)return m
      return m|1<<d
    },0)
    const col=!stairs&&Math.abs(a)===1&&b===-1&&layout.shapes[i]!=='shrine'
    if(col)lamps.push([2*x,2*z+.48,4*ry])
    const dais=layout.shapes[i]==='shrine'&&!a&&!b
    world.set([x,ry*2,z],tile(mask,col,stairs,2-b,ry,dais))
  }
})
const {solids,draws}=compile(world.near([[0,0,15]],1),models)
const cube=new T.BoxGeometry(), dummy=new T.Object3D(), batches=new Map()
let seed=53
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function brick(p,s,t,c){
  dummy.position.fromArray(p); dummy.scale.fromArray(s);dummy.rotation.y=t;dummy.updateMatrix()
  const key=[Math.round(p[0]/10),Math.floor(p[1]/4),Math.round(p[2]/10)].join()
  if(!batches.has(key))batches.set(key,[])
  const tint=new T.Color(c).multiplyScalar(.62+random()*.58)
  if(p[1]>=4)tint.multiply(new T.Color(0xafdfff))
  batches.get(key).push([dummy.matrix.clone(),tint])
}
for(const {model,transform,rotation:t,scale:s} of draws){
  if(model===models.pillar){
    for(const {lo,hi} of model.boxes)brick(transform(lo.map((v,i)=>(v+hi[i])/2)),hi.map((v,i)=>(v-lo[i])*s[i]),t,0x867674)
    continue
  }
  if(s[0]>2){
    brick(transform([.5,.5,.5]),s,0,0x85664c)
    brick(transform([.5,.99,.5]),[s[0]-.11,.015,s[2]-.11],0,0x366268)
  }else if(s[2]===.5){
    brick(transform([.5,.5,.5]),[1.995,s[1],.495],0,0x82757a)
    brick(transform([.5,1,.94]),[1.99,.015,.055],0,0xce995a)
  }else if(s[1]===4){
    for(let y=0;y<10;y++){
      const edges=y%2?[0,.25,.75,1]:[0,.5,1]
      for(let k=1;k<edges.length;k++)brick(transform([(edges[k-1]+edges[k])/2,(y+.5)/10,.5]),[2*(edges[k]-edges[k-1])-.018,.384,.18+random()*.04],t,0x79707a)
    }
    for(const h of [.05,.92])brick(transform([.5,h,.5]),[2,.27,.31],t,0x514958)
  }else for(const a of [.25,.75])for(const b of [.25,.75])brick(transform([a,.5,b]),[.986,.2,.986],0,0x5a5561)
}
for(const [x,z,h] of lamps){
  brick([x,h+1.68,z],[.18,.62,.18],0,0x442917)
  brick([x,h+1.96,z],[.35,.13,.35],0,0xbb7633)
  for(let n=0;n<4;n++)for(const side of [-1,1])brick([x+side*(.36+n*.16),h+3.05+n*.22,z-.48],[.33,.22,.62],0,0x746373)
}
const stoneMaterial=new T.MeshLambertMaterial()
for(const bricks of batches.values()){
  const mesh=new T.InstancedMesh(cube,stoneMaterial,bricks.length)
  bricks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.computeBoundingSphere()
  scene.add(mesh)
}
batches.clear()
function glow(x,y,z,color,intensity,distance){
  const l=new T.PointLight(color,intensity,distance,2)
  l.position.set(x,y,z);scene.add(l);return l
}
function jewel(x,y,z,color,shape=new T.OctahedronGeometry(.31)){
  const m=new T.Mesh(shape,new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z);scene.add(m);return m
}
const flames=lamps.map(([x,z,h])=>{
  const f=jewel(x,h+2.22,z,h?0xaffaff:0xffda74);f.scale.set(.46,1,.46)
  return f
})
const lights=Array.from({length:6},()=>glow(0,0,0,0xff7524,9,6))
const seals=layout.seals.map(id=>{
  const [a,b,c]=rooms[id],x=a*10,y=b*4+1.95,z=c*10
  const core=jewel(x,y,z,0xafffff)
  const ring=jewel(x,y,z,0x32ffd9,new T.TorusGeometry(.47,.022,5,4))
  return {id,y,core,ring,light:glow(x,y,z,0x19ffe1,9,6)}
})
const gate=glow(0,1.6,-23,0xff2244,20,7), runes=[]
for(let n=0;n<3;n++)runes.push(jewel(0,1.85,-24.5+n*.04,0xff2447,new T.TorusGeometry(1.58-n*.28,.025,6,4)))
const torch=glow(0,1,0,0xffcf96,4,5)
const dust=new T.BufferGeometry()
dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:4200},(_,i)=>random()*(i%3===1?8:50)-(i%3===1?0:25)),3))
const motes=new T.Points(dust,new T.PointsMaterial({size:.023,color:0xffcc82,transparent:true,opacity:.68}))
scene.add(motes)
const player=walker(solids,0,23)
let x=0,z=23,yaw=0,pitch=0,count=0,active=false,won=false,audio
const keys=new Set(),menu=$('main'),button=$('button')
function tone(hz){
  if(!audio)return
  const o=audio.createOscillator(),g=audio.createGain()
  o.connect(g).connect(audio.destination);o.frequency.value=hz;g.gain.value=.12
  g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+1.5);o.start();o.stop(audio.currentTime+1.6)
}
function pause(){
  active=false;keys.clear();menu.hidden=false;$('i').hidden=true
  button.textContent=won?'NEXT DUNGEON':'RESUME'
  $('h1').textContent=won?'GATE UNSEALED':'DEMONOLITH'
}
button.disabled=false;button.textContent='ENTER THE VAULT'
button.onclick=()=>{
  if(won){location.hash=String((levelSeed+1)>>>0);return location.reload()}
  active=true;menu.hidden=true;$('i').hidden=false
  audio??=new AudioContext();tone(110)
  renderer.domElement.requestPointerLock?.()?.catch(()=>{})
}
document.onpointerlockchange=()=>{if(!document.pointerLockElement)pause()}
window.onblur=()=>{if(active)pause()}
const keyCode=e=>e.code||(/^[a-z]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key)
window.onkeydown=e=>{
  if(keyCode(e)==='KeyN'&&!active){location.hash=String((levelSeed+1)>>>0);location.reload();return}
  if(keyCode(e)==='KeyM'&&!e.repeat)$('#map').hidden=!$('#map').hidden
  if(keyCode(e)==='Escape')pause();else keys.add(keyCode(e))}
window.onkeyup=e=>keys.delete(keyCode(e))
window.onmousemove=e=>{
  if(active&&(document.pointerLockElement||e.buttons)){
    yaw-=e.movementX*.0023;pitch=T.MathUtils.clamp(pitch-e.movementY*.0023,-1.38,1.38)
  }
}
const down=k=>Number(keys.has(k))
function play(dt){
  yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*2
  const a=down('KeyD')-down('KeyA'),b=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')
  const step=dt*(down('ShiftLeft')?6:3.7)/Math.max(1,Math.hypot(a,b))
  const nx=x+step*(Math.cos(yaw)*a-Math.sin(yaw)*b),nz=z-step*(Math.cos(yaw)*b+Math.sin(yaw)*a)
  player.move(nx-x,nz-z,dt,keys.delete('Space'))
  x=player.x;z=player.z
  for(const s of seals)if(s.core.visible&&Math.abs(player.y+1.35-s.y)<1.3&&Math.hypot(x-s.core.position.x,z-s.core.position.z)<1.1){
    s.core.visible=s.ring.visible=s.light.visible=false
    tone(220*++count);$('b').textContent='◆ '.repeat(count)+'◇ '.repeat(3-count)
    if(count===3){
      gate.color.setHex(0x22ffcf);runes.forEach(m=>m.material.color.copy(gate.color))
      $('header').textContent='Return to the glowing gate'
    }
  }
  if(count===3&&player.y<1.5&&z< -23&&Math.abs(x)<1.5){
    won=true;tone(880);document.exitPointerLock?.();pause();$('p').textContent='All three seals restored.'
  }
}
const chart=$('#map')?.getContext?.('2d')
function drawMap(){
  if(!chart||$('#map').hidden)return
  const y=player.y>=2?1:0
  chart.clearRect(0,0,240,278)
  chart.fillStyle='#ffe6b4'
  chart.font='15px Georgia';chart.textAlign='center'
  chart.fillText(y?'UPPER VAULT':'LOWER VAULT',120,23)
  for(let i=y*25;i<y*25+25;i++){
    const [a,,b]=rooms[i],u=120+40*a,v=132+40*b
    chart.fillStyle='#584953'
    for(const [dx,dz] of layout.tiles[i])chart.fillRect(u+8*dx-4,v+8*dz-4,8,8)
    chart.strokeStyle='#100c16';chart.lineWidth=2
    chart.strokeRect(u-20,v-20,40,40)
  }
  for(let i=y*25;i<y*25+25;i++){
    const [a,,b]=rooms[i],u=120+40*a,v=132+40*b
    chart.fillStyle='#baa084'
    for(const j of layout.links[i]){
      const [c,h,d]=rooms[j]
      if(h===y)chart.fillRect(u+(c-a)*20-3,v+(d-b)*20-3,6,6)
    }
    if(layout.masks[i]>>4){
      chart.fillStyle='#ffc977'
      for(let n=0;n<5;n++)chart.fillRect(u-13,v-12+n*5,26,2)
    }
    if(seals.some(s=>s.id===i&&s.core.visible)){
      chart.fillStyle='#73ffee';chart.fillText('◆',u,v+5)
    }
    if(i===layout.gate){chart.fillStyle=count===3?'#73ffee':'#ff6474';chart.fillText('Gate',u,v-10)}
  }
  chart.save();chart.translate(120+x*4,132+z*4);chart.rotate(-yaw)
  chart.fillStyle='white';chart.beginPath();chart.moveTo(0,-9);chart.lineTo(6,6);chart.lineTo(0,3);chart.lineTo(-6,6);chart.fill();chart.restore()
  chart.fillStyle='#ffc977';chart.font='13px system-ui';chart.fillText('Gold steps   /   Cyan seals',120,251)
  chart.fillText('Seed '+levelSeed,120,269)
}
let last=0,viewY=0,lastLightUpdate=-1,nearest=[]
function frame(ms){
  const t=ms/1000,elapsed=Math.min(.1,t-last)
  if(active)play(Math.min(.04,t-last))
  last=t
  viewY+=(player.y-viewY)*(1-Math.exp(-18*elapsed))
  camera.position.set(x,viewY+1.55,z);camera.rotation.set(pitch,yaw,0,'YXZ')
  torch.position.copy(camera.position)
  motes.position.y=Math.sin(t*.4)*.22
  flames.forEach((f,i)=>{f.scale.y=.94+.17*Math.sin(t*19+i)})
  if(t-lastLightUpdate>.1){
    lastLightUpdate=t
    nearest=flames.slice().sort((a,b)=>a.position.distanceToSquared(camera.position)-b.position.distanceToSquared(camera.position))
  }
  lights.forEach((l,i)=>{l.position.copy(nearest[i].position);l.position.z+=.28;l.color.setHex(l.position.y>4?0x65bfff:0xff7524);l.intensity=9*nearest[i].scale.y})
  for(const {core,ring,y} of seals){
    core.rotation.y=t;ring.rotation.z=t*.6;ring.rotation.y=t*.8
    core.position.y=ring.position.y=y+.14*Math.sin(t*2)
  }
  runes[1].rotation.z=t*.35
  drawMap();renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(0)





