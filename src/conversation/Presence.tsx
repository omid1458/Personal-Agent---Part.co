import {useEffect,useRef,useState} from 'react'
import {ChevronLeft} from 'lucide-react'
import type {Pal} from '../companions'
import {Stage} from '../art/Stage'
import type {Expression} from '../art/expression'
import {status} from './Talk'
import type {ConversationState} from './useConversation'

type Props={
  pal:Pal
  still:boolean
  chat:ConversationState
  settings:(trigger:HTMLElement)=>void
  saved:boolean
}

export function Presence({pal,still,chat,settings,saved}:Props){
  const {activity,thread,voice,expression}=chat
  const replies=thread.turns.length
  const previous=useRef(replies)
  const [delivered,setDelivered]=useState(false)
  useEffect(()=>{
    if(previous.current===replies)return
    previous.current=replies
    setDelivered(true)
    const timer=window.setTimeout(()=>setDelivered(false),1450)
    return ()=>window.clearTimeout(timer)
  },[replies])

  const drafting=!!thread.draft.trim()
  const active=activity!=='idle'
  function presence():[Expression,string]{
    if(active)return [expression,status[activity]]
    if(voice.error)return ['curious','آمادهٔ گفت‌وگوی متنی']
    if(saved)return ['delight','در تقویم ثبت شد']
    if(drafting)return ['composing','در انتظار پیامت']
    if(delivered)return ['acknowledge','پاسخ آماده است']
    if(thread.stopped)return ['curious','پاسخ متوقف شد']
    return [replies?'idle':'ready','آمادهٔ گفت‌وگو']
  }
  const [cue,label]=presence()
  return <h1 className="presence" data-answering={activity==='thinking'||activity==='working'||activity==='speaking'} data-cue={cue} tabIndex={-1}>
    <button type="button" className="open-profile" aria-label={'تنظیمات دستیار '+pal.name}
      onClick={e=>settings(e.currentTarget)}>
      <span className="header-portrait" data-color={pal.color}>
        <Stage id="friends" pal={pal} still={still} compact expression={cue}/>
      </span>
      <span className="name-tag"><bdi>{pal.name}</bdi><ChevronLeft size={13} aria-hidden/></span>
    </button>
    <span className="presence-status" role="status" aria-atomic="true">
      <i aria-hidden/>{label}
    </span>
  </h1>
}
