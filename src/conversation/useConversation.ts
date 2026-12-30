import {useEffect,useLayoutEffect, useRef, useState} from 'react'
import {respond,type Turn} from './assistant'
import {today} from '../calendar/dates'
import type {CalendarContext} from '../calendar/chat'
import {useVoice} from './useVoice'
import type {VoiceId} from './voices'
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
  notification?:{index:number,receivedAt:number}
  stopped:string[]
  pending:Pending|null
}

function blank(id:number,agent:number,draft=''):Thread{
  const now=Date.now()
  return {id,agent,started:now,updated:now,draft,turns:[],stopped:[],unread:false,pending:null}
}

function clearJob(job:Job){
  for(const handle of job.handles)window.clearTimeout(handle)
}

export function useConversation(enabled:boolean,calendar:CalendarContext,voiceFor:(agent:number)=>VoiceId,firstAgent=0){
  const [mode,setMode]=useState<Mode>('history')
  // The initial empty composer belongs to the first agent once it is created.
  const [threads,setThreads]=useState<Thread[]>(()=>[blank(1,firstAgent)])
  const [id,select]=useState(1)
  const [target,setTarget]=useState<number>()
  const serial=useRef(1)
  const jobs=useRef(new Map<number,Job>())
  const reading=useRef<number|undefined>(undefined)
  const thread=threads.find(t=>t.id===id)!
  const voice=useVoice(enabled,voiceFor(thread.agent))
  const last=thread.turns.at(-1)
  const busy=thread.pending
  const dictating=mode==='chat'&&['connecting','listening','finishing'].includes(voice.activity)
  const activity=busy?.phase??voice.activity
  const nextTurn=useRef<()=>void>(()=>{})
  const [micOff,pauseMic]=useState(false)
  const [listenRequest,requestTurn]=useState(0)
  const handled=useRef(0)
  const deferred=useRef<ReturnType<typeof voice.reserve>['lease']|null>(null)

  function askAgain(){
    deferred.current=null
    requestTurn(n=>n+1)
  }
  // Only an explicit call, a resume or a completed answer requests a turn.
  // Never start the mic merely because an error or cancellation went idle.
  useLayoutEffect(()=>{
    nextTurn.current=()=>{
      if(enabled&&mode==='talk'&&!micOff&&!document.hidden)askAgain()
    }
    if(handled.current===listenRequest)return
    const canListen=enabled&&mode==='talk'&&!micOff&&!document.hidden
    // A call opened during a text answer starts listening once it finishes.
    if(canListen&&(busy||jobs.current.has(id))){
      // Reserve after the new thread and voice have mounted. Cleanup of a
      // previous panel or voice must not cancel this request to listen.
      deferred.current??=voice.reserve().lease
      return
    }
    handled.current=listenRequest
    const reservation=deferred.current
    deferred.current=null
    if(canListen&&(!reservation||reservation.active()))voice.listen(send,'call',()=>pauseMic(true))
  })
  useEffect(()=>{
    if(mode!=='talk')return
    function pause(){pauseMic(true)}
    function hidden(){if(document.hidden)pause()}
    if(!enabled)pause()
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',pause)
    return ()=>{
      document.removeEventListener('visibilitychange',hidden)
      window.removeEventListener('pagehide',pause)
    }
  },[enabled,mode])

  useLayoutEffect(()=>{
    reading.current=enabled&&mode!=='history'?id:undefined
    if(reading.current!==id||!thread.unread)return
    function readVisible(){
      if(!document.hidden)update(t=>({...t,unread:false}))
    }
    readVisible()
    document.addEventListener('visibilitychange',readVisible)
    return ()=>document.removeEventListener('visibilitychange',readVisible)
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
  function readReplies(replies:Map<number,number>){
    if(!replies.size)return
    // A later reply must survive a concurrent “read all” for an older one.
    setThreads(all=>all.map(t=>t.unread&&t.notification&&replies.get(t.id)===t.notification.index
      ?{...t,unread:false}:t))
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
    if(!question||busy||jobs.current.has(id)||(via==='text'&&dictating))return
    const answer=respond(question,thread.turns.map(t=>t.answer),thread.started,{...calendar,day:today()})
    const turn:Message={via,question,answer,time:Date.now()}
    setTarget(undefined)
    const lease=mode==='talk'?voice.reserve().lease:null
    if(!lease)voice.cancel()
    const job:Job={turn,handles:[]}
    jobs.current.set(id,job)
    update(t=>({
      ...t,updated:turn.time,stopped:t.stopped.filter(text=>text!==question),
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
      const unread=reading.current!==id||document.hidden
      update(t=>({
        ...t,pending:null,updated:completed,unread,turns:[...t.turns,turn],
        notification:unread?{index:t.turns.length,receivedAt:completed}:t.notification
      }))
      if(lease?.active())voice.speak(answer,()=>nextTurn.current())
    },1560))
  }
  function stop(){
    const job=jobs.current.get(id)
    if(job){
      jobs.current.delete(id)
      clearJob(job)
      if(mode==='talk'&&job.turn.via!=='text')update(t=>({...t,pending:null}))
      else update(t=>t.draft.trim()
        ?{...t,pending:null,stopped:[job.turn.question,...t.stopped]}
        :{...t,pending:null,draft:job.turn.question})
    }
    voice.cancel()
  }
  function open(next:Mode,threadId=id){
    if(mode==='talk'&&busy?.turn.via!=='text')stop()
    voice.disconnect()
    setTarget(undefined)
    select(threadId)
    setMode(next)
    pauseMic(false)
    if(next==='talk')askAgain()
  }
  function toggleMic(){
    if(micOff){
      pauseMic(false)
      if((!busy||busy.turn.via==='text')&&activity!=='speaking')askAgain()
      return
    }
    pauseMic(true)
    if(!busy&&activity!=='speaking')voice.cancel()
  }
  function interrupt(){
    stop()
    pauseMic(false)
    askAgain()
  }
  function dictate(onInsert:()=>void){
    if(mode!=='chat'||!enabled||jobs.current.has(id))return
    voice.listen(words=>{
      const updated=Date.now()
      update(t=>{
        const prefix=t.draft&&!/\s$/u.test(t.draft)?t.draft+' ':t.draft
        return {...t,draft:prefix+words,updated}
      })
      onInsert()
    },'dictation')
  }
  function resume(key:number,index?:number){
    open('chat',key)
    setTarget(index)
  }
  function enterAgent(agent:number,route:'chat'|'talk'='chat'){
    const latest=threads.filter(t=>t.agent===agent).sort((a,b)=>b.updated-a.updated||b.id-a.id)[0]
    if(latest){
      open(route,latest.id)
      return
    }
    const next=blank(++serial.current,agent)
    setThreads(old=>[next,...old])
    open(route,next.id)
  }

  // Deleting a profile also disposes of its in-flight jobs. Surviving jobs
  // close over thread IDs, which never change when agent indexes compact.
  function removeAgent(index:number,main:number){
    for(const entry of threads){
      if(entry.agent!==index)continue
      const job=jobs.current.get(entry.id)
      if(job)clearJob(job)
      jobs.current.delete(entry.id)
    }
    let fallback:Thread|undefined
    if(thread.agent===index){
      const previousIndex=main>=index?main+1:main
      const latest=threads.filter(t=>t.agent===previousIndex).sort((a,b)=>b.updated-a.updated||b.id-a.id)[0]
      const replacement=latest??blank(++serial.current,main)
      if(!latest)fallback=replacement
      deferred.current=null
      open('history',replacement.id)
    }
    // A reply from a surviving agent can be queued in the same render.
    setThreads(current=>{
      const remaining=current.filter(t=>t.agent!==index)
        .map(t=>t.agent>index?{...t,agent:t.agent-1}:t)
      return fallback?[fallback,...remaining]:remaining
    })
  }

  function create(agent:number,draft=''){
    const empty=threads.find(t=>t.agent===agent&&!t.turns.length&&!t.draft.trim()&&!t.pending&&!t.stopped.length)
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
    send,stop,setDraft,open,create,resume,enterAgent,removeAgent,bookmark,back:()=>open('chat'),
    dictate,dictating,micOff,toggleMic,interrupt,readReplies,
    dismissStopped:()=>update(t=>({...t,stopped:t.stopped.slice(1)})),
    listen:()=>{pauseMic(false);askAgain()},
    example:()=>{if(!jobs.current.has(id))voice.example(send)}
  }
}
export type ConversationState=ReturnType<typeof useConversation>
