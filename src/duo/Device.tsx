import {useLayoutEffect, useRef, useState, type KeyboardEvent} from 'react'
import {motion} from 'motion/react'
import {ChevronRight} from 'lucide-react'
import {Status} from '../Phone'
import {Brand} from '../EntryParts'
import {ArtworkMenu, type Controls} from '../Menus'
import {persian} from '../model'
import {Club, Spotlight} from '../views/Choose'
import {Studio} from '../views/Studio'
import type {Expression} from '../art/expression'
import {steps, useSetup, type Variant} from './useSetup'
import {Login} from './Login'
import {Notifications} from './Notifications'
import {Greeting, Intro, Nickname, Preparing, Services} from './Onboarding'
import type {ScreenProps} from './Mascot'
import {Conversation} from '../conversation/Conversation'

function Editor({setup,still}:ScreenProps){
  const panel=useRef<HTMLDivElement>(null)
  const title='dialog-title-'+setup.variant
  const [cue,setCue]=useState<Expression>('chosen')
  const {friends,closeEditor}=setup
  function handleKeys(e:KeyboardEvent<HTMLDivElement>){
    if(e.key==='Escape'){
      e.preventDefault()
      friends.cancel()
      closeEditor()
    }
    if(e.key!=='Tab')return
    const fields=panel.current!.querySelectorAll<HTMLElement>('button:enabled,input:enabled')
    const first=fields[0],last=fields[fields.length-1]
    if(e.shiftKey&&(e.target===first||(e.target as HTMLElement).tabIndex===-1)){
      e.preventDefault()
      last?.focus()
    }else if(!e.shiftKey&&e.target===last){
      e.preventDefault()
      first?.focus()
    }
  }
  return <motion.div className="overlay edit" role="dialog" aria-modal="true"
    aria-labelledby={title} ref={panel} tabIndex={-1} onKeyDown={handleKeys}
    initial={still?false:{y:'100%'}} animate={{y:0}} transition={{type:'spring',stiffness:285,damping:31}}>
    <div aria-hidden="true" className="studio-wool"/>
    <Studio friends={friends} entry={{overlay:'edit',dismiss:closeEditor}}
      still={still} compact={false} expression={cue} onReact={setCue} titleId={title}/>
  </motion.div>
}

type DeviceProps={
  variant:Variant,still:boolean,controls:Controls,switchLabel:string
  visible:boolean,paused:boolean
  editing:boolean,setEditor:(id:Variant|null)=>void
}

export function Device({variant,still,controls,switchLabel,visible,paused,editing,setEditor}:DeviceProps){
  const setup=useSetup(variant,setEditor)
  const {page,react}=setup
  const scroller=useRef<HTMLDivElement>(null)
  const step=steps.indexOf(page)+1
  const Choose=variant===21?Club:Spotlight
  const props={setup,still:still||editing}
  useLayoutEffect(()=>{
    // The login form is discarded when a different preview takes its place.
    if(!visible&&page==='login')react('idle')
    const root=scroller.current
    if(!root)return
    root.scrollTop=0
    const active=document.activeElement
    if(page!=='login'&&(active===document.body||root.contains(active)))root.querySelector('h1')?.focus({preventScroll:true})
  },[page,visible,react])
  if(!visible&&page!=='conversation')return null
  function content(){
    switch(page){
      case 'login':return <Login {...props} help={controls.info}/>
      case 'nickname':return <Nickname {...props}/>
      case 'intro':return <Intro {...props}/>
      case 'services':return <Services {...props}/>
      case 'notifications':return <Notifications {...props}/>
      case 'choose':return <Choose friends={setup.friends} compact={false} still={props.still} expressive
        entry={{open:(_,trigger)=>setup.openEditor(trigger),go:setup.confirm}}/>
      case 'preparing':return <Preparing setup={setup}/>
      case 'done':return <Greeting {...props}/>
    }
  }
  return <section className={'phone duo '+(variant===21?'pals':'sorbet')}
    data-view={page} data-reaction={setup.reaction} data-version={variant} aria-label={'آوا، طرح '+persian(variant)}>
    <Status/>
    {page==='conversation'?<Conversation setup={setup} still={still} visible={visible} paused={paused}
      controls={controls} switchLabel={switchLabel}/>:<div className="scroller" ref={scroller} inert={editing}>
      <div className="page">
        {page!=='preparing'&&<ArtworkMenu controls={controls} still={still} switchLabel={switchLabel}>
          {setup.canBack?<button type="button" className="back" aria-label="بازگشت" onClick={setup.back}>
            <ChevronRight size={23} strokeWidth={2.2}/></button>:<span/>}
          {step>0&&!setup.editingName?
            <div className="setup-steps" role="progressbar" aria-label="راه‌اندازی آوا" aria-valuenow={step}
              aria-valuemin={1} aria-valuemax={steps.length} aria-valuetext={persian(step)+' از '+persian(steps.length)}>
              {steps.map((key,i)=><i key={key} data-active={i===step-1}/>)}
            </div>:<Brand mark={false}/>}
        </ArtworkMenu>}
        <motion.div className="flow" key={page}
          initial={still||page==='login'?false:{opacity:0,x:setup.returning?22:-22}}
          animate={{opacity:1,x:0}} transition={{duration:.28,ease:[.22,.65,.3,1]}}>
          {content()}
        </motion.div>
      </div>
    </div>}
    {editing&&<Editor setup={setup} still={still}/>}
  </section>
}
