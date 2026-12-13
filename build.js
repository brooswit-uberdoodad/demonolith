import {readFileSync as read,writeFileSync as write,unlinkSync} from 'node:fs'
const source=read('game.js','utf8').replace('./three.js','three').replace('./engine.js','../static-void/engine.js')
.replace("new Uint8Array(await (await fetch(name+'.vox')).arrayBuffer())", "Uint8Array.from(atob(assets[name]),c=>c.charCodeAt(0))")
const assets=Object.fromEntries(['stone','pillar'].map(k=>[k,read(k+'.vox').toString('base64')]))
write('.entry.js','const assets='+JSON.stringify(assets)+';\n'+source)
try{
 const build=await Bun.build({entrypoints:['.entry.js'],target:'browser',minify:true})
 if(!build.success)throw build.logs
 const script=await build.outputs[0].text()
 const license=read('node_modules/three/LICENSE','utf8')
 write('Demonolith.html',read('index.html','utf8').replace('<script type="module" src="game.js"></script>',()=>'<script type="module">/* Three.js\n'+license+'*/\n'+script+'</script>'))
}finally{unlinkSync('.entry.js')}
