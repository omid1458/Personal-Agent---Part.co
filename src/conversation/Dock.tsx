import {Badge} from './Indicators'
import {launch} from './launch'
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react'
import {AnimatePresence,motion,useMotionValue,useSpring} from 'motion/react'
import {CalendarDays,House,LayoutGrid,MessagesSquare} from '../icons'
import {GlassRim} from './GlassRim'
import {titles,toolsEnabled} from './workspace'
import {useAgentPress,watchForCancellation} from './useAgentPress'
import type {SectionProps} from './Sections'

const slots=['agent','home','inbox','calendar','apps'] as const
const icons={home:House,inbox:MessagesSquare,calendar:CalendarDays,apps:LayoutGrid}
const tabs=slots.filter(slot=>slot!=='agent')
const prompts=['آیا سؤالی داری؟','برنامهٔ امروزت رو مرور کنیم؟','جلسه‌ای تنظیم کنیم؟','چیزی یادداشت کنم؟','کارهای تیمت رو پیگیری کنیم؟']

function ChatPrompt({still}:{still:boolean}){
  const [index,setIndex]=useState(0)
  const prompt=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    if(still)return
    const timer=window.setInterval(()=>{
      if(document.hidden||prompt.current?.closest('button:is(:focus,:hover,:active)'))return
      setIndex(current=>(current+1)%prompts.length)
    },4300)
    return ()=>window.clearInterval(timer)
  },[still])
  return <span className="prompt-window" aria-hidden ref={prompt}>
    <AnimatePresence initial={false}>
      <motion.span key={index}
        initial={{opacity:0,y:9}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-9}}
        transition={{duration:still?0:.32,ease:[.22,.72,.23,1]}}>
        {prompts[index]}
      </motion.span>
    </AnimatePresence>
  </span>
}

type DockProps={
  data:SectionProps
  manage:(agent:number,button:HTMLElement)=>void
  construction:(button:HTMLElement)=>void
  navigate:(tab:keyof typeof icons)=>void
  top:()=>void
}

type Gesture={
  x:number
  y:number
  step:number
  pointer:number
  dragging:boolean
  stopWatching:()=>void
}

export function Dock({data,manage,navigate,top,construction}:DockProps){
  const {chat,work,pals,still}=data
  const {section,mainAgent}=work
  const agent=pals[mainAgent]
  const primaryPress=useAgentPress(
    button=>launch(button,()=>chat.enterAgent(mainAgent)),
    agent?button=>manage(mainAgent,button):undefined
  )
  const current=section==='calendar'||section==='inbox'?section:
    toolsEnabled&&section!=='home'?'apps':'home'
  const unread=chat.threads.some(t=>t.unread&&work.options(t.agent).notify)
  const nav=useRef<HTMLElement>(null)
  const gesture=useRef<Gesture|null>(null)
  const drag=useMotionValue(0)
  const offset=useSpring(drag,{stiffness:720,damping:39,mass:.6})
  const selectedIndex=tabs.indexOf(current)

  function resetGesture(){
    if(!gesture.current)return
    gesture.current.stopWatching()
    gesture.current=null
    const bar=nav.current!
    delete bar.dataset.dragging
    bar.style.removeProperty('--shine-at')
    drag.set(0)
  }

  useEffect(()=>{
    const bar=nav.current!
    // A native fling can consume the next tap. Only claim horizontal drags
    // of the selected tab, leaving scrolling and multi-touch to the browser.
    function preventFling(event:TouchEvent){
      if(gesture.current?.dragging&&event.touches.length===1&&event.cancelable)event.preventDefault()
    }
    bar.addEventListener('touchmove',preventFling,{passive:false})
    return ()=>{
      gesture.current?.stopWatching()
      bar.removeEventListener('touchmove',preventFling)
    }
  },[])

  function move(event:KeyboardEvent<HTMLElement>){
    const buttons=Array.from(nav.current!.querySelectorAll<HTMLButtonElement>('button:enabled:not(.agent-orbit)'))
    const index=buttons.indexOf(event.target as HTMLButtonElement)
    if(index<0||event.altKey||event.metaKey||event.ctrlKey)return
    const count=buttons.length
    const keys:Record<string,number>={
      ArrowLeft:(index+1)%count,ArrowRight:(index+count-1)%count,
      Home:0,End:count-1
    }
    const next=keys[event.key]
    if(next===undefined)return
    event.preventDefault()
    buttons[next].focus({preventScroll:true})
  }

  function track(event:PointerEvent<HTMLElement>){
    const action=gesture.current
    if(!action||action.pointer!==event.pointerId)return
    const distance=event.clientX-action.x
    if(!action.dragging){
      const vertical=Math.abs(event.clientY-action.y)
      if(Math.max(vertical,Math.abs(distance))<6)return
      if(vertical>=Math.abs(distance)||!event.buttons)return resetGesture()
      action.dragging=true
      event.currentTarget.setPointerCapture(action.pointer)
      event.currentTarget.dataset.dragging='true'
    }
    const {step}=action
    const last=toolsEnabled?tabs.length-1:tabs.length-2
    const x=Math.max((selectedIndex-last)*step,Math.min(selectedIndex*step,distance))
    drag.set(x)
    if(!still)event.currentTarget.style.setProperty('--shine-at',((3.5-selectedIndex+x/step)*25)+'%')
  }
  function end(event:PointerEvent<HTMLElement>){
    // Touch capture moves from the pressed icon to the nav on the first drag.
    if(event.type==='lostpointercapture'&&event.target!==event.currentTarget)return
    const action=gesture.current
    if(!action||action.pointer!==event.pointerId)return
    resetGesture()
    if(!action.dragging||event.type!=='pointerup')return
    const buttons=[...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled:not(.tools-info,.agent-orbit)')]
    const over=buttons.find(button=>{
      const box=button.getBoundingClientRect()
      return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top-12&&event.clientY<=box.bottom+12
    })
    if(over&&over.dataset.tab!==current)over.click()
  }

  return <nav className="hub-nav" aria-label="بخش‌های آوا" ref={nav} onKeyDown={move}
    onPointerDown={event=>{
      if(!event.isPrimary||event.button!==0)return
      resetGesture()
      const tab=(event.target as Element).closest<HTMLButtonElement>('button[aria-current]')
      if(!tab)return
      gesture.current={
        x:event.clientX,y:event.clientY,step:tab.offsetWidth,pointer:event.pointerId,
        dragging:false,stopWatching:watchForCancellation(resetGesture)
      }
    }}
    onPointerLeave={event=>{
      if(event.pointerId===gesture.current?.pointer&&!gesture.current.dragging)resetGesture()
    }}
    onPointerMove={track} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <GlassRim/>
    <motion.span key={still?'indicator-'+current:'moving'} className="nav-indicator" aria-hidden initial={false}
      animate={{x:-100*selectedIndex+'%'}}
      transition={still?{duration:0}:{type:'spring',stiffness:510,damping:34,mass:.76}}>
      <motion.span className="nav-lens" style={{x:still?drag:offset}}/>
    </motion.span>
    {slots.map(item=>{
      if(item==='agent')return <button key={item} type="button" className="agent-orbit" data-tab={item}
        aria-label={'نوشتن پیام برای '+(agent?.name??'آوا')}
        {...primaryPress}>
        <ChatPrompt still={still}/>
      </button>
      const Icon=icons[item]
      if(item==='apps'&&!toolsEnabled)return <button key={item} type="button" className="tools-info"
        data-tab={item} aria-haspopup="dialog" aria-label="ابزارها، در حال ساخت" title="ابزارها در حال ساخت است"
        onClick={event=>construction(event.currentTarget)}>
        <span className="tab-symbol" aria-hidden><Icon size={24} strokeWidth={1.85}/></span>
      </button>
      const selected=current===item
      return <button type="button" key={item} data-tab={item} title={titles[item]}
        aria-label={titles[item]+(item==='inbox'&&unread?'، پاسخ خوانده‌نشده':'')} aria-current={selected?(section===item?'page':'location'):undefined}
        onClick={()=>section===item?top():navigate(item)}>
        <span className="tab-symbol" aria-hidden>
          <Icon size={24} strokeWidth={selected?2.35:1.85}/>
          {item==='inbox'&&unread&&<Badge className="unread-dot"/>}
        </span>
      </button>
    })}
  </nav>
}
