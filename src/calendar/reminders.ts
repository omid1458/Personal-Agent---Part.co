import {dueReminders,occurrenceFor,occursOn,type Task} from './schedule.ts'

export function alertMinute(row:Task){
  return row.date*1440+(row.start??540)-(row.reminder??0)
}

export function reminderKey(row:Task){
  return [row.id,row.date,alertMinute(row)].join('/')
}

// Include today and the previous six civil dates, regardless of the hour.
export function notificationStartDay(today:number){
  return today-6
}

// Each window covers one Tehran date. A recurring task can contribute one
// occurrence per date, even if its reminder precedes the event by a day.
export function recentReminders(items:Task[],now:number){
  const rows:Task[]=[]
  const today=Math.floor(now/1440)
  const first=notificationStartDay(today)
  for(let day=today;day>=first;day--){
    const start=day*1440
    rows.push(...dueReminders(items,start-1,Math.min(start+1439,now)))
  }
  return rows.sort((a,b)=>alertMinute(b)-alertMinute(a))
}

export function pendingAlerts(queue:Task[],items:Task[],previous:number,now:number,dismissed:Set<string>){
  const next=new Map<string,Task>()
  const oldest=notificationStartDay(Math.floor(now/1440))*1440
  for(const entry of queue){
    const minute=alertMinute(entry)
    if(minute<oldest||minute>now)continue
    const row=items.find(item=>item.id===entry.id)
    if(!row||row.sample||row.reminder===undefined||!occursOn(row,entry.date))continue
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

export function saveDismissed(key:string,seen:Set<string>){
  try{
    sessionStorage.setItem(key,JSON.stringify([...seen]))
    return true
  }catch{
    return false
  }
}
