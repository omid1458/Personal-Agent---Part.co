import {useEffect,useState,type CSSProperties} from 'react'
import {RotateCcw} from 'lucide-react'
import {Designer} from '../views/Studio'
import {colors,type Pal} from '../companions'
import type {Expression} from '../art/expression'
import type {Variant} from '../duo/useSetup'
import {Layer} from './Layer'

type Props={
  variant:Variant
  still:boolean
  close:()=>void
  create:(pal:Pal)=>void
  skipTour?:()=>void
}

export function Creator({variant,still,close,create,skipTour}:Props){
  const [blank]=useState<Pal>(()=>({
    name:'',role:'',style:0,shape:0,mood:0,prop:0,color:variant===21?3:4
  }))
  const [draft,setDraft]=useState(blank)
  const [expression,react]=useState<Expression>('idle')
  const [resets,reset]=useState(0)
  useEffect(()=>{
    if(expression!=='chosen')return
    const handle=window.setTimeout(()=>react('idle'),850)
    return ()=>window.clearTimeout(handle)
  },[expression,draft])
  function clear(){
    setDraft(blank)
    react('idle')
    reset(value=>value+1)
  }
  return <Layer full title="ساخت دستیار" className="new-agent" still={still} close={close}
    action={<button type="button" className="round restore" aria-label="بازنشانی ظاهر و نام"
      onClick={clear}><RotateCcw size={19}/></button>}>
    <div className="studio editing" data-style={draft.style}
      style={{'--tint':colors[draft.color].paper} as CSSProperties}>
      <Designer key={resets} creating skipTour={skipTour} model={draft} still={still} compact={false} expression={expression}
        onReact={react} update={patch=>setDraft(current=>({...current,...patch}))}
        commit={name=>create({...draft,name})} cancel={close}/>
    </div>
  </Layer>
}
