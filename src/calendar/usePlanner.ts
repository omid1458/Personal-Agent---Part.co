import {useEffect, useMemo, useRef, useState} from 'react'
import {clockMinutes, today, type CalendarSystem} from './dates'
import {buildTask, complete, emptyFilters, taskForList, type Task, type TaskDraft} from './schedule'
import {canReplace,decodeSchedule,encodeSchedule,mergeSchedule,removeTask,replaceTask,reschedule,type Original} from './store'
import {notificationStartDay,pendingAlerts,readDismissed,recentReminders,reminderKey,saveDismissed} from './reminders'

export type Period='week'|'month'

function currentMinute(){
  const stamp=Date.now()
  return today(stamp)*1440+clockMinutes(stamp)
}

function initialItems(key:string){
  try{return decodeSchedule(window.localStorage.getItem(key))}
  catch{return undefined}
}

function allocateId(){
  // The two mobile previews and other tabs may create a row at the same time.
  return Math.floor(Math.random()*Number.MAX_SAFE_INTEGER)
}

function useCalendarItems(key:string){
  const [initial]=useState(()=>initialItems(key))
  const [items,setItems]=useState<Task[]>(()=>initial??[])
  const prior=useRef(items)
  const [temporary,setTemporary]=useState(initial===undefined)

  useEffect(()=>{
    const before=prior.current
    if(before===items)return
    if(encodeSchedule(before)===encodeSchedule(items)){
      prior.current=items
      return
    }
    try{
      const stored=decodeSchedule(localStorage.getItem(key))
      const next=mergeSchedule(before,items,stored)
      localStorage.setItem(key,encodeSchedule(next))
      prior.current=next
      setItems(next)
      setTemporary(false)
    }catch{setTemporary(true)}
  },[items,key])

  useEffect(()=>{
    function refresh(event:StorageEvent){
      if((event.key!==key&&event.key!==null)||temporary)return
      const fresh=initialItems(key)
      if(!fresh){setTemporary(true);return}
      const current=prior.current
      prior.current=mergeSchedule(current,current,fresh)
      setItems(prior.current)
    }
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[key,temporary])
  return {items,setItems,temporary}
}

export function usePlanner(variant:number,nickname:string){
  const key='ava.calendar.1.'+variant+'.'+nickname
  const {items,setItems,temporary}=useCalendarItems(key)
  const [now,setNow]=useState(currentMinute)
  const day=Math.floor(now/1440)
  const [selected,selectDay]=useState(day)
  const [target,reveal]=useState<{date:number,id?:number}>()
  const [period,setPeriod]=useState<Period>('week')
  const [system,setSystem]=useState<CalendarSystem>('persian')
  const [grid,setGrid]=useState(false)
  const [filters,setFilters]=useState(emptyFilters)
  const [reminders,setReminders]=useState<Task[]>([])
  const [dismissed,setDismissed]=useState(()=>readDismissed(key+'.alerts'))
  const [readTemporary,setReadTemporary]=useState(false)
  const recent=useMemo(()=>recentReminders(items,now),[items,now])
  const lastTick=useRef(now-1)
  const lastDay=useRef(day)
  useEffect(()=>{
    const previous=lastDay.current
    lastDay.current=day
    selectDay(date=>date===previous?day:date)
  },[day])
  useEffect(()=>{
    const update=()=>setNow(currentMinute())
    const handle=window.setInterval(update,10000)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      window.clearInterval(handle)
      document.removeEventListener('visibilitychange',update)
    }
  },[])
  useEffect(()=>{
    const previous=lastTick.current
    lastTick.current=now
    setReminders(old=>pendingAlerts(old,items,previous,now,dismissed))
  },[items,now,dismissed])
  useEffect(()=>{
    if(dismissed.size)setReadTemporary(!saveDismissed(key+'.alerts',dismissed))
  },[key,dismissed])

  function acknowledge(rows:Task[]){
    if(!rows.length)return
    const keys=new Set(rows.map(reminderKey))
    setDismissed(previous=>{
      // The last field of a key is the alert minute. Keep only the current
      // history window, including read occurrences temporarily marked done.
      const oldest=notificationStartDay(day)*1440
      const next=new Set([...previous].filter(k=>Number(k.split('/').at(-1))>=oldest))
      for(const id of keys)next.add(id)
      return next
    })
    setReminders(list=>list.filter(row=>!keys.has(reminderKey(row))))
  }

  const tasks=useMemo(()=>items.filter(item=>item.kind!=='event')
    .map(item=>taskForList(item,day)).filter((item):item is Task=>!!item),[items,day])

  function showDay(date:number,id?:number){
    setFilters(emptyFilters)
    setGrid(false)
    selectDay(date)
    reveal({date,id})
  }

  function save(draft:TaskDraft):Task
  function save(draft:TaskDraft,original:Original|undefined):Task|undefined
  function save(draft:TaskDraft,original?:Original){
    if(original&&!canReplace(items,original))return
    if(!original&&draft.origin){
      const match=items.find(row=>row.origin===draft.origin)
      if(match)return match
    }
    const previous=items.find(row=>row.id===original?.id)
    const id=previous&&original?.date===undefined?previous.id:allocateId()
    const created=buildTask({...draft,sample:false},id,day)
    const item=previous?reschedule(created,previous,original?.date):created
    setItems(rows=>replaceTask(rows,item,original))
    return item
  }
  function toggle(id:number,date:number){
    setItems(rows=>rows.map(row=>row.id===id?complete(row,date):row))
    setReminders(rows=>rows.filter(row=>row.id!==id||row.date!==date))
  }
  function remove(id:number,date?:number){
    setItems(rows=>removeTask(rows,id,date))
    setReminders(rows=>rows.filter(row=>row.id!==id||(date!==undefined&&row.date!==date)))
  }

  function previewSample(){
    if(items.some(row=>row.sample)){
      setItems(rows=>rows.filter(row=>!row.sample))
      return
    }
    const newItems:Omit<TaskDraft,'agent'|'repeat'>[]=[
      {title:'مرور گزارش فروش',start:540,end:570,priority:'high',color:'peach',project:'گزارش‌ها'},
      {title:'جلسه با تیم محصول',kind:'event',start:630,end:690,location:'اتاق سرو',color:'iris',reminder:15},
      {title:'تأیید طرح صفحهٔ فرود',start:780,end:825,project:'طراحی',color:'mint'},
      {title:'گفت‌وگو با مدیران شعب',kind:'event',start:930,end:990,location:'دفتر مرکزی',color:'lake'},
      {title:'پیگیری قرارداد',date:selected+1,start:600,end:660,color:'peach'},
      {title:'بازبینی بودجه',date:selected+1,start:840,end:930,color:'iris'},
      {title:'تحویل نسخهٔ موبایل',date:selected+2,color:'mint'},
      {title:'جلسهٔ طراحی',kind:'event',date:selected-1,start:690,end:765,color:'mint'},
      {title:'بررسی عملکرد ماه',date:selected+5,start:585,end:645,color:'rose'},
      {title:'ارائهٔ نقشهٔ راه',kind:'event',date:selected+8,start:740,end:800,color:'lake'}
    ]
    const examples=newItems.map(fields=>buildTask({...fields,agent:-1,repeat:'once',sample:true},allocateId(),selected))
    setItems(rows=>[...examples,...rows])
    setFilters(emptyFilters)
    setGrid(false)
  }

  function renameAuthor(agent:number,name:string){
    const update=(row:Task)=>row.agent===agent?{...row,author:name}:row
    setItems(rows=>rows.map(update))
    setReminders(rows=>rows.map(update))
  }

  function detachAgent(index:number,name:string){
    // Retain all scheduled occurrences and the original author's display name.
    function adjust(item:Task){
      if(item.agent===index)return {...item,agent:-1,author:item.author||name}
      if(item.agent>index)return {...item,agent:item.agent-1}
      return item
    }
    setItems(rows=>rows.map(adjust))
    setReminders(rows=>rows.map(adjust))
    setFilters(current=>{
      if(current.agent===undefined||current.agent<index)return current
      return {...current,agent:current.agent===index?undefined:current.agent-1}
    })
  }

  function saveRoutines(agent:number,name:string,routines:Task[]){
    const additions=routines.filter(row=>row.id<0).map(row=>({...row,author:name,id:allocateId()}))
    const kept=new Set(routines.map(row=>row.id))
    setItems(rows=>[...additions,...rows
      .filter(row=>row.agent!==agent||row.kind==='event'||row.repeat==='once'||kept.has(row.id))])
  }
  return {items,tasks,save,saveRoutines,renameAuthor,detachAgent,toggle,remove,previewSample,temporary,day,now,selected,selectDay,showDay,
    period,setPeriod,system,setSystem,grid,setGrid,filters,setFilters,target,reveal,
    reminders,recent,dismissed,acknowledge,readTemporary}
}
