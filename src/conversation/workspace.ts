import {useEffect,useRef,useState} from 'react'
import {usePlanner} from '../calendar/usePlanner'
import type {Task,TaskDraft} from '../calendar/schedule'
export {repeats,type Task} from '../calendar/schedule'
import {prompts} from './assistant'
import type {Pal} from '../companions'

export const sections=['home','calendar','inbox','apps','feed','tasks','ideas','library'] as const
export type Section=typeof sections[number]
export const titles:Record<Section,string>={
  home:'خانه',apps:'ابزارها',inbox:'گفت‌وگوها',feed:'خوراک روز',calendar:'تقویم',ideas:'ایده‌ها',tasks:'کارها',library:'کتابخانه'
}

export type AgentOptions={
  brief:boolean
  followUp:boolean
  notify:boolean
}
export const defaults:AgentOptions={brief:false,followUp:true,notify:true}
export const time=new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})

export const ideas=[
  {icon:'calendar',title:'برنامهٔ سفر به مشهد',detail:'زمان و محل جلسه‌های دو ماه آینده را یک‌جا ببین.',prompt:prompts.meetings},
  {icon:'target',title:'طرح صفحهٔ فرود به کجا رسید؟',detail:'مراحل انجام‌شده و تصمیم باقی‌مانده را از کارتامون بگیر.',prompt:prompts.progress},
  {icon:'chart',title:'خلاصهٔ امروز تیم محصول',detail:'گزارش کوتاهی از کارهای مدیریت و طراحی محصول بخوان.',prompt:prompts.report},
  {icon:'notebook',title:'ثبت یک یادداشت',detail:'فکرت را بنویس تا در کتابخانه‌ات نگه دارم.',prompt:'یادداشت کن '},
  {icon:'bell',title:'یادآوری جلسه',detail:'یک پیش‌نویس برای مرور گزارش فروش پیش از جلسه بساز.',prompt:'یادم بنداز فردا ساعت ۹ گزارش فروش را مرور کنم.'}
] as const

export function useWorkspace(variant:number,nickname:string){
  const [section,change]=useState<Section>('inbox')
  const scrollPositions=useRef<Partial<Record<Section,number>>>({})
  const [taskTarget,locate]=useState<number>()
  const [added,showAdded]=useState<Task>()
  const [direction,slide]=useState(1)
  const [preferences,setPreferences]=useState<Record<number,AgentOptions>>({})
  const [collection,showCollection]=useState<'saved'|'notes'>('saved')
  const [topic,filter]=useState('همه')
  const planner=usePlanner(variant,nickname)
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

  function visit(next:Section,taskId?:number){
    locate(taskId)
    showAdded(undefined)
    slide(sections.indexOf(next)>sections.indexOf(section)?-1:1)
    change(next)
  }
  function options(agent:number){
    return preferences[agent]??defaults
  }
  function add(input:TaskDraft){
    const item=planner.save({...input,author:agents[input.agent]?.profile.name})
    showAdded(item)
  }
  function saveSettings(agent:number,next:AgentOptions,routines:Task[],name:string){
    setPreferences(old=>({...old,[agent]:next}))
    planner.saveRoutines(agent,name,routines)
  }
  return {section,direction,visit,scrollPositions,collection,showCollection,topic,filter,added,showAdded,taskTarget,
    agents,addAgent,editAgent,options,saveSettings,planner,tasks:planner.tasks,add,locate}
}
export type Workspace=ReturnType<typeof useWorkspace>
