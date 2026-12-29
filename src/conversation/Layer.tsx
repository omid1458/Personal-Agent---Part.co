import {useId,useLayoutEffect,useRef,useState,type KeyboardEvent,type ReactNode,type RefObject} from 'react'
import {autoUpdate} from '@floating-ui/react'
import {motion,type Transition} from 'motion/react'
import {ChevronRight,X} from '../icons'
import {GlassRim} from './GlassRim'

type LayerProps={
  title:string
  close:()=>void
  still:boolean
  children:ReactNode
  action?:ReactNode
  backLabel?:string
  full?:boolean
  anchor?:RefObject<HTMLElement|null>
  className?:string
}

export function Layer({title,close,still,children,action,backLabel,full=false,anchor,className=''}:LayerProps){
  const panel=useRef<HTMLDivElement>(null)
  const label=useId()
  const [closing,setClosing]=useState(false)
  useLayoutEffect(()=>{
    const button=anchor?.current
    if(!button)return
    const layer=panel.current!.parentElement!
    // Both the simulated phone and the full-screen layout use phone-local coordinates.
    return autoUpdate(button,layer,()=>{
      const bounds=layer.getBoundingClientRect()
      const avatar=button.getBoundingClientRect()
      layer.style.setProperty('--anchor-right',Math.max(12,bounds.right-avatar.right)+'px')
      layer.style.setProperty('--anchor-bottom',Math.max(0,avatar.bottom-bounds.top)+'px')
    })
  },[anchor])
  useLayoutEffect(()=>{
    const root=panel.current!
    const first=root.querySelector<HTMLElement>('[data-initial-focus]')??root.querySelector('h2')
    first?.focus({preventScroll:true})
    const scroller=first?.closest<HTMLElement>('.layer-scroll')
    if(first&&scroller){
      // Restore the originating row without moving the phone or the page.
      const bounds=scroller.getBoundingClientRect()
      const target=first.getBoundingClientRect()
      if(target.bottom>bounds.bottom)scroller.scrollTop+=target.bottom-bounds.bottom+8
      else if(target.top<bounds.top)scroller.scrollTop+=target.top-bounds.top-8
    }
  },[])
  function dismiss(){
    if(anchor&&!still)setClosing(true)
    else close()
  }
  function trap(event:KeyboardEvent){
    if(event.key==='Escape'){
      event.preventDefault()
      dismiss()
      return
    }
    const move=anchor&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)
    if(event.key!=='Tab'&&!move)return
    const root=panel.current!
    const elements=[...root.querySelectorAll<HTMLElement>('button:enabled,input:enabled,textarea:enabled,select:enabled,a[href]')]
      .filter(el=>el.tabIndex>=0&&el.getClientRects().length)
      .filter(el=>{
        if(!(el instanceof HTMLInputElement)||el.type!=='radio')return true
        // An unavailable device voice can leave a group with no checked option.
        const group=[...root.querySelectorAll<HTMLInputElement>('input[type=radio]:enabled')].filter(r=>r.name===el.name)
        return el===(group.find(r=>r.checked)??group[0])
      })
    const first=elements[0]
    const last=elements.at(-1)
    if(move){
      event.preventDefault()
      const index=elements.indexOf(event.target as HTMLElement)
      const next=event.key==='ArrowDown'?elements[index+1]??first:elements[index-1]??last
      const target=event.key==='Home'?first:event.key==='End'?last:next
      target?.focus()
      return
    }
    if(event.shiftKey&&(event.target===first||(event.target as HTMLElement).tabIndex===-1)){
      event.preventDefault()
      last?.focus()
    }else if(!event.shiftKey&&(event.target===last||elements.length===1)){
      // An empty sheet starts on its heading, after its only button in DOM order.
      event.preventDefault()
      first?.focus()
    }
  }
  const start=anchor?{scale:.54,opacity:0}:{y:'100%'}
  const open=anchor?{scale:1,opacity:1}:{y:0}
  let transition:Transition={duration:.32,ease:[.22,.78,.23,1]}
  if(anchor)transition={
    scale:{type:'spring',stiffness:465,damping:34,mass:.86},
    opacity:{duration:.14,ease:'easeOut'}
  }
  if(closing)transition={duration:.14,ease:'easeOut'}
  if(still)transition={duration:0}
  return <div className={'layer '+(anchor?'dropdown-layer':full?'full-layer':'sheet-layer')} onKeyDown={trap}>
    {!full&&<motion.div className="shade" aria-hidden initial={still?false:{opacity:0}}
      animate={{opacity:closing?0:1}} transition={anchor?{duration:still?0:.16}:undefined} onClick={dismiss}/>}
    <motion.div ref={panel} role="dialog" aria-modal="true" inert={closing}
      aria-label={anchor?title:undefined} aria-labelledby={anchor?undefined:label}
      onClickCapture={event=>{
        // Touch activation in WebKit can send focus to the document body.
        // Keep keyboard follow-up actions inside this dialog.
        if(document.activeElement!==document.body)return
        const target=(event.target as Element).closest<HTMLElement>('button,input,select,a[href]')
        target?.focus({preventScroll:true})
      }}
      className={'layer-panel '+className}
      initial={full||still||document.documentElement.hasAttribute('data-launch')?false:start}
      animate={closing?{scale:.84,opacity:0}:open} transition={transition}
      onAnimationComplete={closing?close:undefined}>
      {anchor?<GlassRim/>:<header className="layer-bar">
        <button type="button" className={'round close-layer'+(full?' profile-cancel':'')}
          aria-label={backLabel??(full?'بازگشت بدون ذخیره':'بستن')} onClick={close}>
          {full?<ChevronRight size={23}/>:<X size={21}/>}
        </button>
        <h2 tabIndex={-1} id={label}>{title}</h2>
        {action??<span/>}
      </header>}
      <motion.div className="layer-scroll" initial={full&&!still?{opacity:.55,y:6}:false}
        onPointerMove={anchor?event=>{
          if(event.pointerType!=='mouse')return
          const row=(event.target as Element).closest('button')
          if(row&&row!==document.activeElement)row.focus({preventScroll:true})
        }:undefined}
        animate={{opacity:1,y:0}} transition={{duration:still?0:.2,ease:'easeOut'}}>
        {children}
      </motion.div>
    </motion.div>
  </div>
}
