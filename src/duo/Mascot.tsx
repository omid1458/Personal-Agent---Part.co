import {Stage} from '../art/Stage'
import {initialPals, type Pal} from '../companions'
import type {Expression} from '../art/expression'
import type {Setup} from './useSetup'

type MascotProps={
  pal:Pal,still:boolean,expression:Expression,partner?:number,cueId?:number
}

export function Mascot({pal,still,expression,partner=0,cueId}:MascotProps){
  return <div className="pal-stage" data-partner={partner}>
    <Stage id="friends" still={still} pal={pal} compact={partner!==0}
      expression={expression} partner={partner} cueId={cueId}/>
  </div>
}

export type ScreenProps={setup:Setup,still:boolean}

export function Company({setup,still,cueId}:ScreenProps & {cueId?:number}){
  const group=setup.variant===21&&!setup.editingName
  const props={expression:setup.reaction,still,cueId}
  const lead=setup.editingName?setup.friends.current:initialPals[group?2:0]
  return <div className={'company '+(group?'trio':'solo')}>
    <div className="group-space">
      <div className="nest"/>
      {group&&<>
        <Mascot pal={initialPals[3]} partner={1} {...props}/>
        <Mascot pal={initialPals[1]} partner={2} {...props}/>
      </>}
      <Mascot pal={lead} {...props}/>
      <div className="contact"/>
    </div>
  </div>
}
