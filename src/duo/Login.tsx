import {WarningIcon} from '../WarningIcon'
import {useId, useLayoutEffect, useRef, useState, type FormEvent} from 'react'
import {motion} from 'motion/react'
import {Check, CircleHelp, Eye, EyeOff, LockKeyhole, UserRound} from '../icons'
import {Action, Beam} from '../EntryParts'
import {demo, type Setup} from './useSetup'
import {Company} from './Mascot'
import {textDirection} from './direction'

// Keep credentials in the native fields. Only the direction reaches the DOM.
function align(input:HTMLInputElement){
  const next=textDirection(input.value)
  if(input.dir!==next)input.dir=next
}

type InvalidField='username'|'password'
type LoginError={field:InvalidField, message:string}

export function Login({setup,still,help}:{setup:Setup,still:boolean,help:()=>void}) {
  const {variant,reaction,react}=setup
  const uid=useId()
  const identity=useRef<HTMLInputElement>(null)
  const secret=useRef<HTMLInputElement>(null)
  const timer=useRef(0)
  const [mistakeCount,bumpMistake]=useState(0)
  const [visible,reveal]=useState(false)
  const [busy,setBusy]=useState(false)
  const [issue,setIssue]=useState<LoginError|null>(null)
  useLayoutEffect(()=>()=>window.clearTimeout(timer.current),[])
  useLayoutEffect(()=>{
    if(!issue)return
    const control=issue.field==='username'?identity.current:secret.current
    control?.focus({preventScroll:true})
    react(issue.field==='username'?'reading':'mistake')
  },[issue,react])

  function watchUsername(){
    if(timer.current)return
    align(identity.current!)
    reveal(false)
    react('reading')
  }
  function protect(){
    align(secret.current!)
    if(!timer.current)react(visible?'peek':'private')
  }
  function fail(field:InvalidField,message:string){
    bumpMistake(count=>count+1)
    setIssue({field,message})
    if(field==='username')reveal(false)
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(timer.current)return
    const user=identity.current!
    const password=secret.current!
    if(!user.value.trim())return fail('username','نام کاربری سازمانی را وارد کنید.')
    if(!password.value)return fail('password','رمز عبور را وارد کنید.')
    const valid=user.value.trim()===demo.username && password.value===demo.password
    setBusy(true)
    setIssue(null)
    reveal(false)
    react('checking')
    timer.current=window.setTimeout(()=>{
      timer.current=0
      password.value=''
      align(password)
      if(!valid){
        setBusy(false)
        fail('password','نام کاربری یا رمز عبور درست نیست.')
        return
      }
      user.value=''
      align(user)
      user.blur()
      password.blur()
      react('welcome')
      timer.current=window.setTimeout(setup.enter,670)
    },650)
  }
  const feedback=(key:InvalidField)=>({
    'aria-invalid':issue?.field===key,
    'aria-describedby':issue?.field===key?uid:undefined
  })
  const greeting=variant===21?'ورود به آوا':'خوش آمدید'
  return <>
    <Company setup={setup} still={still} cueId={mistakeCount}/>
    <motion.div className="bottom-sheet login-sheet"
      initial={still?false:{y:'100%'}} animate={{y:0}}
      transition={{type:'spring',stiffness:235,damping:29,mass:.92}}>
      <form className="sign-in" method="post" onSubmit={submit} noValidate
        onBlur={event=>{
          if(timer.current||event.relatedTarget===secret.current||event.relatedTarget===identity.current)return
          if(event.relatedTarget?.closest('.show-password'))return
          reveal(false)
          react('idle')
        }}>
        <header>
          <h1 tabIndex={-1}>{greeting}</h1>
          <p>با حساب سازمانی خود وارد شوید.</p>
        </header>
        <div className="credentials">
          <div className="credential">
            <UserRound aria-hidden size={21}/>
            <label>
              <input ref={identity} type="text" dir="rtl" name="username" autoComplete="username"
                autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder=" "
                readOnly={busy} required enterKeyHint="next" onFocus={watchUsername}
                onInput={()=>{setIssue(null);watchUsername()}}
                onKeyDown={e=>{
                  if(e.key==='Enter'&&!e.nativeEvent.isComposing){
                    e.preventDefault()
                    secret.current?.focus({preventScroll:true})
                  }
                }} {...feedback('username')}/>
              <span>نام کاربری سازمانی</span>
            </label>
          </div>
          <div className="credential">
            <LockKeyhole aria-hidden size={21}/>
            <label>
              <input ref={secret} name="password" type={visible?'text':'password'} dir="rtl" className="lbi-field" data-flip={Number(visible)}
                autoComplete="current-password" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                placeholder=" " required readOnly={busy} enterKeyHint="go" onInput={()=>{setIssue(null);protect()}}
                onFocus={protect} {...feedback('password')}/>
              <span>رمز عبور</span>
            </label>
            <button className="show-password lbi-eye" data-show={visible} type="button" disabled={busy}
              aria-pressed={visible}
              aria-label={visible?'پنهان کردن رمز عبور':'نمایش رمز عبور'}
              onMouseDown={e=>e.preventDefault()} onClick={()=>{
                secret.current?.focus({preventScroll:true})
                reveal(!visible)
                react(visible?'private':'peek')
              }}>
              <Eye size={21}/><EyeOff size={21}/>
            </button>
          </div>
        </div>
        {issue&&<p className="login-error issue" id={uid} key={mistakeCount} role="alert"><WarningIcon/>{issue.message}</p>}
        <Beam still={still} active={reaction==='idle'||reaction==='welcome'}>
          <Action label={reaction==='welcome'?'خوش آمدید!':'ورود'} className="submit-login"
            disabled={busy} busy={reaction==='checking'} icon={reaction==='welcome'?<Check size={20}/>:null}/>
        </Beam>
        <button className="login-help" type="button" disabled={busy} onClick={help}>
          <CircleHelp size={16}/>دیدن اطلاعات ورود آزمایشی
        </button>
      </form>
    </motion.div>
  </>
}
