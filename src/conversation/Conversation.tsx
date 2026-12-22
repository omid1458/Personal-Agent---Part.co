import {useId,useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react'
import {motion} from 'motion/react'
import {
  AudioLines,Bell,CalendarDays,ChevronRight,Lightbulb,MessageCircle,Newspaper,NotebookPen,
  Plus,Search,Shapes,Sparkles,SquareCheck,X
} from 'lucide-react'
import {ArtworkMenu,type Controls} from '../Menus'
import {colors,type Pal} from '../companions'
import {Brand} from '../EntryParts'
import {Creator} from './Creator'
import {Poster} from '../art/Poster'
import {Stage} from '../art/Stage'
import type {Setup,Variant} from '../duo/useSetup'
import {useConversation} from './useConversation'
import {sections,titles,useWorkspace,type Section} from './workspace'
import {History,SearchChats} from './History'
import {AgentSettings} from './AgentSettings'
import {Feed,Ideas,Library,Tasks,type SectionProps} from './Sections'
import {Calendar,CalendarActions,CalendarDock} from '../calendar/Calendar'
import {CalendarSheets} from '../calendar/CalendarSheets'
import {newTask,type CalendarSheet,type OpenSheet} from '../calendar/actions'
import {type Task} from '../calendar/schedule'
import type {Period} from '../calendar/usePlanner'
import {timeLabel} from '../calendar/DateGrid'
import {Layer} from './Layer'
import {Chat} from './Chat'
import {Talk} from './Talk'

const icons={inbox:MessageCircle,feed:Newspaper,calendar:CalendarDays,ideas:Lightbulb,tasks:SquareCheck,library:Shapes}
type Panel='profile'|'search'|'new'|'actions'|'calendar'
type Guide='plus'|{threadId:number}
type Props={
  setEditor:(id:Variant|null)=>void
  setup:Setup,still:boolean,controls:Controls,switchLabel:string,visible:boolean,paused:boolean
}

type HubProps={
  data:SectionProps
  open:OpenSheet
  pal:Pal
  show:(panel:Panel,trigger:HTMLElement)=>void
  guided:boolean
  skip:()=>void
}

function Hub({data,show,guided,skip,open,pal}:HubProps){
  const prefix=useId()
  const {chat,work,still}=data
  const {section,visit}=work
  const active=sections.indexOf(section)
  const first=!data.pals.length
  const hintId=useId()
  const tabs=useRef<HTMLDivElement>(null)
  const scroller=useRef<HTMLDivElement>(null)
  const positions=work.scrollPositions
  const unread=chat.threads.some(t=>t.unread&&work.options(t.agent).notify)
  useLayoutEffect(()=>{
    const list=scroller.current!
    list.scrollTop=positions.current[section]??0
    if(document.activeElement===document.body)list.closest('.conversation-content')?.querySelector('h1')?.focus({preventScroll:true})
    return ()=>{positions.current[section]=list.scrollTop}
  },[section])
  useLayoutEffect(()=>{
    if(section!=='tasks'||!work.taskTarget)return
    const item=scroller.current?.querySelector<HTMLElement>('.task-line[data-located=true]')
    if(!item)return
    item.scrollIntoView({block:'nearest'})
    item.querySelector('button')?.focus({preventScroll:true})
  },[section,work.taskTarget])
  function move(event:KeyboardEvent){
    const keys:Record<string,number>={
      ArrowLeft:(active+1)%sections.length,ArrowRight:(active+sections.length-1)%sections.length,
      Home:0,End:sections.length-1
    }
    const next=keys[event.key]
    if(next===undefined)return
    event.preventDefault()
    if(guided)skip()
    visit(sections[next])
    tabs.current?.querySelectorAll('button')[next]?.focus({preventScroll:true})
  }
  function page(){
    if(section==='calendar')return <Calendar {...data} open={open}/>
    if(section==='tasks')return <Tasks {...data}
      create={trigger=>open(newTask(work.planner.day),trigger)}
      inspect={(item,trigger)=>open({type:'details',item},trigger)}/>
    if(first){
      const Icon=icons[section]
      return <div className="blank-workspace">
        <div className="empty-emblem" aria-hidden>
          <Icon size={45} strokeWidth={1.6}/>
          <Sparkles size={26} fill="currentColor"/>
        </div>
        {section==='inbox'?<>
          <h2>هنوز گفت‌وگویی نداری</h2>
          {!guided&&<p>با دکمهٔ + اولین دستیار خودت را بساز.</p>}
        </>:<>
          <h2>اول یک دستیار بساز</h2>
          <button type="button" className="blank-create" onClick={e=>show('new',e.currentTarget)}>
            <Plus size={19}/>ساخت دستیار
          </button>
        </>}
      </div>
    }
    switch(section){
      case 'inbox':return <History {...data}/>
      case 'feed':return <Feed {...data}/>
      case 'ideas':return <Ideas {...data}/>
      case 'library':return <Library {...data}/>
    }
  }
  return <div className="history-view" data-guide={guided}>
    <div className="hub-nav" role="tablist" aria-label="بخش‌های آوا" ref={tabs} onKeyDown={move}
      style={{'--tabs':sections.length} as CSSProperties}>
      <motion.div className="nav-indicator" aria-hidden initial={false}
        animate={{x:-100*active+'%'}} transition={still?{duration:0}:{type:'spring',stiffness:440,damping:35,mass:.82}}/>
      {sections.map(item=>{
        const Icon=icons[item]
        const selected=section===item
        return <button type="button" key={item} role="tab" data-tab={item} id={prefix+item} title={titles[item]}
          aria-label={titles[item]} aria-selected={selected} aria-controls={prefix+'-panel'}
          tabIndex={selected?0:-1} onClick={()=>{
            if(selected)scroller.current?.scrollTo({top:0,behavior:still?'instant':'smooth'})
            else {if(guided)skip();visit(item)}
          }}>
          <motion.span initial={false} animate={{scale:selected&&!still?1.07:1}}
            transition={{type:'spring',stiffness:520,damping:21}}>
            <Icon size={23} strokeWidth={selected?2.12:1.75} aria-hidden/>
            {item==='inbox'&&unread&&<i className="unread-dot"/>}
          </motion.span>
        </button>
      })}
    </div>
    <motion.div key={section} ref={scroller} className="hub-scroll" data-section={section}
      role="tabpanel" id={prefix+'-panel'} aria-labelledby={prefix+section} tabIndex={0}
      initial={still?false:{opacity:.12,x:work.direction*36}}
      animate={{x:0,opacity:1}} transition={{duration:.26,ease:[.22,.75,.22,1]}}>
      {section!=='calendar'&&<div className="section-title">
        <h1 tabIndex={-1}>{titles[section]}</h1>
        {section==='inbox'&&<div className="inbox-actions">
          {!first&&<button type="button" className="round open-search" onClick={e=>show('search',e.currentTarget)} aria-label="جست‌وجو در گفت‌وگوها">
            <Search size={20}/></button>}
          <button type="button" className="round new-chat" aria-label="ساخت دستیار"
            aria-describedby={guided?hintId:undefined} onClick={e=>show('new',e.currentTarget)}>
            <Plus size={24} aria-hidden/>
          </button>
          {guided&&<motion.aside className="tour-tip" aria-label="راهنمای ساخت دستیار"
            initial={still?false:{y:-9,scale:.94,opacity:0}} animate={{y:0,scale:1,opacity:1}}
            transition={{type:'spring',stiffness:305,damping:25,delay:.15}}>
            <p id={hintId}>برای ساخت اولین دستیار، روی <bdi>+</bdi> بزن.</p>
            <button type="button" onClick={skip}>رد کردن تور</button>
          </motion.aside>}
        </div>}
      </div>}
      {page()}
    </motion.div>
    {section==='calendar'&&<CalendarDock work={work} open={open} pal={pal}/>}
  </div>
}

export function Conversation({setup,still,controls,switchLabel,visible,paused,setEditor}:Props){
  const [panel,setPanel]=useState<Panel|undefined>(setup.start==='direct'?'new':undefined)
  const [guide,setGuide]=useState<Guide|undefined>(setup.start==='tour'?'plus':undefined)
  const [sheet,setSheet]=useState<CalendarSheet>()
  const work=useWorkspace(setup.variant,setup.nickname)
  const {planner}=work
  const chat=useConversation(visible&&!paused&&!panel,planner)
  const screen=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLElement|null>(null)
  const pals=work.agents.map(item=>item.profile)
  const agent=chat.thread.agent
  const pal=pals[agent]
  const palette=colors[pal?.color??setup.mascot.color]
  const hub=!pal||chat.mode==='history'
  const inCalendar=hub&&work.section==='calendar'
  const state={chat,work,pals,still:still||!!panel}
  const behavior=work.options(agent)
  const creating=panel==='new'

  useLayoutEffect(()=>{
    if(!creating)return
    setEditor(setup.variant)
    return ()=>setEditor(null)
  },[creating,setup.variant,setEditor])
  useLayoutEffect(()=>{
    if(guide&&guide!=='plus'&&(chat.last||chat.mode!=='chat'||guide.threadId!==chat.thread.id)){
      setGuide(undefined)
    }
  },[guide,chat.last,chat.mode,chat.thread.id])

  useLayoutEffect(()=>{
    const root=screen.current
    if(!root||panel)return
    const focus=trigger.current
    trigger.current=null
    if(focus?.isConnected){
      focus.focus({preventScroll:true})
      return
    }
    if(document.activeElement===document.body||root.contains(document.activeElement)){
      const selector=guide==='plus'?'.new-chat':'h1'
      root.querySelector<HTMLElement>(selector)?.focus({preventScroll:true})
    }
  },[chat.mode,chat.thread.id,panel,visible])

  if(!visible)return null

  function show(next:Panel,button?:HTMLElement){
    if(!panel)trigger.current=button??null
    chat.voice.cancel()
    work.showAdded(undefined)
    setPanel(next)
  }
  function close(){
    setPanel(undefined)
    setSheet(undefined)
  }
  const open:OpenSheet=(next,button)=>{
    setSheet(next)
    show('calendar',button)
  }
  function skipGuide(){
    const target=guide==='plus'?'.new-chat':'.composer textarea'
    setGuide(undefined)
    screen.current?.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
  }
  function create(profile:Pal){
    const index=work.addAgent(profile)
    trigger.current=null
    work.visit('inbox')
    const threadId=chat.create(index)
    setGuide(guide==='plus'?{threadId}:undefined)
    close()
  }
  function openHub(section:Section,taskId?:number){
    work.visit(section,taskId)
    chat.open('history')
    close()
  }
  function visit(date:number,period?:Period,itemId?:number){
    if(period)planner.setPeriod(period)
    planner.showDay(date,itemId)
    work.scrollPositions.current.calendar=0
    screen.current?.querySelector('.hub-scroll[data-section=calendar]')?.scrollTo(0,0)
    trigger.current=null
    openHub('calendar')
  }
  function saved(item:Task){
    if(inCalendar){
      visit(item.date,undefined,item.id)
      return
    }
    if(hub&&work.section==='tasks'&&item.kind!=='event')work.locate(item.id)
    else work.showAdded(item)
    close()
  }
  const links={work,agent,threadId:chat.thread.id,open,visit}
  const {reminder}=planner
  const style={'--dye':palette.ink,'--tip':palette.tip,'--paper':palette.paper} as CSSProperties
  const identity=pal&&<button type="button" className="open-profile" aria-label={'تنظیمات دستیار '+pal.name}
    onClick={event=>show('profile',event.currentTarget)}>
    <span className="header-portrait" data-color={pal.color}>
      {hub?<Stage id="friends" pal={pal} still={state.still} compact expression="idle"/>:<Poster look={pal}/>}
    </span>
    <bdi>{pal.name}</bdi>
  </button>

  return <div ref={screen} className="conversation" data-empty={!pal} data-mode={chat.mode} data-activity={chat.activity}
    data-calendar={inCalendar}
    style={style} onKeyDown={event=>{
      if(event.key==='Escape'&&guide&&!panel&&!event.defaultPrevented)skipGuide()
    }}>
    <div className="conversation-content" inert={!!panel}>
      <ArtworkMenu controls={controls} still={still} switchLabel={switchLabel}
        openCalendar={hub?undefined:()=>openHub('calendar')}>
        {!pal&&!inCalendar?<Brand mark={false}/>:hub?<button type="button"
          aria-label={pal?'بازگشت به مکالمه':'بازگشت به گفت‌وگوها'} className="round history-back"
          onClick={pal?chat.back:()=>work.visit('inbox')}>
          <ChevronRight size={23}/></button>:<button type="button" className="round open-history"
          aria-label={work.section==='inbox'?'فهرست گفت‌وگوها':'بازگشت به '+titles[work.section]}
          onClick={()=>openHub(work.section)}>
          <ChevronRight size={23}/></button>}
        {inCalendar?<><h1 tabIndex={-1}>تقویم</h1><CalendarActions work={work} open={open}/></>:
          hub?identity:<h1 tabIndex={-1}>{identity}</h1>}
      </ArtworkMenu>
      <motion.div key={chat.mode} className="conversation-pane"
        initial={still?false:{opacity:0,x:hub?30:-23}} animate={{opacity:1,x:0}}
        transition={{duration:.25,ease:[.22,.75,.24,1]}}>
        {hub?<Hub data={state} show={show} guided={guide==='plus'} skip={skipGuide}
          pal={pal??setup.mascot} open={open}/>:chat.mode==='talk'?
          <Talk chat={chat} pal={pal} still={state.still} behavior={behavior} calendar={links}/>:
          <Chat key={chat.thread.id} chat={chat} pal={pal} nickname={setup.nickname} calendar={links}
            guided={!!guide&&guide!=='plus'&&guide.threadId===chat.thread.id} skip={skipGuide}
            still={state.still} behavior={behavior} actions={button=>show('actions',button)}/>}
      </motion.div>
      {reminder?<motion.div role="status" className="task-toast cal-reminder"
        initial={still?false:{opacity:0,y:-8}} animate={{opacity:1,y:0}}>
        <Bell size={18}/><button type="button" onClick={()=>{
          planner.dismissReminder()
          visit(reminder.date,undefined,reminder.id)
        }}>یادآور · {timeLabel(reminder)}<bdi>{reminder.title}</bdi></button>
        <button type="button" aria-label="بستن یادآور" onClick={planner.dismissReminder}><X size={17}/></button>
      </motion.div>:work.added&&<motion.div role="status" className="task-toast"
        initial={still?false:{opacity:0,y:-8}} animate={{opacity:1,y:0}}>
        <span>{work.added.kind==='event'?'رویداد ثبت شد':'کار ثبت شد'}</span>
        {work.added.storyId!==undefined?
          <button type="button" onClick={()=>openHub('tasks',work.added?.id)}>دیدن در کارها</button>:
          <button type="button" onClick={()=>visit(work.added!.date,undefined,work.added!.id)}>دیدن در تقویم</button>}
      </motion.div>}
    </div>
    {pal&&panel==='profile'&&<AgentSettings agent={agent} work={work} close={close} still={still}/>}
    {panel==='search'&&<SearchChats {...state} still={still} close={close}/>}
    {creating&&<Creator variant={setup.variant} close={close} create={create} still={still}/>}
    {panel==='calendar'&&sheet&&<CalendarSheets {...state} still={still} sheet={sheet} open={open}
      mascot={setup.mascot} close={close} saved={saved} visit={(date,id)=>visit(date,undefined,id)}/>}
    {panel==='actions'&&<Layer title="ابزارهای گفت‌وگو" className="quick-actions" still={still} close={close}>
      <button type="button" onClick={()=>{chat.open('talk');close()}}><AudioLines/>شروع مکالمهٔ صوتی</button>
      <button type="button" onClick={()=>openHub('ideas')}><Lightbulb/>ایده‌های دستیار</button>
      <button type="button" onClick={()=>open(newTask(planner.day,agent))}><SquareCheck/>کار جدید</button>
      <button type="button" onClick={()=>{work.showCollection('notes');openHub('library')}}><NotebookPen/>یادداشت‌های من</button>
      <button type="button" onClick={()=>{chat.create(agent);close()}}><MessageCircle/>گفت‌وگوی تازه</button>
      <button type="button" onClick={()=>show('new')}><Plus/>ساخت دستیار</button>
    </Layer>}
  </div>
}
