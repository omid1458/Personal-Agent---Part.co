import {useLayoutEffect,useRef,useState} from 'react'
import {motion} from 'motion/react'
import {
  ArrowDown,ArrowUp,AudioLines,Bookmark,CalendarDays,ChartNoAxesColumn,ChevronLeft,
  ClipboardCheck,Mic,NotebookPen,Plus,Square,Volume2,X
} from 'lucide-react'
import type {Pal} from '../companions'
import {Stage} from '../art/Stage'
import {Poster} from '../art/Poster'
import {prompts} from './assistant'
import {status} from './Talk'
import {Answer} from './Answer'
import type {ConversationState} from './useConversation'
import {time,type AgentOptions} from './workspace'

const suggestions=[
  [prompts.meetings,'جلسه‌های مشهد',CalendarDays],
  [prompts.progress,'وضعیت طراحی',ClipboardCheck],
  [prompts.report,'گزارش امروز',ChartNoAxesColumn],
  [prompts.note,'ثبت یک یادداشت نمونه',NotebookPen]
] as const

type ChatProps={
  chat:ConversationState
  pal:Pal
  still:boolean
  nickname:string
  behavior:AgentOptions
  actions:(trigger:HTMLButtonElement)=>void
}

function Suggestions({chat,pal,still,nickname}:ChatProps){
  return <div className="empty-chat">
    <div className="empty-art">
      <Stage id="friends" compact={false} pal={pal} still={still} expression="idle"/>
    </div>
    <div className="welcome-bubble">
      <h2><bdi>{nickname}</bdi>، از کجا شروع کنیم؟</h2>
      <div className="suggestions">
        {suggestions.map(([prompt,label,Icon])=><button type="button" key={label} onClick={()=>chat.send(prompt)}>
          <Icon size={18}/>{label}<ChevronLeft size={16} aria-hidden/>
        </button>)}
      </div>
    </div>
  </div>
}

function Composer({chat,actions,pal}:Pick<ChatProps,'chat'|'actions'|'pal'>){
  const field=useRef<HTMLTextAreaElement>(null)
  const {thread,busy,setDraft,send}=chat
  useLayoutEffect(()=>{
    const el=field.current!
    el.style.height='auto'
    el.style.height=el.scrollHeight+'px'
  },[thread.draft])
  function submit(){
    if(busy||!thread.draft.trim())return
    send(thread.draft)
    field.current?.focus({preventScroll:true})
  }
  return <div className="compose-area">
    {thread.stopped&&<div className="recover-turn">
      <button type="button" onClick={()=>send(thread.stopped!)}>
        <span>ارسال دوباره</span><bdi>{thread.stopped}</bdi>
      </button>
      <button type="button" aria-label="بستن" onClick={chat.dismissStopped}><X size={16}/></button>
    </div>}
    <button className="round add-tools" type="button" aria-label="ابزارهای گفت‌وگو" onClick={e=>actions(e.currentTarget)}>
      <Plus size={24} strokeWidth={1.85}/>
    </button>
    <form className="composer" onSubmit={event=>{event.preventDefault();submit()}}>
      <textarea dir="auto" ref={field} rows={1} value={thread.draft}
        onKeyDown={event=>{
          if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){
            event.preventDefault()
            submit()
          }
        }}
        onChange={event=>setDraft(event.target.value)} aria-label="پیام"
        placeholder={'پیام به '+pal.name} enterKeyHint="send"/>
      {busy?<button key="stop" type="button" className="stop-turn" aria-label="توقف پاسخ" onClick={event=>{
        event.preventDefault()
        chat.stop()
        field.current?.focus({preventScroll:true})
      }}><Square size={15} fill="currentColor"/></button>
      :thread.draft.trim()?<button key="send" type="submit" className="send-message" aria-label="ارسال پیام">
        <ArrowUp size={21}/></button>
      :<button key="mic" type="button" className="to-talk" aria-label="گفت‌وگوی صوتی" onClick={()=>chat.open('talk')}>
        <Mic size={20} strokeWidth={1.9}/></button>}
    </form>
  </div>
}

export function Chat(props:ChatProps){
  const {chat,still,pal,behavior}=props
  const {thread,busy,voice,send,target}=chat
  const scroll=useRef<HTMLDivElement>(null)
  const tail=useRef<HTMLDivElement>(null)
  const [aboveEnd,showDown]=useState(false)
  const empty=!thread.turns.length&&!busy
  const lastCount=useRef(thread.turns.length)
  useLayoutEffect(()=>{
    const view=scroll.current!
    const item=tail.current
    if(!item)return
    const newMessage=lastCount.current!==thread.turns.length
    lastCount.current=thread.turns.length
    const showStart=target!==undefined||item.clientHeight>view.clientHeight
    const top=showStart?Math.max(0,item.offsetTop-8):view.scrollHeight
    view.scrollTo({top,behavior:!still&&(newMessage||busy)?'smooth':'instant'})
    showDown(view.scrollHeight-view.scrollTop-view.clientHeight>120)
  },[thread.id,thread.turns.length,busy?.turn,target])
  return <div className="chat-view">
    <div className="chat-log" ref={scroll} role="log" aria-label="گفت‌وگو" aria-relevant="additions"
      onScroll={event=>{
        const el=event.currentTarget
        showDown(el.scrollHeight-el.scrollTop-el.clientHeight>120)
      }}>
      {empty&&<Suggestions {...props}/>}
      {thread.turns.map(({question,answer,via,time:stamp,savedAt},i)=>{
        const latest=i===thread.turns.length-1&&!busy
        const timestamp=i===0||stamp-thread.turns[i-1].time>300000
        return <div key={i} className="turn" data-located={target===i}
          ref={target===i||(target===undefined&&latest)?tail:undefined}>
          {timestamp&&<time className="message-time">{time.format(stamp)}</time>}
          <div className="question" dir="auto">
            {via==='voice'&&<AudioLines aria-label="گفتاری" size={15}/>}{question}
          </div>
          <motion.div className="response" initial={latest&&!still?{opacity:0,y:9}:false} animate={{opacity:1,y:0}}>
            <span className="message-avatar"><Poster look={pal}/></span>
            <Answer reply={answer} ask={send} next={latest} behavior={behavior} busy={!!busy}/>
            <div className="reply-tools">
              <button type="button" className="save-reply" aria-label="ذخیره در کتابخانه"
                aria-pressed={!!savedAt} onClick={()=>chat.bookmark(thread.id,i)}>
                <Bookmark size={17} fill={savedAt?'currentColor':'none'}/>
              </button>
              {latest&&!voice.muted&&<button type="button" className="play-reply"
                aria-label={voice.activity==='speaking'?'توقف پخش':'پخش پاسخ'}
                onClick={()=>voice.activity==='speaking'?voice.cancel():voice.speak(answer)}>
                {voice.activity==='speaking'?<Square size={14} fill="currentColor"/>:<Volume2 size={18}/>}
              </button>}
            </div>
          </motion.div>
        </div>
      })}
      {busy&&<div className="waiting-turn" ref={target===undefined?tail:undefined}>
        <div className="question" dir="auto">{busy.turn.question}</div>
        <div className="typing" role="status">
          <span className="typing-art">
            <Stage id="friends" compact pal={pal} expression={busy.phase} still={still}/>
          </span>
          {status[busy.phase]}<span className="typing-dots" aria-hidden><i/><i/><i/></span>
        </div>
      </div>}
    </div>
    {aboveEnd&&<button className="round scroll-end" aria-label="رفتن به آخر گفت‌وگو" type="button"
      onClick={()=>scroll.current?.scrollTo({top:scroll.current.scrollHeight,behavior:still?'instant':'smooth'})}>
      <ArrowDown size={20}/></button>}
    {voice.error&&<p className="voice-error" role="alert">{voice.error}</p>}
    <Composer {...props}/>
  </div>
}
