import {useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react'
import {persian} from '../model'
import {clockText,labelDay} from './dates'
import {finish,type Task} from './schedule'
import {newTask,type OpenSheet} from './actions'
import {timeLabel} from './DateGrid'
import type {Workspace} from '../conversation/workspace'

type Props={
  planner:Workspace['planner']
  entries:Map<number,Task[]>
  open:OpenSheet
}

const hours=Array.from({length:24},(_,i)=>i)

export function WeekBoard({planner,entries,open}:Props){
  const {selected,selectDay,system,now,day:today}=planner
  const days=[...entries.keys()]
  const [focus,setFocus]=useState(9)
  const grid=useRef<HTMLDivElement>(null)
  const hasAllDay=[...entries.values()].some(list=>list.some(row=>row.start===undefined))
  useLayoutEffect(()=>{
    const view=grid.current!
    if(view.contains(document.activeElement))return
    const planned=entries.get(selected)!.filter(row=>row.start!==undefined)
    const next=planned.find(row=>!row.done&&(selected!==today||finish(row)>now%1440))
    const active=next??planned[0]
    const weekStarts=[...entries.values()].flat().flatMap(row=>row.start===undefined?[]:[row.start])
    const time=active?.start??(weekStarts.length?Math.min(...weekStarts):540)
    const hour=Math.floor(time/60)
    setFocus(hour)
    const unit=view.querySelector<HTMLElement>('.cal-hour')!.offsetHeight
    view.scrollTop=Math.max(0,hour*unit-Math.min(view.clientHeight/6,unit))
  },[selected])

  function agenda(day:number){
    selectDay(day)
    planner.setGrid(false)
    planner.reveal({date:day})
  }
  function move(event:KeyboardEvent,hour:number,index:number){
    const arrows:Record<string,[number,number]>={
      ArrowDown:[hour+1,index],ArrowUp:[hour-1,index],ArrowLeft:[hour,index+1],ArrowRight:[hour,index-1]
    }
    const target=arrows[event.key]
    if(!target)return
    event.preventDefault()
    const [time,col]=target
    if(time<0||time>23||col<0||col>6)return
    grid.current?.querySelector<HTMLButtonElement>('[data-cell="'+time+'-'+col+'"]')?.focus()
  }

  return <div className="cal-timetable" aria-label="برنامهٔ ساعتی هفته" role="group">
    {hasAllDay&&<div className="cal-full-row">
      <small>تمام روز</small>
      {days.map(date=>{
        const list=entries.get(date)!.filter(row=>row.start===undefined)
        return list.length?<button key={date} type="button" onClick={()=>agenda(date)}
          aria-label={labelDay(date,system)+'، تمام روز، '+list.map(row=>row.title).join('، ')}>
          <span data-tone={list[0].color??'mint'}>{persian(list.length)}</span>
        </button>:<span key={date}/>
      })}
    </div>}
    <div className="cal-grid-scroll" ref={grid}>
      <div className="cal-hours">
        {hours.map(hour=><div key={hour} className="cal-hour">
          <time>{persian(String(hour).padStart(2,'0'))}</time>
          {days.map((date,index)=>{
            const rows=entries.get(date)!.filter(item=>
              item.start!==undefined&&item.start<(hour+1)*60&&finish(item)>hour*60)
            const label=rows.length?rows.map(row=>row.title+'، '+timeLabel(row)).join('، '):'افزودن کار'
            return <button type="button" key={date} data-cell={hour+'-'+index}
              data-current={date===selected} aria-label={labelDay(date,system)+'، '+clockText(hour*60)+'، '+label}
              tabIndex={date===selected&&hour===focus?0:-1}
              onFocus={()=>{setFocus(hour);selectDay(date)}} onKeyDown={event=>move(event,hour,index)}
              onClick={event=>{
                selectDay(date)
                if(!rows.length)open(newTask(date,-1,hour*60),event.currentTarget)
                else if(rows.length===1)open({type:'details',item:rows[0]},event.currentTarget)
                else agenda(date)
              }}>
              {rows.length>1?<span className="cal-cluster" data-tone="iris" aria-hidden>{persian(rows.length)} برنامه</span>:
              rows.map(item=>{
                const start=item.start!
                const top=Math.max(start-hour*60,0)
                const bottom=Math.min(60,finish(item)-hour*60)
                const minutes=bottom-top
                return <span key={item.id} aria-hidden data-tone={item.color??(item.kind==='event'?'iris':'mint')}
                  className="cal-block" data-done={item.done} title={item.title}
                  data-continues={finish(item)>(hour+1)*60} data-previous={start<hour*60}
                  style={{top:top/60*100+'%',height:(bottom-top)/60*100+'%'}}>
                  {minutes>=20&&(start>=hour*60||start-hour*60> -20)&&
                    <bdi style={{WebkitLineClamp:minutes>=42?2:1}}>{item.title}</bdi>}
                </span>
              })}
              {date===today&&Math.floor((now%1440)/60)===hour&&
                <i className="cal-now" aria-hidden style={{top:(now%60)/60*100+'%'}}/>}
            </button>
          })}
        </div>)}
      </div>
    </div>
  </div>
}
