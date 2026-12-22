import {dueReminders,occurrenceFor,occursOn,type Task} from './schedule.ts'

function alertMinute(row:Task){
  return row.date*1440+(row.start??540)-(row.reminder??0)
}

export function reminderKey(row:Task){
  return [row.id,row.date,alertMinute(row)].join('/')
}

export function pendingAlerts(queue:Task[],items:Task[],previous:number,now:number,dismissed:Set<string>){
  const next=new Map<string,Task>()
  for(const entry of queue){
    const row=items.find(item=>item.id===entry.id)
    if(!row||row.reminder===undefined||!occursOn(row,entry.date))continue
    const current=occurrenceFor(row,entry.date)
    const key=reminderKey(current)
    if(!current.done&&!dismissed.has(key)&&key===reminderKey(entry))next.set(key,current)
  }
  // Also inspect the current minute when the user has just saved a reminder.
  const since=Math.min(now-1,Math.max(now-1440,previous))
  for(const item of dueReminders(items,since,now)){
    const key=reminderKey(item)
    if(!dismissed.has(key))next.set(key,item)
  }
  return [...next.values()]
}

export function readDismissed(key:string):Set<string>{
  try{
    const list=JSON.parse(sessionStorage.getItem(key)??'[]')
    if(Array.isArray(list))return new Set(list.filter(item=>typeof item==='string'))
  }catch{ /* The current session can still use the in-memory set. */ }
  return new Set()
}

export function markDismissed(key:string,seen:Set<string>,item:Task){
  seen.add(reminderKey(item))
  try{sessionStorage.setItem(key,JSON.stringify([...seen].slice(-256)))}
  catch{ /* Storage can be disabled or at capacity. */ }
}
