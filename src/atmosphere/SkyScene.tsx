import {memo,type CSSProperties} from 'react'
import {Stage} from '../art/Stage'
import {useAtmosphere} from './Atmosphere'

function points(count:number){
  return Array.from({length:count},(_,i)=>{
    const depth=(i*127%37)/37
    const style={
      left:((i*71.89)%105-2)+'%',
      top:((i*29.31)%100)+'%',
      '--depth':depth,
      '--size':(.68+depth*1.72)+'px',
      '--offset':(-(i*.618034%1)*6)+'s',
      '--speed':(3+depth*3.5)+'s'
    } as CSSProperties
    return <i style={style} key={i}/>
  })
}

const Stars=memo(()=> <div className="sky-stars">{points(76)}</div>)
const Fallback=memo(()=> <div className="still-drops">{points(120)}</div>)

export function SkyScene({still}:{still:boolean}){
  const {weather,dark}=useAtmosphere()
  const falls=weather==='rain'||weather==='snow'||weather==='storm'
  return <div className="sky-scene" data-still={still?'true':undefined} aria-hidden="true">
    <div className="sky-glow"/>
    <div className="sky-silk"/>
    {dark&&<Stars/>}
    {weather&&weather!=='clear'&&<div className="sky-mist"><i/><i/></div>}
    {falls&&<div className="sky-drops">
      <Stage id="weather" compact still={still} falling={weather}/>
      <Fallback/>
    </div>}
  </div>
}
