import {Pencil,SlidersHorizontal} from 'lucide-react'
import {motion} from 'motion/react'
import {Stage} from '../art/Stage'
import {TraitButtons} from '../Traits'
import {Mobile,OtherMethods,type Flow} from './Methods'
import {PalStage,Portrait,Selectors,Switcher} from './Studio'

export function Sorbet(flow:Flow){
  const {friends,entry,still,compact}=flow
  function customize(color:number,trigger:HTMLButtonElement){
    friends.start()
    friends.update({color})
    entry.open('agents',trigger)
  }
  return <div className="intro sorbet-page">
    <h1 tabIndex={-1} className="sr-text">انتخاب دستیار و ورود</h1>
    <div className="sorbet-hero"><PalStage compact={compact} still={still} pal={friends.current}/></div>
    <div className="block">
      <Switcher friends={friends}/>
      <div className="tint-tray">
        <TraitButtons trait="color" value={friends.current.color} choose={customize}/>
        <button type="button" className="tweak" aria-label="تغییر ظاهر دستیار"
          onClick={event=>customize(friends.current.color,event.currentTarget)}><SlidersHorizontal size={19}/></button>
      </div>
      <Mobile {...flow}/>
      <OtherMethods entry={entry}/>
    </div>
  </div>
}

export function ClubHero({friends:f,still,compact,entry}:Flow){
  const sides=[(f.index+1)%4,(f.index+3)%4]
  const browsing=entry.view==='start'
  const happy=entry.status==='ok'||entry.view==='done'
  return <div className="pals-hero">
      <div className="sun" aria-hidden="true"/>
      {sides.map((index,i)=>
        <motion.button key={index} className={'side-pal side-'+i}
          initial={still?false:{opacity:0,scale:.76}} animate={{opacity:1,scale:1}}
          transition={{duration:still?0:.32}} disabled={!browsing} aria-hidden={!browsing} onClick={()=>f.select(index)} aria-label={'انتخاب '+f.pals[index].name}>
          {compact?<Portrait pal={f.pals[index]}/>:
            <span className="portrait companion" aria-hidden="true">
              <Stage id="friends" compact still={still} pal={f.pals[index]} happy={happy}/>
            </span>}
        </motion.button>)}
      <PalStage compact={compact} still={still} pal={f.current} happy={happy}/>
    </div>
}

export function Pals(flow:Flow){
  const {friends:f,entry}=flow
  return <div className="intro pals-page">
    <ClubHero {...flow}/>
    <div className="club">
      <div className="block">
        <div className="club-title">
          <div aria-live="polite" aria-atomic="true"><h1 tabIndex={-1} dir="auto">{f.current.name}</h1><p>{f.current.role}</p></div>
          <button type="button" className="tweak" onClick={event=>{
            f.start()
            entry.open('agents',event.currentTarget)
          }}>
            <Pencil size={15}/>شخصی‌سازی
          </button>
        </div>
        <Selectors friends={f}/>
        <Mobile {...flow}/>
        <OtherMethods entry={entry}/>
      </div>
    </div>
  </div>
}
