import {useRef,type KeyboardEvent,type PointerEvent} from 'react'
import {motion,useMotionValue,useSpring} from 'motion/react'
import {CalendarDays,House,LayoutGrid,MessagesSquare,Plus} from 'lucide-react'
import {Stage} from '../art/Stage'
import {titles} from './workspace'
import type {SectionProps} from './Sections'

const slots=['home','inbox','agent','calendar','apps'] as const
const icons={home:House,inbox:MessagesSquare,calendar:CalendarDays,apps:LayoutGrid}

type DockProps={
  data:SectionProps
  create:(button:HTMLElement)=>void
  navigate:(tab:keyof typeof icons)=>void
  top:()=>void
}

export function Dock({data,create,navigate,top}:DockProps){
  const {chat,work,pals,still}=data
  const {section,mainAgent}=work
  const agent=pals[mainAgent]
  const current=section==='home'||section==='calendar'||section==='inbox'?section:'apps'
  const unread=chat.threads.some(t=>t.unread&&work.options(t.agent).notify)
  const nav=useRef<HTMLElement>(null)
  const gesture=useRef<{start:number,pointer:number,dragging:boolean}|null>(null)
  const drag=useMotionValue(0)
  const offset=useSpring(drag,{stiffness:720,damping:39,mass:.6})
  const selectedIndex=slots.indexOf(current)

  function move(event:KeyboardEvent<HTMLElement>){
    const buttons=Array.from(nav.current!.querySelectorAll('button'))
    const index=buttons.indexOf(event.target as HTMLButtonElement)
    const keys:Record<string,number>={
      ArrowLeft:(index+1)%slots.length,ArrowRight:(index+slots.length-1)%slots.length,
      Home:0,End:slots.length-1
    }
    const next=keys[event.key]
    if(next===undefined)return
    event.preventDefault()
    buttons[next].focus({preventScroll:true})
  }

  function track(event:PointerEvent<HTMLElement>){
    const action=gesture.current
    if(!action||action.pointer!==event.pointerId)return
    const distance=event.clientX-action.start
    if(!action.dragging&&Math.abs(distance)<6)return
    if(!action.dragging){
      action.dragging=true
      event.currentTarget.setPointerCapture(action.pointer)
      event.currentTarget.dataset.dragging='true'
    }
    const step=event.currentTarget.querySelector('button')!.getBoundingClientRect().width
    drag.set(Math.max((selectedIndex-slots.length+1)*step,Math.min(selectedIndex*step,distance)))
  }
  function end(event:PointerEvent<HTMLElement>){
    // Touch capture moves from the pressed icon to the nav on the first drag.
    if(event.type==='lostpointercapture'&&event.target!==event.currentTarget)return
    const action=gesture.current
    if(!action||action.pointer!==event.pointerId)return
    gesture.current=null
    delete event.currentTarget.dataset.dragging
    drag.set(0)
    if(!action.dragging||event.type!=='pointerup')return
    const buttons=[...event.currentTarget.querySelectorAll('button')]
    const over=buttons.find(button=>{
      const box=button.getBoundingClientRect()
      return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top-12&&event.clientY<=box.bottom+12
    })
    if(over&&over.dataset.tab!==current)over.click()
  }

  return <nav className="hub-nav" aria-label="بخش‌های آوا" ref={nav} onKeyDown={move}
    onPointerDown={event=>{
      if(event.isPrimary&&event.button===0&&(event.target as Element).closest('[aria-current=page]')){
        gesture.current={start:event.clientX,pointer:event.pointerId,dragging:false}
      }
    }}
    onPointerMove={track} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <motion.span className="nav-indicator" aria-hidden initial={false}
      animate={{x:-100*selectedIndex+'%'}}
      transition={still?{duration:0}:{type:'spring',stiffness:510,damping:34,mass:.76}}>
      <motion.span className="nav-lens" style={{x:still?drag:offset}}/>
    </motion.span>
    {slots.map(item=>{
      if(item==='agent')return <button key={item} type="button" className="agent-orbit" data-tab={item}
        aria-label={agent?'گفت‌وگو با '+agent.name:'ساخت اولین دستیار'}
        onClick={e=>agent?chat.enterAgent(mainAgent):create(e.currentTarget)}>
        {agent?<span className="dock-pal" data-color={agent.color}>
          <Stage id="friends" pal={agent} compact still={still} expression={chat.thread.agent===mainAgent?chat.expression:'idle'}/>
        </span>:<Plus aria-hidden size={25}/>}
      </button>
      const Icon=icons[item]
      const selected=current===item
      return <button type="button" key={item} data-tab={item} title={titles[item]}
        aria-label={titles[item]} aria-current={selected?'page':undefined}
        onClick={()=>section===item?top():navigate(item)}>
        <span className="tab-symbol" aria-hidden>
          <Icon size={24} strokeWidth={selected?2.35:1.85}/>
          {item==='inbox'&&unread&&<i className="unread-dot"/>}
        </span>
      </button>
    })}
  </nav>
}
