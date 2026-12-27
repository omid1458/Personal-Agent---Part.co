import {useLayoutEffect, useRef} from 'react'
import {motion} from 'motion/react'
import {
  ChevronLeft, Keyboard, Mic, Play, RotateCcw, Square,
  Volume2, VolumeX, X
} from 'lucide-react'
import {Stage} from '../art/Stage'
import type {Pal} from '../companions'
import type {ConversationState} from './useConversation'
import {Answer} from './Answer'
import {PlanButton,type PlanLinks} from '../calendar/PlanButton'
import {prompts} from './assistant'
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
  const {activity,voice,open,stop}=chat
  const listening=activity==='listening'
  const running=activity!=='idle'
  const Icon=running?Square:Mic
  const primary=running?(listening?voice.finish:stop):chat.listen
  const label=running?listening?'پایان صحبت و ارسال':'توقف':'شروع صحبت'
  return <div className="talk-dock">
    <button type="button" className="to-chat dock-item" onClick={()=>open('chat')}>
      <Keyboard size={23}/><span>{chat.last?'متن گفت‌وگو':'چت متنی'}</span>
    </button>
    <div className="mic-zone">
      <button type="button" aria-label={label} className="talk-mic" onClick={primary}>
        <Icon size={running?19:23} strokeWidth={1.85} fill={running?'currentColor':'none'}/>
        <span>{label}</span>
      </button>
    </div>
    {listening?<button type="button" className="dock-item discard" onClick={stop}>
      <X size={22}/><span>لغو</span>
    </button>:<button type="button" className="dock-item mute" aria-pressed={voice.muted}
      aria-label="قطع صدای پاسخ" onClick={voice.toggleMute}>
      {voice.muted?<VolumeX size={22}/>:<Volume2 size={22}/>}
      <span>{voice.muted?'بی‌صدا':'با صدا'}</span>
    </button>}
  </div>
}

function TryExample({chat}:{chat:ConversationState}){
  return <div className="try-task">
    <h2>{prompts.meetings}</h2>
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
  settings:(trigger:HTMLElement)=>void
}

export function Talk({pal,still,chat,behavior,calendar,settings}:TalkProps){
  const {activity,voice,expression,busy,last,send}=chat
  const replier=activity==='speaking'||activity==='idle'
  const result=replier&&last
  const guide=replier&&!last
  const replay=result&&activity==='idle'&&!voice.muted
  const text=voice.partial||busy?.turn.question
  const viewport=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{if(viewport.current)viewport.current.scrollTop=0},[last,busy?.turn,activity==='sample'])
  return <div className="talk-view" data-result={!!result}>
    <div className="voice-light" aria-hidden="true">
      <Stage id="wave" compact still={still}/>
    </div>
    <button type="button" className="voice-stage" onClick={event=>settings(event.currentTarget)}
      aria-label={'تنظیمات دستیار '+pal.name}>
      <span className="voice-portrait">
        <span className="voice-aura" aria-hidden="true"><i/><i/></span>
        <Stage id="friends" compact={false} pal={pal} expression={activity==='idle'?'ready':expression} still={still}/>
      </span>
      <span className="voice-name"><bdi>{pal.name}</bdi><ChevronLeft size={14} aria-hidden/></span>
    </button>
    <div ref={viewport} className="talk-content">
      {guide&&<TryExample chat={chat}/>}
      {!replier&&<motion.div className="spoken" initial={still?false:{opacity:0,y:4}} animate={{opacity:1,y:0}}>
        <p dir="auto">{text||(activity==='sample'?prompts.meetings:'هر وقت آماده‌ای، شروع کن…')}</p>
      </motion.div>}
      {result&&<motion.div key={chat.thread.turns.length} className="talk-answer"
        initial={still?false:{opacity:0,y:9}} animate={{opacity:1,y:0}}>
        <div className="spoken-question" dir="auto">{last.question}</div>
        <Answer reply={last.answer} ask={q=>send(q)} behavior={behavior}>
          <PlanButton links={calendar} turn={last} index={chat.thread.turns.length-1}/>
        </Answer>
      </motion.div>}
    </div>
    <div className="activity-line">
      {voice.error?<p className="voice-error" role="alert">{voice.error}</p>:
        <span role="status">{result&&activity==='idle'?'پاسخ آماده است':status[activity]}</span>}
      <VoiceRipple/>
      {replay&&<button className="replay-answer" type="button"
        onClick={()=>voice.speak(last.answer)} aria-label="پخش دوبارهٔ پاسخ"><RotateCcw size={18}/></button>}
    </div>
    <TalkControls chat={chat}/>
    <span className="voice-disclosure">مرورگر ممکن است صدا را برای تشخیص گفتار ارسال کند.</span>
  </div>
}
