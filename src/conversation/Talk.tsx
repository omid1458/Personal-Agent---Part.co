import {useLayoutEffect, useRef} from 'react'
import {motion} from 'motion/react'
import {
  AudioLines, CalendarDays, ChevronLeft, Keyboard, Mic, Play, RotateCcw, Square,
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
        <Icon size={running?22:30} strokeWidth={1.85} fill={running?'currentColor':'none'}/>
      </button>
      <span>{label}</span>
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
    <h2>جلسه‌هات رو پیدا کنیم؟</h2>
    {chat.voice.error?<p className="voice-error" role="alert">{chat.voice.error}</p>
      :<p>این سؤال را بپرس یا برای تمرین از نمونه استفاده کن.</p>}
    <button type="button" className="play-example" onClick={chat.example}>
      <span className="calendar-badge"><CalendarDays size={21}/></span>
      <span className="example-prompt">
        <strong>{prompts.meetings}</strong>
        <span>{chat.voice.muted?'امتحان با متن نمونه':'پخش نمونهٔ صوتی'}</span>
      </span>
      <span className="play-icon">
        {chat.voice.muted?<ChevronLeft size={19}/>:<Play size={14} fill="currentColor"/>}
      </span>
    </button>
  </div>
}

type TalkProps={pal:Pal,still:boolean,chat:ConversationState,behavior:AgentOptions,calendar:PlanLinks}

export function Talk({pal,still,chat,behavior,calendar}:TalkProps){
  const {activity,voice,expression,busy,last,send}=chat
  const replier=activity==='speaking'||activity==='idle'
  const result=replier&&last
  const guide=replier&&!last
  const replay=result&&activity==='idle'&&!voice.muted
  const text=voice.partial||busy?.turn.question
  const viewport=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{if(viewport.current)viewport.current.scrollTop=0},[last,busy?.turn,activity==='sample'])
  return <div className="talk-view" data-result={!!result}>
    <div className="voice-stage">
      <div className="voice-aura" aria-hidden="true"><i/><i/><i/></div>
      <div className="contact"/>
      <Stage id="friends" compact={false} pal={pal} expression={activity==='idle'?'ready':expression} still={still}/>
    </div>
    {!guide&&<div className="activity-line">
      {voice.error?<p className="voice-error" role="alert">{voice.error}</p>:<>
        {activity==='speaking'||activity==='sample'||activity==='listening'?<VoiceRipple/>:<AudioLines size={18}/>}
        <span role="status">{activity==='idle'?'جواب آماده است':status[activity]}</span>
      </>}
      {replay&&<button className="replay-answer" type="button"
        onClick={()=>voice.speak(last.answer)} aria-label="پخش دوبارهٔ پاسخ"><RotateCcw size={18}/></button>}
    </div>}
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
    <TalkControls chat={chat}/>
    <span className="voice-disclosure">مرورگر ممکن است صدا را برای تشخیص گفتار ارسال کند.</span>
  </div>
}
