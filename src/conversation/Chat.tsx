import {Thinking} from './Indicators'
import {useLayoutEffect,useRef,useState,type RefObject} from 'react'
import {motion} from 'motion/react'
import {
  ArrowDown,ArrowUp,AudioLines,Bookmark,CalendarDays,CalendarPlus,ChartNoAxesColumn,ChevronLeft,
  Check,ClipboardCheck,LoaderCircle,Mic,NotebookPen,Plus,Square,Volume2,X
} from 'lucide-react'
import type {Pal} from '../companions'
import {Poster} from '../art/Poster'
import {prompts} from './assistant'
import {textDirection} from '../duo/direction'
import {status} from './Talk'
import {Coach} from './Tour'
import {Answer} from './Answer'
import {PlanButton,type PlanLinks} from '../calendar/PlanButton'
import type {ConversationState} from './useConversation'
import {time,type AgentOptions} from './workspace'

const suggestions=[
  [prompts.meetings,'جلسه‌های مشهد',CalendarDays],
  [prompts.progress,'وضعیت طراحی',ClipboardCheck],
  [prompts.report,'گزارش امروز',ChartNoAxesColumn],
  [prompts.note,'ثبت یک یادداشت نمونه',NotebookPen]
] as const

type ChatProps={
  calendar:PlanLinks
  chat:ConversationState
  pal:Pal
  still:boolean
  nickname:string
  guided:boolean
  skip:()=>void
  behavior:AgentOptions
  actions:(trigger:HTMLButtonElement)=>void
}

function Suggestions({chat,nickname,guided,skip,insert}:ChatProps & {insert:()=>void}){
  const editing=!!chat.thread.draft.trim()
  return <div className="empty-chat" data-guided={guided} data-editing={editing}>
    <div className="welcome-bubble">
      <h2><bdi>{nickname}</bdi>، {guided?'یه جلسهٔ آزمایشی بچینیم؟':'از کجا شروع کنیم؟'}</h2>
      {guided&&<p className="prompt-hint" role="status">{editing?
        'متن رو بررسی کن و روی دکمهٔ ارسال بزن.':
        'روی این پیشنهاد بزن. قبل از ارسال می‌تونی متنش رو تغییر بدی.'}</p>}
      {!editing&&<button type="button" className="sample-meeting" disabled={chat.dictating} onClick={insert}>
        <span className="row-symbol"><CalendarPlus size={19} aria-hidden/></span>
        <span>{prompts.appointment}</span>
        <ChevronLeft size={17} aria-hidden/>
      </button>}
      {guided?<button className="skip-sample" type="button" onClick={skip}>رد کردن تور</button>:
      <div className="suggestions">
        {suggestions.map(([prompt,label,Icon])=><button type="button" key={label} disabled={chat.dictating} onClick={()=>chat.send(prompt)}>
          <Icon size={18}/>{label}<ChevronLeft size={16} aria-hidden/>
        </button>)}
      </div>}
    </div>
  </div>
}

type ComposerProps=Pick<ChatProps,'chat'|'actions'|'pal'|'guided'> & {field:RefObject<HTMLTextAreaElement|null>}
function Composer({chat,actions,pal,field,guided}:ComposerProps){
  const {thread,busy,setDraft,send,voice,dictating}=chat
  const recovery=thread.stopped[0]
  const sentAt=useRef(-Infinity)
  const inserted=useRef(false)
  const composing=useRef(false)
  useLayoutEffect(()=>{
    const el=field.current!
    el.style.height='auto'
    el.style.height=el.scrollHeight+'px'
    if(inserted.current){
      // Restore the caret after speech is appended to a pre-existing draft.
      inserted.current=false
      el.focus({preventScroll:true})
      el.setSelectionRange(el.value.length,el.value.length)
      el.scrollTop=el.scrollHeight
    }
  },[thread.draft])
  function submit(){
    if(composing.current||busy||dictating||!thread.draft.trim())return
    send(thread.draft)
    if(guided)field.current?.blur()
    else field.current?.focus({preventScroll:true})
  }
  return <div className="compose-area">
    {recovery&&<div className="recover-turn">
      <button type="button" disabled={!!busy||dictating} onClick={()=>send(recovery)}>
        <span>ارسال دوباره</span><bdi>{recovery}</bdi>
      </button>
      <button type="button" aria-label="بستن" onClick={chat.dismissStopped}><X size={16}/></button>
    </div>}
    {dictating&&<div className="dictation" role="status">
      <button type="button" className="cancel-dictation" onClick={()=>{
        voice.cancel()
        field.current?.focus({preventScroll:true})
      }} aria-label="لغو دیکته"><X size={18}/></button>
      <span className="transcript" dir={textDirection(voice.partial)}>{voice.partial||status[voice.activity]}</span>
      <span className="dictation-meter" aria-hidden="true"><i/><i/><i/><i/><i/></span>
    </div>}
    <form className="composer" onSubmit={event=>{event.preventDefault();submit()}}>
      {busy?<button key="stop" type="button" className="stop-turn" aria-label="توقف پاسخ" onClick={event=>{
        // A second tap can hit Stop before the new icon has registered.
        if(event.detail>0&&performance.now()-sentAt.current<250)return
        chat.stop()
        field.current?.focus({preventScroll:true})
      }}><Square size={15} fill="currentColor"/></button>
      :<button key="send" type="submit" className="send-message" aria-label="ارسال پیام"
        onClick={event=>{if(event.detail>0)sentAt.current=performance.now()}}
        disabled={dictating||!thread.draft.trim()}>
        <ArrowUp size={21}/>
      </button>}
      <textarea dir={textDirection(thread.draft)} ref={field} rows={1} value={thread.draft}
        onCompositionStart={()=>{composing.current=true}}
        onCompositionEnd={()=>{composing.current=false}}
        onBlur={()=>{composing.current=false}}
        onKeyDown={event=>{
          if(composing.current||event.nativeEvent.isComposing||event.nativeEvent.keyCode===229)return
          if(event.key==='Enter'&&!event.shiftKey){
            event.preventDefault()
            submit()
          }
        }}
        onChange={event=>setDraft(event.target.value)} aria-label="پیام"
        placeholder={'پیام به '+pal.name} enterKeyHint="send"/>
      <button className="add-tools" type="button" disabled={dictating}
        aria-label="ابزارهای گفت‌وگو" aria-haspopup="dialog" onClick={e=>actions(e.currentTarget)}>
        <Plus size={22} strokeWidth={1.85}/>
      </button>
    </form>
    {dictating?<button key="finish" type="button" className="round finish-dictation" aria-label="پایان دیکته و درج متن"
      disabled={voice.activity!=='listening'} onClick={voice.finish}>
      {voice.activity==='listening'?<Check size={20}/>:<LoaderCircle className="spin" size={18}/>}
    </button>:<button key="mic" type="button" className="round dictate" disabled={!!busy}
      aria-label="تبدیل گفتار به متن" title="دیکتهٔ پیام" onClick={()=>chat.dictate(()=>{inserted.current=true})}>
      <Mic size={21} strokeWidth={1.9}/>
    </button>}
  </div>
}

export function Chat(props:ChatProps){
  const {chat,still,pal,behavior}=props
  const {thread,busy,voice,send,target}=chat
  const scroll=useRef<HTMLDivElement>(null)
  const field=useRef<HTMLTextAreaElement>(null)
  const inserting=useRef(false)
  function insert(){
    inserting.current=true
    chat.setDraft(prompts.appointment)
    field.current?.focus({preventScroll:true})
  }
  // Place the caret in the commit that inserts the sample. A later animation
  // frame could overwrite a selection already made by the person editing it.
  useLayoutEffect(()=>{
    if(!inserting.current)return
    inserting.current=false
    const input=field.current
    if(input&&input.value===prompts.appointment)input.setSelectionRange(input.value.length,input.value.length)
  },[thread.draft])
  const tail=useRef<HTMLDivElement>(null)
  const [aboveEnd,showDown]=useState(false)
  const empty=!thread.turns.length&&!busy
  const lastCount=useRef(thread.turns.length)
  useLayoutEffect(()=>{
    const view=scroll.current!
    function updateJump(){
      showDown(view.scrollHeight-view.scrollTop-view.clientHeight>120)
    }
    // Dictation, reminders and a multi-line draft all resize the viewport.
    const observer=new ResizeObserver(updateJump)
    observer.observe(view)
    view.addEventListener('scroll',updateJump)
    return ()=>{
      observer.disconnect()
      view.removeEventListener('scroll',updateJump)
    }
  },[])
  useLayoutEffect(()=>{
    const view=scroll.current!
    const item=tail.current
    if(!item)return
    const newMessage=lastCount.current!==thread.turns.length
    lastCount.current=thread.turns.length
    // On short screens the tour's next control can sit below a tall reply.
    const showPlan=props.guided&&item.querySelector('.plan-actions')
    // A linked reply and the start of a long turn must clear the fade.
    const inset=parseFloat(getComputedStyle(view).scrollPaddingTop)||0
    const showStart=target!==undefined||(!showPlan&&item.clientHeight>view.clientHeight-inset)
    const top=showStart?Math.max(0,item.offsetTop-inset):view.scrollHeight
    view.scrollTo({top,behavior:!still&&(newMessage||busy)?'smooth':'instant'})
    showDown(view.scrollHeight-view.scrollTop-view.clientHeight>120)
  },[thread.id,thread.turns.length,busy?.turn,target])
  return <div className="chat-view" data-guided={props.guided} data-prompt={empty&&!props.guided}>
    <div className="chat-log" ref={scroll} role="log" aria-label="گفت‌وگو" aria-relevant="additions">
      {empty&&<Suggestions {...props} insert={insert}/>}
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
            <Answer reply={answer} ask={send} next={latest} behavior={behavior} busy={!!busy||chat.dictating}>
              <PlanButton links={props.calendar} turn={thread.turns[i]} index={i}/>
            </Answer>
            <div className="reply-tools">
              <button type="button" className="save-reply" aria-label="ذخیره در کتابخانه"
                aria-pressed={!!savedAt} onClick={()=>chat.bookmark(thread.id,i)}>
                <Bookmark size={17} fill={savedAt?'currentColor':'none'}/>
              </button>
              {latest&&!voice.muted&&<button type="button" className="play-reply" disabled={chat.dictating}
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
        <div className="typing"><Thinking label={status[busy.phase]} still={still}/></div>
      </div>}
    </div>
    {!empty&&aboveEnd&&<button className="round scroll-end" aria-label="رفتن به آخر گفت‌وگو" type="button"
      onClick={()=>scroll.current?.scrollTo({top:scroll.current.scrollHeight,behavior:still?'instant':'smooth'})}>
      <ArrowDown size={20}/></button>}
    {voice.error&&<div className="voice-error" role="alert">{voice.error}
      <button type="button" onClick={()=>{
        voice.cancel()
        field.current?.focus({preventScroll:true})
      }} aria-label="بستن پیام صدا"><X size={17}/></button>
    </div>}
    {props.guided&&chat.last&&!chat.last.answer.plan&&chat.last.answer.calendarDay===undefined&&
      <div className="guide-finish"><Coach skip={props.skip} next={props.skip} last>
        با گوشیِ بالای صفحه تماس بگیر. با میکروفون پایین پیامت رو بنویس و بعد بفرست.
      </Coach></div>}
    <Composer {...props} field={field}/>
  </div>
}
