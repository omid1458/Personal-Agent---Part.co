import {useLayoutEffect, useRef, useState} from 'react'
import {respond,type Turn} from './assistant'
import {today} from '../calendar/dates'
import type {CalendarContext} from '../calendar/chat'
import {useVoice} from './useVoice'
import type {Expression} from '../art/expression'

type Mode='chat'|'talk'|'history'
export type Message=Turn & {time:number,savedAt?:number}
type Pending={turn:Message,phase:'thinking'|'working'}
type Job={turn:Message,handles:number[]}
export type Thread={
  id:number
  agent:number
  started:number
  updated:number
  draft:string
  turns:Message[]
  unread:boolean
  stopped?:string
  pending:Pending|null
}

function blank(id:number,agent:number,draft=''):Thread{
  const now=Date.now()
  return {id,agent,started:now,updated:now,draft,turns:[],unread:false,pending:null}
}

function clearJob(job:Job){
  for(const handle of job.handles)window.clearTimeout(handle)
}

export function useConversation(enabled:boolean,calendar:CalendarContext){
  const [mode,setMode]=useState<Mode>('history')
  // The initial empty composer belongs to the first agent once it is created.
  const [threads,setThreads]=useState<Thread[]>(()=>[blank(1,0)])
  const [id,select]=useState(1)
  const [target,setTarget]=useState<number>()
  const lastMode=useRef<Mode>('chat')
  const serial=useRef(1)
  const jobs=useRef(new Map<number,Job>())
  const voice=useVoice(enabled)
  const thread=threads.find(t=>t.id===id)!
  const last=thread.turns.at(-1)
  const busy=thread.pending
  const activity=busy?.phase??voice.activity

  useLayoutEffect(()=>{
    if(enabled&&mode!=='history'&&thread.unread)update(t=>({...t,unread:false}))
  },[enabled,mode,id,thread.unread])

  useLayoutEffect(()=>{
    const running=jobs.current
    return ()=>{
      running.forEach(clearJob)
      running.clear()
    }
  },[])

  // Callbacks keep the thread that submitted the question, even after navigation.
  function update(change:(t:Thread)=>Thread){
    setThreads(all=>all.map(t=>t.id===id?change(t):t))
  }
  function setDraft(draft:string){
    const updated=Date.now()
    update(t=>({...t,draft,updated}))
  }
  function bookmark(threadId:number,index:number){
    const now=Date.now()
    setThreads(all=>all.map(t=>t.id===threadId?{
      ...t,turns:t.turns.map((turn,i)=>i===index?{...turn,savedAt:turn.savedAt?undefined:now}:turn)
    }:t))
  }
  function send(raw:string,via:Turn['via']='text'){
    const question=raw.trim()
    if(!question||busy||jobs.current.has(id))return
    const answer=respond(question,thread.turns.map(t=>t.answer),thread.started,{...calendar,day:today()})
    const turn:Message={via,question,answer,time:Date.now()}
    setTarget(undefined)
    const lease=mode==='talk'&&!voice.muted?voice.reserve().lease:null
    if(!lease)voice.cancel()
    const job:Job={turn,handles:[]}
    jobs.current.set(id,job)
    update(t=>({
      ...t,updated:turn.time,stopped:t.stopped===question?undefined:t.stopped,
      draft:via==='text'&&t.draft.trim()===question?'':t.draft,
      pending:{turn,phase:'thinking'}
    }))
    job.handles.push(window.setTimeout(()=>{
      if(jobs.current.get(id)!==job)return
      update(t=>({...t,pending:{turn,phase:'working'}}))
    },660))
    job.handles.push(window.setTimeout(()=>{
      if(jobs.current.get(id)!==job)return
      jobs.current.delete(id)
      const completed=Date.now()
      update(t=>({...t,pending:null,updated:completed,unread:true,turns:[...t.turns,turn]}))
      if(lease?.active())voice.speak(answer)
    },1560))
  }
  function stop(){
    const job=jobs.current.get(id)
    if(job&&job.turn===busy?.turn){
      jobs.current.delete(id)
      clearJob(job)
      update(t=>t.draft.trim()
        ?{...t,pending:null,stopped:job.turn.question}
        :{...t,pending:null,draft:job.turn.question})
    }
    voice.cancel()
  }
  function open(next:Mode){
    voice.cancel()
    setTarget(undefined)
    if(next==='history'&&mode!=='history')lastMode.current=mode
    setMode(next)
  }
  function resume(key:number,index?:number){
    select(key)
    open('chat')
    setTarget(index)
  }
  function create(agent:number,draft=''){
    const empty=threads.find(t=>t.agent===agent&&!t.turns.length&&!t.draft.trim()&&!t.pending&&!t.stopped)
    if(empty){
      if(draft)setThreads(old=>old.map(t=>t.id===empty.id?blank(t.id,agent,draft):t))
      resume(empty.id)
      return empty.id
    }
    const next=blank(++serial.current,agent,draft)
    setThreads(old=>[next,...old])
    resume(next.id)
    return next.id
  }
  function pose():Expression{
    switch(activity){
      case 'sample':
      case 'listening':return 'hearing'
      case 'working':return 'working'
      case 'speaking':return 'speaking'
      case 'thinking':
      case 'connecting':
      case 'finishing':return 'thinking'
      default:return 'idle'
    }
  }
  return {
    mode,thread,threads,last,voice,activity,expression:pose(),busy,target,
    send,stop,setDraft,open,create,resume,bookmark,back:()=>open(lastMode.current),
    dismissStopped:()=>update(t=>({...t,stopped:undefined})),
    listen:()=>{if(!jobs.current.has(id))voice.listen(send)},
    example:()=>{if(!jobs.current.has(id))voice.example(send)}
  }
}
export type ConversationState=ReturnType<typeof useConversation>
