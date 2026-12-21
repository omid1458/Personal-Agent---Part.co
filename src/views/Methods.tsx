import {useEffect, useId, useState, memo} from 'react'
import {Mail, Smartphone, Pencil, RotateCw} from 'lucide-react'
import {Action, Beam} from '../EntryParts'
import {Otp} from '../../vendor/bencho/Otp'
import {FaceGlyph} from '../FaceGlyph'
import {demoCode, persian, type Method, type Edition} from '../model'
import {maskedIdentity} from '../identity'
import {rhythm} from '../art/rhythm'
import {Stage} from '../art/Stage'
import type {Entry} from '../useEntry'
import type {Companions} from '../companions'

export type Flow={entry:Entry, edition:Edition, friends:Companions, still:boolean, compact:boolean}

export const Signal=memo(function Signal({count=75}:{count?:number}){
  return <span className="signal" aria-hidden="true" dir="ltr">
    {Array.from({length:count},(_,i)=>{
      const {height,delay,opacity}=rhythm(i,count)
      return <i key={i} style={{height:height+'%',animationDelay:delay+'s',opacity}}/>
    })}
  </span>
})

export function Wave({still,compact}:Flow){
  return <div className="tide" aria-hidden="true"><Stage id="wave" compact={compact} still={still}/></div>
}

export function Crew({entry,compact,still,friends}:Flow){
  return <div className="crew" aria-hidden="true">
    <Stage id="crew" compact={compact} still={still} pals={friends.pals} happy={entry.view==='done'||entry.status==='ok'}/>
  </div>
}

export function Mobile({entry,still}:Flow){
  return <Beam still={still}>
    <Action label="ورود با شماره موبایل" icon={<Smartphone size={20}/>} className="mobile-open"
      onClick={()=>{if(!entry.checking)entry.go('mobile')}}/>
  </Beam>
}

export function ScanButton({entry,iconOnly=false}:{entry:Entry,iconOnly?:boolean}){
  return <button type="button" onClick={event=>entry.open('face',event.currentTarget)} disabled={entry.checking}
    aria-label="ورود با چهره، اسکن نمایشی" className={'face-open '+(iconOnly?'round-method':'alternative')}>
    <FaceGlyph/>{!iconOnly&&'ورود با چهره'}
  </button>
}

export function OtherMethods({entry,method='mobile',face=true}:{entry:Entry,method?:Method,face?:boolean}){
  const work=method==='mobile'
  return <div className="methods">
    {face&&<ScanButton entry={entry}/>}
    <button type="button" className={work?'alternative work-open':'alternative mobile-open'}
      disabled={entry.checking} onClick={()=>entry.go(work?'work':'mobile')}>
      {work?<Mail size={19}/>:<Smartphone size={19}/>}
      {work?'ایمیل کاری':'شماره موبایل'}
    </button>
  </div>
}

export function Field({entry:e,method,still}:{entry:Entry,method:Method,still:boolean}){
  const mobile=method==='mobile'
  const label=mobile?'شماره موبایل':'ایمیل کاری'
  const fieldId=useId()
  const prefixId=useId()
  const issueId=useId()
  const action=<Action label="دریافت کد ورود" busy={e.busy} className="request-code"/>
  return <form className="identity" noValidate onSubmit={event=>{event.preventDefault();e.request(method)}}>
    <label htmlFor={fieldId}>{label}</label>
    <div className={`field ${mobile?'tel':'email'} ${e.error?'invalid':''}`} dir="ltr">
      {mobile?<><span className="prefix" aria-hidden="true">+98</span>
        <span className="sr-text" id={prefixId}>پیش‌شمارهٔ ایران، مثبت ۹۸</span></>:<Mail className="field-icon" size={20}/>}
      <input id={fieldId} ref={e.input} required name={mobile?'phone':'email'} type={mobile?'tel':'email'}
        dir="ltr" inputMode={mobile?'tel':'email'} enterKeyHint="go" autoComplete={mobile?'tel-national':'email'}
        autoCapitalize="off" spellCheck={false} value={e.values[method]} readOnly={e.busy}
        onChange={event=>e.edit(method,event.target.value)}
        aria-invalid={!!e.error} aria-describedby={[mobile&&prefixId,e.error&&issueId].filter(Boolean).join(' ')||undefined}
        placeholder={mobile?'9XX XXX XXXX':'name@company.com'}/>
    </div>
    {e.error&&<p className="issue" role="alert" id={issueId}>{e.error}</p>}
    {mobile?<Beam still={still}>{action}</Beam>:action}
  </form>
}

export function Code({entry:e,still,access=false,compact=false}:{
  entry:Entry,still:boolean,access?:boolean,compact?:boolean
}){
  const hint=useId()
  const [attempt,setAttempt]=useState(0)
  const [seconds,setSeconds]=useState(30)
  useEffect(()=>{
    if(access||compact)return
    const until=Date.now()+30000
    function tick(){
      const left=Math.max(0,Math.ceil((until-Date.now())/1000))
      setSeconds(left)
      if(!left)window.clearInterval(timer)
    }
    const timer=window.setInterval(tick,1000)
    return ()=>window.clearInterval(timer)
  },[attempt,compact,access])
  function resend(){
    if(seconds || e.checking)return
    e.feedback('type')
    setSeconds(30)
    setAttempt(value=>value+1)
  }
  const notes={
    type:attempt?'کد آزمایشی دوباره ارسال شد. ۱۲۳۴۵۶':'کد آزمایشی ۱۲۳۴۵۶',
    check:'در حال بررسی کد…',
    ok:'کد تأیید شد.',
    no:'کد درست نیست. کد ۱۲۳۴۵۶ را وارد کنید.'
  }
  return <div className="verification" data-status={e.status}>
    <h1>{e.status==='ok'?'خوش آمدید!':access?'کد ورود سازمانی':'کد تأیید را وارد کنید'}</h1>
    {!access&&e.source&&<button type="button" className="edit-value"
        aria-label={(e.source==='mobile'?'ویرایش شماره':'ویرایش ایمیل')+' '+maskedIdentity(e.source,e.values[e.source])}
        onClick={e.back}>
      <span className="masked" dir="ltr">{maskedIdentity(e.source,e.values[e.source])}</span>
      <Pencil size={15} aria-hidden="true"/>
    </button>}
    <div className="code-lane" dir="ltr">
      <Otp key={attempt} length={6} corner={access?10:14} reduced={still} expected={demoCode}
        onStatus={e.feedback} focusOnMount={!access&&!compact} description={hint}/>
    </div>
    <p role={e.status==='no'?'alert':'status'} aria-atomic="true" id={hint}
      className={e.status==='no'?'issue':'help'}>{notes[e.status]}</p>
    {!access&&<button type="button" className="resend" disabled={seconds>0||e.checking} onClick={resend}>
      <RotateCw size={16} aria-hidden="true"/>
      {seconds>0?'ارسال دوباره در '+persian(seconds)+' ثانیه':'ارسال دوبارهٔ کد'}
    </button>}
  </div>
}
