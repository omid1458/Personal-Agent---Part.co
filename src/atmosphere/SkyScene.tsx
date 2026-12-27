import {memo,type CSSProperties} from 'react'
import {Stage} from '../art/Stage'
import {useAtmosphere} from './Atmosphere'

function particles(count:number,falling:boolean){
  return Array.from({length:count},(_,i)=>{
    const depth=(i*127%37)/37
    const speed=falling?1+depth*.64:3+depth*3.5
    const style={
      left:((i*71.89)%105-2)+'%',
      '--rest':((i*29.31)%100)+'%',
      '--depth':depth,
      '--size':(.85+depth*1.95)+'px',
      '--offset':(-(i*.618034%1)*speed)+'s',
      '--speed':speed+'s'
    } as CSSProperties
    return <i style={style} key={i}/>
  })
}

// Stable positions avoid a jump when the clock or forecast updates.
const Stars=memo(()=> <div className="sky-stars">{particles(64,false)}</div>)
const Droplets=memo(()=> <div className="sky-drops">{particles(46,true)}</div>)

export function SkyScene({still}:{still:boolean}){
  const {weather,dark}=useAtmosphere()
  const wet=weather==='rain'||weather==='snow'||weather==='storm'
  return <div className="sky-scene" aria-hidden="true">
    {dark&&<Stars/>}
    <div className="sky-light"/>
    <div className="sky-silk"><Stage id="ribbon" compact still={still}/></div>
    {weather&&weather!=='clear'&&<div className="sky-mist"><i/><i/><i/></div>}
    {wet&&<Droplets/>}
  </div>
}
