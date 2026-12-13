import {collapse,directions} from '../static-void/wave.js'
export const rooms=[]
for(let y=0;y<2;y++)for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++)rooms.push([x,y,z])
const index=new Map(rooms.map((p,i)=>[p.join(),i]))
const adjacent=rooms.map(p=>directions.map(d=>index.get(p.map((v,k)=>v+d[k]).join())))
const ordinary=Array.from({length:15},(_,i)=>i+1)

export function generate(seed){
  let state=seed>>>0
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const choose=items=>items[Math.floor(rand()*items.length)]
  const spawn=22,gate=2
  const stairs=new Set([choose([10,11]),choose([13,14])])
  const fixed=rooms.map(([x,y,z],i)=>stairs.has(i%25)?(y?33:20):0)
  const required=rooms.map(()=>0)

  // Reserve a connected set of passages on each floor. Collapse chooses
  // the remaining branches and loops and pairs both stair landings.
  for(const start of [spawn,spawn+25]){
    const stack=[start],seen=new Set(stack)
    while(stack.length){
      const i=stack.at(-1)
      const options=[0,1,2,3].filter(d=>{
        const j=adjacent[i][d]
        return j!==undefined&&!fixed[j]&&!seen.has(j)
      })
      if(!options.length){stack.pop();continue}
      const d=choose(options),j=adjacent[i][d]
      required[i]|=1<<d
      required[j]|=1<<((d+2)%4)
      stack.push(j);seen.add(j)
    }
    if(seen.size!==23)throw Error('Disconnected floor')
  }
  const masks=collapse(rooms,p=>{
    const i=index.get(p.join())
    if(fixed[i])return fixed[i]===20?[20]:[...ordinary,33]
    return ordinary.filter(m=>(m&required[i])===required[i])
  },rand)
  if(!masks)throw Error('Conflicting doors')
  const links=masks.map((m,i)=>adjacent[i].filter((j,d)=>m&1<<d))
  const seals=[choose([0,4,20,24]),choose([25,45]),choose([29,49])]
  const shapes=masks.map((m,i)=>{
    if(m>>4)return 'steps'
    if(seals.includes(i))return 'shrine'
    if(i===spawn||i===gate)return 'hall'
    return choose(['gallery','cross','court','hall','gallery'])
  })
  const tiles=shapes.map((shape,i)=>{
    const cells=[]
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const u=Math.abs(a),v=Math.abs(b)
      const passage=(a===0&&(masks[i]&(b<0?1:4)))||(b===0&&(masks[i]&(a<0?2:8)))
      if(shape==='gallery'&&!passage&&(u||v))continue
      if(shape==='cross'&&u&&v&&u+v>2)continue
      if(shape==='court'&&u+v>3)continue
      if(shape==='steps'&&u>1)continue
      cells.push([a,b])
    }
    return cells
  })
  return {spawn,gate,masks,links,seals,shapes,tiles}
}
