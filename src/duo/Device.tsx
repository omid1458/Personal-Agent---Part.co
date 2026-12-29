import {useLayoutEffect, useRef} from 'react'
import {motion} from 'motion/react'
import {ChevronRight} from 'lucide-react'
import {SkyScene} from '../atmosphere/SkyScene'
import {useAtmosphere} from '../atmosphere/Atmosphere'
import {Status} from '../Phone'
import {Brand} from '../EntryParts'
import {persian} from '../model'
import {steps, useSetup, type Variant} from './useSetup'
import {TypingCaret} from './TypingCaret'
import {Login} from './Login'
import {Notifications} from './Notifications'
import {Nickname, Services} from './Onboarding'
import {Welcome} from './Welcome'
import {ToastStack,useConnection} from '../conversation/ToastStack'
import {ScreenBoundary} from '../conversation/Scenes'
import {Conversation} from '../conversation/Conversation'

type DeviceProps={
  variant:Variant,still:boolean,help:()=>void,signOut:()=>boolean
  visible:boolean,paused:boolean
  setEditor:(id:Variant|null)=>void
}

export function Device({variant,still,help,signOut,visible,paused,setEditor}:DeviceProps){
  const setup=useSetup(variant)
  const connection=useConnection()
  const {now}=useAtmosphere()
  const {page,react}=setup
  const scroller=useRef<HTMLDivElement>(null)
  const step=steps.indexOf(page)+1
  const props={setup,still}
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
      case 'login':return <Login {...props} help={help}/>
      case 'nickname':return <Nickname {...props}/>
      case 'services':return <Services {...props}/>
      case 'notifications':return <Notifications {...props}/>
      case 'welcome':return <Welcome {...props}/>
    }
  }
  return <section className={'phone duo '+(variant===21?'pals':'sorbet')}
    data-view={page} data-reaction={setup.reaction} data-version={variant} aria-label={'آوا، طرح '+persian(variant)}>
    <SkyScene still={still||paused||!visible}/>
    <Status time={now.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}/>
    <ScreenBoundary>
    {page==='conversation'?<Conversation connection={connection} setup={setup} still={still} visible={visible} paused={paused}
      signOut={signOut} setEditor={setEditor}/>:<div className="scroller" ref={scroller}>
      <div className="page">
        <header className="art-trigger">
          {setup.canBack?<button type="button" className="back" aria-label="بازگشت" onClick={setup.back}>
            <ChevronRight size={23} strokeWidth={2.2}/></button>:<span/>}
          {step>0?
            <div className="setup-steps" role="progressbar" aria-label="راه‌اندازی آوا" aria-valuenow={step}
              aria-valuemin={1} aria-valuemax={steps.length} aria-valuetext={persian(step)+' از '+persian(steps.length)}>
              {steps.map((key,i)=><i key={key} data-active={i===step-1}/>)}
            </div>:<Brand mark={false}/>}
        </header>
        <motion.div className="flow" key={page}
          initial={still||page==='login'?false:{opacity:0,x:setup.returning?22:-22}}
          animate={{opacity:1,x:0}} transition={{duration:.28,ease:[.22,.65,.3,1]}}>
          {content()}
        </motion.div>
      </div>
    </div>}
    {page!=='conversation'&&connection&&<ToastStack rows={[connection]} still={still} hidden={paused}/>}
    <TypingCaret still={still||paused}/>
    </ScreenBoundary>
  </section>
}
