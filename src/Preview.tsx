import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {MotionConfig} from 'motion/react'
import {AnimateUIProvider} from '@animate-ui/react/provider'
import {ArrowLeft, ArrowRight, Info, LayoutGrid, Pause, Play} from 'lucide-react'
import {lineup as editions,latinDigits,persian,steps,type PreviewStep} from './model'
import {SquiCircleFilterStatic} from './Squircle'
import {Phone} from './Phone'
import {Guide, type Controls} from './Menus'
import '../vendor/bencho/Otp.css'
import './entry.css'
import './experience.css'
import './light.css'
import './club.css'
import './studio.css'
import './scan.css'
import './sizes.css'
import './picker.css'
import './gallery.css'
import './access.css'
import './choice.css'
import './chosen.css'

const count=editions.length
const num=(i:number)=>persian(editions[i].version)
const requested=Number(new URL(location.href).searchParams.get('v'))
const found=editions.findIndex(edition=>edition.version===requested)
const initial=found<0?null:found
const startStep=steps.find(step=>step.id===new URL(location.href).searchParams.get('step'))?.id??'start'

type PickProps={index:number,pick:(n:number)=>void,replay:()=>void}
function Picker({index,pick,replay}:PickProps){
  const nav=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    const bar=nav.current!
    const highlight=bar.querySelector<HTMLElement>('.proto-picker-highlight')!
    function move(){
      const button=bar.querySelector<HTMLElement>('[data-active]')!
      highlight.style.width=button.offsetWidth+'px'
      highlight.style.transform=`translateX(${button.offsetLeft}px)`
    }
    move()
    const resize=new ResizeObserver(move)
    resize.observe(bar)
    const ready=requestAnimationFrame(()=>bar.setAttribute('data-ready',''))
    return ()=>{resize.disconnect();cancelAnimationFrame(ready)}
  },[index])
  return <nav ref={nav} className="proto-picker" aria-label="انتخاب طرح">
    <span className="proto-picker-highlight" aria-hidden="true"/>
    {editions.map((d,i)=><button key={d.id} className="proto-picker-item" aria-label={'V'+d.version+' '+d.title} title={d.title}
        data-active={i===index?'':undefined} aria-current={i===index?'true':undefined}
        onClick={()=>pick(i)}>{num(i)}</button>)}
    <span className="proto-picker-divider" aria-hidden="true"/>
    <button className="proto-picker-item proto-picker-replay" onClick={replay} aria-label="پخش دوباره">↻</button>
  </nav>
}
function Tile({index,open,still,controls,phase}:{index:number,open:()=>void,still:boolean,controls:Controls,phase:PreviewStep}){
  const node=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const el=node.current!
    function resize(){el.style.setProperty('--ratio',String(el.getBoundingClientRect().width/390))}
    const ro=new ResizeObserver(resize)
    ro.observe(el)
    resize()
    return ()=>ro.disconnect()
  },[])
  const dir=editions[index]
  return <article className={'tile item-'+dir.id}>
    <div className="window" ref={node} inert aria-hidden="true">
      <div className="miniature"><Phone edition={dir} initial={phase} compact still={still} controls={controls}/></div>
    </div>
    <button data-tile={dir.version} onClick={open} className="tile-open" aria-label={'نمایش طرح '+num(index)+'، '+dir.title}>
      <span dir="ltr">V{dir.version}</span>{dir.title}
    </button>
  </article>
}

function Harness(){
  const [current,setCurrent]=useState<number|null>(initial)
  const [phase,setPhase]=useState<PreviewStep>(startStep)
  const [epoch,setEpoch]=useState(0)
  const [guide,setGuide]=useState(false)
  const [still,setStill]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const origin=useRef<{x:number,y:number}|null>(null)
  const last=useRef<number|null>(initial)
  const scroll=useRef(0)
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)')
    const sync=()=>setStill(query.matches)
    query.addEventListener('change',sync)
    function height(){
      const visible=window.visualViewport
      if(!visible)return
      const root=document.documentElement.style
      root.setProperty('--available',visible.height+'px')
      root.setProperty('--offset',visible.offsetTop+'px')
    }
    height()
    window.visualViewport?.addEventListener('resize',height)
    window.visualViewport?.addEventListener('scroll',height)
    return ()=>{
      query.removeEventListener('change',sync)
      window.visualViewport?.removeEventListener('resize',height)
      window.visualViewport?.removeEventListener('scroll',height)
    }
  },[])
  function setURL(idx:number|null,step=phase){
    const url=new URL(location.href)
    if(idx===null) url.searchParams.delete('v')
    else url.searchParams.set('v',String(editions[idx].version))
    if(step==='start')url.searchParams.delete('step')
    else url.searchParams.set('step',step)
    try{history.replaceState(null,'',url)}catch{}
  }
  function pick(to:number){
    const next=(to+count)%count
    if(current===null) scroll.current=window.scrollY
    last.current=next
    if(next===current)return
    setCurrent(next)
    setEpoch(x=>x+1)
    setURL(next)
  }
  function preview(step:PreviewStep){
    setPhase(step)
    setURL(current,step)
    setEpoch(value=>value+1)
  }
  function grid(){
    setCurrent(null)
    setURL(null)
  }
  useLayoutEffect(()=>{
    if(current===null && last.current!==null){
      window.scrollTo(0,scroll.current)
      const button=document.querySelector<HTMLButtonElement>(`[data-tile="${editions[last.current].version}"]`)
      button?.focus({preventScroll:true})
      button?.scrollIntoView({block:'nearest'})
    }
  },[current])
  const controls={
    grid, replay:()=>preview('start'),
    pause:()=>setStill(v=>!v), info:()=>setGuide(true)
  }
  useEffect(()=>{
    function onKey(ev:KeyboardEvent){
      const el=ev.target as HTMLElement
      if(document.querySelector('.overlay')||guide||ev.ctrlKey||ev.metaKey||ev.altKey||ev.defaultPrevented||document.querySelector('[role="menu"]'))return
      if(el.matches('input,select,textarea')||el.isContentEditable){
        if(ev.key==='Escape')el.blur()
        return
      }
      const key=latinDigits(ev.key)
      if(el.closest('[role=radiogroup],.switcher')&&key.startsWith('Arrow'))return
      if(/^[1-4]$/.test(key)) pick(Number(key)-1)
      else if(key==='Escape')grid()
      else if(key==='ArrowLeft')pick((current??-1)+1)
      else if(key==='ArrowRight')pick((current??0)-1)
      else if(key.toLowerCase()==='r')controls.replay()
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  })
  useLayoutEffect(()=>{
    document.documentElement.toggleAttribute('data-still',still)
  },[still])
  const wide=current===null
  const actions=<div className="tools">
    <button title={still?'پخش حرکت':'توقف حرکت'} aria-label={still?'پخش حرکت':'توقف حرکت'} onClick={controls.pause}>
      {still?<Play size={18}/>:<Pause size={18}/>}
    </button>
    <button title="راهنما و منابع" aria-label="راهنما و منابع" onClick={controls.info}><Info size={19}/></button>
  </div>
  return <AnimateUIProvider reducedMotion={still?'always':'never'}>
    <MotionConfig reducedMotion={still?'always':'never'}>
      <div className="filters" aria-hidden="true"><SquiCircleFilterStatic/></div>
      {wide?<main className="collection">
        <header className="tray">
          <div className="gallery-title"><h1>آوا</h1><span>ورود و انتخاب دستیار</span></div>
          <nav className="phase-tabs" aria-label="مرحلهٔ پیش‌نمایش">
            {steps.map(({id,label})=><button key={id} aria-pressed={id===phase}
              onClick={()=>{if(phase!==id)preview(id)}} data-phase={id}>{label}</button>)}
          </nav>
          {actions}
        </header>
        <div className="tiles" key={epoch}>
          {editions.map((d,i)=><Tile key={d.id} index={i} phase={phase} controls={controls} still={still} open={()=>pick(i)}/>)}
        </div>
      </main>:<main className="single">
        <header className="tray">
          <button className="all" onClick={grid}><LayoutGrid size={17}/>همهٔ طرح‌ها</button>
          <strong><bdi>V{editions[current].version}</bdi> · {editions[current].title}</strong>
          {actions}
        </header>
        <div className="bench">
          <button className="browse" aria-label="طرح قبلی" onClick={()=>pick(current-1)}><ArrowRight/></button>
          <div className="device" key={current+'-'+epoch}
            onContextMenu={()=>origin.current=null}
            onTouchCancel={()=>origin.current=null}
            onTouchStart={ev=>{
              const target=ev.target as Element
              if(ev.touches.length!==1||target.closest('button,input,label,[data-no-swipe],.overlay,[contenteditable]')){origin.current=null;return}
              origin.current={x:ev.touches[0].clientX,y:ev.touches[0].clientY}
            }}
            onTouchEnd={ev=>{
              if(!origin.current || ev.touches.length || !window.getSelection()?.isCollapsed || document.querySelector('[role="menu"]')){
                origin.current=null
                return
              }
              const dx=ev.changedTouches[0].clientX-origin.current.x
              const dy=ev.changedTouches[0].clientY-origin.current.y
              origin.current=null
              if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*1.8)pick(current+(dx<0?1:-1))
            }}>
            <Phone edition={editions[current]} initial={phase} controls={controls} still={still}/>
          </div>
          <button className="browse" aria-label="طرح بعدی" onClick={()=>pick(current+1)}><ArrowLeft/></button>
        </div>
        <Picker index={current} pick={pick} replay={controls.replay}/>
      </main>}
      {guide&&<Guide close={()=>setGuide(false)}/>}
    </MotionConfig>
  </AnimateUIProvider>
}
createRoot(document.getElementById('app')!).render(<Harness/>)
