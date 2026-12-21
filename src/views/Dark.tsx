import {Brand} from '../EntryParts'
import {Stage} from '../art/Stage'
import {PalStage} from './Studio'
import {Mobile,OtherMethods,Signal,ScanButton,Code,Wave,type Flow} from './Methods'

export function Immersion(flow:Flow){
  const {friends:{current},entry,compact,still}=flow
  return <div className="intro immersion-page">
    <div className="aura">
      <Wave {...flow}/>
      <PalStage compact={compact} still={still} pal={current}/>
    </div>
    <div className="block">
      <h1>من <bdi>{current.name}</bdi> هستم</h1>
      <p>دستیار شخصی شما</p>
      <div className="paired">
        <Mobile {...flow}/>
        <ScanButton entry={entry} iconOnly/>
      </div>
      <OtherMethods entry={entry} face={false}/>
    </div>
  </div>
}

export function Sound(flow:Flow){
  const {entry,still}=flow
  return <div className="intro sound-page">
    <div className="equalizer"><Signal/></div>
    <div className="block">
      <Code entry={entry} still={still} access/>
      <Mobile {...flow}/>
      <OtherMethods entry={entry}/>
    </div>
  </div>
}

export function Stars(flow:Flow){
  const {entry,still,compact,friends}=flow
  return <div className="intro stars-page">
    <div className="night">
      <div className="sparkles" aria-hidden="true">
        {Array.from({length:18},(_,i)=><i key={i} style={{top:8+(i*31)%85+'%',left:6+(i*61)%88+'%',animationDelay:-.45*i+'s'}}/>)}
      </div>
      <PalStage compact={compact} still={still} pal={friends.current}/>
    </div>
    <div className="block night-dock">
      <div className="night-heading"><h1>ورود به آوا</h1><Signal count={33}/></div>
      <Mobile {...flow}/>
      <OtherMethods entry={entry}/>
    </div>
  </div>
}

export function Fire(flow:Flow){
  const {entry,still,compact}=flow
  return <div className="intro fire-page">
    <div className="filament"><Stage id="thread" compact={compact} still={still}/></div>
    <div className="block">
      <h1><Brand mark={false}/></h1>
      <p>دستیار هوشمند شما</p>
      <Mobile {...flow}/>
      <OtherMethods entry={entry}/>
    </div>
  </div>
}
