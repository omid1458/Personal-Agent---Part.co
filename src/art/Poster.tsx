import {useContext} from 'react'
import {ClimateContext} from './climate'
import type {Look} from '../companions'
import type {Expression} from './expression'
import {columns,placement,portrait,rows} from './atlas'

function Tile({index, trimmed=false}:{index?:number, trimmed?:boolean}){
  if(index===undefined)return null
  const {column,row,half}=placement(index)
  return <span className="render-layer" data-crop={half ? 'crown' : trimmed ? 'lower' : undefined} style={{
    backgroundSize:columns*100+'% '+rows*100+'%',
    backgroundPosition:(100*column/(columns-1))+'% '+(100*row/(rows-1))+'%'
  }}/>
}

export function Poster({look,expression}:{look:Look,expression?:Expression}){
  const layers=portrait(look,expression,useContext(ClimateContext))
  return <span className="render-poster" aria-hidden="true">
    <Tile index={layers.body} trimmed={layers.crown!==undefined}/>
    <Tile index={layers.crown}/>
    <Tile index={layers.tailoring}/>
    {layers.face===undefined?<span className="sleepy-face"><i/><i/></span>:<Tile index={layers.face}/>}
    <Tile index={layers.accessory}/>
    <Tile index={layers['winter-jacket']}/>
    <Tile index={layers['rain-beads']}/>
    <Tile index={layers['sun-glasses']}/>
    <Tile index={layers.signal}/>
  </span>
}
