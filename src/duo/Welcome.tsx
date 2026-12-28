import {useEffect,useMemo,useState} from 'react'
import {motion} from 'motion/react'
import {ChevronLeft,Compass,Sparkle} from 'lucide-react'
import {Action} from '../EntryParts'
import {Mascot,type ScreenProps} from './Mascot'

const segmenter=new Intl.Segmenter('fa',{granularity:'grapheme'})

// Each beat ends on a grapheme boundary. Give Ava a short breath at punctuation.
function narration(nickname:string){
  const lines=[
    'سلام '+nickname+'!',
    'من آوام، دستیار شخصی‌ات برای کارهای سازمانی.',
    'همه‌چیز آماده‌ست. یه تور کوتاه بریم یا مستقیم وارد خونه بشیم؟'
  ]
  let at=240
  const beats=lines.flatMap((line,row)=>{
    const parts=Array.from(segmenter.segment(line),({segment,index})=>{
      const pause=/[.!؟،]/u.test(segment)
      const beat={at,row,end:index+segment.length,pause}
      at+=pause?200:28
      return beat
    })
    at+=160
    return parts
  })
  return {lines,beats}
}

export function Welcome({setup,still}:ScreenProps){
  const {lines,beats}=useMemo(()=>narration(setup.nickname),[setup.nickname])
  const host=useMemo(()=>({...setup.mascot,mood:1}),[setup.mascot])
  const [count,reveal]=useState(still?beats.length:0)
  const done=still||count>=beats.length
  const beat=beats[count-1]
  const speaking=!done&&beat&&!beat.pause
  useEffect(()=>{
    if(done){
      reveal(beats.length)
      return
    }
    const start=performance.now()
    let index=0
    let timer=0
    function next(){
      const elapsed=performance.now()-start
      while(index<beats.length&&beats[index].at<=elapsed)index++
      reveal(index)
      if(index<beats.length)timer=window.setTimeout(next,Math.max(1,beats[index].at-elapsed))
    }
    next()
    return ()=>window.clearTimeout(timer)
  },[beats,done])
  function line(row:number){
    const text=lines[row]
    const end=done||beat?.row>row?text.length:beat?.row===row?beat.end:0
    // Keep wrapping and shaping stable while each line is revealed.
    return <span className="narration" aria-hidden="true">
      <span className="typed" aria-hidden="true">{text.slice(0,end)}</span>
      <span className="line-space" aria-hidden="true">{text.slice(end)}</span>
    </span>
  }
  return <div className="welcome-scene block" data-speaking={!!speaking}>
    <motion.div className="arrival" initial={still?false:{opacity:0,scale:.82,y:16}}
      animate={{opacity:1,scale:1,y:0}} transition={{type:'spring',stiffness:160,damping:18}}>
      <div className="contact"/>
      <Sparkle className="glint" fill="currentColor" aria-hidden/>
      <Sparkle className="glint" fill="currentColor" aria-hidden/>
      <Mascot pal={host} still={still} expression={done?'ready':'narrating'} paused={!speaking}/>
    </motion.div>
    <header>
      <h1 tabIndex={-1} aria-label={lines[0]}>{line(0)}</h1>
      <p aria-label={lines[1]}>{line(1)}</p>
      <p className="tour-question" aria-label={lines[2]}>{line(2)}</p>
    </header>
    <div className="welcome-actions">
      <motion.div className="start-paths" inert={!done} aria-hidden={!done}
        initial={false} animate={{opacity:done?1:0,y:done?0:8}} transition={{duration:still?0:.28}}>
        <Action className="start-tour" kind="secondary" label="تور آموزشی" icon={<Compass size={21}/>} onClick={()=>setup.begin('tour')}/>
        <Action className="start-direct" label="رد کردن تور آموزشی" icon={<ChevronLeft size={18}/>}
          onClick={()=>setup.begin('direct')}/>
      </motion.div>
    </div>
  </div>
}
