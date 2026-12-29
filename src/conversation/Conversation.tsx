import {PermissionDialog} from '../duo/PermissionDialog'
import {ToastStack,type Toast} from './ToastStack'
import {reminderKey} from '../calendar/reminders'
import {Scene,ScreenBoundary} from './Scenes'
import {ClimateContext,calm} from '../art/climate'
import {saveSession} from '../duo/session'
import {useId,useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {motion} from 'motion/react'
import {
  AudioLines,CalendarDays,ChevronRight,Lightbulb,MessageCircle,Newspaper,NotebookPen,Phone,
  Plus,Search,Sparkles,SquareCheck
} from '../icons'
import {AgentMenu} from './AgentMenu'
import {AccountPhoto,UserProfile} from './UserProfile'
import {colors,type Pal} from '../companions'
import {Creator} from './Creator'
import {AppGrid,DailySheet,Home,LibraryIcon,tools} from './Home'
import {NotificationBell,NotificationCenter,notificationEntries} from './NotificationCenter'
import {Dock} from './Dock'
import {Presence} from './Presence'
import {dockSteps,TourDock} from './Tour'
import type {Setup,Variant} from '../duo/useSetup'
import {useConversation} from './useConversation'
import {titles,toolsEnabled,useWorkspace,type Section} from './workspace'
import {History,SearchChats,hasMessages} from './History'
import {AgentSettings} from './AgentSettings'
import {Feed,Ideas,Library,Tasks,revealTask,type SectionProps} from './Sections'
import {Calendar,CalendarActions,CalendarDock} from '../calendar/Calendar'
import {CalendarSheets} from '../calendar/CalendarSheets'
import {newTask,type CalendarSheet,type OpenSheet} from '../calendar/actions'
import {type Task} from '../calendar/schedule'
import type {Period} from '../calendar/usePlanner'
import {timeLabel} from '../calendar/DateGrid'
import {Layer} from './Layer'
import {Chat} from './Chat'
import {Talk} from './Talk'

const icons={inbox:MessageCircle,feed:Newspaper,ideas:Lightbulb,tasks:SquareCheck,library:LibraryIcon}
type Panel='menu'|'construction'|'notifications'|'account'|'manage'|'profile'|'search'|'new'|'actions'|'calendar'|'brief'
type Guide='plus'|{threadId:number}
type Props={
  connection?:Toast
  setEditor:(id:Variant|null)=>void
  setup:Setup,still:boolean,signOut:()=>boolean,visible:boolean,paused:boolean
}

type HubProps={
  data:SectionProps
  unreadNotices:number
  menuOpen:boolean
  manage:(index:number,button:HTMLElement)=>void
  dockTour?:number
  guideDock:(step?:number)=>void
  open:OpenSheet
  show:(panel:Panel,trigger:HTMLElement)=>void
  guided:boolean
  skip:()=>void
}

function Hub({data,unreadNotices,menuOpen,show,guided,skip,open,manage,dockTour,guideDock}:HubProps){
  const {chat,work,still}=data
  const {section,visit}=work
  const first=!data.pals.length
  const hintId=useId()
  const scroller=useRef<HTMLDivElement>(null)
  const returnHome=useRef(false)
  const positions=work.scrollPositions
  const isTool=section==='feed'||section==='ideas'||section==='tasks'||section==='library'
  function moveTour(step?:number){
    guideDock(step)
    if(step===undefined){visit('home');return}
    const destination=dockSteps[step][0]
    // Keep the current tab visible while explaining the writing bar.
    if(destination!=='agent'&&destination!==section)visit(destination)
  }
  useLayoutEffect(()=>{
    const list=scroller.current!.querySelector<HTMLElement>('.task-list')??scroller.current!
    // A new calendar target has already been revealed by Calendar's layout effect.
    if(section!=='calendar'||!work.planner.target)list.scrollTop=positions.current[section]??0
    if(returnHome.current&&section==='home'){
      list.querySelector<HTMLButtonElement>('.home-menu-trigger')?.focus({preventScroll:true})
    }else if(document.activeElement===document.body){
      list.closest('.conversation-content')?.querySelector('h1')?.focus({preventScroll:true})
    }
    returnHome.current=false
    return ()=>{positions.current[section]=list.scrollTop}
  },[section])
  useLayoutEffect(()=>{
    if(section!=='tasks'||work.taskTarget===undefined)return
    const button=scroller.current?.querySelector<HTMLButtonElement>('.task-line[data-located=true] .task-check')
    if(button)revealTask(button)
  },[section,work.taskTarget])
  function page(){
    if(section==='home')return <Home data={data} open={open}
      avatar={<AccountPhoto account={work.account}/>} unread={unreadNotices}
      menuOpen={menuOpen} menu={button=>show('menu',button)}
      brief={button=>show('brief',button)}/>
    if(section==='apps')return <AppGrid work={work} settings={
      <button type="button" onClick={e=>show('account',e.currentTarget)}>
        <strong>پروفایل من</strong>
        <span><bdi>{work.account.nickname}</bdi>{work.account.role&&<> · <bdi>{work.account.role}</bdi></>}</span>
      </button>}/>
    if(section==='calendar')return <Calendar {...data} open={open}/>
    if(section==='tasks')return <Tasks {...data}
      inspect={(item,trigger)=>open({type:'details',item},trigger)}/>
    if(section==='library')return <Library {...data}/>
    if(section==='inbox'&&(!first||chat.threads.some(hasMessages))){
      return <History {...data} manage={manage}/>
    }
    if(first){
      const Icon=icons[section]
      return <div className="blank-workspace">
        <div className="empty-emblem" aria-hidden>
          <Icon size={45} strokeWidth={1.6}/>
          <Sparkles size={26} fill="currentColor"/>
        </div>
        {section==='inbox'?<>
          <h2>هنوز دستیاری نداری</h2>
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
      case 'feed':return <Feed {...data}/>
      case 'ideas':return <Ideas {...data}/>
    }
  }
  return <div className="history-view" data-guide={guided}>
    <motion.div key={section} ref={scroller} className={section==='calendar'?'hub-scroll cal-page':'hub-scroll'} data-section={section}
      role="region" aria-label={titles[section]} tabIndex={section==='tasks'?-1:0} data-secondary={isTool}
      onScroll={isTool?event=>event.currentTarget.toggleAttribute('data-scrolled',event.currentTarget.scrollTop>8):undefined}
      initial={still||document.documentElement.hasAttribute('data-launch')?false:{opacity:.12,x:work.direction*36}}
      animate={{x:0,opacity:1}} transition={{duration:.26,ease:[.22,.75,.22,1]}}>
      {section!=='calendar'&&section!=='home'&&<div className="section-title">
        {isTool&&<button type="button" className="round section-back"
          aria-label={toolsEnabled?'بازگشت به ابزارها':'بازگشت به خانه'} onClick={()=>{
            returnHome.current=!toolsEnabled
            visit(toolsEnabled?'apps':'home')
          }}><ChevronRight size={23} aria-hidden/></button>}
        <h1 tabIndex={-1}>{titles[section]}</h1>
        {section==='tasks'&&<button type="button" className="round add-task" aria-label="کار جدید"
          onClick={event=>open(newTask(work.planner.day),event.currentTarget)}><Plus size={23} aria-hidden/></button>}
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
            <button type="button" onClick={()=>{skip();visit('home')}}>رد کردن تور</button>
          </motion.aside>}
        </div>}
      </div>}
      {page()}
    </motion.div>
    <Dock data={data} manage={manage}
      construction={button=>show('construction',button)} navigate={tab=>{
      if(guided)skip()
      visit(tab)
    }}
      top={()=>scroller.current?.scrollTo({top:0,behavior:still?'instant':'smooth'})}/>
    {dockTour!==undefined&&<TourDock step={dockTour} move={moveTour}/>}
    {section==='calendar'&&<CalendarDock open={open}/>}
  </div>
}

export function Conversation({setup,still,signOut,visible,paused,setEditor,connection}:Props){
  const [targetAgent,target]=useState(0)
  const [temporary,setTemporary]=useState(false)
  const [panel,setPanel]=useState<Panel>()
  const [guide,setGuide]=useState<Guide|undefined>(setup.start==='tour'?'plus':undefined)
  const [sheet,setSheet]=useState<CalendarSheet>()
  const [dockTour,guideDock]=useState<number>()
  const work=useWorkspace(setup.variant,setup.nickname,setup.start==='tour',setup.session)
  const {planner}=work
  const chat=useConversation(visible&&!paused&&!panel,planner,work.voiceFor,setup.session?.active)
  const screen=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLElement|null>(null)
  const pals=work.agents.map(item=>item.profile)
  const agent=chat.thread.agent
  const pal=pals[agent]??setup.mascot
  const primary=pals[work.mainAgent]
  const hub=chat.mode==='history'
  const palette=colors[(hub?primary:pal)?.color??setup.mascot.color]
  const inCalendar=hub&&work.section==='calendar'
  const inHome=hub&&work.section==='home'
  const talk=!hub&&chat.mode==='talk'
  const guided=!!guide&&guide!=='plus'&&guide.threadId===chat.thread.id
  const state={chat,work,pals,mascot:setup.mascot,still:still||!!panel}
  const notices=inHome?notificationEntries(state):[]
  const unreadNotices=notices.filter(row=>row.unread).length
  const behavior=work.options(agent)
  const creating=panel==='new'

  useLayoutEffect(()=>{
    if(!creating)return
    setEditor(setup.variant)
    return ()=>setEditor(null)
  },[creating,setup.variant,setEditor])
  useLayoutEffect(()=>{
    if(guide&&guide!=='plus'&&(chat.mode!=='chat'||guide.threadId!==chat.thread.id||chat.thread.turns.length>1)){
      setGuide(undefined)
    }
  },[guide,chat.thread.turns.length,chat.mode,chat.thread.id])
  useLayoutEffect(()=>{
    const saved=saveSession(setup.variant,{
      ...work.account,calendarOwner:work.calendarOwner,mainAgent:work.mainAgent,defaultVoice:work.defaultVoice,
      agents:work.agents.map(({profile,original})=>({profile,original})),preferences:work.preferences,active:agent
    })
    setTemporary(!saved)
  },[setup.variant,work.account,work.calendarOwner,work.mainAgent,work.defaultVoice,work.agents,work.preferences,agent])
  useLayoutEffect(()=>{
    // A user can also change sections by tapping a widget or the tab itself.
    const destination=dockSteps.findIndex(([slot])=>slot===work.section)
    guideDock(step=>step!==undefined&&hub&&destination>=0?destination:undefined)
  },[hub,work.section])

  useLayoutEffect(()=>{
    const root=screen.current
    if(!root||panel)return
    const focus=trigger.current
    trigger.current=null
    if(work.section==='tasks'&&work.taskTarget!==undefined&&!focus){
      const task=root.querySelector<HTMLButtonElement>('.task-line[data-located=true] .task-check')
      if(task){
        revealTask(task)
        return
      }
    }
    if(focus?.isConnected){
      focus.focus({preventScroll:true})
      if(focus.matches('.manage-agent,.new-chat'))focus.scrollIntoView({block:'nearest'})
      return
    }
    if(document.activeElement?.matches('.cal-summary')&&root.contains(document.activeElement))return
    if(document.activeElement===document.body||root.contains(document.activeElement)){
      const selector=guide==='plus'?'.new-chat':'h1'
      root.querySelector<HTMLElement>(selector)?.focus({preventScroll:true})
    }
  },[chat.mode,chat.thread.id,panel,visible])

  if(!visible)return null

  function show(next:Panel,button?:HTMLElement){
    if(!panel)trigger.current=button??null
    chat.voice.cancel()
    setPanel(next)
  }
  function manage(index:number,button:HTMLElement){
    target(index)
    show('manage',button)
  }
  function removeAgent(){
    const orbit=trigger.current?.closest<HTMLButtonElement>('.agent-orbit')
    const row=trigger.current?.closest('.agent-row')
    const neighbor=row?.nextElementSibling??row?.previousElementSibling
    trigger.current=orbit??neighbor?.querySelector<HTMLButtonElement>('.manage-agent')??
      screen.current?.querySelector<HTMLButtonElement>('.new-chat')??null
    const main=work.removeAgent(targetAgent)
    chat.removeAgent(targetAgent,main)
    setGuide(undefined)
    guideDock(undefined)
    close()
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
    if(!panel)screen.current?.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
  }
  function create(profile:Pal){
    const index=work.addAgent(profile)
    trigger.current=null
    if(!pals.length&&guide!=='plus'){
      openHub('home')
      return
    }
    work.visit('inbox')
    const threadId=chat.create(index)
    setGuide(guide==='plus'?{threadId}:undefined)
    close()
  }
  function openHub(section:Section,taskId?:number){
    work.visit(section,taskId,!hub)
    chat.open('history')
    close()
  }
  function leaveCalendar(){
    work.visit(work.calendarOrigin.section)
    if(work.calendarOrigin.fromChat)chat.back()
  }
  function visit(date:number,period?:Period,itemId?:number){
    if(guided&&chat.last)guideDock(0)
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
    if(guided&&item.origin){close();return}
    if(hub&&work.section==='tasks'&&item.kind!=='event'){
      trigger.current=null
      work.locate(item.id)
    }else work.confirm(item)
    close()
  }
  const links={work,agent:pals.length?agent:-1,threadId:chat.thread.id,open,visit,tour:guided?skipGuide:undefined}
  const messages:Toast[]=[]
  for(const item of planner.reminders){
    const closeReminder=()=>planner.acknowledge([item])
    messages.push({
      id:reminderKey(item),kind:'reminder',title:'یادآور · '+timeLabel(item),detail:item.title,close:closeReminder,
      action:{name:'دیدن در تقویم',run:()=>{closeReminder();visit(item.date,undefined,item.id)}}
    })
  }
  if(connection)messages.push(connection)
  for(const {itemId,key} of work.confirmations){
    const close=()=>work.dismissConfirmation(key)
    const id='receipt-'+key
    if(itemId===undefined){
      messages.push(temporary?
        {id,kind:'temporary',title:'ذخیره در مرورگر انجام نشد',detail:'تغییرات تا بارگذاری دوباره می‌مانند.',timeout:6500,close}:
        {id,kind:'account',title:'پروفایل ذخیره شد',timeout:4500,close})
      continue
    }
    const item=planner.items.find(entry=>entry.id===itemId)
    if(!item)continue
    const story=item.storyId!==undefined
    messages.push({id,kind:planner.temporary?'temporary':'saved',
      title:planner.temporary?'ثبت موقت در این صفحه':item.kind==='event'?'رویداد ثبت شد':'کار ثبت شد',
      detail:item.title,close,timeout:4500,action:{
        name:story?'دیدن در کارها':'دیدن در تقویم',
        run:()=>{
          close()
          if(story)openHub('tasks',item.id)
          else visit(item.date,undefined,item.id)
        }
      }})
  }
  const style={'--dye':palette.ink,'--tip':palette.tip,'--paper':palette.paper} as CSSProperties
  const selected=pals[targetAgent]

  return <div ref={screen} className="conversation" data-empty={!pals.length&&hub} data-mode={chat.mode} data-activity={chat.activity}
    data-calendar={inCalendar} data-home={inHome} data-turns={chat.thread.turns.length>0}
    style={style} onKeyDown={event=>{
      if(event.key!=='Escape'||panel||event.defaultPrevented)return
      if(guide)skipGuide()
      if(dockTour!==undefined){
        guideDock(undefined)
        screen.current?.querySelector<HTMLElement>('[data-tab][aria-current]')?.focus({preventScroll:true})
      }
    }}>
    <ScreenBoundary home={()=>{trigger.current=null;openHub('home')}}>
    <div className="conversation-content" inert={!!panel}>
      {(!hub||inCalendar)&&<header className="art-trigger">
        {inCalendar?<>
          <button type="button" className="round history-back" onClick={leaveCalendar}
            aria-label={'بازگشت به '+(work.calendarOrigin.fromChat?'مکالمه':titles[work.calendarOrigin.section])}>
            <ChevronRight size={23}/></button>
          <h1 tabIndex={-1}>تقویم</h1>
          <CalendarActions work={work} open={open}/>
        </>:talk?<>
          <button type="button" className="round close-talk" aria-label="بازگشت به چت متنی" onClick={()=>chat.open('chat')}>
            <ChevronRight size={22}/></button>
          <h1 tabIndex={-1} className="talk-title"><AudioLines size={17}/>تماس صوتی</h1>
        </>:<>
          <button type="button" className="round open-history" aria-label={'بازگشت به '+titles[work.section]}
            onClick={()=>openHub(work.section)}><ChevronRight size={23}/></button>
          <Presence key={chat.thread.id} chat={chat} pal={pal} still={state.still} hasProfile={!!pals.length}
            saved={messages.some(row=>row.kind==='saved')} settings={button=>{target(agent);show(pals.length?'profile':'new',button)}}/>
          <button type="button" className="round to-talk" aria-label={'تماس صوتی با '+pal.name}
            title="تماس صوتی" onClick={()=>chat.open('talk')}><Phone size={20} strokeWidth={1.85}/></button>
        </>}
      </header>}
      <ToastStack rows={messages} still={still} hidden={paused||!!panel}/>
      <motion.div key={chat.mode} className="conversation-pane"
        initial={still||document.documentElement.hasAttribute('data-launch')?false:{opacity:0,x:hub?30:-23}} animate={{opacity:1,x:0}}
        transition={{duration:.25,ease:[.22,.75,.24,1]}}>
        {hub?<Hub data={state} unreadNotices={unreadNotices} menuOpen={panel==='menu'} show={show} guided={guide==='plus'} skip={skipGuide}
          manage={manage} dockTour={dockTour} guideDock={guideDock} open={open}/>:chat.mode==='talk'?
          <Talk chat={chat} pal={pal} still={state.still} behavior={behavior} calendar={links}/>:
          <Chat key={chat.thread.id} chat={chat} pal={pal} nickname={work.account.nickname} calendar={links}
            guided={guided} skip={skipGuide}
            still={state.still} behavior={behavior} actions={button=>show('actions',button)}/>}
      </motion.div>
    </div>
    {chat.voice.permission&&<PermissionDialog request={chat.voice.permission}/>}
    {panel==='menu'&&<Layer anchor={trigger} className="profile-dropdown" title="منوی پروفایل" still={still} close={close}>
      <button className="open-account" type="button" data-initial-focus aria-haspopup="dialog" onClick={()=>show('account')}>
        <AccountPhoto account={work.account}/>
        <span>پروفایل من</span>
      </button>
      <NotificationBell count={unreadNotices} show={()=>show('notifications')}/>
      <div className="profile-links">
        {tools.map(([section,Icon])=>
          <button key={section} type="button" data-destination={section}
            onClick={()=>{trigger.current=null;openHub(section)}}>
            <Icon size={21} aria-hidden/><span>{titles[section]}</span>
          </button>
        )}
      </div>
    </Layer>}
    {panel==='construction'&&<Layer className="construction-sheet" title="ابزارها در حال ساخت است" still={still} close={close}>
      <Scene name="construction"/>
      <p>ابزارهای تازهٔ آوا به‌زودی اینجا در دسترس قرار می‌گیرند.</p>
    </Layer>}
    {panel==='notifications'&&<NotificationCenter {...state} entries={notices} still={still} open={open} close={close}/>}
    {panel==='account'&&<UserProfile work={work} navigate={section=>{trigger.current=null;openHub(section)}} active={visible&&!paused} still={still} close={close}
      temporary={temporary} save={value=>{work.setAccount(value);work.confirm();close()}} signOut={signOut}/>}
    {panel==='manage'&&selected&&<AgentMenu pal={selected} main={targetAgent===work.mainAgent}
      still={still} close={close} edit={()=>show('profile')} remove={removeAgent}
      rename={name=>{work.editAgent(targetAgent,{...selected,name});close()}}
      select={()=>{work.setMainAgent(targetAgent);close()}}
      start={()=>{chat.create(targetAgent);close()}}/>}
    {selected&&panel==='profile'&&<ClimateContext.Provider value={calm}>
      <AgentSettings agent={targetAgent} work={work} close={close} still={still}/>
    </ClimateContext.Provider>}
    {panel==='search'&&<SearchChats {...state} still={still} close={close}/>}
    {panel==='brief'&&<DailySheet data={{...state,still}} open={open} close={close}/>}
    {creating&&<ClimateContext.Provider value={calm}>
      <Creator skipTour={guide==='plus'?skipGuide:undefined} variant={setup.variant} close={close} create={create} still={still}/>
    </ClimateContext.Provider>}
    {panel==='calendar'&&sheet&&<CalendarSheets key={sheet.type} {...state} still={still} sheet={sheet} open={open}
      tour={guided&&sheet.type==='form'&&sheet.draft.origin?skipGuide:undefined}
      close={close} saved={saved} visit={(date,id)=>visit(date,undefined,id)}/>}
    {panel==='actions'&&<Layer title="ابزارهای گفت‌وگو" className="quick-actions" still={still} close={close}>
      <button type="button" onClick={()=>{chat.open('talk');close()}}><AudioLines/>شروع مکالمهٔ صوتی</button>
      <button type="button" onClick={()=>openHub('calendar')}><CalendarDays/>تقویم</button>
      <button type="button" onClick={()=>openHub('ideas')}><Lightbulb/>ایده‌های دستیار</button>
      <button type="button" onClick={()=>open(newTask(planner.day,links.agent))}><SquareCheck/>کار جدید</button>
      <button type="button" onClick={()=>{work.showCollection('notes');openHub('library')}}><NotebookPen/>یادداشت‌های من</button>
      <button type="button" onClick={()=>{chat.create(agent);close()}}><MessageCircle/>گفت‌وگوی تازه</button>
      <button type="button" onClick={()=>show('new')}><Plus/>ساخت دستیار</button>
    </Layer>}
    </ScreenBoundary>
  </div>
}
