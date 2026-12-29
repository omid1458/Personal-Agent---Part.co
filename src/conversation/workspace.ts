import {restoreAccount} from './account'
import type {WorkspaceSession} from '../duo/session'
import {useEffect,useRef,useState} from 'react'
import {usePlanner} from '../calendar/usePlanner'
import type {Task,TaskDraft} from '../calendar/schedule'
export {repeats,type Task} from '../calendar/schedule'
import {prompts} from './assistant'
import type {Pal} from '../companions'
import type {VoiceId} from './voices'

export const toolsEnabled=false
export const sections=['home','inbox','calendar','apps','feed','tasks','ideas','library'] as const
export type Section=typeof sections[number]
export const titles:Record<Section,string>={
  home:'خانه',apps:'ابزارها',inbox:'دستیار ها',feed:'خوراک روز',calendar:'تقویم',ideas:'ایده‌ها',tasks:'کارها',library:'کتابخانه'
}

export type AgentOptions={
  voiceId?:VoiceId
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

export function useWorkspace(variant:number,nickname:string,tour:boolean,session?:WorkspaceSession){
  const [section,change]=useState<Section>(tour?'inbox':'home')
  const [calendarOrigin,setCalendarOrigin]=useState<{section:Section,fromChat:boolean}>({section:'home',fromChat:false})
  const scrollPositions=useRef<Partial<Record<Section,number>>>({})
  const [taskTarget,locate]=useState<number>()
  const [confirmations,setConfirmations]=useState<{key:number,itemId?:number}[]>([])
  const nextConfirmation=useRef(0)
  const [direction,slide]=useState(1)
  const [preferences,setPreferences]=useState<Record<number,AgentOptions>>(session?.preferences??{})
  const [defaultVoice,setDefaultVoice]=useState<VoiceId>(session?.defaultVoice??'ava')
  const [collection,showCollection]=useState<'saved'|'notes'>('saved')
  const [topic,filter]=useState('همه')
  const calendarOwner=session?.calendarOwner??nickname
  const planner=usePlanner(variant,calendarOwner)
  const [account,setAccount]=useState(()=>restoreAccount(nickname,session))
  const [mainAgent,setMainAgent]=useState(session?.mainAgent??0)
  const [agents,setAgents]=useState(()=>(session?.agents??[]).map((item,rowId)=>({...item,rowId})))
  const nextRow=useRef(agents.length)

  // The selected chat and the primary shortcut are independent.
  function addAgent(profile:Pal){
    const rowId=nextRow.current++
    setAgents(previous=>[...previous,{original:profile,profile,rowId}])
    return agents.length
  }
  function removeAgent(index:number){
    const nextMain=mainAgent===index?0:mainAgent-Number(mainAgent>index)
    const remaining=agents.filter((_,i)=>i!==index)
    const options:Record<number,AgentOptions>={}
    for(const [key,value] of Object.entries(preferences)){
      const old=Number(key)
      if(old!==index)options[old>index?old-1:old]=value
    }
    planner.detachAgent(index,agents[index].profile.name)
    setMainAgent(nextMain)
    setAgents(remaining)
    setPreferences(options)
    return nextMain
  }
  function editAgent(agent:number,profile:Pal){
    if(profile.name!==agents[agent].profile.name)planner.renameAuthor(agent,profile.name)
    setAgents(previous=>previous.map((item,i)=>i===agent?{...item,profile}:item))
  }

  useEffect(()=>{
    // Another tab can remove a scheduled item while its receipt is queued.
    setConfirmations(entries=>{
      const active=entries.filter(entry=>entry.itemId===undefined||planner.items.some(item=>item.id===entry.itemId))
      return active.length===entries.length?entries:active
    })
  },[planner.items])
  function confirm(item?:Task){
    const row={key:nextConfirmation.current++,itemId:item?.id}
    setConfirmations(entries=>[row,...entries.filter(entry=>entry.itemId!==row.itemId)])
  }
  function dismissConfirmation(key:number){
    setConfirmations(entries=>entries.filter(entry=>entry.key!==key))
  }

  function visit(next:Section,taskId?:number,fromChat=false){
    if(next==='apps'&&!toolsEnabled)return
    // Keep the entry point when navigating between dates or returning from a chat opened over the calendar.
    if(next==='calendar'&&section!=='calendar')setCalendarOrigin({section,fromChat})
    locate(taskId)
    slide(sections.indexOf(next)>sections.indexOf(section)?-1:1)
    change(next)
  }
  function options(agent:number){
    return preferences[agent]??defaults
  }
  function voiceFor(agent:number){
    return options(agent).voiceId??defaultVoice
  }
  function saveVoice(agent:number|undefined,voiceId?:VoiceId){
    if(agent===undefined)setDefaultVoice(voiceId??'ava')
    else if(agents[agent]){
      setPreferences(old=>({...old,[agent]:{...(old[agent]??defaults),voiceId}}))
    }
  }
  function add(input:TaskDraft){
    const item=planner.save({...input,author:agents[input.agent]?.profile.name})
    confirm(item)
  }
  function saveSettings(agent:number,next:AgentOptions,routines:Task[],name:string){
    setPreferences(old=>({...old,[agent]:next}))
    planner.saveRoutines(agent,name,routines)
  }
  return {section,direction,visit,calendarOrigin,scrollPositions,collection,showCollection,topic,filter,confirmations,confirm,dismissConfirmation,taskTarget,
    account,setAccount,calendarOwner,mainAgent,setMainAgent,removeAgent,
    agents,preferences,defaultVoice,voiceFor,saveVoice,addAgent,editAgent,options,saveSettings,planner,tasks:planner.tasks,add,locate}
}
export type Workspace=ReturnType<typeof useWorkspace>
