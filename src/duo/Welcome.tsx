import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {motion} from 'motion/react'
import {ChevronLeft,ChevronsLeft,Compass,Sparkle} from 'lucide-react'
import {Action} from '../EntryParts'
import {Mascot,type ScreenProps} from './Mascot'

const segmenter=new Intl.Segmenter('fa',{granularity:'grapheme'})

// Each beat ends on a grapheme boundary. Give Ava a short breath at punctuation.
function narration(nickname:string){
  const lines=[
    'سلام '+nickname+'!',
    'من آوام، دستیار شخصی‌ات برای کارهای سازمانی.',
    'همه‌چیز آماده‌ست. دوست داری یه تور کوتاه بریم یا همین الان شروع کنیم؟'
  ]
  let at=240
  const beats=lines.flatMap((line,row)=>{
    const parts=Array.from(segmenter.segment(line),({segment,index})=>{
      const pause=/[.!؟،]/u.test(segment)
      const beat={at,row,end:index+segment.length,pause}
      at+=pause?230:34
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
  const focusChoice=useRef(false)
  const choices=useRef<HTMLDivElement>(null)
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
  useLayoutEffect(()=>{
    if(done&&focusChoice.current)choices.current?.querySelector('button')?.focus({preventScroll:true})
  },[done])
  function line(row:number){
    const visible=done||beat?.row>row?lines[row]:beat?.row===row?lines[row].slice(0,beat.end):''
    return <>
      <span className="sr-text">{lines[row]}</span>
      <span className="narration" aria-hidden="true">
        <span className="line-space">{lines[row]}</span>
        <span className="typed" data-typing={!done&&beat?.row===row}>{visible}</span>
      </span>
    </>
  }
  return <div className="welcome-scene block" data-speaking={!!speaking}>
    <motion.div className="arrival" initial={still?false:{opacity:0,scale:.82,y:16}}
      animate={{opacity:1,scale:1,y:0}} transition={{type:'spring',stiffness:160,damping:18}}>
      <div className="contact"/>
      <Sparkle className="glint" fill="currentColor" aria-hidden/>
      <Sparkle className="glint" fill="currentColor" aria-hidden/>
      <Mascot pal={host} still={still} expression={done?'ready':speaking?'narrating':'idle'}/>
    </motion.div>
    <header>
      <h1 tabIndex={-1}>{line(0)}</h1>
      <p>{line(1)}</p>
      <p className="tour-question">{line(2)}</p>
    </header>
    <div className="welcome-actions">
      {!done&&<button type="button" className="skip-intro"
        onFocus={()=>{focusChoice.current=true}} onBlur={()=>{focusChoice.current=false}}
        onClick={()=>{focusChoice.current=true;reveal(beats.length)}}>
        نمایش متن کامل<ChevronsLeft size={18} aria-hidden/>
      </button>}
      <motion.div ref={choices} className="start-paths" inert={!done} aria-hidden={!done}
        initial={false} animate={{opacity:done?1:0,y:done?0:8}} transition={{duration:still?0:.28}}>
        <Action className="start-tour" label="تور آموزشی" icon={<Compass size={21}/>} onClick={()=>setup.begin('tour')}/>
        <Action className="start-direct" kind="secondary" label="همین حالا شروع کنیم" icon={<ChevronLeft size={18}/>}
          onClick={()=>setup.begin('direct')}/>
      </motion.div>
    </div>
  </div>
}
