import {Sigil} from '../EntryParts'
import {Code, Crew, Field, OtherMethods, Signal, Wave, type Flow} from './Methods'
import {ClubHero} from './Pets'
import {PalStage} from './Studio'

function AccessArt(flow:Flow){
  const {edition,entry,friends,compact,still}=flow
  switch(edition.id){
    case 'sorbet':
      return <div className="sorbet-hero">
        <PalStage pal={friends.current} compact={compact} still={still} happy={entry.status==='ok'}/>
      </div>
    case 'pals':
      return <ClubHero {...flow}/>
    case 'current':
      if(entry.view==='mobile')return <div className="listener">
        <Signal count={69}/>
        <PalStage pal={friends.current} compact={compact} still={still}/>
      </div>
      return <div className="voice-mark">
        <Sigil size={68}/>
        <Signal count={59}/>
      </div>
  }
  return <Crew {...flow}/>
}

export function Access(flow:Flow){
  const {entry,edition,still,compact}=flow
  const code=entry.view==='code'
  const method=entry.view==='work'?'work':'mobile'
  const club=edition.id==='pals'
  return <section className="access">
    {edition.id==='current'&&<Wave {...flow}/>}
    <AccessArt {...flow}/>
    <div className={club?'club':'access-body'}>
      <div className="block">
        {code?<Code entry={entry} still={still} compact={compact}/>:<>
          <div className="method-form">
            <h1>ورود به آوا</h1>
            <Field entry={entry} method={method} still={still}/>
          </div>
          <OtherMethods entry={entry} method={method}/>
        </>}
      </div>
    </div>
  </section>
}
