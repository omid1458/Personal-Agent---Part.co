import {useLayoutEffect,useMemo,useRef} from 'react'
import {motion} from 'motion/react'
import {
  Bell,CalendarCheck2,CalendarDays,Check,ChevronDown,Flag,
  List,MapPin,Plus,Repeat2,Search,SlidersHorizontal,Sparkles,Table2,X
} from 'lucide-react'
import {Poster} from '../art/Poster'
import type {Pal} from '../companions'
import type {SectionProps} from '../conversation/Sections'
import type {Workspace} from '../conversation/workspace'
import {persian} from '../model'
import {newTask,type OpenSheet} from './actions'
import {DateGrid,dateRange,PeriodArrows} from './DateGrid'
import {clockText,labelDay,labelMonth,shiftMonth} from './dates'
import {emptyFilters,filterItems,onDay,type Task} from './schedule'
import {WeekBoard} from './WeekBoard'

type Links={work:Workspace,open:OpenSheet}
type Props=SectionProps & {open:OpenSheet}

export function CalendarActions({work,open}:Links){
  return <div className="cal-actions">
    {work.planner.items.some(item=>item.sample)&&<button type="button" className="cal-sample" aria-label="بستن برنامهٔ نمونه"
      onClick={work.planner.previewSample}>نمونه<X size={13}/></button>}
    <button className="round" type="button" aria-label="جست‌وجو در تقویم"
      onClick={e=>open({type:'search'},e.currentTarget)}><Search size={20}/></button>
    <button className="round" type="button" aria-label="فیلتر برنامه‌ها"
      data-active={Object.values(work.planner.filters).some(value=>value!==undefined&&value!==''&&value!==false)}
      onClick={e=>open({type:'filters'},e.currentTarget)}><SlidersHorizontal size={19}/></button>
  </div>
}

export function CalendarDock({work,open,pal}:{pal:Pal}&Links){
  return <div className="cal-dock">
    <button type="button" className="cal-assist" onClick={event=>open({type:'agent'},event.currentTarget)}
      aria-label={'برنامه‌ریزی با کمک '+pal.name}>
      <span className="list-portrait"><Poster look={pal} expression="ready"/></span>
      <span>از <bdi>{pal.name}</bdi> بخواه</span><Sparkles size={17} aria-hidden/>
    </button>
    <button type="button" className="cal-create" aria-label="افزودن کار یا رویداد"
      onClick={event=>open(newTask(work.planner.selected),event.currentTarget)}><Plus size={25}/></button>
  </div>
}

function AgendaItem({item,open,work}:Links&{item:Task}){
  const task=item.kind!=='event'
  const {start,end}=item
  const active=!item.done&&start!==undefined&&work.planner.day===item.date
    &&start<=work.planner.now%1440&&work.planner.now%1440<(end??start+30)
  return <div className="cal-line" data-id={item.id} data-done={item.done} data-current={active}
    data-tone={item.color??(task?'mint':'iris')}>
    <div className="cal-time">
      <time>{start===undefined?'تمام روز':clockText(start)}</time>
      {end!==undefined&&<time>{clockText(end)}</time>}
    </div>
    <div className="cal-card">
      <button type="button" className="cal-summary" onClick={e=>open({type:'details',item},e.currentTarget)}>
        <strong dir="auto">{item.title}</strong>
        <span className="cal-meta">
          {!task&&<CalendarDays size={14} aria-label="رویداد"/>}
          {item.location&&<MapPin size={14} aria-label="مکان"/>}
          <bdi>{item.location||item.project||(task?'کار':item.endDate!==undefined?'چندروزه':'رویداد')}</bdi>
          {item.repeat!=='once'&&<Repeat2 size={14} aria-label="تکرارشونده"/>}
          {item.reminder!==undefined&&<Bell size={14} aria-label="یادآور"/>}
          {item.priority==='high'&&<Flag size={14} fill="currentColor" aria-label="اولویت زیاد"/>}
        </span>
      </button>
      {task&&<button type="button" role="checkbox" className="cal-check" aria-checked={item.done}
        aria-label={'انجام '+item.title} onClick={()=>work.planner.toggle(item.id,item.date)}>
        <span>{item.done&&<Check size={14} strokeWidth={3}/>}</span>
      </button>}
    </div>
  </div>
}

function Agenda({entries,work,open,still,pals,chat}:Props&{entries:Map<number,Task[]>}){
  const {selected,day,period,system,items,previewSample}=work.planner
  const pal=pals[chat.thread.agent]
  const selectedItems=entries.get(selected)??[]
  const next=period==='week'?[...entries].filter(([date,rows])=>date!==selected&&rows.length):[]
  return <motion.div key={selected} className="cal-agenda"
    initial={still?false:{y:7,opacity:.2}} animate={{y:0,opacity:1}} transition={{duration:.2}}>
    {selectedItems.map(item=><AgendaItem key={item.id} item={item} open={open} work={work}/>)}
    {!selectedItems.length&&<div className="cal-empty" data-compact={!!next.length||period==='month'}>
      {pal&&!items.length&&period==='week'?<motion.div className="cal-empty-pal" aria-hidden
        animate={still?{y:0,rotate:0}:{y:[0,-6,0],rotate:[0,3,0]}}
        transition={still?{duration:0}:{duration:3.2,repeat:Infinity,ease:'easeInOut'}}>
        <Poster look={pal} expression="ready"/><span><CalendarCheck2 size={20} strokeWidth={1.8}/></span>
      </motion.div>:<CalendarCheck2 size={30} strokeWidth={1.6} aria-hidden/>}
      <strong>{items.length?'برای این روز برنامه‌ای دیده نمی‌شود':selected===day?'برای امروز برنامه‌ای نداری':'این روز خالی است'}</strong>
      {!items.length&&<button type="button" onClick={previewSample}>دیدن برنامهٔ نمونه</button>}
    </div>}
    {!!next.length&&<section className="cal-rest">
      <h3>روزهای دیگر هفته</h3>
      {next.map(([date,rows])=><button type="button" key={date} onClick={()=>{
        work.planner.selectDay(date)
        work.planner.reveal({date,id:rows[0].id})
      }}>
        <span>{labelDay(date,system)}</span>
        <span className="cal-upcoming"><bdi>{rows[0].title}</bdi>
          {rows.length>1&&<bdi dir="ltr">+{persian(rows.length-1)}</bdi>}
        </span>
      </button>)}
    </section>}
  </motion.div>
}

export function Calendar(props:Props){
  const {work,open,still}=props
  const planner=work.planner
  const {period,setPeriod,day,system,selected,selectDay,grid,setGrid,items,filters}=planner
  const week=period==='week'
  const hourly=week&&grid
  const page=useRef<HTMLElement>(null)
  const hasFilters=Object.values(filters).some(Boolean)||filters.agent===0
  const entries=useMemo(()=>{
    const matching=filterItems(items,filters)
    return new Map(dateRange(selected,period,system).map(date=>[date,onDay(matching,date,filters.hideDone)]))
  },[items,filters,selected,period,system])
  useLayoutEffect(()=>{
    const target=planner.target
    if(!target||target.date!==selected||hourly)return
    const root=page.current!
    const selector=target.id!==undefined?'.cal-line[data-id="'+target.id+'"]':'.cal-agenda>*'
    const row=root.querySelector<HTMLElement>(selector)??root.querySelector<HTMLElement>('.cal-agenda-heading')
    if(target.id!==undefined)row?.querySelector('button')?.focus({preventScroll:true})
    row?.scrollIntoView({block:'nearest',behavior:still?'instant':'smooth'})
    planner.reveal(undefined)
  },[selected,planner.target,hourly])
  function move(delta:number){
    selectDay(week?selected+delta*7:shiftMonth(selected,delta,system))
  }
  const title=labelDay(selected,system)
  return <section className="cal-page" ref={page} data-hourly={hourly} aria-label="تقویم شخصی">
    <div className="cal-bar">
      <button type="button" className="cal-title" onClick={event=>open({type:'jump'},event.currentTarget)}
        aria-label={'رفتن به ماه و سال، '+labelMonth(selected,system)}>
        {labelMonth(selected,system)}<ChevronDown size={16}/>
      </button>
      <button type="button" className="cal-today" onClick={()=>selectDay(day)}>امروز</button>
      <div className="cal-switch" role="group" aria-label="نمای تقویم">
        <motion.span aria-hidden initial={false} animate={{x:week?'0%':'-100%'}}
          transition={still?{duration:0}:{type:'spring',stiffness:440,damping:35}}/>
        <button type="button" aria-pressed={week} onClick={()=>setPeriod('week')}>هفته</button>
        <button type="button" aria-pressed={!week} onClick={()=>setPeriod('month')}>ماه</button>
      </div>
    </div>
    {(hasFilters||planner.temporary)&&<div className="cal-notices">
      {hasFilters&&<button type="button" onClick={()=>planner.setFilters(emptyFilters)}>حذف فیلترها <X size={15}/></button>}
      {planner.temporary&&<span role="alert">ذخیره در مرورگر در دسترس نیست. تغییرات موقت‌اند.</span>}
    </div>}
    <div className="cal-range" data-table={hourly}>
      <DateGrid selected={selected} today={day} period={period} system={system} entries={entries}
        choose={date=>{
          selectDay(date)
          if(!hourly)planner.reveal({date})
        }} browse={selectDay} still={still} grid={hourly}/>
      <div className="cal-agenda-heading">
        <h2 aria-live="polite">{!hourly&&selected===day?'امروز، ':''}{hourly?'ساعت‌های هفته':title}</h2>
        {week&&<button className="cal-board-toggle" type="button" aria-pressed={hourly}
          aria-label={hourly?'فهرست برنامه‌ها':'جدول ساعتی هفته'} onClick={()=>setGrid(!grid)}>
          {hourly?<List size={19}/>:<Table2 size={19}/>}
        </button>}
        <PeriodArrows unit={week?'هفته':'ماه'} move={move}/>
      </div>
      {hourly&&<WeekBoard entries={entries} planner={planner} open={open}/>}
    </div>
    {!hourly&&<Agenda {...props} entries={entries}/>}
  </section>
}
