import {WarningIcon} from '../WarningIcon'
import {useEffect, useId, useRef, useState, type FormEvent} from 'react'
import {motion} from 'motion/react'
import {
  Check, Layers, ListChecks, LoaderCircle, Plus, UserRound, X
} from '../icons'
import {Action} from '../EntryParts'
import {displayName, nameIssue} from './names'
import {textDirection} from './direction'
import {Company, type ScreenProps} from './Mascot'
import {type Service} from './useSetup'

export function Nickname({setup,still}:ScreenProps){
  const {react}=setup
  const field=useRef<HTMLInputElement>(null)
  const [raw,setRaw]=useState(setup.nickname)
  const [issue,setIssue]=useState('')
  const name=displayName(raw)
  const feedbackId=useId()
  function next(event:FormEvent){
    event.preventDefault()
    const issue=nameIssue(raw)
    if(issue){
      setIssue(issue)
      field.current?.focus({preventScroll:true})
      react('curious')
      return
    }
    setup.acceptName(name)
  }
  return <form className="alias-form" noValidate onSubmit={next}>
    <header className="block">
      <h1 tabIndex={-1}>چی صدات کنم؟</h1>
      <p>یک نام مستعار برای خودت انتخاب کن.</p>
    </header>
    <div className="alias-art">
      <Company setup={setup} still={still}/>
      {name&&!nameIssue(name)&&
        <motion.span className="speech" initial={still?false:{scale:.85,opacity:0}} animate={{scale:1,opacity:1}}>
          سلام، <bdi dir="auto">{name}</bdi>!
        </motion.span>}
    </div>
    <div className="block alias-control">
      <div className="credential">
        <UserRound aria-hidden size={21}/>
        <label>
          <input ref={field} name="nickname" dir={textDirection(raw)} autoComplete="nickname" enterKeyHint="done"
            required aria-invalid={!!issue} aria-describedby={issue?feedbackId:undefined}
            value={raw} placeholder=" " onFocus={()=>react('listening')}
            onBlur={()=>react(name?'delight':'curious')}
            onChange={e=>{setRaw(e.target.value);setIssue('');react('listening')}}/>
          <span>نام مستعار</span>
        </label>
        <button type="button" className="clear-name" disabled={!raw} aria-hidden={!raw} aria-label="پاک کردن نام مستعار" onClick={()=>{
          setRaw('')
          setIssue('')
          field.current?.focus()
          react('curious')
        }}><X size={18}/></button>
      </div>
      {issue&&<p id={feedbackId} className="issue" role="alert"><WarningIcon/>{issue}</p>}
    </div>
    <Action label="ادامه" className="block save-name"/>
  </form>
}

const services=[
  {id:'kartamoon',name:'کارتامون',icon:ListChecks,description:'کارهای تیم'},
  {id:'cyject',name:'سایجکت',icon:Layers,description:'پروژه‌ها'}
] as const

export function Services({setup,still}:ScreenProps){
  const [pending,setPending]=useState<Service|null>(null)
  const timer=useRef(0)
  useEffect(()=>()=>clearTimeout(timer.current),[])
  function toggle(id:Service){
    if(timer.current)return
    if(setup.linked.includes(id)){
      setup.toggleService(id)
      setup.react('unlinked')
      return
    }
    setPending(id)
    setup.react('linking')
    timer.current=window.setTimeout(()=>{
      timer.current=0
      setup.toggleService(id)
      setup.react('linked')
      setPending(null)
    },480)
  }
  const selected=setup.linked.length>0
  return <div className="integrations">
    <header className="block">
      <h1 tabIndex={-1}>کدام ابزارها را وصل کنیم؟</h1>
      <p>برای پیگیری کارها، ابزارهای تیمت را انتخاب کن.</p>
    </header>
    <Company setup={setup} still={still}/>
    <div className="block services" role="group" aria-label="اتصال آزمایشی به ابزارهای سازمان">
      {services.map(({id,name,icon:Icon,description})=>{
        const linked=setup.linked.includes(id)
        const busy=pending===id
        const Status=busy?LoaderCircle:linked?Check:Plus
        return <button key={id} type="button" data-service={id} aria-pressed={linked}
          aria-busy={busy} aria-disabled={!!pending} aria-label={name+'، '+description} onClick={()=>toggle(id)}>
          <span className="service-mark"><Icon size={30} strokeWidth={2.1}/></span>
          <span className="service-info">
            <strong>{name}</strong>
            <small>{busy?'در حال اتصال…':linked?'وصل شد':description}</small>
          </span>
          <span className="link-indicator"><Status size={16} className={busy?'spin':''} strokeWidth={2.5}/></span>
        </button>
      })}
    </div>
    <p className="block connection-note" role="status">
      {selected?'برای قطع اتصال، دوباره روی ابزار بزن.':'اتصال ابزارها اختیاری و آزمایشی است.'}
    </p>
    <Action className="block services-next" kind={selected?'primary':'secondary'} disabled={!!pending}
      label={selected||pending?'ادامه':'ادامه بدون اتصال'} onClick={setup.notifications}/>
  </div>
}
