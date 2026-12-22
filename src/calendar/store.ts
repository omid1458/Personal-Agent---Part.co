import {colors, kinds, occursOn, omitOccurrence, priorities, repeats, taskForList, validate, type Task} from './schedule.ts'

export type Original = {id:number,date?:number}

export function canReplace(items:Task[],original:Original){
  return items.some(row=>row.id===original.id&&(original.date===undefined||occursOn(row,original.date)))
}

// Keep completion and cancellation dates that belong to the edited series.
// For one detached instance the original date determines its checkmark.
export function reschedule(item:Task,previous:Task,detached?:number):Task{
  const updated={...item,skipped:undefined,doneOn:undefined,done:false}
  const isTask=item.kind!=='event'
  if(item.repeat==='once'){
    const done=detached===undefined?previous.done:previous.doneOn?.includes(detached)
    return {...updated,done:isTask&&!!done,
      storyId:detached===undefined?item.storyId:undefined,
      origin:detached===undefined?item.origin:undefined}
  }
  const valid=(date:number)=>occursOn(updated,date)
  return {...updated,skipped:previous.skipped?.filter(valid),
    doneOn:isTask?previous.doneOn?.filter(valid):undefined}
}

// A single edit is one state transition: hide the old occurrence and add
// a standalone item. A stale editor must not recreate a removed series.
export function replaceTask(items:Task[],item:Task,original?:Original):Task[]{
  if(!original){
    if(item.origin&&items.some(row=>row.origin===item.origin))return items
    return [item,...items]
  }
  const old=items.find(row=>row.id===original.id)
  if(!old)return items
  if(original.date===undefined)return items.map(row=>row===old?item:row)
  if(!occursOn(old,original.date))return items
  return [item,...removeTask(items,old.id,original.date)]
}

export function removeTask(items:Task[],id:number,date?:number){
  if(date===undefined)return items.filter(row=>row.id!==id)
  return items.flatMap(row=>{
    if(row.id!==id||!occursOn(row,date))return [row]
    if(row.repeat==='once')return []
    const remaining=omitOccurrence(row,date)
    return taskForList(remaining,date)?[remaining]:[]
  })
}

// Apply only local changes since our last successful commit. A retry must
// not overwrite unrelated records from another tab with an old snapshot.
export function mergeSchedule(before:Task[],local:Task[],remote:Task[]){
  const baseline=new Map(before.map(row=>[row.id,row]))
  const current=new Map(local.map(row=>[row.id,row]))
  const updates=local.filter(row=>row.sample||baseline.get(row.id)!==row)
  const changed=new Set(updates.map(row=>row.id))
  const rest=remote.filter(row=>!changed.has(row.id)&&(!baseline.has(row.id)||current.has(row.id)))
  return [...updates,...rest.map(row=>{
    const active=current.get(row.id)
    if(!active)return row
    return {...row,origin:active.origin,agent:row.author===active.author?active.agent:-1}
  })]
}

function isDay(value:unknown){
  return typeof value==='number'&&Number.isInteger(value)&&Math.abs(value)<1_000_000
}

function isTask(row:Task){
  if(!row||!Number.isSafeInteger(row.id)||typeof row.title!=='string'||!isDay(row.date))return false
  if(!Object.hasOwn(repeats,row.repeat)||typeof row.done!=='boolean')return false
  if(row.until!==undefined&&!isDay(row.until))return false
  if(row.cycle!==undefined&&row.cycle!=='persian'&&row.cycle!=='gregory')return false
  if(row.kind!==undefined&&!Object.hasOwn(kinds,row.kind))return false
  if(row.priority!==undefined&&!Object.hasOwn(priorities,row.priority))return false
  if(row.color!==undefined&&!Object.hasOwn(colors,row.color))return false
  if(row.reminder!==undefined&&(!Number.isInteger(row.reminder)||row.reminder<0||row.reminder>1440))return false
  if([row.notes,row.location,row.project,row.author].some(value=>value!==undefined&&typeof value!=='string'))return false
  if([row.skipped,row.doneOn].some(days=>days!==undefined&&(!Array.isArray(days)||!days.every(isDay))))return false
  return !validate(row)
}

// Agent indexes and reply links belong to the current session. A later
// assistant with the same index must not inherit another assistant's work.
export function encodeSchedule(items:Task[]){
  return JSON.stringify(items.filter(row=>!row.sample).map(row=>({...row,agent:-1,origin:undefined})))
}

export function decodeSchedule(raw:string|null):Task[]{
  if(!raw)return []
  try{
    const rows=JSON.parse(raw)
    if(!Array.isArray(rows))return []
    const ids=new Set<number>()
    const result:Task[]=[]
    for(const row of rows){
      if(!isTask(row)||ids.has(row.id))continue
      ids.add(row.id)
      result.push({...row,agent:-1,origin:undefined,sample:false})
    }
    return result
  }catch{return []}
}
