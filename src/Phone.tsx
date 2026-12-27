import {useLayoutEffect, useRef, type KeyboardEvent} from 'react'
import {motion} from 'motion/react'
import {ArrowRight, Pencil, Wifi} from 'lucide-react'
import {ArtworkMenu, type Controls} from './Menus'
import {Brand} from './EntryParts'
import {useEntry} from './useEntry'
import {useCompanions} from './companions'
import type {Featured, PreviewStep} from './model'
import type {Flow} from './views/Methods'
import {Access} from './views/Access'
import {Choose} from './views/Choose'
import {Chosen} from './views/Chosen'
import {Scan} from './views/Scan'
import {Portrait, Studio} from './views/Studio'
import {Peek, Current} from './views/Light'
import {Sorbet, Pals} from './views/Pets'

const openings={peek:Peek,sorbet:Sorbet,current:Current,pals:Pals}

export function Status({time='9:41'}:{time?:string}){
  return <div aria-hidden="true" className="phone-chrome">
    <div className="system" dir="ltr"><strong>{time}</strong><span><i className="bars"><b/><b/><b/><b/></i>
      <Wifi size={17} strokeWidth={2.8}/><i className="battery"/></span></div>
    <div className="home-line"/>
  </div>
}

function Panel(flow:Flow){
  const {entry,friends,still}=flow
  const area=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const panel=area.current!
    panel.focus({preventScroll:true})
  },[])
  function trap(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){
      event.stopPropagation()
      event.preventDefault()
      if(friends.draft)friends.cancel()
      if(!friends.draft || entry.overlay==='edit')entry.dismiss()
    }
    if(event.key!=='Tab')return
    const fields=area.current!.querySelectorAll<HTMLElement>('button:enabled,input:enabled')
    const first=fields[0],last=fields[fields.length-1]
    if(event.shiftKey&&(event.target===first||event.target===area.current)){
      event.preventDefault()
      last?.focus()
    }else if(!event.shiftKey&&event.target===last){
      event.preventDefault()
      first?.focus()
    }
  }
  return <motion.div className={'overlay '+entry.overlay} role="dialog" aria-modal="true"
    aria-labelledby="dialog-title" ref={area} tabIndex={-1} onKeyDown={trap}
    initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.25}}>
    {entry.overlay==='face'?<Scan {...flow}/>:<Studio {...flow}/>}
  </motion.div>
}

type PhoneProps={
  edition:Featured
  still:boolean
  compact?:boolean
  controls:Controls
  initial?:PreviewStep
}

function Progress({step}:{step:number}){
  return <div className="progress" role="progressbar" aria-label="مراحل ورود"
    aria-valuemin={1} aria-valuenow={step} aria-valuemax={3}>
    {[1,2,3].map(n=><i key={n} data-filled={step>=n}/>)}
  </div>
}

export function Phone({edition,still,compact=false,controls,initial='start'}:PhoneProps){
  const e=useEntry(initial,edition.id==='current'?'work':'mobile')
  const friends=useCompanions(edition.agent)
  const scroller=useRef<HTMLDivElement>(null)
  const Opening=openings[edition.id]
  const start=e.view==='start'
  const choosing=e.view==='choose' || e.view==='done'
  const flow={entry:e,edition,friends,compact,still:still||!!e.overlay}
  useLayoutEffect(()=>{
    if(compact)return
    const root=scroller.current!
    root.scrollTop=0
    if(e.view==='mobile'||e.view==='work'||(e.view==='start'&&e.source)){
      e.input.current?.focus({preventScroll:true})
    } else if(e.view==='choose'||e.view==='done'||(start&&e.revision)){
      root.querySelector<HTMLElement>('.scene h1')?.focus({preventScroll:true})
    }
  },[e.revision,compact])
  const progress=!start && (edition.id==='current'||edition.id==='pals')
  const step=choosing?3:e.view==='code'?2:1
  return <section className={'phone '+edition.id} data-view={e.view}
    data-version={edition.version} data-panel={e.overlay} aria-label={'آوا، '+edition.title}>
    <Status/>
    <div className="scroller" ref={scroller} inert={!!e.overlay}>
      <div className="page">
        <ArtworkMenu entry={e} controls={controls} still={still}>
          {start?<button type="button" className="agents-open" aria-label={'دستیار من، '+friends.current.name+'، انتخاب و شخصی‌سازی'}
            disabled={e.checking} onClick={event=>e.open('agents',event.currentTarget)}>
            <Portrait pal={friends.current}/><span>دستیار من</span><Pencil size={13}/>
          </button>:<button type="button" className="back" onClick={e.back}
            aria-label={e.view==='choose'?'بازگشت به ورود':e.view==='done'?'بازگشت به انتخاب دستیار':'بازگشت'}><ArrowRight size={22}/></button>}
          {progress?<Progress step={step}/>:edition.id!=='current'&&<Brand mark={false}/>}
          {!start&&!choosing&&<button type="button" className="agents-open small-agent" aria-label="دستیار من"
            disabled={e.checking} onClick={event=>e.open('agents',event.currentTarget)}><Portrait pal={friends.current}/><Pencil size={13}/></button>}
        </ArtworkMenu>
        <div className="scene" key={e.revision}>
          {start?<Opening {...flow}/>:
            e.view==='choose'?<Choose {...flow}/>:
            e.view==='done'?<Chosen {...flow}/>:<Access {...flow}/>}
        </div>
      </div>
    </div>
    {e.overlay&&<Panel {...flow} still={still}/>}
  </section>
}
