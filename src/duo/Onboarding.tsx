import {useEffect, useId, useRef, useState, type FormEvent} from 'react'
import {motion} from 'motion/react'
import {
  CalendarDays, Check, Layers, ListChecks, LoaderCircle, Plus, Repeat2, UserRound, X
} from 'lucide-react'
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
          سلام، <bdi>{name}</bdi>!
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
        {raw&&<button type="button" className="clear-name" aria-label="پاک کردن نام مستعار" onClick={()=>{
          setRaw('')
          setIssue('')
          field.current?.focus()
          react('curious')
        }}><X size={18}/></button>}
      </div>
      {issue&&<p id={feedbackId} className="issue" role="alert">{issue}</p>}
    </div>
    <Action label="ادامه" className="block save-name"/>
  </form>
}

export function Intro({setup,still}:ScreenProps){
  const swapped=setup.taskExample
  const cards=[
    {key:'meeting',icon:CalendarDays, title:'جلسه با تیم محصول',detail:'امروز، ساعت ۱۰ تا ۱۱'},
    {key:'review',icon:ListChecks, title:'طراحی صفحهٔ فرود',detail:'آمادهٔ بررسی'}
  ]
  return <div className="brief">
    <header className="block">
      <h1 tabIndex={-1}>سلام، <bdi>{setup.nickname}</bdi>!</h1>
      <p>با آوا زمان جلسه‌ها و وضعیت کارهای تیم را یک‌جا ببین.</p>
    </header>
    <div className="sample">
      <Company setup={setup} still={still}/>
      <button type="button" className="tasks" aria-label="نمایش نمونهٔ بعدی" onClick={setup.swapExample}>
        {cards.map(({key,icon:Icon,title,detail},index)=>{
          const front=swapped?index===1:index===0
          return <motion.span className={'task '+key} key={key} data-front={front} aria-hidden={!front}
            initial={false}
            animate={{rotate:front?0:5,y:front?0:-17,x:front?0:5,scale:front?1:.93}}
            transition={still?{duration:0}:{type:'spring',stiffness:235,damping:22}}>
            <span className="mark-box"><Icon size={23}/></span>
            <span><strong>{title}</strong><small>{detail}</small></span>
            <Repeat2 className="swap-example" size={19}/>
          </motion.span>
        })}
      </button>
      <span className="sr-text" aria-live="polite">{cards[swapped?1:0].title}، {cards[swapped?1:0].detail}</span>
    </div>
    <Action label="ادامه" className="block intro-next" onClick={setup.introduce}/>
  </div>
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
