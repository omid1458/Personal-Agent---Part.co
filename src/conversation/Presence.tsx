import {useEffect,useRef,useState} from 'react'
import {ChevronLeft} from '../icons'
import type {Pal} from '../companions'
import {Stage} from '../art/Stage'
import type {Expression} from '../art/expression'
import type {ConversationState} from './useConversation'

type Props={
  pal:Pal
  still:boolean
  chat:ConversationState
  hasProfile:boolean
  settings:(trigger:HTMLElement)=>void
  saved:boolean
}

export function Presence({pal,still,chat,hasProfile,settings,saved}:Props){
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

  function presence():Expression{
    if(activity!=='idle')return expression
    if(voice.error)return 'curious'
    if(saved)return 'delight'
    if(thread.draft.trim())return 'composing'
    if(delivered)return 'acknowledge'
    if(thread.stopped.length)return 'curious'
    return replies?'idle':'ready'
  }
  const cue=presence()
  return <h1 className="presence" data-answering={activity==='thinking'||activity==='working'||activity==='speaking'} data-cue={cue} tabIndex={-1}>
    <button type="button" className="open-profile" aria-label={hasProfile?'تنظیمات دستیار '+pal.name:'ساخت دستیار'}
      onClick={e=>settings(e.currentTarget)}>
      <span className="header-portrait" data-color={pal.color}>
        <Stage id="friends" pal={pal} still={still} compact expression={cue}/>
      </span>
      <span className="name-tag"><bdi>{pal.name}</bdi><ChevronLeft size={13} aria-hidden/></span>
    </button>
  </h1>
}
