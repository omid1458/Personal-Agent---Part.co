import {useId,useLayoutEffect,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react'
import {motion} from 'motion/react'
import {
  AudioLines,ChevronRight,Lightbulb,MessageCircle,Newspaper,NotebookPen,
  Plus,Search,Shapes,SquareCheck
} from 'lucide-react'
import {ArtworkMenu,type Controls} from '../Menus'
import {colors} from '../companions'
import {Poster} from '../art/Poster'
import {Stage} from '../art/Stage'
import type {Setup} from '../duo/useSetup'
import {useConversation} from './useConversation'
import {sections,titles,useWorkspace,type Section} from './workspace'
import {History,NewChat,SearchChats} from './History'
import {AgentSettings} from './AgentSettings'
import {AddTask,Feed,Ideas,Library,Tasks,type SectionProps} from './Sections'
import {Layer} from './Layer'
import {Chat} from './Chat'
import {Talk} from './Talk'

const icons={inbox:MessageCircle,feed:Newspaper,ideas:Lightbulb,tasks:SquareCheck,library:Shapes}
type Panel='profile'|'search'|'new'|'actions'|'task'
type Props={
  setup:Setup,still:boolean,controls:Controls,switchLabel:string,visible:boolean,paused:boolean
}

function Hub({data,show}:{data:SectionProps,show:(panel:Panel,trigger:HTMLElement)=>void}){
  const prefix=useId()
  const {chat,work,still}=data
  const {section,visit}=work
  const active=sections.indexOf(section)
  const tabs=useRef<HTMLDivElement>(null)
  const scroller=useRef<HTMLDivElement>(null)
  const positions=work.scrollPositions
  const unread=chat.threads.some(t=>t.unread&&work.options(t.agent).notify)
  useLayoutEffect(()=>{
    const list=scroller.current!
    list.scrollTop=positions.current[section]??0
    if(document.activeElement===document.body)list.querySelector('h1')?.focus({preventScroll:true})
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
    visit(sections[next])
    tabs.current?.querySelectorAll('button')[next]?.focus({preventScroll:true})
  }
  function page(){
    switch(section){
      case 'inbox':return <History {...data}/>
      case 'feed':return <Feed {...data}/>
      case 'ideas':return <Ideas {...data}/>
      case 'tasks':return <Tasks {...data} create={trigger=>show('task',trigger)}/>
      case 'library':return <Library {...data}/>
    }
  }
  return <div className="history-view">
    <div className="hub-nav" role="tablist" aria-label="بخش‌های آوا" ref={tabs} onKeyDown={move}>
      <motion.div className="nav-indicator" aria-hidden initial={false}
        animate={{x:-100*active+'%'}} transition={still?{duration:0}:{type:'spring',stiffness:440,damping:35,mass:.82}}/>
      {sections.map(item=>{
        const Icon=icons[item]
        const selected=section===item
        return <button type="button" key={item} role="tab" data-tab={item} id={prefix+item} title={titles[item]}
          aria-label={titles[item]} aria-selected={selected} aria-controls={prefix+'-panel'}
          tabIndex={selected?0:-1} onClick={()=>{
            if(selected)scroller.current?.scrollTo({top:0,behavior:still?'instant':'smooth'})
            else visit(item)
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
      <div className="section-title">
        <h1 tabIndex={-1}>{titles[section]}</h1>
        {section==='inbox'&&<div className="inbox-actions">
          <button type="button" className="round open-search" onClick={e=>show('search',e.currentTarget)} aria-label="جست‌وجو در گفت‌وگوها">
            <Search size={20}/></button>
          <button type="button" className="round new-chat" aria-label="گفت‌وگوی تازه" onClick={e=>show('new',e.currentTarget)}>
            <Plus size={23}/></button>
        </div>}
      </div>
      {page()}
    </motion.div>
  </div>
}

export function Conversation({setup,still,controls,switchLabel,visible,paused}:Props){
  const [panel,setPanel]=useState<Panel>()
  const chat=useConversation(visible&&!paused&&!panel,setup.friends.index)
  const work=useWorkspace()
  const screen=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLElement|null>(null)
  const {pals}=setup.friends
  const agent=chat.thread.agent
  const pal=pals[agent]
  const palette=colors[pal.color]
  const hub=chat.mode==='history'
  const state={chat,work,pals,still:still||!!panel}
  const behavior=work.options(agent)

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
      root.querySelector('h1')?.focus({preventScroll:true})
    }
  },[chat.mode,chat.thread.id,panel,visible])

  if(!visible)return null

  function show(next:Panel,button?:HTMLElement){
    if(!panel)trigger.current=button??null
    chat.voice.cancel()
    work.showAdded(undefined)
    setPanel(next)
  }
  function close(){setPanel(undefined)}
  function openHub(section:Section,taskId?:number){
    work.visit(section,taskId)
    chat.open('history')
    close()
  }
  const style={'--dye':palette.ink,'--tip':palette.tip,'--paper':palette.paper} as CSSProperties
  const identity=<button type="button" className="open-profile" aria-label={'تنظیمات دستیار '+pal.name}
    onClick={event=>show('profile',event.currentTarget)}>
    <span className="header-portrait" data-color={pal.color}>
      {hub?<Stage id="friends" pal={pal} still={state.still} compact expression="idle"/>:<Poster look={pal}/>}
    </span>
    <bdi>{pal.name}</bdi>
  </button>

  return <div ref={screen} className="conversation" data-mode={chat.mode} data-activity={chat.activity} style={style}>
    <div className="conversation-content" inert={!!panel}>
      <ArtworkMenu controls={controls} still={still} switchLabel={switchLabel}>
        {hub?<button type="button" aria-label="بازگشت به مکالمه" className="round history-back" onClick={chat.back}>
          <ChevronRight size={23}/></button>:<button type="button" className="round open-history"
          aria-label={work.section==='inbox'?'فهرست گفت‌وگوها':'بازگشت به '+titles[work.section]}
          onClick={()=>openHub(work.section)}>
          <ChevronRight size={23}/></button>}
        {hub?identity:<h1 tabIndex={-1}>{identity}</h1>}
      </ArtworkMenu>
      <motion.div key={chat.mode} className="conversation-pane"
        initial={still?false:{opacity:0,x:hub?30:-23}} animate={{opacity:1,x:0}}
        transition={{duration:.25,ease:[.22,.75,.24,1]}}>
        {hub?<Hub data={state} show={show}/>:chat.mode==='talk'?
          <Talk chat={chat} pal={pal} still={state.still} behavior={behavior}/>:
          <Chat key={chat.thread.id} chat={chat} pal={pal} nickname={setup.nickname}
            still={state.still} behavior={behavior} actions={button=>show('actions',button)}/>}
      </motion.div>
      {work.added&&<motion.div role="status" className="task-toast"
        initial={still?false:{opacity:0,y:-8}} animate={{opacity:1,y:0}}>
        <span>کار اضافه شد</span>
        <button type="button" onClick={()=>openHub('tasks',work.added?.id)}>دیدن در کارها</button>
      </motion.div>}
    </div>
    {panel==='profile'&&<AgentSettings friends={setup.friends} agent={agent} work={work} close={close} still={still}/>}
    {panel==='search'&&<SearchChats {...state} still={still} close={close}/>}
    {panel==='new'&&<NewChat {...state} still={still} close={close}/>}
    {panel==='task'&&<AddTask {...state} still={still} close={close}/>}
    {panel==='actions'&&<Layer title="ابزارهای گفت‌وگو" className="quick-actions" still={still} close={close}>
      <button type="button" onClick={()=>{chat.open('talk');close()}}><AudioLines/>شروع مکالمهٔ صوتی</button>
      <button type="button" onClick={()=>openHub('ideas')}><Lightbulb/>ایده‌های دستیار</button>
      <button type="button" onClick={()=>show('task')}><SquareCheck/>کار جدید</button>
      <button type="button" onClick={()=>{work.showCollection('notes');openHub('library')}}><NotebookPen/>یادداشت‌های من</button>
      <button type="button" onClick={()=>show('new')}><MessageCircle/>گفت‌وگوی تازه</button>
    </Layer>}
  </div>
}
