import {join} from 'node:path'
const files={'/static-void/wave.js':'../static-void/wave.js','/level.js':'level.js','/':'index.html','/game.js':'game.js','/engine.js':'../static-void/engine.js','/three.js':'node_modules/three/build/three.module.js','/stone.vox':'stone.vox','/pillar.vox':'pillar.vox'}
const server=Bun.serve({hostname:'127.0.0.1',port:4177,fetch(req){
  const path=files[new URL(req.url).pathname]
  return typeof path==='string'?new Response(Bun.file(join(import.meta.dir,path)),{headers:{'Cache-Control':'no-store'}}):new Response('Missing',{status:404})
}})
console.log(server.url.href)


