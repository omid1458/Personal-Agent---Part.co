import type {Look} from '../companions'
import {protectedLook,type Expression} from './expression'

// The sheet consists of transparent renders from the same orthographic rig.
// 180 coats, 35 faces, 8 props and four activity cues share a 16 × 15 grid.
function Tile({index}:{index:number}){
  const column=index%16
  const row=Math.floor(index/16)
  return <span className="render-layer" style={{backgroundPosition:(100*column/15)+'% '+(100*row/14)+'%'}}/>
}

const signals=['hearing','thinking','working','speaking']

export function Poster({look,expression}:{look:Look,expression?:Expression}){
  const {style,shape,color,prop}=look
  const signal=signals.indexOf(expression??'')
  let mood=look.mood
  if(expression==='delight'||expression==='welcome')mood=2
  if(expression==='reading'||expression==='listening'||(expression==='ready'&&mood===3)||signal>=0)mood=1
  return <span className="render-poster" aria-hidden="true">
    <Tile index={style*36+shape*6+color}/>
    {protectedLook(expression)?<span className="sleepy-face"><i/><i/></span>:<Tile index={180+style*7+mood}/>}
    {prop>0&&<Tile index={215+prop}/>}
    {signal>=0&&<Tile index={223+signal}/>}
  </span>
}
