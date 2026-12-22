import {useLayoutEffect,useRef,useState,type FormEvent} from 'react'
import {motion} from 'motion/react'
import {
  ArrowUpLeft, Bookmark, Check, ChevronLeft, CircleCheck, FolderOpen,
  ListPlus, NotebookPen, Plus, RotateCcw, Trash2
} from 'lucide-react'
import type {Pal} from '../companions'
import {Poster} from '../art/Poster'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {respond} from './assistant'
import {Layer} from './Layer'
import type {ConversationState} from './useConversation'
import {day,ideas,repeats,time,type Task,type Workspace} from './workspace'

export type SectionProps={chat:ConversationState,pals:Pal[],work:Workspace,still:boolean}
function Miniature({index}:{index:number}){
  return <i className="idea-art" style={{backgroundPosition:(index*25)+'% center'}} aria-hidden/>
}

export function Ideas({chat}:SectionProps){
  return <div className="idea-list">
    {ideas.map(({title,prompt,detail,icon},index)=>
      <button type="button" className="idea-item" key={icon}
        onClick={()=>chat.create(chat.thread.agent,prompt)}>
        <Miniature index={index}/>
        <span><strong>{title}</strong><small>{detail}</small></span>
        <ArrowUpLeft size={17} aria-hidden/>
      </button>)}
  </div>
}

const stories=[
  {id:2,topic:'محصول',title:'سه کار تمام شد، یک تصمیم مانده',source:'سایجکت',task:'مرور گزارش امروز تیم محصول'},
  {id:0,topic:'جلسه‌ها',title:'سه جلسه در سفرهای مشهد',source:'تقویم',task:'آماده‌سازی گزارش فروش برای جلسهٔ مشهد'},
  {id:1,topic:'طراحی',title:'صفحهٔ فرود آمادهٔ بررسی است',source:'کارتامون',task:'بررسی طرح صفحهٔ فرود'}
]

export function Feed({chat,work,still}:SectionProps){
  const [stamp]=useState(Date.now)
  const [detail,expand]=useState<number>()
  return <div className="feed">
    <div className="filters-row" role="group" aria-label="موضوع خبرها">
      {['همه',...stories.map(s=>s.topic)].map(topic=><button type="button" key={topic}
        aria-pressed={work.topic===topic} onClick={()=>{work.filter(topic);expand(undefined)}}>{topic}</button>)}
    </div>
    {stories.filter(s=>work.topic==='همه'||s.topic===work.topic).map(story=>{
      const prompt=ideas[story.id].prompt
      const answer=respond(prompt,[],stamp)
      const active=detail===story.id
      const task=work.tasks.find(task=>task.storyId===story.id)
      return <article className="story" key={story.id}>
        <button type="button" className="story-title" aria-expanded={active} onClick={()=>expand(active?undefined:story.id)}>
          <Miniature index={story.id}/>
          <span>
            <small>{story.source} · نمونه</small>
            <strong>{story.title}</strong>
          </span>
          <ChevronLeft size={17} aria-hidden/>
        </button>
        <p>{answer.text}</p>
        {active&&<motion.div className="story-data" initial={still?false:{opacity:0,y:-5}} animate={{opacity:1,y:0}}>
          {answer.rows?.map(row=><div key={row.title}><strong>{row.title}</strong><span>{row.detail}</span></div>)}
        </motion.div>}
        <div className="story-actions">
          <button type="button" onClick={()=>chat.create(chat.thread.agent,prompt)}>
            <ArrowUpLeft size={17}/>گفت‌وگو
          </button>
          <button type="button" className="track-story" onClick={()=>{
            if(task)work.visit('tasks',task.id)
            else work.add({title:story.task,storyId:story.id,agent:chat.thread.agent,repeat:'once'})
          }}>
            {task?<Check size={17}/>:<ListPlus size={18}/>}
            {task?(task.done?'انجام‌شده':'دیدن در کارها'):'افزودن به کارها'}
          </button>
        </div>
      </article>
    })}
  </div>
}

export function AddTask({chat,pals,work,still,close}:SectionProps & {close:()=>void}){
  const [title,write]=useState('')
  const [repeat,cycle]=useState<Task['repeat']>('once')
  const [agent,assign]=useState(chat.thread.agent)
  function submit(e:FormEvent){
    e.preventDefault()
    if(!displayName(title))return
    work.add({title,repeat,agent},chat.mode!=='history')
    close()
  }
  return <Layer title="کار جدید" close={close} className="task-layer" still={still}>
    <form className="new-task-form" onSubmit={submit}>
      <input data-initial-focus aria-label="عنوان کار" placeholder="چه کاری را پیگیری کنم؟" maxLength={100}
        autoComplete="off" value={title} onChange={event=>write(event.target.value)} dir={textDirection(title)}/>
      {title&&!displayName(title)&&<p className="issue" role="alert">عنوان کار را بنویس.</p>}
      <label className="task-assignee">دستیار
        <select value={agent} onChange={event=>assign(Number(event.target.value))}>
          {pals.map((pal,i)=><option value={i} key={i}>{pal.name}</option>)}
        </select>
      </label>
      <div className="filters-row" role="group" aria-label="تکرار کار">
        {(Object.keys(repeats) as Task['repeat'][]).map(key=><button key={key} type="button"
          aria-pressed={repeat===key} onClick={()=>cycle(key)}>{repeats[key]}</button>)}
      </div>
      <button className="task-save" type="submit" disabled={!displayName(title)}><Check size={18}/>افزودن کار</button>
    </form>
  </Layer>
}

export function Tasks({work,pals,create}:SectionProps & {create:(trigger:HTMLButtonElement)=>void}){
  const [removed,confirm]=useState<number>()
  const list=useRef<HTMLDivElement>(null)
  const nextFocus=useRef<string|undefined>(undefined)
  useLayoutEffect(()=>{
    const selector=nextFocus.current
    if(!selector)return
    nextFocus.current=undefined
    const button=list.current?.querySelector<HTMLButtonElement>(selector)
    button?.focus({preventScroll:true})
    button?.scrollIntoView({block:'nearest'})
  })
  function changeRemoval(id:number,open:boolean){
    const button=open?'.cancel-remove':'.remove-task'
    nextFocus.current='[data-task="'+id+'"] '+button
    confirm(open?id:undefined)
  }
  const groups=[
    {id:'pending',label:'در حال پیگیری',filter:(row:Task)=>!row.done&&row.repeat==='once'},
    {id:'recurring',label:'تکرارشونده',filter:(row:Task)=>!row.done&&row.repeat!=='once'},
    {id:'done',label:'انجام‌شده',filter:(row:Task)=>row.done}
  ]
  return <div className="task-list" ref={list}>
    {groups.map(({id,label,filter})=>{
      const members=work.tasks.filter(filter)
      if(!members.length)return null
      return <section key={id} data-group={id}>
        <h2 className="list-section">{label}</h2>
        {members.map(item=><div key={item.id} className="task-line" data-done={item.done}
          data-task={item.id} data-located={work.taskTarget===item.id}>
          {removed===item.id?<div className="confirm-remove">
            <span>این کار حذف شود؟</span>
            <button type="button" onClick={()=>{
              nextFocus.current='.add-task'
              work.remove(item.id)
              confirm(undefined)
            }}>حذف</button>
            <button type="button" className="cancel-remove" onClick={()=>changeRemoval(item.id,false)}>لغو</button>
          </div>:<>
            <button type="button" role="checkbox" className="task-check" aria-checked={item.done}
              onClick={()=>{
                nextFocus.current='[data-task="'+item.id+'"] .task-check'
                work.toggle(item.id)
              }}>
              <span className="task-box">{item.done&&<Check size={15} strokeWidth={3}/>}</span>
              <span>
                <strong dir="auto">{item.title}</strong>
                <small><bdi>{pals[item.agent].name}</bdi>{item.repeat!=='once'&&' · '+repeats[item.repeat]}
                  {item.nextAt&&' · نوبت بعد '+day.format(item.nextAt)}</small>
              </span>
            </button>
            <button type="button" className="remove-task" aria-label={'حذف '+item.title}
              onClick={()=>changeRemoval(item.id,true)}><Trash2 size={17}/></button>
          </>}
        </div>)}
      </section>
    })}
    {!work.tasks.length&&<div className="no-items"><CircleCheck size={28}/><h3>کاری برای پیگیری نداری</h3></div>}
    <button type="button" className="add-task" onClick={e=>create(e.currentTarget)}><Plus size={19}/>کار جدید</button>
  </div>
}

export function Library({work,chat,pals,still}:SectionProps){
  const saved=work.collection==='saved'
  const entries=chat.threads.flatMap(thread=>thread.turns.flatMap((message,index)=>{
    const included=saved?message.savedAt:message.answer.kind==='note'
    return included?[{thread,message,index}]:[]
  })).sort((a,b)=>saved?b.message.savedAt!-a.message.savedAt!:b.message.time-a.message.time)
  return <div className="collection">
    <div className="library-tabs" role="group" aria-label="دسته‌بندی کتابخانه">
      <motion.i aria-hidden initial={false} animate={{x:saved?'0%':'-100%'}}
        transition={still?{duration:0}:{type:'spring',stiffness:400,damping:34}}/>
      <button type="button" aria-pressed={saved} onClick={()=>work.showCollection('saved')}>ذخیره‌ها</button>
      <button type="button" aria-pressed={!saved} onClick={()=>work.showCollection('notes')}>یادداشت‌ها</button>
    </div>
    <motion.div key={work.collection} initial={still?false:{opacity:0,x:saved?15:-15}} animate={{opacity:1,x:0}}>
      {!entries.length&&<div className="no-items" role="status">
        {saved?<FolderOpen size={29}/>:<NotebookPen size={29}/>}
        <h3>{saved?'هنوز پاسخی ذخیره نکردی':'هنوز یادداشتی نداری'}</h3>
        <p>{saved?'برای دسترسی سریع، نشانک زیر پاسخ دستیار را بزن.':'یادداشت‌های همهٔ گفت‌وگوها را اینجا می‌بینی.'}</p>
        {saved&&<button type="button" onClick={()=>work.visit('inbox')}><RotateCcw size={16}/>گفت‌وگوها</button>}
      </div>}
      {entries.map(({thread,message,index})=><div className="library-item" key={thread.id+'-'+index}>
        <button className="locate-message" type="button" onClick={()=>chat.resume(thread.id,index)}>
          <span className="list-portrait"><Poster look={pals[thread.agent]}/></span>
          <span>
            <strong dir="auto">{saved?message.question:message.answer.rows?.[0]?.title}</strong>
            <small><bdi>{pals[thread.agent].name}</bdi> · {time.format(message.time)}</small>
          </span>
        </button>
        {saved&&<button type="button" className="unsave" aria-label="حذف از ذخیره‌ها" onClick={()=>chat.bookmark(thread.id,index)}>
          <Bookmark size={18} fill="currentColor"/>
        </button>}
      </div>)}
      {!saved&&<button type="button" className="add-task" onClick={()=>chat.create(chat.thread.agent,ideas[3].prompt)}>
        <Plus size={18}/>یادداشت تازه</button>}
    </motion.div>
  </div>
}
