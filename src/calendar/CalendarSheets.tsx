import {WarningIcon} from '../WarningIcon'
import {SlidingTabs} from '../conversation/SlidingTabs'
import {useState} from 'react'
import {ArrowUp,PenLine,CalendarDays,ChevronLeft,Flag,Folder,Mic,Search,Sparkles,Square,UserRound,X} from '../icons'
import type {Pal} from '../companions'
import {textDirection} from '../duo/direction'
import {persian} from '../model'
import type {SectionProps} from '../conversation/Sections'
import {Layer} from '../conversation/Layer'
import {PermissionDialog} from '../duo/PermissionDialog'
import {useVoice} from '../conversation/useVoice'
import {status} from '../conversation/Talk'
import {newTask,reviewPlan,type CalendarSheet,type OpenSheet} from './actions'
import {MonthJump,timeLabel} from './DateGrid'
import {labelDay,parts} from './dates'
import {Details} from './Details'
import {Editor} from './Editor'
import {parsePlan} from './parse'
import {emptyFilters,filterItems,kinds,priorities,taskForList,type Filters,type Task} from './schedule'

type Props=SectionProps&{
  sheet:CalendarSheet
  tour?:()=>void
  mascot:Pal
  open:OpenSheet
  close:()=>void
  saved:(row:Task)=>void
  visit:(date:number,id?:number)=>void
}
type SheetProps=Pick<Props,'work'|'still'|'close'|'pals'>

function SearchPrograms({work,still,close,visit}:SheetProps&Pick<Props,'visit'>){
  const [query,change]=useState('')
  const {items,day,system,selected}=work.planner
  const results=filterItems(items,{query}).map(item=>taskForList(item,selected))
    .filter((row):row is Task=>!!row)
    .sort((a,b)=>Math.abs(a.date-day)-Math.abs(b.date-day)||a.date-b.date||(a.start??-1)-(b.start??-1))
  return <Layer title="جست‌وجو در تقویم" close={close} still={still} className="calendar-sheet cal-search" full>
    <div className="cal-find">
      <Search size={20}/>
      <input type="search" dir={textDirection(query)} data-initial-focus placeholder="عنوان، پروژه، مکان یا توضیحات"
        aria-label="جست‌وجوی برنامه" value={query} onChange={event=>change(event.target.value)}/>
      {query&&<button type="button" aria-label="پاک کردن جست‌وجو" onClick={event=>{
        change('')
        event.currentTarget.parentElement?.querySelector('input')?.focus()
      }}><X size={17}/></button>}
    </div>
    <div className="cal-search-results">
      <p role="status">{results.length?persian(results.length)+' برنامه':query?'نتیجه‌ای پیدا نشد.':'هنوز برنامه‌ای نداری.'}</p>
      {results.map(item=><button type="button" key={item.id} onClick={()=>visit(item.date,item.id)}
        data-tone={item.color??(item.kind==='event'?'iris':'mint')}>
        <i/><span><strong dir="auto">{item.title}</strong>
          <small>{labelDay(item.date,system)} {persian(parts(item.date,system).year)} · {timeLabel(item)}</small>
        </span><ChevronLeft size={17}/>
      </button>)}
    </div>
  </Layer>
}

function FiltersPanel({work,pals,close,still}:SheetProps){
  const {items,filters,setFilters}=work.planner
  const [values,set]=useState<Filters>(filters)
  const projects=[...new Set(items.map(item=>item.project).filter(Boolean))]
  function change(patch:Partial<Filters>){
    set(old=>({...old,...patch}))
  }
  return <Layer title="فیلتر برنامه‌ها" close={close} still={still} className="calendar-sheet cal-filters">
    <SlidingTabs className="cal-chips" label="نوع برنامه">
      <button type="button" aria-pressed={!values.kind} onClick={()=>change({kind:undefined})}>همه</button>
      {Object.entries(kinds).map(([key,title])=><button type="button" key={key}
        aria-pressed={values.kind===key} onClick={()=>change({kind:key as Task['kind'],
          priority:key==='event'?undefined:values.priority})}>{title}</button>)}
    </SlidingTabs>
    <div className="cal-fields">
      {values.kind!=='event'&&<label className="cal-field"><Flag size={18}/>اولویت
        <select aria-label="فیلتر اولویت" value={values.priority??''} onChange={e=>{
          const priority=(e.target.value||undefined) as Task['priority']
          change({priority,kind:priority?'task':values.kind})
        }}>
          <option value="">همه</option>
          {Object.entries(priorities).map(([key,title])=><option key={key} value={key}>{title}</option>)}
        </select>
      </label>}
      {!!projects.length&&<label className="cal-field"><Folder size={18}/>پروژه
        <select aria-label="فیلتر پروژه" value={values.project??''} onChange={e=>change({project:e.target.value||undefined})}>
          <option value="">همه</option>
          {projects.map(title=><option key={title} value={title}>{title}</option>)}
        </select>
      </label>}
      {!!pals.length&&<label className="cal-field"><UserRound size={18}/>دستیار
        <select aria-label="فیلتر دستیار" value={values.agent??''}
          onChange={e=>change({agent:e.target.value===''?undefined:Number(e.target.value)})}>
          <option value="">همه</option>
          <option value={-1}>شخصی</option>
          {pals.map((pal,i)=><option key={i} value={i}>{pal.name}</option>)}
        </select>
      </label>}
      <button type="button" className="cal-field cal-all-day" role="switch" aria-checked={!!values.hideDone}
        onClick={()=>change({hideDone:!values.hideDone})}>پنهان کردن کارهای انجام‌شده<i aria-hidden/></button>
    </div>
    <div className="cal-detail-actions">
      <button type="button" className="cal-primary" onClick={()=>{setFilters(values);close()}}>اعمال فیلترها</button>
      <button type="button" onClick={()=>{setFilters(emptyFilters);close()}}>پاک کردن</button>
    </div>
  </Layer>
}

const examples=[
  'فردا ساعت ۹ گزارش فروش رو یادم بنداز',
  'هر شنبه ساعت ۱۰ تا ۱۱ جلسه با تیم محصول بذار'
]

function AskPlanner({work,pals,still,close,mascot,open}:Props){
  const [text,setText]=useState('')
  const [error,setError]=useState(false)
  const voice=useVoice(true)
  const speaking=voice.activity!=='idle'
  const active=voice.activity==='listening'
  const remaining=300-text.trimEnd().length
  const append=(words:string)=>[text.trimEnd(),words].filter(Boolean).join(' ').slice(0,300)
  const entry=voice.partial?append(voice.partial):text
  const {selected,day,system}=work.planner
  const [agent,setAgent]=useState(pals.length?work.mainAgent:-1)
  const pal=pals[agent]??mascot
  function dictate(){
    if(active)return voice.finish()
    if(speaking)return voice.cancel()
    setError(false)
    voice.listen(words=>setText(append(words)),'calendar')
  }
  function review(raw:string){
    if(speaking)return
    const plan=parsePlan(raw.trim(),day,true,selected)
    if(!plan){setError(true);return}
    open(reviewPlan(plan,raw,agent))
  }
  return <Layer title="برنامه‌ریزی با دستیار" close={close} still={still} className="calendar-sheet cal-agent">
    <div className="cal-helper">
      <span className="write-symbol" aria-hidden><Sparkles size={21}/></span>
      <div>
        {pals.length>1?<select aria-label="انتخاب دستیار" value={agent} onChange={e=>setAgent(Number(e.target.value))}>
          {pals.map((pal,i)=><option key={i} value={i}>{pal.name}</option>)}
        </select>:<strong dir="auto">{pal.name}</strong>}
        <span role="status">{speaking?status[voice.activity]:'چه کاری رو برات برنامه‌ریزی کنم؟'}</span>
      </div>
    </div>
    <form className="cal-prompt" onSubmit={event=>{event.preventDefault();review(text)}}>
      <textarea rows={2} placeholder="مثلاً فردا ساعت ۹ تماس با سارا" maxLength={300}
        aria-label="درخواست از دستیار" value={entry} dir={textDirection(entry)} readOnly={speaking}
        onKeyDown={event=>{
          if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){
            event.preventDefault()
            if(text.trim())review(text)
          }
        }}
        onChange={e=>{if(voice.error)voice.cancel();setText(e.target.value);setError(false)}}/>
      <div><CalendarDays size={17}/>{labelDay(selected,system)}
        <button type="button" className="cal-dictate" data-active={speaking}
          aria-label={active?'پایان صحبت':speaking?'لغو ضبط':'گفتن برنامه با صدا'}
          onClick={dictate} disabled={remaining<2&&!speaking}>
          {speaking?<Square size={16} fill="currentColor"/>:<Mic size={21}/>}
        </button>
        {speaking?<button key="cancel" type="button" aria-label="لغو ورودی صوتی" onClick={voice.cancel}><X size={21}/></button>:
          <button key="submit" type="submit" className="cal-primary" disabled={!text.trim()} aria-label="ساخت پیش‌نویس">
            <ArrowUp size={21}/></button>}
      </div>
    </form>
    {voice.permission&&<PermissionDialog request={voice.permission}/>}
    {voice.error&&<p role="alert" className="issue"><WarningIcon/>{voice.error}</p>}
    {error&&<p role="alert" className="issue"><WarningIcon/>نام کار و زمانش را بنویس یا یکی از نمونه‌ها را انتخاب کن.</p>}
    <div className="cal-examples">
      {examples.map(text=><button type="button" key={text} disabled={speaking} onClick={()=>review(text)}>
        <Sparkles size={17}/>{text}<ChevronLeft size={16}/>
      </button>)}
    </div>
  </Layer>
}

export function CalendarSheets(props:Props){
  const {sheet,still,work,close}=props
  const {system,setSystem,selected,selectDay}=work.planner
  const primary=props.pals[work.mainAgent]??props.mascot
  switch(sheet.type){
    case 'create':return <Layer title="افزودن به تقویم" className="calendar-sheet cal-chooser" close={close} still={still}>
      <p>{labelDay(selected,system)}</p>
      <div className="menu-options">
        <button type="button" className="cal-assist" onClick={()=>props.open({type:'agent'})}>
          <span className="write-symbol" aria-hidden><Sparkles size={21}/></span>
          <span>با دستیار<small>برنامه‌ات را به <bdi>{primary.name}</bdi> بگو</small></span>
          <ChevronLeft size={18}/>
        </button>
        <button type="button" className="cal-manual" onClick={()=>props.open(newTask(selected))}>
          <span className="write-symbol"><PenLine size={21}/></span>
          <span>ساخت دستی<small>عنوان، تاریخ و ساعت را وارد کن</small></span>
          <ChevronLeft size={18}/>
        </button>
      </div>
    </Layer>
    case 'form':return <Editor {...props} request={sheet}/>
    case 'details':return <Details {...props} item={sheet.item}/>
    case 'search':return <SearchPrograms {...props}/>
    case 'filters':return <FiltersPanel {...props}/>
    case 'agent':return <AskPlanner {...props}/>
    case 'jump':return <Layer title="رفتن به ماه و سال" close={close} still={still} className="calendar-sheet">
      <SlidingTabs className="cal-chips" label="نوع تقویم">
        <button type="button" aria-pressed={system==='persian'} onClick={()=>setSystem('persian')}>شمسی</button>
        <button type="button" aria-pressed={system==='gregory'} onClick={()=>setSystem('gregory')}>میلادی</button>
      </SlidingTabs>
      <MonthJump key={system} selected={selected} system={system} choose={date=>{selectDay(date);close()}}/>
    </Layer>
  }
}
