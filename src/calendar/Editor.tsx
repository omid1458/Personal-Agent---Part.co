import {useId,useRef,useState,type FormEvent} from 'react'
import {motion} from 'motion/react'
import {
  AlarmClock,AlertCircle,Bell,CalendarDays,Check,ChevronDown,ChevronLeft,
  Clock3,Flag,Folder,MapPin,Repeat2,SlidersHorizontal
} from 'lucide-react'
import {persian} from '../model'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {Layer} from '../conversation/Layer'
import type {SectionProps} from '../conversation/Sections'
import type {EditorRequest} from './actions'
import {DatePicker} from './DateGrid'
import {clockText,labelDay,parts,shiftMonth} from './dates'
import {colors,finish,firstConflict,nextAvailable,priorities,repeats,validate,type Task,type TaskDraft} from './schedule'
import {canReplace} from './store'

export const reminders=[
  [-1,'خاموش'],[0,'در زمان شروع'],[5,'۵ دقیقه قبل'],[10,'۱۰ دقیقه قبل'],
  [15,'۱۵ دقیقه قبل'],[30,'۳۰ دقیقه قبل'],[60,'یک ساعت قبل'],[1440,'یک روز قبل']
] as const

export function reminderLabel(value:number,allDay:boolean){
  if(allDay&&value===0)return 'ساعت ۹ صبح'
  return reminders.find(([offset])=>offset===value)?.[1]??persian(value)+' دقیقه قبل'
}

type Props=SectionProps&{
  request:EditorRequest
  tour?:()=>void
  close:()=>void
  saved:(item:Task)=>void
}

function Clock({label,value,change}:{label:string,value:number,change:(time:number)=>void}){
  const h=Math.floor(value/60)
  const m=value%60
  function select(kind:'hour'|'minute',selected:number,count:number){
    return <select value={selected} aria-label={(kind==='hour'?'ساعت ':'دقیقهٔ ')+label}
      onChange={event=>{
        const next=Number(event.target.value)
        change(kind==='hour'?next*60+m:h*60+next)
      }}>
      {Array.from({length:count},(_,i)=><option value={i} key={i}>{persian(String(i).padStart(2,'0'))}</option>)}
    </select>
  }
  return <div dir="ltr" className="cal-clock" role="group" aria-label={label}>
    {select('hour',h,24)}<span aria-hidden>:</span>{select('minute',m,60)}
  </div>
}

export function Editor({request,work,pals,close,saved,still,tour}:Props){
  const {planner}=work
  const {original}=request
  const [draft,setDraft]=useState<TaskDraft>(()=>({...request.draft}))
  const intendedDuration=useRef<number|undefined>(undefined)
  const [issue,setIssue]=useState(request.problem)
  const [expanded,expand]=useState(!!request.draft.location&&!original)
  const [dateField,pick]=useState<'date'|'endDate'|'until'>()
  const [dirty,touched]=useState(false)
  const pickerTrigger=useRef<HTMLButtonElement|null>(null)
  const projectList=useId()
  const event=draft.kind==='event'
  const editing=!!original
  const date=draft.date??planner.day
  const timed=draft.start!==undefined
  const {system}=planner
  const error=validate(draft)
  const clashCandidate={...draft,id:original?.id??-1,date,done:false}
  const conflict=!error?firstConflict(planner.items,clashCandidate):undefined
  const proposed=conflict?nextAvailable(planner.items,clashCandidate):undefined
  const existing=original&&planner.items.find(item=>item.id===original.id)
  const missing=original!==undefined&&!canReplace(planner.items,original)
  const scope=existing&&existing.repeat!=='once'
  const projects=[...new Set(planner.items.map(item=>item.project).filter(Boolean))]
  function hidePicker(){
    const target=pickerTrigger.current
    pick(undefined)
    target?.focus({preventScroll:true})
    requestAnimationFrame(()=>target?.scrollIntoView({block:'nearest'}))
  }
  function change(values:Partial<TaskDraft>){
    if('endDate' in values||('start' in values&&values.start===undefined))intendedDuration.current=undefined
    setDraft(old=>({...old,...values}))
    if(values.title!==undefined)touched(true)
    if(issue&&(values.date!==undefined||'endDate' in values||'start' in values||'end' in values||values.repeat||!draft.title))setIssue(undefined)
  }
  function setStart(start:number){
    if(draft.endDate!==undefined){
      change({start,end:draft.end??start})
      return
    }
    // Clipping at midnight changes only the preview, not the duration for the next move.
    const span=intendedDuration.current??(draft.start===undefined?(event?60:30):finish(draft)-draft.start)
    intendedDuration.current=Math.max(1,span)
    const end=Math.min(start+intendedDuration.current,1439)
    change({start,end:end>start?end:undefined})
  }
  function setEnd(end:number){
    intendedDuration.current=undefined
    change({end})
  }
  function dateControl(field:'date'|'endDate'|'until',title:string,empty=''){
    const value=draft[field]
    const open=dateField===field
    const initial=value??(field==='until'?shiftMonth(date,1,system):date)
    function choose(day:number){
      if(field==='date'){
        const endDate=draft.endDate===undefined?undefined:day+draft.endDate-date
        change({date:day,endDate})
      }else if(field==='endDate'){
        change({endDate:day===date?undefined:day})
      }else change({until:day})
      hidePicker()
    }
    return <>
      <button type="button" className="cal-field" data-date={field} aria-expanded={open} onClick={event=>{
        pickerTrigger.current=event.currentTarget
        pick(open?undefined:field)
      }}>
        <CalendarDays size={19}/>{title}
        <strong>{value===undefined?empty:labelDay(value,system)+' '+persian(parts(value,system).year)}</strong>
        <ChevronDown size={16}/>
      </button>
      {open&&<>
        <DatePicker selected={initial} system={system} today={planner.day} still={still} choose={choose}/>
        {field!=='date'&&<button type="button" className="cal-text-button" onClick={()=>{
          change({[field]:undefined})
          hidePicker()
        }}>{empty}</button>}
      </>}
    </>
  }
  function submit(e:FormEvent){
    e.preventDefault()
    if(error||issue||missing||dateField)return
    const data:TaskDraft={
      ...draft,date,title:displayName(draft.title),project:displayName(draft.project??'')||undefined,
      location:displayName(draft.location??'')||undefined,notes:draft.notes?.trim()||undefined,
      author:pals[draft.agent]?.name??draft.author,
      priority:event?undefined:draft.priority,
      until:draft.repeat==='once'?undefined:draft.until,
      cycle:draft.repeat==='monthly'?(draft.cycle??system):undefined
    }
    const result=planner.save(data,original)
    if(result)saved(result)
    else setIssue('برنامه در پنجرهٔ دیگری تغییر کرده است. آن را دوباره باز کن.')
  }

  return <Layer title={editing?(event?'ویرایش رویداد':'ویرایش کار'):(event?'رویداد جدید':'کار جدید')}
    close={close} className="calendar-sheet cal-edit" still={still}>
    <form onSubmit={submit} className="new-task-form cal-form" noValidate onKeyDown={event=>{
      if(event.key==='Escape'&&dateField){
        event.preventDefault()
        event.stopPropagation()
        hidePicker()
      }
    }}>
      <div className="cal-form-scroll">
        {draft.sample&&<p className="cal-scope">با ذخیره، این نمونه به تقویم شخصی‌ات اضافه می‌شود.</p>}
        {scope&&<p className="cal-scope">{original.date!==undefined?'فقط این نوبت را ویرایش می‌کنی.':'تغییرات برای کل مجموعه ثبت می‌شود.'}</p>}
        <div className="cal-switch form-kind" role="group" aria-label="نوع برنامه">
          <motion.span aria-hidden initial={false} animate={{x:event?'-100%':'0%'}}
            transition={still?{duration:0}:{type:'spring',stiffness:440,damping:35}}/>
          <button type="button" aria-pressed={!event} onClick={()=>{pick(undefined);change({kind:'task',endDate:undefined})}}>کار</button>
          <button type="button" aria-pressed={event} onClick={()=>{pick(undefined);change({kind:'event'})}}>رویداد</button>
        </div>
        <input className="cal-title-field" data-initial-focus={request.draft.title?undefined:true} aria-label={event?'عنوان رویداد':'عنوان کار'}
          placeholder={event?'نام رویداد':'چه کاری داری؟'} maxLength={140} autoComplete="off"
          value={draft.title} onChange={e=>change({title:e.target.value})} dir={textDirection(draft.title)}
          aria-invalid={dirty&&!displayName(draft.title)}/>
        {issue&&<div className="cal-caution" role="alert">
          <AlertCircle size={18}/><span>{issue}</span>
          <button type="button" onClick={()=>setIssue(undefined)}>بررسی کردم</button>
        </div>}
        {error&&(dirty||displayName(draft.title))&&<p role="alert" className="issue">{error}</p>}
        <div className="cal-fields">
          {dateControl('date',event?'روز شروع':'تاریخ')}
          {event&&draft.repeat==='once'&&dateControl('endDate','روز پایان','همان روز')}
          <button type="button" role="switch" aria-checked={!timed} className="cal-field cal-all-day"
            onClick={()=>{
              if(timed)change({start:undefined,end:undefined})
              else setStart(540)
            }}>
            <Clock3 size={19}/>تمام روز<i aria-hidden/>
          </button>
          {timed&&<div className="cal-times">
            <div><span>شروع</span><Clock label="شروع" value={draft.start!} change={setStart}/></div>
            <div><span>پایان</span>{draft.end===undefined?<span>پایان روز</span>:
              <Clock label="پایان" value={draft.end} change={setEnd}/>}</div>
          </div>}
          {conflict&&<div className="cal-caution" role="status">
            <AlertCircle size={17}/><span>با «{conflict.title}» تداخل دارد.</span>
            {proposed!==undefined&&<button type="button" onClick={()=>setStart(proposed)}>انتقال به {clockText(proposed)}</button>}
          </div>}
          {original?.date===undefined&&draft.endDate===undefined&&<label className="cal-field">
            <Repeat2 size={19}/>تکرار
            <select aria-label="تکرار" value={draft.repeat} onChange={e=>{
              const repeat=e.target.value as Task['repeat']
              change({repeat,cycle:system,until:repeat==='once'?undefined:draft.until})
              pick(undefined)
            }}>
              {Object.entries(repeats).map(([key,title])=><option key={key} value={key}>{title}</option>)}
            </select>
          </label>}
          {draft.repeat!=='once'&&dateControl('until','پایان تکرار','بدون پایان')}
          <label className="cal-field"><Bell size={19}/>یادآور
            <select aria-label="یادآور" value={draft.reminder??-1}
              onChange={e=>change({reminder:Number(e.target.value)<0?undefined:Number(e.target.value)})}>
              {draft.reminder!==undefined&&!reminders.some(([time])=>time===draft.reminder)&&
                <option value={draft.reminder}>{reminderLabel(draft.reminder,!timed)}</option>}
              {reminders.map(([time])=><option key={time} value={time}>
                {reminderLabel(time,!timed)}
              </option>)}
            </select>
          </label>
          {!event&&<label className="cal-field"><Flag size={19}/>اولویت
            <select aria-label="اولویت" value={draft.priority??'normal'}
              onChange={e=>change({priority:e.target.value as Task['priority']})}>
              {Object.entries(priorities).map(([key,title])=><option value={key} key={key}>{title}</option>)}
            </select>
          </label>}
        </div>
        {draft.reminder!==undefined&&<p className="cal-footnote"><AlarmClock size={16}/>
          یادآور هنگام باز بودن آوا نمایش داده می‌شود.{!timed?' مبنای کار تمام‌روز ساعت ۹ صبح است.':''}</p>}
        <button type="button" className="cal-field cal-more" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
          <SlidersHorizontal size={19}/>جزئیات بیشتر<ChevronLeft size={18}/>
        </button>
        {expanded&&<motion.div className="cal-fields cal-details" initial={still?false:{opacity:0,y:-4}} animate={{opacity:1,y:0}}>
          <label className="cal-field"><Folder size={18}/>پروژه
            <input list={projectList} placeholder="عنوان پروژه" aria-label="پروژه" maxLength={45} value={draft.project??''}
              dir={textDirection(draft.project??'')} onChange={event=>change({project:event.target.value})}/>
            <datalist id={projectList}>{projects.map(name=><option key={name} value={name}/>)}</datalist>
          </label>
          <label className="cal-field"><MapPin size={18}/>مکان
            <input placeholder="محل یا لینک جلسه" aria-label="مکان" maxLength={250} value={draft.location??''}
              dir={textDirection(draft.location??'')} onChange={e=>change({location:e.target.value})}/>
          </label>
          {!!pals.length&&<label className="cal-field">دستیار
            <select aria-label="دستیار" value={draft.agent===-1&&draft.author?'previous':draft.agent}
              onChange={e=>change({agent:Number(e.target.value),author:undefined})}>
              {draft.agent===-1&&draft.author&&<option value="previous" disabled>{draft.author} · قبلی</option>}
              <option value={-1}>شخصی</option>
              {pals.map((pal,i)=><option key={i} value={i}>{pal.name}</option>)}
            </select>
          </label>}
          <div className="cal-colors" role="group" aria-label="رنگ برنامه">
            {Object.entries(colors).map(([key,name])=>{
              const selected=(draft.color??(event?'iris':'mint'))===key
              return <button type="button" key={key} data-tone={key} aria-pressed={selected} aria-label={name}
                onClick={()=>change({color:key as Task['color']})}>
                <span>{selected&&<Check size={16} strokeWidth={3}/>}</span>
              </button>
            })}
          </div>
          <textarea rows={3} aria-label="توضیحات" placeholder="توضیحات" value={draft.notes??''}
            dir={textDirection(draft.notes??'')} maxLength={2000} onChange={e=>change({notes:e.target.value})}/>
        </motion.div>}
      </div>
      {!dateField&&<div className="cal-submit" data-tour={!!tour}>
        {tour&&<div className="confirm-hint">
          <span>اگر زمان و عنوان درسته، ثبتش کن.</span>
          <button type="button" onClick={tour}>رد کردن تور</button>
        </div>}
        {missing&&<p className="issue" role="alert">برنامه یا این نوبت حذف شده است.</p>}
        <button type="submit" className="task-save" disabled={!!error||!!issue||missing}>
          <Check size={18}/>{conflict?'ثبت با وجود تداخل':editing?'ذخیرهٔ تغییرات':event?'افزودن رویداد':'افزودن کار'}
        </button>
      </div>}
    </form>
  </Layer>
}
