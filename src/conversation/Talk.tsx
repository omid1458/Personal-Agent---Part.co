import {WarningIcon} from '../WarningIcon'
import {Thinking} from './Indicators'
import {useLayoutEffect, useRef, useState} from 'react'
import {motion} from 'motion/react'
import {
  Check, ChevronLeft, Mic, MicOff, PhoneOff, Play, Square,
  Volume2, VolumeX
} from '../icons'
import {Stage} from '../art/Stage'
import type {Pal} from '../companions'
import type {ConversationState} from './useConversation'
import {Answer} from './Answer'
import {recognitionEngine} from './media'
import {PlanButton,type PlanLinks} from '../calendar/PlanButton'
import {textDirection} from '../duo/direction'
import type {AgentOptions} from './workspace'

export const status={
  idle:'آماده‌ام',
  connecting:'منتظر دسترسی به میکروفون…',
  listening:'دارم گوش می‌دم…',
  finishing:'دارم صدات رو به متن تبدیل می‌کنم…',
  sample:'دارم به نمونه گوش می‌دم…',
  thinking:'دارم فکر می‌کنم…',
  working:'دارم بررسی می‌کنم…',
  speaking:'دارم جواب می‌دم…'
}

function VoiceRipple(){
  return <div className="voice-ripple" aria-hidden="true">
    {Array.from({length:29},(_,i)=>{
      const height=5+Math.sin(Math.PI*i/28)**1.2*(9+15*Math.sin(1.34*i)**2)
      return <i key={i} style={{height,animationDelay:-.13*i+'s',animationDuration:(.52+.11*(i%5))+'s'}}/>
    })}
  </div>
}

function TalkControls({chat}:{chat:ConversationState}){
  const {activity,voice,open,micOff}=chat
  const hearing=activity==='listening'
  const answering=['thinking','working','speaking','sample'].includes(activity)
  const retry=activity==='idle'&&!micOff
  const micLabel=retry?'شروع دوبارهٔ شنیدن':micOff?'روشن کردن میکروفون':'قطع میکروفون'
  return <div className="talk-dock">
    <button type="button" className="dock-item talk-mic" aria-label={micLabel} aria-pressed={micOff}
      onClick={retry?chat.listen:chat.toggleMic}>
      {micOff?<MicOff size={23}/>:<Mic size={23}/>}
    </button>
    <button type="button" className="dock-item hangup to-chat" aria-label="پایان تماس و بازگشت به چت" onClick={()=>open('chat')}>
      <PhoneOff size={25}/>
    </button>
    <button type="button" className="dock-item mute" aria-pressed={voice.muted}
      aria-label={voice.muted?'پخش صدای پاسخ':'قطع صدای پاسخ'} onClick={voice.toggleMute}>
      {voice.muted?<VolumeX size={23}/>:<Volume2 size={23}/>}
    </button>
    {hearing&&<button className="voice-turn" type="button" onClick={voice.finish}>
      <Check size={17}/>پایان صحبت
    </button>}
    {answering&&<button className="voice-turn" type="button" onClick={chat.interrupt}>
      <Square size={13} fill="currentColor"/>قطع پاسخ و صحبت
    </button>}
  </div>
}

function TryExample({chat}:{chat:ConversationState}){
  return <div className="try-task">
    <button type="button" className="play-example" onClick={chat.example}>
      {chat.voice.muted?<ChevronLeft size={17}/>:<Play size={13} fill="currentColor"/>}
      {chat.voice.muted?'امتحان با متن نمونه':'پخش نمونهٔ صوتی'}
    </button>
  </div>
}

type TalkProps={
  pal:Pal
  still:boolean
  chat:ConversationState
  behavior:AgentOptions
  calendar:PlanLinks
}

function Transcript({chat,still,behavior,calendar}:Omit<TalkProps,'pal'>){
  const {voice,busy,thread,activity}=chat
  const [from]=useState(()=>Math.max(0,thread.turns.length-1))
  const viewport=useRef<HTMLDivElement>(null)
  const newest=useRef<HTMLDivElement>(null)
  const scrollState=useRef({top:0,follow:true})
  const interim=voice.partial
  const current=busy?.turn.question||interim
  const count=thread.turns.length
  const empty=!current&&!count

  useLayoutEffect(()=>{
    const content=viewport.current!
    const panel=content.parentElement!
    function scroll(event:Event){
      const area=event.target as HTMLElement
      const state=scrollState.current
      if(area.scrollHeight-area.clientHeight-area.scrollTop<12)state.follow=true
      else if(area.scrollTop<state.top-1)state.follow=false
      state.top=area.scrollTop
    }
    content.addEventListener('scroll',scroll)
    panel.addEventListener('scroll',scroll)
    return ()=>{
      content.removeEventListener('scroll',scroll)
      panel.removeEventListener('scroll',scroll)
    }
  },[])

  useLayoutEffect(()=>{
    const content=viewport.current!
    const node=getComputedStyle(content).overflowY==='visible'?content.parentElement!:content
    const last=newest.current
    if(!last)return
    // WebKit may deliver a scroll event after the next interim result.
    const state=scrollState.current
    if(node.scrollTop<state.top-1&&node.scrollTop+node.clientHeight<node.scrollHeight-12)state.follow=false
    if(!state.follow)return
    // Follow live speech. Keep the beginning of a long reply in view.
    const offset=node.scrollTop-node.getBoundingClientRect().top
    const top=offset+last.getBoundingClientRect().top-12
    const answer=last.querySelector<HTMLElement>('.talk-answer')
    const dock=node===content?0:node.querySelector<HTMLElement>('.talk-dock')!.offsetHeight
    const answerTop=answer?offset+answer.getBoundingClientRect().top:0
    // Retry controls below this exchange can change the height of the viewport.
    // Keep the question clear of the fade when the exchange fits.
    const tooLong=last.clientHeight+24>node.clientHeight-dock
    const target=answer?(tooLong?Math.max(top,answerTop-54):top):node.scrollHeight
    node.scrollTo({top:target,behavior:still||!!interim||voice.error?'instant':'smooth'})
    state.top=node.scrollTop
  },[count,interim,busy?.turn,still,voice.error,chat.micOff])

  const messages=thread.turns.slice(from)
  const indices=messages.map((_,offset)=>from+offset)
  if(current)indices.push(count)
  return <div className="talk-content" ref={viewport} tabIndex={0} role="region" aria-label="متن تماس">
    {empty&&activity==='idle'&&<TryExample chat={chat}/>}
    <div className="call-messages" role="log" aria-label="متن زندهٔ تماس" aria-relevant="additions">
    {indices.map((index,position)=>{
      const turn=thread.turns[index]
      const question=turn?.question??current
      return <div className="call-exchange" key={index} data-turn={index}
        ref={position===indices.length-1?newest:undefined}>
        <motion.div className="call-question" data-interim={!turn&&!busy} role="group" aria-label="شما" aria-live="off"
          initial={still?false:{opacity:0,y:5}} animate={{opacity:1,y:0}}>
          <p dir={textDirection(question)}>{question}</p>
        </motion.div>
        {turn&&<motion.div className="talk-answer" role="group" aria-label="پاسخ دستیار"
          initial={still?false:{opacity:0,y:7}} animate={{opacity:1,y:0}}>
          <Answer reply={turn.answer} ask={q=>chat.send(q)} busy={!!busy}
            behavior={behavior} next={false}>
            <PlanButton links={calendar} turn={turn} index={index}/>
          </Answer>
        </motion.div>}
      </div>
    })}
    </div>
    {!empty&&activity==='idle'&&voice.error&&!chat.micOff&&!recognitionEngine()&&<TryExample chat={chat}/>}
  </div>
}

export function Talk({pal,still,chat,behavior,calendar}:TalkProps){
  const {activity,voice,expression}=chat
  const cue=activity==='idle'?(chat.micOff?'میکروفون خاموش است':''):status[activity]
  const panel=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(document.activeElement===document.body&&!voice.permission){
      panel.current?.querySelector<HTMLButtonElement>('.talk-mic')?.focus({preventScroll:true})
    }
  },[activity,voice.permission])
  return <div className="talk-view" ref={panel}>
    <div className="voice-stage" role="img" aria-label={pal.name}>
      <span className="voice-portrait">
        <Stage id="friends" compact={false} pal={pal} expression={activity==='idle'?'ready':expression} still={still}/>
      </span>
    </div>
    <Transcript chat={chat} still={still} behavior={behavior} calendar={calendar}/>
    <div className="activity-line">
      {voice.error?<p className="voice-error" role="alert"><WarningIcon/>{voice.error}</p>:<>
        <VoiceRipple/>
        {chat.busy?<Thinking label={cue} still={still}/>:cue&&<span role="status">{cue}</span>}
      </>}
    </div>
    <TalkControls chat={chat}/>
  </div>
}
