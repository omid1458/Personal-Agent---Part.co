import {useId,useLayoutEffect,useRef,type KeyboardEvent,type ReactNode} from 'react'
import {motion} from 'motion/react'
import {ChevronRight,X} from 'lucide-react'

type LayerProps={
  title:string
  close:()=>void
  still:boolean
  children:ReactNode
  action?:ReactNode
  full?:boolean
  className?:string
}

export function Layer({title,close,still,children,action,full=false,className=''}:LayerProps){
  const panel=useRef<HTMLDivElement>(null)
  const label=useId()
  useLayoutEffect(()=>{
    const root=panel.current!
    const first=root.querySelector<HTMLElement>('[data-initial-focus]')??root.querySelector('h2')
    first?.focus({preventScroll:true})
  },[])
  function trap(event:KeyboardEvent){
    if(event.key==='Escape'){
      event.preventDefault()
      close()
      return
    }
    if(event.key!=='Tab')return
    const root=panel.current!
    const elements=[...root.querySelectorAll<HTMLElement>('button:enabled,input:enabled,textarea:enabled,select:enabled,a[href]')]
      .filter(el=>el.tabIndex>=0&&el.getClientRects().length)
    const first=elements[0]
    const last=elements.at(-1)
    if(event.shiftKey&&(event.target===first||(event.target as HTMLElement).tabIndex===-1)){
      event.preventDefault()
      last?.focus()
    }else if(!event.shiftKey&&event.target===last){
      event.preventDefault()
      first?.focus()
    }
  }
  return <div className={'layer '+(full?'full-layer':'sheet-layer')} onKeyDown={trap}>
    {!full&&<motion.div className="shade" aria-hidden initial={still?false:{opacity:0}} animate={{opacity:1}} onClick={close}/>}
    <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby={label}
      className={'layer-panel '+className}
      initial={still?false:full?{x:'-28%',opacity:.2}:{y:'100%'}} animate={{x:0,y:0,opacity:1}}
      transition={still?{duration:0}:{type:'spring',stiffness:340,damping:34,mass:.95}}>
      <header className="layer-bar">
        <button type="button" className={'round close-layer'+(full?' profile-cancel':'')}
          aria-label={full?'بازگشت بدون ذخیره':'بستن'} onClick={close}>
          {full?<ChevronRight size={23}/>:<X size={21}/>}
        </button>
        <h2 tabIndex={-1} id={label}>{title}</h2>
        {action??<span/>}
      </header>
      <div className="layer-scroll">{children}</div>
    </motion.div>
  </div>
}
