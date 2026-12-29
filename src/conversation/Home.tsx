import {Badge} from './Indicators'
import {launch} from './launch'
import type {ReactNode} from 'react'
import {
  ArrowUpLeft,AudioLines,CalendarDays,ChevronLeft,CircleCheck,Cloud,
  Lightbulb,Newspaper,NotebookText,Phone,Plus,UserRound,Sparkles,SquareCheck,Volume2,Square
} from 'lucide-react'
import {Stage} from '../art/Stage'
import {useAgentPress} from './useAgentPress'
import {useAtmosphere} from '../atmosphere/Atmosphere'
import {persian} from '../model'
import {newTask,type OpenSheet} from '../calendar/actions'
import {clockText,labelDay,labelMonth,parts} from '../calendar/dates'
import {isOverdue,onDay,type Task} from '../calendar/schedule'
import {StateEmoji} from './StateEmoji'
import {Layer} from './Layer'
import type {SectionProps} from './Sections'
import {titles,type Workspace} from './workspace'
import {useVoice} from './useVoice'

export function LibraryIcon(){
  return <span aria-hidden="true" className="library-glyph"/>
}

export const tools=[
  ['tasks',SquareCheck,'پیگیری و انجام کارها'],
  ['feed',Newspaper,'گزارش‌ها و خبرهای تیم'],
  ['ideas',Lightbulb,'پیشنهاد برای گفت‌وگو'],
  ['library',LibraryIcon,'پیام‌های ذخیره‌شده و یادداشت‌ها']
] as const
const greetings={
  dawn:'صبح زودت بخیر',morning:'صبح بخیر',noon:'ظهر بخیر',
  afternoon:'عصرت بخیر',dusk:'غروب بخیر',night:'شب بخیر'
}

type HomeProps={
  data:SectionProps
  nickname:string
  open:OpenSheet
  brief:(target:HTMLElement,attention:boolean)=>void
  create:(target:HTMLElement)=>void
  manage:(agent:number,button:HTMLElement)=>void
}

function agenda(work:Workspace){
  const {items,day,now}=work.planner
  const today=onDay(items,day)
  const pending=today.filter(item=>item.kind!=='event'&&!item.done)
  const events=today.filter(item=>item.kind==='event'&&(item.end??1440)>now%1440)
  const overdue=work.tasks.filter(item=>isOverdue(item,day))
  const attention=[...overdue,...pending.filter(item=>item.priority==='high')]
  const tasks=[...overdue,...pending]
  return {today,events,pending,tasks,attention}
}

export function Home({data,nickname,open,brief,create,manage}:HomeProps){
  const {chat,work,pals}=data
  const {day,system,showDay}=work.planner
  const {period}=useAtmosphere()
  const {today,tasks,attention,events}=agenda(work)
  const date=parts(day,system)
  const agent=pals[work.mainAgent]
  const primaryPress=useAgentPress(
    button=>launch(button,()=>chat.enterAgent(work.mainAgent)),
    agent?button=>manage(work.mainAgent,button):undefined
  )
  const urgent=attention.length>0
  const next=urgent?attention[0]:events[0]??tasks[0]
  const [weekday]=labelDay(day,system).split(' ')
  const month=labelMonth(day,system).split(' ')[0]
  function calendar(){
    showDay(day)
    work.visit('calendar')
  }
  return <div className="dashboard">
    <div className="greeting">
      <h1 tabIndex={-1}><span>{greetings[period]}،</span><br/><bdi>{nickname}</bdi></h1>
      {agent&&<button className="greeting-agent" type="button" {...primaryPress}
        aria-label={'باز کردن گفت‌وگوی '+agent.name}>
        <Stage id="friends" still={data.still} compact={false} pal={agent} expression="idle"/>
      </button>}
    </div>
    <div className="widgets">
      <button type="button" className="widget attention" onClick={({currentTarget})=>launch(currentTarget,()=>{
        if(urgent)brief(currentTarget,true)
        else if(next)open({type:'details',item:next},currentTarget)
        else open(newTask(day),currentTarget)
      })}>
        <span className="focus-symbol">{urgent?<Sparkles size={21}/>:next?<CalendarDays size={21}/>:<Plus size={23}/>}</span>
        <span className="focus-copy">
          <strong>{urgent?'نیاز به پیگیری':next?'در ادامهٔ امروز':'برنامهٔ امروز'}
            {urgent&&<Badge className="follow-count" label={persian(attention.length)+' مورد'}>{persian(attention.length)}</Badge>}</strong>
          <span>{next?<>{next.start!==undefined&&<><bdi dir="ltr">{clockText(next.start)}</bdi> · </>}<bdi>{next.title}</bdi></>:
            today.length?'وقت آزادت رو برنامه‌ریزی کن':'اولین کار امروزت رو اضافه کن'}</span>
        </span>
        <ChevronLeft size={17} aria-hidden/>
      </button>
      <button type="button" className="widget daily" onClick={({currentTarget})=>launch(currentTarget,()=>brief(currentTarget,false))}>
        <AudioLines size={21}/>مرور روز<ArrowUpLeft size={16}/>
      </button>
      <div className="widget shortcuts" role="group" aria-label="دسترسی سریع">
        <button type="button" aria-label="کار جدید" onClick={({currentTarget})=>launch(currentTarget,()=>open(newTask(day),currentTarget))}><Plus size={21}/></button>
        <button type="button" aria-label="یادداشت جدید" onClick={({currentTarget})=>launch(currentTarget,()=>{
          if(agent)chat.create(work.mainAgent,'یادداشت کن ')
          else create(currentTarget)
        })}><NotebookText size={19}/></button>
        <button type="button" aria-label="گفت‌وگوی صوتی" onClick={({currentTarget})=>launch(currentTarget,()=>agent?chat.enterAgent(work.mainAgent,'talk'):create(currentTarget))}><Phone size={19}/></button>
      </div>
      <button className="widget day-widget" type="button" onClick={e=>launch(e.currentTarget,calendar)} aria-label={'تقویم امروز، '+labelDay(day,system)}>
        <span>{weekday}</span><strong>{persian(date.day)}</strong><span>{month}</span>
        <CalendarDays size={18} aria-hidden/>
      </button>
      <button className="widget tasks-widget" type="button" onClick={e=>launch(e.currentTarget,()=>work.visit('tasks'))}>
        <strong>کارها <ArrowUpLeft size={17}/></strong>
        {tasks.slice(0,3).map(task=><span className="tiny-task" key={task.id} data-tone={task.color}>
          <i/><bdi>{task.title}</bdi>
        </span>)}
        {!tasks.length&&<span className="caught-up"><StateEmoji/>{today.some(t=>t.done)?'همه انجام شدند':'کاری باقی نمونده'}</span>}
      </button>
    </div>
  </div>
}

export function DailySheet({data,open,close,urgent,active}:{
  data:SectionProps,open:OpenSheet,close:()=>void,urgent:boolean,active:boolean
}){
  const {work,still}=data
  const {day,system}=work.planner
  const {today,attention,events,pending}=agenda(work)
  const items=urgent?attention:today
  const title=urgent?'نیاز به پیگیری':'مرور روز'
  const voice=useVoice(active,work.voiceFor(work.mainAgent))
  const playing=voice.activity==='speaking'
  const summary=urgent?persian(attention.length)+' کار نیاز به پیگیری داره.':
    persian(events.length)+' رویداد و '+persian(pending.length)+' کار برای امروز مونده.'
  function when(item:Task){
    if(item.date<day)return labelDay(item.date,system)
    return item.start===undefined?'تمام روز':clockText(item.start)
  }
  const remaining=urgent?attention:[...events,...pending].sort((a,b)=>(a.start??1440)-(b.start??1440))
  const spoken=[summary,...remaining.slice(0,5).map(item=>when(item)+'، '+item.title)].join('، ')
  return <Layer title={title} close={close} className="daily-sheet" still={still}>
    <div className="brief-summary">
      <p>{items.length?summary:'برای امروز برنامه‌ای ثبت نکردی.'}</p>
      {!!items.length&&<button type="button" className="round" aria-label={playing?'توقف پخش':'پخش خلاصهٔ روز'}
        onClick={()=>playing?voice.cancel():voice.speak({kind:'calendar',text:summary,spoken,clip:'report'})}>
        {playing?<Square size={16} fill="currentColor"/>:<Volume2 size={20}/>}
      </button>}
    </div>
    {voice.error&&<p role="alert" className="voice-error">{voice.error}</p>}
    {items.map(item=><button type="button" className="brief-row" key={item.id}
      onClick={e=>open({type:'details',item},e.currentTarget)}>
      <span>{when(item)}</span><bdi>{item.title}</bdi>
      {item.done?<CircleCheck size={18} aria-label="انجام شد"/>:<ChevronLeft size={17}/>}
    </button>)}
    <button className="add-task" type="button" onClick={e=>open(newTask(day),e.currentTarget)}><Plus size={19}/>کار جدید</button>
  </Layer>
}

export function AppGrid({work,settings}:{work:Workspace,settings?:ReactNode}){
  const {display}=useAtmosphere()
  return <div className="app-grid">
    {tools.map(([section,Icon,detail])=>
      <button type="button" key={section} data-destination={section} onClick={()=>work.visit(section)}>
        <Icon size={25}/><strong>{titles[section]}</strong><span>{detail}</span>
      </button>)}
    <button type="button" onClick={()=>display(true)}><Cloud size={25}/><strong>زمان و آب‌وهوا</strong><span>شهر و وضعیت آسمان</span></button>
    {settings&&<div className="tools-profile"><UserRound size={25}/>{settings}</div>}
  </div>
}
