import {WarningIcon} from '../WarningIcon'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Bell, BellRing, Check} from '../icons'
import {PermissionDialog} from './PermissionDialog'
import {Action} from '../EntryParts'
import {Portrait} from '../views/Studio'
import {Mascot,type ScreenProps} from './Mascot'

type Permission=NotificationPermission|'unsupported'|'pending'|'error'
let pendingRequest:Promise<NotificationPermission>|undefined

function current():Permission{
  try{
    if(!window.isSecureContext||!window.Notification?.requestPermission)return 'unsupported'
    return Notification.permission
  }catch{return 'unsupported'}
}

const messages:Record<Permission,string>={
  default:'برای یادآوری جلسه‌ها، اجازهٔ نمایش اعلان را بده.',
  pending:'درخواست مجوز را در مرورگر بررسی کن.',
  denied:'اعلان‌ها بسته‌اند. هر وقت خواستی از تنظیمات مرورگر فعالشان کن.',
  granted:'اجازهٔ نمایش اعلان در این مرورگر فعال است.',
  unsupported:'در این صفحه درخواست مجوز ممکن نیست. بدون اعلان ادامه بده.',
  error:'درخواست مجوز انجام نشد. دوباره امتحان کن یا ادامه بده.'
}

export function Notifications({setup,still}:ScreenProps){
  const pal=setup.mascot
  const [state,setState]=useState<Permission>(current)
  const [confirming,confirm]=useState(false)
  const [dismissed,setDismissed]=useState(false)
  const active=useRef(true)
  const asking=useRef(false)
  const actions=useRef<HTMLDivElement>(null)
  const restoreFocus=useRef(false)
  useLayoutEffect(()=>{
    if(!restoreFocus.current||state==='pending')return
    restoreFocus.current=false
    if(document.activeElement===document.body||document.activeElement?.closest('.permission-dialog')){
      actions.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus({preventScroll:true})
    }
  },[state])
  useEffect(()=>{
    active.current=true
    function refresh(){
      if(asking.current)return
      const next=current()
      if(next!=='default'&&actions.current?.parentElement?.querySelector('.permission-dialog[open]')){
        restoreFocus.current=true
      }
      setState(previous=>previous==='error'&&next==='default'?previous:next)
    }
    window.addEventListener('focus',refresh)
    window.addEventListener('ava-permission',refresh)
    return ()=>{
      active.current=false
      window.removeEventListener('focus',refresh)
      window.removeEventListener('ava-permission',refresh)
    }
  },[])
  useEffect(()=>{if(state!=='default'&&state!=='error')confirm(false)},[state])
  async function request(){
    confirm(false)
    if(asking.current)return
    asking.current=true
    restoreFocus.current=true
    setState('pending')
    try{
      pendingRequest??=Notification.requestPermission().finally(()=>{pendingRequest=undefined})
      const result=await pendingRequest
      if(active.current){
        setState(result)
        setDismissed(result==='default')
      }
      window.dispatchEvent(new Event('ava-permission'))
    }catch{
      if(active.current)setState('error')
    }finally{asking.current=false}
  }
  const ask=state==='default'||state==='error'||state==='pending'
  const enabled=state==='granted'
  return <div className="notification-page block" data-state={state}>
    <div className="arrival">
      <div className="contact"/>
      <Mascot pal={pal} still={still} expression={enabled?'delight':state==='pending'?'thinking':'curious'}/>
    </div>
    <div className="notice-example">
      <Portrait pal={pal}/>
      <div>
        <strong>جلسه با تیم محصول</strong>
        <span>تا شروع جلسه ۱۵ دقیقه مانده.</span>
      </div>
      <small>نمونه</small>
    </div>
    <header>
      <h1 tabIndex={-1}>{enabled?'مجوز اعلان داده شد':'قبل از جلسه خبرت کنم؟'}</h1>
      <p role="status">{['denied','unsupported','error'].includes(state)&&<WarningIcon/>}{dismissed&&state==='default'?'درخواست بسته شد. می‌توانی بعداً هم اجازه بدهی.':messages[state]}</p>
    </header>
    {confirming&&ask&&<PermissionDialog request={{
      purpose:'notifications',
      allow:request,
      decline:()=>{confirm(false);actions.current?.querySelector<HTMLButtonElement>('.request-notifications')?.focus({preventScroll:true})}
    }}/>}
    <div className="notice-actions" ref={actions}>
      <span className="notice-caption"><BellRing size={14}/><span>مجوز مرورگر واقعی است. اعلان‌ها در این نسخه نمونه‌اند.</span></span>
      {ask&&<Action label={state==='error'?'تلاش دوباره':'اجازهٔ نمایش اعلان‌ها'}
        icon={<Bell size={19}/>} onClick={()=>confirm(true)} className="request-notifications"
        busy={state==='pending'} pendingLabel="منتظر پاسخ…"/>}
      <Action className="notification-next" kind={ask?'secondary':'primary'}
        label={enabled?'ادامه':state==='pending'?'ادامه بدون انتظار':ask?'فعلاً نه':'ادامه بدون اعلان'}
        icon={enabled?<Check size={20}/>:undefined} onClick={()=>{
          active.current=false
          setup.welcome()
        }}/>
    </div>
  </div>
}
