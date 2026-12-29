import {useEffect,useLayoutEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react'
import {motion} from 'motion/react'
import {BellRing,Check,ChevronLeft,CircleAlert,Wifi,X} from '../icons'
import {persian} from '../model'
import {Scene} from './Scenes'

export type Toast={
  id:string
  kind:'reminder'|'saved'|'account'|'temporary'|'offline'|'online'
  title:string
  detail?:string
  timeout?:number
  close:()=>void
  action?:{name:string,run:()=>void}
}

// Only browser connectivity events constitute a lost connection. Individual
// service errors (weather, voice, version check) keep their own retry paths.
export function useConnection():Toast|undefined{
  const [signal,setSignal]=useState<'offline'|'online'|undefined>(()=>navigator.onLine?undefined:'offline')
  useEffect(()=>{
    let connected=navigator.onLine
    function update(){
      if(connected===navigator.onLine)return
      connected=navigator.onLine
      setSignal(connected?'online':'offline')
    }
    window.addEventListener('offline',update)
    window.addEventListener('online',update)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      window.removeEventListener('offline',update)
      window.removeEventListener('online',update)
      document.removeEventListener('visibilitychange',update)
    }
  },[])
  const close=()=>setSignal(undefined)
  if(signal==='offline')return {
    id:signal,kind:signal,title:'اینترنت قطع شد',detail:'امکانات آفلاین در دسترس‌اند.',timeout:6500,close
  }
  if(signal==='online')return {
    id:signal,kind:signal,title:'دوباره آنلاین شدی',timeout:3000,close
  }
}

// Charge only the time a transient message is visible at the front. A modal,
// a background tab or keyboard interaction pauses the countdown.
function useExpiry(rows:Toast[],paused:boolean){
  const front=rows[0]
  const current=useRef(front)
  const budgets=useRef(new Map<string,number>())
  useLayoutEffect(()=>{
    current.current=front
    for(const id of budgets.current.keys()){
      if(!rows.some(row=>row.id===id))budgets.current.delete(id)
    }
  })
  useLayoutEffect(()=>{
    if(!front?.timeout||paused)return
    const {id,timeout}=front
    const remaining=budgets.current
    let started=0
    let timer:number|undefined
    function pause(){
      if(timer===undefined)return
      clearTimeout(timer)
      const elapsed=performance.now()-started
      remaining.set(id,Math.max(0,(remaining.get(id)??timeout)-elapsed))
      timer=undefined
    }
    function update(){
      if(document.hidden){pause();return}
      if(timer!==undefined)return
      started=performance.now()
      timer=window.setTimeout(()=>{
        timer=undefined
        remaining.delete(id)
        if(current.current?.id===id)current.current.close()
      },remaining.get(id)??timeout)
    }
    update()
    document.addEventListener('visibilitychange',update)
    return ()=>{
      pause()
      document.removeEventListener('visibilitychange',update)
    }
  },[front?.id,front?.timeout,paused])
}

function Message({row,collapse,dismiss}:{row:Toast,collapse:()=>void,dismiss:()=>void}){
  const {kind,title,detail,action}=row
  const Symbol=kind==='reminder'?BellRing:kind==='online'?Wifi:kind==='temporary'?CircleAlert:Check
  const content=<><strong>{title}</strong>{detail&&<bdi>{detail}</bdi>}</>
  return <>
    {kind==='offline'?<Scene name="offline"/>:
      <span className="toast-icon" aria-hidden><Symbol size={20} strokeWidth={2.25}/></span>}
    {action?<button type="button" className="toast-body" onClick={()=>{
      collapse()
      action.run()
    }}
      aria-label={action.name+'، '+title+'، '+detail}>
      {content}<ChevronLeft size={17} aria-hidden/>
    </button>:<span className="toast-body">{content}</span>}
    <button className="dismiss-toast" type="button" onClick={dismiss}
      aria-label={kind==='reminder'?'بستن یادآور':'بستن پیام'}><X size={17}/></button>
  </>
}

type StackProps={rows:Toast[],still:boolean,hidden?:boolean}

// Bencho Toast Stack: two tucked layers, 14px peek, 10px open gap and a
// 320/30 spring. Touch and keyboard users get an explicit count button.
export function ToastStack({rows,still,hidden=false}:StackProps){
  const [expanded,setExpanded]=useState(false)
  const [hovered,setHovered]=useState(false)
  const [focused,setFocused]=useState(false)
  const stack=useRef<HTMLDivElement>(null)
  const viewport=useRef<HTMLDivElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const origin=useRef<HTMLElement|null>(null)
  const hoverPaused=useRef(false)
  const restore=useRef<number|undefined>(undefined)
  const stacked=rows.length>1
  const open=stacked&&expanded&&!hidden
  const visible=open?rows:rows.slice(0,3)
  useExpiry(rows,hidden||open||hovered||focused)
  useLayoutEffect(()=>{
    // Each expansion begins with the same reminder that was visible when folded.
    if(viewport.current)viewport.current.scrollTop=0
  },[open])
  useLayoutEffect(()=>{
    if(hidden){restore.current=undefined;return}
    const index=restore.current
    restore.current=undefined
    if(index!==undefined){
      const buttons=stack.current?.querySelectorAll<HTMLButtonElement>('.dismiss-toast')
      const next=buttons?.[Math.min(index,buttons.length-1)]
      const target=next??origin.current
      if(target?.isConnected)target.focus({preventScroll:true})
    }
    if(focused&&!stack.current?.contains(document.activeElement))setFocused(false)
  })
  function collapse(){
    // Both WebKit and Chrome can synthesize pointer events under a stationary
    // mouse when the focused row disappears. Wait for an actual exit.
    hoverPaused.current=!!stack.current?.matches(':hover')
    setExpanded(false)
  }
  function dismiss(row:Toast,index:number){
    if(stack.current?.contains(document.activeElement))restore.current=index
    row.close()
  }
  function hoverCards(event:ReactPointerEvent){
    // After touch, WebKit can send the first mouse move inside the deck
    // without a matching mouse enter.
    if(event.pointerType!=='mouse'||hoverPaused.current)return
    setHovered(true)
    if(stacked)setExpanded(true)
  }
  useEffect(()=>{
    if(!stacked||hidden)setExpanded(false)
    if(!rows.length||hidden){
      hoverPaused.current=false
      setFocused(false)
      setHovered(false)
    }
  },[stacked,hidden,rows.length])
  useEffect(()=>{
    if(!open)return
    function outside(e:PointerEvent){
      if(!stack.current?.contains(e.target as Node))setExpanded(false)
    }
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape')return
      e.preventDefault()
      collapse()
      if(stack.current?.contains(document.activeElement))toggle.current?.focus({preventScroll:true})
    }
    window.addEventListener('pointerdown',outside,true)
    window.addEventListener('keydown',escape,true)
    return ()=>{
      window.removeEventListener('pointerdown',outside,true)
      window.removeEventListener('keydown',escape,true)
    }
  },[open])
  if(!rows.length||hidden)return null
  const height=64+(open?74*(visible.length-1):0)
  const network=rows.find(row=>row.kind==='offline'||row.kind==='online')
  const spring=still?{duration:0}:{type:'spring' as const,stiffness:320,damping:30}
  return <div ref={stack} className="toast-stack" role="region" aria-label="پیام‌های آوا"
    data-open={open} data-many={stacked} onPointerEnter={event=>{
      if(event.pointerType!=='mouse')return
      setHovered(true)
    }}
    onPointerLeave={event=>{
      if(event.pointerType!=='mouse')return
      hoverPaused.current=false
      setHovered(false)
      if(!focused)setExpanded(false)
    }}
    onFocus={event=>{
      const from=event.relatedTarget
      if(from instanceof HTMLElement&&!event.currentTarget.contains(from))origin.current=from
      setFocused(true)
    }}
    onBlur={event=>{
      if(!event.currentTarget.contains(event.relatedTarget)){
        setFocused(false)
        if(!hovered)setExpanded(false)
      }
    }}>
    <span className="sr-text" role="status" aria-atomic="true">
      {rows[0].title} {rows[0].detail}{stacked&&'، مجموع پیام‌ها '+persian(rows.length)}
    </span>
    <span className="sr-text" role="status" aria-atomic="true">
      {network&&network!==rows[0]?network.title:''}
    </span>
    {stacked&&<button type="button" className="stack-count" ref={toggle} aria-expanded={open}
      aria-label={(open?'جمع کردن':'نمایش')+' '+persian(rows.length)+' پیام'}
      onClick={()=>open?collapse():setExpanded(true)}>
      <span>{open?<X size={14}/>:persian(rows.length)}</span>
    </button>}
    <div className="toast-window" ref={viewport} onPointerEnter={hoverCards}
      onPointerMove={open||!stacked?undefined:hoverCards}>
      <motion.div className="toast-deck" initial={false} animate={{height}} transition={spring}>
        {visible.map((row,index)=>{
          const tucked=!open&&index!==0
          const raise=tucked?index*.05:0
          const kind=row.kind
          const name=kind==='reminder'?' cal-reminder':kind==='account'||kind==='temporary'?' account-saved':''
          return <motion.div className={'toast-card'+(tucked?'':name)} key={row.id}
            aria-hidden={tucked||undefined} data-tucked={tucked} data-signal={tucked?undefined:kind}
            initial={still?false:{opacity:0,y:-10,scale:.96}}
            animate={{opacity:1,y:index*(open?74:-14),scale:1-raise}}
            transition={spring} style={{zIndex:visible.length-index}}>
            {!tucked&&<Message row={row} collapse={collapse} dismiss={()=>dismiss(row,index)}/>}
          </motion.div>
        })}
      </motion.div>
    </div>
  </div>
}
