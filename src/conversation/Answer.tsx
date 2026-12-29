import {useState,type ReactNode} from 'react'
import {CalendarDays,ChartNoAxesColumn,ChevronLeft,ClipboardCheck,Clock3,NotebookPen, Sparkles} from 'lucide-react'
import type {Reply} from './assistant'
import type {AgentOptions} from './workspace'

const icons={
  calendar:CalendarDays,
  appointment:CalendarDays,meetings:CalendarDays,details:CalendarDays,progress:ClipboardCheck,report:ChartNoAxesColumn,
  note:NotebookPen,notes:NotebookPen,reminder:Clock3,prep:ClipboardCheck,help:Sparkles,hello:Sparkles
}
type AnswerProps={reply:Reply,ask:(question:string)=>void,next?:boolean,behavior:AgentOptions,busy?:boolean,children?:ReactNode}

export function Answer({reply,ask,next=true,behavior,busy,children}:AnswerProps){
  const [expanded,show]=useState(false)
  const Icon=icons[reply.kind]
  const summarized=behavior.brief&&!!reply.rows?.length
  const detailed=!summarized||expanded
  return <div className="answer" data-answer={reply.kind}>
    <p className="answer-text" dir="auto">{reply.text}</p>
    {summarized&&<button type="button" className="show-detail" aria-expanded={expanded} onClick={()=>show(!expanded)}>
      {expanded?'بستن جزئیات':'نمایش جزئیات'}<ChevronLeft size={16}/>
    </button>}
    {detailed&&reply.rows?.length?<div className="answer-card">
      {reply.rows.map(({title,detail,ask:question},index)=>{
        const content=<>
          <span className="row-symbol" aria-hidden="true"><Icon size={18}/></span>
          <span className="row-value"><strong dir="auto">{title}</strong><small>{detail}</small></span>
          {question&&<ChevronLeft className="answer-detail" size={16} aria-hidden="true"/>}
        </>
        return question?<button key={index} type="button" className="answer-row" disabled={busy} onClick={()=>ask(question)}>
          {content}
        </button>:<div key={index} className="answer-row">{content}</div>
      })}
    </div>:null}
    {reply.source&&<span className="answer-source">{reply.source}</span>}
    {children}
    {next&&behavior.followUp&&reply.next&&<button type="button" className="continue-question" disabled={busy} onClick={()=>ask(reply.next!)}>
      <span>{reply.next}</span><ChevronLeft size={16} aria-hidden="true"/>
    </button>}
  </div>
}
