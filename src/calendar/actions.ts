import type {Task,TaskDraft} from './schedule'
import type {Original} from './store'
import type {ParsedPlan} from './parse'
import {wantsReminder} from './chat'

export type EditorRequest = {
  type:'form'
  draft:TaskDraft
  original?:Original
  problem?:string
}
export type CalendarSheet =
  | EditorRequest
  | {type:'details',item:Task}
  | {type:'create'|'filters'|'search'|'jump'|'agent'}

export type OpenSheet = (sheet:CalendarSheet, trigger?:HTMLElement)=>void

export function reviewPlan(parsed:ParsedPlan,raw:string,agent:number,origin?:string):EditorRequest{
  const {problem,...plan}=parsed
  const {start,kind}=plan
  if(start!==undefined&&plan.end===undefined&&start<1439){
    plan.end=Math.min(1439,start+(kind==='event'?60:30))
  }
  return {type:'form',problem,draft:{...plan,agent,origin,reminder:plan.reminder??(wantsReminder(raw)?0:undefined)}}
}

export function newTask(date:number,agent=-1,start?:number):EditorRequest{
  return {type:'form',draft:{
    date,agent,repeat:'once',title:'',kind:'task',start,end:start===undefined||start===1439?undefined:Math.min(start+30,1439)
  }}
}
