// Rebuild editable MagicaVoxel prototypes with bun assets.js
const int=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
const pack=(...parts)=>Buffer.concat(parts.map(v=>typeof v==='number'?int(v):Buffer.from(v)))
const chunk=(name,data)=>pack(name,data.length,0,data)
async function model(name,w,h,fill){
  const points=[]
  for(let x=0;x<w;x++)for(let y=0;y<w;y++)for(let z=0;z<h;z++)
    if(fill(x+.5-w/2,y+.5-w/2,z))points.push(x,y,z,1)
  const body=pack(chunk('SIZE',pack(w,w,h)),chunk('XYZI',pack(points.length/4,points)),chunk('RGBA',pack([155,147,144,255],Buffer.alloc(1020))))
  await Bun.write(name+'.vox',pack('VOX ',150,'MAIN',0,body.length,body))
}
await model('stone',1,1,()=>true)
await model('pillar',10,40,(x,y,z)=>Math.max(Math.abs(x),Math.abs(y))<(z<3||z>=37?5:z<5||z>=35||z===12||z===29?4:3))
