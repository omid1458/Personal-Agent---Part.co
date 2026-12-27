import {CalendarDays,CalendarPlus,Check} from 'lucide-react'
import type {Message} from '../conversation/useConversation'
import type {Workspace} from '../conversation/workspace'
import {reviewPlan,type OpenSheet} from './actions'
import {taskForList} from './schedule'
import type {Period} from './usePlanner'

export type PlanLinks={
  work:Workspace
  agent:number
  threadId:number
  tour?:()=>void
  open:OpenSheet
  visit:(date:number,period?:Period,id?:number)=>void
}

export function PlanButton({links,turn,index}:{links:PlanLinks,turn:Message,index:number}){
  const {work,open,visit,agent,threadId}=links
  const {answer,question}=turn
  const {plan,calendarDay}=answer
  if(!plan&&calendarDay===undefined)return null
  const origin=threadId+'-'+index
  const record=plan&&work.planner.items.find(item=>item.origin===origin)
  const saved=record&&taskForList(record,plan.date)
  const date=saved?.date??calendarDay
  const Icon=saved?Check:plan?CalendarPlus:CalendarDays
  return <div className="plan-actions" data-tour={!!links.tour}>
    {links.tour&&date!==undefined&&<p role="status">برای دیدن برنامه‌ات روی دکمهٔ تقویم بزن.</p>}
    <button type="button" className="cal-chat-link" data-saved={!!saved} onClick={event=>{
    if(date!==undefined)visit(date,answer.period,saved?.id)
    else if(plan)open(reviewPlan(plan,question,agent,origin),event.currentTarget)
  }}>
    <Icon size={18}/>{saved?'ثبت شد · دیدن در تقویم':plan?'بررسی و ثبت در تقویم':'دیدن در تقویم'}
    </button>
    {links.tour&&<button className="skip-sample" type="button" onClick={links.tour}>رد کردن تور</button>}
  </div>
}
