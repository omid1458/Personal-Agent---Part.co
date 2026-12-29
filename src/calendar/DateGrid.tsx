import {useLayoutEffect,useRef,useState,type KeyboardEvent,type TouchEvent} from 'react'
import {motion} from 'motion/react'
import {ChevronDown,ChevronLeft, ChevronRight} from '../icons'
import {persian} from '../model'
import {clockText, fromParts, labelDay, labelMonth, monthDays, parts, shiftMonth, weekStart, type CalendarSystem} from './dates'
import type {Task} from './schedule'
import type {Period} from './usePlanner'

export const weekdays=['ش','ی','د','س','چ','پ','ج']
const glide=[.22,.75,.22,1] as const

export function dateRange(selected:number,period:Period,system:CalendarSystem){
  if(period==='month')return monthDays(selected,system)
  const first=weekStart(selected)
  return weekdays.map((_,i)=>first+i)
}

type Props={
  selected:number
  today:number
  period:Period
  system:CalendarSystem
  choose:(day:number)=>void
  browse?:(day:number)=>void
  still:boolean
  entries?:Map<number,Task[]>
  grid?:boolean
}

export function DateGrid({selected,today,period,system,choose,browse=choose,still,entries,grid}:Props){
  const area=useRef<HTMLDivElement>(null)
  const pressed=useRef<{x:number,y:number}|undefined>(undefined)
  const refocus=useRef(false)
  const days=dateRange(selected,period,system)
  const month=parts(selected,system).month
  const previous=useRef(days[0])
  const shift=previous.current<=days[0]?-1:1
  useLayoutEffect(()=>{
    previous.current=days[0]
    if(refocus.current){
      area.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
      refocus.current=false
    }
  },[selected,days[0]])

  function handleKey(event:KeyboardEvent,day:number){
    const distances:Record<string,number>={ArrowLeft:1,ArrowRight:-1,ArrowUp:-7,ArrowDown:7}
    let next:number
    if(event.key in distances)next=day+distances[event.key]
    else if(event.key==='Home')next=weekStart(day)
    else if(event.key==='End')next=weekStart(day)+6
    else if(event.key==='PageUp'||event.key==='PageDown'){
      const delta=event.key==='PageUp'?-1:1
      next=period==='week'?day+7*delta:shiftMonth(day,delta,system)
    }else return
    event.preventDefault()
    if(next===day)return
    refocus.current=true
    browse(next)
  }

  function swipe(event:TouchEvent){
    const start=pressed.current
    pressed.current=undefined
    const finger=event.changedTouches[0]
    if(!start||!finger||event.touches.length)return
    const distance=finger.clientX-start.x
    if(Math.abs(distance)<50||Math.abs(distance)<Math.abs(finger.clientY-start.y)*1.6)return
    const step=distance>0?1:-1
    browse(period==='week'?selected+step*7:shiftMonth(selected,step,system))
  }

  return <div className="cal-dates" ref={area} data-period={period} data-table={!!grid}
    onTouchStart={event=>{
      const touch=event.touches[0]
      pressed.current=event.touches.length===1?{x:touch.clientX,y:touch.clientY}:undefined
    }} onTouchCancel={()=>{pressed.current=undefined}} onTouchEnd={swipe}>
    <div className="cal-weekdays" aria-hidden>{weekdays.map(name=><span key={name}>{name}</span>)}</div>
    <motion.div key={period+':'+days[0]+system} className="cal-days" role="group"
      aria-label={period==='week'?'روزهای هفته':'روزهای ماه'}
      initial={still?false:{x:shift*18,opacity:.35}} animate={{x:0,opacity:1}}
      transition={{duration:.2,ease:glide}}>
      {days.map(date=>{
        const current=parts(date,system)
        const rows=entries?.get(date)??[]
        const selectedDay=selected===date
        return <button type="button" className="cal-day" data-day={date} key={date}
          data-external={period==='month'&&month!==current.month}
          aria-label={labelDay(date,system)+' '+persian(current.year)+(rows.length?'، '+persian(rows.length)+' برنامه':'')}
          aria-pressed={selectedDay} aria-current={date===today?'date':undefined}
          tabIndex={selectedDay?0:-1} onKeyDown={event=>handleKey(event,date)} onClick={()=>choose(date)}>
          <span className="cal-day-number">{persian(current.day)}</span>
          {entries&&<span className="cal-marks" aria-hidden>
            {rows.slice(0,3).map(row=><i key={row.id} data-tone={row.color??(row.kind==='event'?'iris':'mint')} data-done={row.done}/>)}
          </span>}
        </button>
      })}
    </motion.div>
  </div>
}

export function PeriodArrows({unit,move}:{unit:string,move:(by:number)=>void}){
  return <div className="cal-arrows">
    <button type="button" aria-label={unit+' قبل'} onClick={()=>move(-1)}><ChevronRight size={19}/></button>
    <button type="button" aria-label={unit+' بعد'} onClick={()=>move(1)}><ChevronLeft size={19}/></button>
  </div>
}

export function MonthJump({selected,system,choose}:{selected:number,system:CalendarSystem,choose:(date:number)=>void}){
  const current=parts(selected,system)
  const [year,setYear]=useState(current.year)
  return <div className="cal-jump">
    <div className="cal-row">
      <strong aria-live="polite">{persian(year)}</strong>
      <PeriodArrows unit="سال" move={by=>setYear(year+by)}/>
    </div>
    <div className="cal-month-tiles">
      {Array.from({length:12},(_,i)=>{
        const date=fromParts(year,i+1,1,system)!
        return <button type="button" key={i} aria-pressed={year===current.year&&current.month===i+1}
          onClick={()=>choose(shiftMonth(selected,(year-current.year)*12+i+1-current.month,system))}>
          {labelMonth(date,system).split(' ')[0]}
        </button>
      })}
    </div>
  </div>
}

export function DatePicker({selected,today,system,choose,still}:Omit<Props,'period'|'entries'|'grid'>){
  const [showYear,toggleYear]=useState(false)
  const [cursor,page]=useState(selected)
  const picker=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const root=picker.current!
    root.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
    root.scrollIntoView({block:'nearest'})
  },[showYear])
  return <div className="cal-picker" ref={picker} onKeyDown={event=>{
    if(event.key==='Escape'&&showYear){
      event.preventDefault()
      event.stopPropagation()
      toggleYear(false)
    }
  }}>
    <div className="cal-row">
      <button type="button" className="cal-title" onClick={()=>toggleYear(!showYear)} aria-expanded={showYear}>
        {labelMonth(cursor,system)}<ChevronDown size={16}/>
      </button>
      {!showYear&&<PeriodArrows unit="ماه" move={by=>page(shiftMonth(cursor,by,system))}/>}
    </div>
    {showYear?<MonthJump selected={cursor} system={system} choose={date=>{page(date);toggleYear(false)}}/>:
      <DateGrid selected={cursor} today={today} period="month" system={system} still={still} browse={page} choose={choose}/>}
    {!showYear&&<div className="cal-quick-dates">
      <button type="button" onClick={()=>choose(today)}>امروز</button>
      <button type="button" onClick={()=>choose(today+1)}>فردا</button>
      <button type="button" onClick={()=>choose(weekStart(today)+7)}>شنبهٔ بعد</button>
    </div>}
  </div>
}

export function timeLabel(item:Pick<Task,'start'|'end'>){
  if(item.start===undefined)return 'تمام روز'
  return clockText(item.start)+(item.end!==undefined?' تا '+clockText(item.end):'')
}
