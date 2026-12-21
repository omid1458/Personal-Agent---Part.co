import {Check, ChevronRight, Pencil} from 'lucide-react'
import {motion} from 'motion/react'
import {PalStage} from './Studio'
import {ClubHero} from './Pets'
import {Wave, Crew, type Flow} from './Methods'

function ResultArt(flow:Flow){
  const {friends,edition,compact,still}=flow
  if(edition.id==='pals')return <ClubHero {...flow}/>
  return <div className="final-art">
    {edition.id==='peek'&&<Crew {...flow}/>}
    <PalStage pal={friends.current} compact={compact} still={still} happy/>
  </div>
}

// The last state stays on the selected assistant so it can be reviewed or changed.
export function Chosen(flow:Flow){
  const {entry,friends,edition,still}=flow
  const pal=friends.current
  return <div className="verified">
    {edition.id==='current'&&<Wave {...flow}/>}
    <ResultArt {...flow}/>
    <div className="result-copy block">
      <motion.span className="seal" initial={still?false:{scale:.65,opacity:0}} animate={{scale:1,opacity:1}}
        transition={{type:'spring',bounce:.35,duration:still?0:.48}}>
        <Check size={18} strokeWidth={3}/>دستیار انتخاب شد
      </motion.span>
      <h1 tabIndex={-1} aria-label={pal.name+' به عنوان دستیار انتخاب شد'} dir="auto">{pal.name}</h1>
      <p>{pal.role}</p>
    </div>
    <div className="result-actions block">
      <button type="button" className="action primary change-pal" onClick={entry.back}>
        <ChevronRight size={20}/>تغییر دستیار
      </button>
      <button type="button" className="alternative edit-last" onClick={event=>{
        friends.start()
        entry.open('edit',event.currentTarget)
      }}>
        <Pencil size={16}/>شخصی‌سازی
      </button>
    </div>
  </div>
}
