import {useEffect,useRef,useState} from 'react'
import {displayName} from '../duo/names'
import {prompts} from './assistant'
import type {Pal} from '../companions'

export const sections=['inbox','feed','ideas','tasks','library'] as const
export type Section=typeof sections[number]
export const titles:Record<Section,string>={
  inbox:'گفت‌وگوها',feed:'خوراک روز',ideas:'ایده‌ها',tasks:'کارها',library:'کتابخانه'
}

export type AgentOptions={
  brief:boolean
  followUp:boolean
  notify:boolean
}
export const defaults:AgentOptions={brief:false,followUp:true,notify:true}
export const repeats={once:'یک‌بار',daily:'هر روز',weekly:'هر هفته'}
export type Task={
  id:number
  title:string
  agent:number
  repeat:keyof typeof repeats
  done:boolean
  storyId?:number
  nextAt?:number
}
export type TaskDraft=Pick<Task,'title'|'repeat'|'agent'|'storyId'>
export const day=new Intl.DateTimeFormat('fa-IR',{day:'numeric',month:'long'})
export const time=new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})

export const ideas=[
  {icon:'calendar',title:'برنامهٔ سفر به مشهد',detail:'زمان و محل جلسه‌های دو ماه آینده را یک‌جا ببین.',prompt:prompts.meetings},
  {icon:'target',title:'طرح صفحهٔ فرود به کجا رسید؟',detail:'مراحل انجام‌شده و تصمیم باقی‌مانده را از کارتامون بگیر.',prompt:prompts.progress},
  {icon:'chart',title:'خلاصهٔ امروز تیم محصول',detail:'گزارش کوتاهی از کارهای مدیریت و طراحی محصول بخوان.',prompt:prompts.report},
  {icon:'notebook',title:'ثبت یک یادداشت',detail:'فکرت را بنویس تا در کتابخانه‌ات نگه دارم.',prompt:'یادداشت کن '},
  {icon:'bell',title:'یادآوری جلسه',detail:'یک پیش‌نویس برای مرور گزارش فروش پیش از جلسه بساز.',prompt:'یادم بنداز فردا ساعت ۹ گزارش فروش را مرور کنم.'}
] as const

export function useWorkspace(){
  const [section,change]=useState<Section>('inbox')
  const scrollPositions=useRef<Partial<Record<Section,number>>>({})
  const [taskTarget,locate]=useState<number>()
  const [added,showAdded]=useState<Task>()
  const [direction,slide]=useState(1)
  const [preferences,setPreferences]=useState<Record<number,AgentOptions>>({})
  const [collection,showCollection]=useState<'saved'|'notes'>('saved')
  const [topic,filter]=useState('همه')
  const [tasks,setTasks]=useState<Task[]>([])
  const serial=useRef(0)
  const [agents,setAgents]=useState<{original:Pal,profile:Pal}[]>([])

  // Indices stay stable for existing threads, tasks and pending replies.
  function addAgent(profile:Pal){
    setAgents(previous=>[...previous,{original:profile,profile}])
    return agents.length
  }
  function editAgent(agent:number,profile:Pal){
    setAgents(previous=>previous.map((item,i)=>i===agent?{...item,profile}:item))
  }

  useEffect(()=>{
    if(!added)return
    const timer=window.setTimeout(()=>showAdded(undefined),4500)
    return ()=>window.clearTimeout(timer)
  },[added])

  // Local recurring items reset at the next daily or weekly boundary.
  useEffect(()=>{
    const due=Math.min(...tasks.map(row=>row.nextAt??Infinity))
    if(!Number.isFinite(due))return
    const timer=window.setTimeout(()=>{
      const now=Date.now()
      setTasks(rows=>rows.map(row=>row.nextAt&&row.nextAt<=now
        ?{...row,done:false,nextAt:undefined}:row))
    },Math.max(0,due-Date.now()))
    return ()=>window.clearTimeout(timer)
  },[tasks])

  function visit(next:Section,taskId?:number){
    locate(taskId)
    showAdded(undefined)
    slide(sections.indexOf(next)>sections.indexOf(section)?-1:1)
    change(next)
  }
  function options(agent:number){
    return preferences[agent]??defaults
  }
  function add(input:TaskDraft,fromChat=false){
    const title=displayName(input.title)
    if(!title)return
    const item={...input,id:++serial.current,title,done:false}
    setTasks(old=>[item,...old])
    if(fromChat)showAdded(item)
    else if(section==='tasks')locate(item.id)
  }
  function saveSettings(agent:number,next:AgentOptions,routines:Task[]){
    setPreferences(old=>({...old,[agent]:next}))
    const additions=routines.filter(row=>row.id<0).map(row=>({...row,id:++serial.current}))
    const kept=new Set(routines.map(row=>row.id))
    setTasks(old=>[...additions,...old.filter(row=>row.agent!==agent||row.repeat==='once'||kept.has(row.id))])
  }
  function toggle(id:number){
    const now=new Date()
    setTasks(old=>old.map(row=>{
      if(row.id!==id)return row
      const done=!row.done
      const days=row.repeat==='weekly'?7:1
      const nextAt=done&&row.repeat!=='once'
        ?new Date(now.getFullYear(),now.getMonth(),now.getDate()+days).getTime():undefined
      return {...row,done,nextAt}
    }))
    locate(undefined)
  }
  function remove(id:number){
    setTasks(old=>old.filter(row=>row.id!==id))
  }
  return {section,direction,visit,scrollPositions,collection,showCollection,topic,filter,added,showAdded,taskTarget,
    agents,addAgent,editAgent,options,saveSettings,tasks,add,toggle,remove}
}
export type Workspace=ReturnType<typeof useWorkspace>
