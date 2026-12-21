import {Check} from 'lucide-react'
import {colors,looks,extras,tempers,styles,initialPals,type Look} from './companions'
import {Poster} from './art/Poster'

export const traits={style:'سبک',shape:'فرم',prop:'لوازم',mood:'چهره',color:'رنگ'}
export type Trait=keyof typeof traits
const options={style:styles,shape:looks,prop:extras,mood:tempers,color:colors.map(color=>color.label)}

function sample(look:Look,trait:Trait,index:number) {
  // Keep each set comparable. Hats can obscure ears, and glasses can hide a wink.
  const model={...look,prop:0,mood:1,[trait]:index}
  if(trait==='style'){
    model.shape=0
    model.color=[4,0,2,5,1][index]
  }
  return model
}

export function TraitButtons({trait,value,choose,look=initialPals[0]}:{
  trait:Trait
  value:number
  look?:Look
  choose:(index:number,trigger:HTMLButtonElement)=>void
}){
  return <div className={'choices '+trait} role="group" aria-label={traits[trait]}>
    {options[trait].map((label,index)=>{
      const active=value===index
      return <button key={label} type="button" aria-label={label} title={label}
        aria-pressed={active} onClick={event=>choose(index,event.currentTarget)}>
        {trait==='color'?<i className="swatch" aria-hidden="true" style={{
          background:'linear-gradient(135deg,'+colors[index].tip+','+colors[index].ink+' 80%)'
        }}>{active&&<Check size={17} strokeWidth={2.5}/>}</i>:<>
          <span className="trait-sample"><Poster look={sample(look,trait,index)}/></span>
          <span className="trait-caption">{label}</span>
        </>}
      </button>
    })}
  </div>
}
