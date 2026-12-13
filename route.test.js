import {test,expect} from 'bun:test'
import * as Three from 'three'
import {World,compile,walker,readVox} from '../static-void/engine.js'
import {generate,rooms} from './level.js'
import {readFileSync} from 'node:fs'

test('seed replay, diversity and connectivity',()=>{
 const variants=new Set()
 for(let i=0;i<3000;i++){
   const {links,masks}=generate(i)
   const seen=new Set([22])
   for(const id of seen)for(const next of links[id])seen.add(next)
   expect(seen.size).toBe(50)
   variants.add(masks.join())
 }
 expect(variants.size).toBeGreaterThan(500)
 expect(generate(302)).toEqual(generate(302))
},60000)

test('walk generated routes including stairs in both directions',async()=>{
 const elements={}
 const document={querySelector:key=>elements[key]??={},body:{append(){}}}
 const T={...Three,WebGLRenderer:class {setSize(){} render(){}}}
 const source=readFileSync(import.meta.dir+'/game.js','utf8').replace(/^import .*$/gm,'')
 const simulate=new (async()=>{}).constructor('T','World','compile','walker','readVox','document','window','innerWidth','innerHeight','requestAnimationFrame','fetch','generate','rooms','location',source+`
 function walk(key,n){
   keys.add(key)
   for(let i=0;i<n;i++)play(.1/3.7)
   keys.clear()
 }
 walk('KeyW',30)
 let start=layout.spawn
 function travel(end){
   const paths=new Map([[start,[]]])
   for(const [id,path] of paths)for(const next of layout.links[id])
     if(!paths.has(next))paths.set(next,[...path,next])
   for(const next of paths.get(end)){
     const [a,b,c]=rooms[next]
     if(Math.abs(a*10-x)>1)walk(a*10>x?'KeyD':'KeyA',100)
     if(Math.abs(c*10-z)>1)walk(c*10>z?'KeyS':'KeyW',100)
     if(Math.hypot(a*10-x,c*10-z)>.01||(!(layout.masks[next]>>4)&&Math.abs(player.y-b*4-(layout.seals.includes(next)?.6:0))>.01))
       throw Error([levelSeed,next,x,player.y,z].join())
   }
   start=end
 }
 travel(layout.gate);walk('KeyW',35)
 const early=won
 walk('KeyS',35)
 for(const [i,mask] of layout.masks.entries())if(mask===20){
   travel(i+5)
   walk('KeyW',200)
   if(Math.abs(player.y-4)>.001||Math.abs(z+10)>.01)throw Error('Blocked ascent '+levelSeed)
   walk('KeyS',200)
   if(Math.abs(player.y)>.001||Math.abs(z-10)>.01)throw Error('Blocked descent '+levelSeed)
 }
 for(const id of layout.seals)travel(id)
 for(let i=0;i<rooms.length;i++)if(!(layout.masks[i]>>4))travel(i)
 travel(layout.gate);walk('KeyW',35)
 return {count,early,won}
 `)
 for(const seed of [1,2,3,4,5,6,7,8,9,10,302,4294967295])
   expect(await simulate(T,World,compile,walker,readVox,document,{},800,600,()=>{},name=>Bun.file(import.meta.dir+'/'+name),generate,rooms,{hash:'#'+seed})).toEqual({count:3,early:false,won:true})
},30000)
