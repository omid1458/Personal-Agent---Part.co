import {SlidingTabs} from './SlidingTabs'
import {Badge} from './Indicators'
import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {ChevronLeft, ChevronDown, Search, Settings2, Star, X} from '../icons'
import {persian} from '../model'
import {Poster} from '../art/Poster'
import {textDirection} from '../duo/direction'
import type {Pal} from '../companions'
import type {ConversationState,Thread} from './useConversation'
import {matchingText,normalize} from './assistant'
import {useAgentPress} from './useAgentPress'
import {Layer} from './Layer'
import {time,type Workspace} from './workspace'

type Props={chat:ConversationState,pals:Pal[],work:Workspace}

function byTime(a:Thread,b:Thread){
  return b.updated-a.updated||b.id-a.id
}

export function hasMessages(t:Thread){
  return Boolean(t.pending||t.turns.length||t.draft.trim()||t.stopped.length)
}

function summary(t:Thread){
  if(t.pending)return 'در حال پاسخ به «'+t.pending.turn.question+'»'
  if(t.draft.trim())return 'پیش‌نویس · '+t.draft
  if(t.stopped.length)return 'متوقف شد · '+t.stopped[0]
  return t.turns.at(-1)?.answer.text
}

function excerpt(text:string,query:string){
  const key=query.trim().toLowerCase()
  if(!key)return text
  const index=text.toLowerCase().indexOf(key)
  if(index===-1){
    const start=normalize(text).indexOf(normalize(key))
    return start>18?'… '+text.slice(Math.max(0,start-12)):text
  }
  const prefix=index>14?'… '+text.slice(index-10,index):text.slice(0,index)
  return <>{prefix}<mark>{text.slice(index,index+key.length)}</mark>{text.slice(index+key.length)}</>
}

type RowProps={pal:Pal,open:()=>void,preview:ReactNode,thread?:Thread,unread?:boolean}
function AgentRow({pal,open,preview,thread,unread}:RowProps){
  const first=thread?.turns[0]??thread?.pending?.turn
  const label=first?.question||pal.role
  return <button type="button" className={thread?'history-item':'start-agent'} onClick={open}>
    <span className="list-portrait" data-color={pal.color}><Poster look={pal}/></span>
    <span className="history-lines">
      <span className="history-title">
        <strong dir="auto">{pal.name}</strong>
        {label&&<span className="subject" dir="auto">{label}</span>}
        {thread&&<time>{time.format(thread.updated)}</time>}
      </span>
      <span className="history-snippet">
        {unread&&<Badge className="unread-dot" label="پاسخ تازه"/>}
        <span dir="auto">{preview}</span>
      </span>
    </span>
    {!thread&&<ChevronLeft size={17} aria-hidden/>}
  </button>
}

type Manage=(index:number,trigger:HTMLElement)=>void

function AssistantRow({pal,agent,threads,work,chat,manage}:{
  pal:Pal,agent:number,threads:Thread[],work:Workspace,chat:ConversationState,manage:Manage
}){
  const [expanded,setExpanded]=useState(false)
  const primary=agent===work.mainAgent
  const [latest,...others]=threads
  const unread=threads.some(t=>t.unread)&&work.options(agent).notify
  const press=useAgentPress(()=>{
    if(latest)chat.resume(latest.id)
    else chat.create(agent)
  },button=>manage(agent,button))

  return <div className="agent-row" data-main={primary}>
    <div className="agent-summary">
      <button type="button" {...press} className={'agent-chat '+(latest?'history-item':'start-agent')}>
        <span className="list-portrait" data-color={pal.color}><Poster look={pal}/></span>
        <span className="history-lines">
          <span className="history-title">
            <strong dir="auto">{pal.name}</strong>
            {primary&&<span className="main-mark"><Star size={12} fill="currentColor"/>اصلی</span>}
          </span>
          <span className="history-snippet">
            {unread&&<Badge className="unread-dot" label="پاسخ تازه"/>}
            <span dir="auto">{latest?summary(latest):pal.role||'شروع گفت‌وگو'}</span>
          </span>
        </span>
      </button>
      <button className="manage-agent" type="button" aria-haspopup="dialog" aria-label={'مدیریت دستیار '+pal.name}
        title="مدیریت دستیار" onClick={event=>manage(agent,event.currentTarget)}
        onContextMenu={event=>{event.preventDefault();manage(agent,event.currentTarget)}}>
        <Settings2 size={19}/><span aria-hidden>مدیریت</span>
      </button>
    </div>
    {others.length>0&&<>
      <button type="button" className="earlier" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        {persian(others.length)} گفت‌وگوی قبلی <ChevronDown size={16}/>
      </button>
      {expanded&&others.map(t=><button key={t.id} type="button" className="past-chat" onClick={()=>chat.resume(t.id)}>
        {t.unread&&work.options(agent).notify&&<Badge className="unread-dot" label="پاسخ تازه"/>}
        <span dir="auto">{summary(t)}</span><time>{time.format(t.updated)}</time>
      </button>)}
    </>}
  </div>
}

export function History({chat,pals,work,manage,mascot}:Props&{manage:Manage,mascot:Pal}){
  const threads=chat.threads.filter(hasMessages).sort(byTime)
  // A direct start can open Ava before a custom assistant exists.
  if(!pals.length)return <div className="history-list">
    {threads.map(thread=><AgentRow key={thread.id} pal={mascot} thread={thread}
      preview={summary(thread)} unread={thread.unread} open={()=>chat.resume(thread.id)}/>)}
  </div>
  const rows=pals.map((pal,agent)=>({pal,agent,items:threads.filter(t=>t.agent===agent)}))
  rows.sort((a,b)=>(b.items[0]?.updated??0)-(a.items[0]?.updated??0))
  return <div className="history-list">
    {rows.map(({pal,agent,items})=><AssistantRow key={work.agents[agent].rowId} pal={pal} agent={agent}
      threads={items} chat={chat} work={work} manage={manage}/>)}
  </div>
}

type SheetProps=Props & {still:boolean,close:()=>void}
export function SearchChats({chat,pals,still,close}:SheetProps){
  const [query,search]=useState('')
  const [filter,pick]=useState('همه')
  const field=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{
    if(document.activeElement===document.body)field.current?.focus({preventScroll:true})
  })
  const term=normalize(query)
  const agents=pals.map((pal,agent)=>({pal,agent}))
    .filter(({pal})=>normalize(pal.name+' '+pal.role).includes(term))
  const items=chat.threads.filter(hasMessages).sort(byTime).flatMap(thread=>{
    const messages=thread.turns.flatMap((turn,index)=>{
      const result=matchingText(turn,term)
      return result?[{thread,index,result,key:'turn-'+index}]:[]
    })
    const pending=[thread.draft,thread.pending?.turn.question,...thread.stopped].flatMap((result,index)=>{
      if(!result?.trim()||!normalize(result).includes(term))return []
      return [{thread,index:undefined,result,key:'pending-'+index}]
    })
    return [...pending,...messages.reverse()]
  })
  const showAgents=filter!=='پیام‌ها'&&agents.length>0
  const showMessages=filter!=='دستیارها'&&items.length>0
  return <Layer title="جست‌وجو" className="search-layer" still={still} close={close}>
    <div className="chat-search">
      <Search size={20} aria-hidden/>
      <input data-initial-focus ref={field} type="search" aria-label="جست‌وجو در گفت‌وگوها" dir={textDirection(query)}
        autoComplete="off" value={query} onChange={event=>search(event.target.value)} placeholder="نام دستیار یا متن پیام"/>
      {query&&<button type="button" aria-label="پاک کردن جست‌وجو" onClick={()=>{search('');field.current?.focus()}}>
        <X size={18}/></button>}
    </div>
    <SlidingTabs className="filters-row" label="نوع نتیجه">
      {['همه','دستیارها','پیام‌ها'].map(key=><button type="button" key={key} aria-pressed={filter===key}
        onClick={()=>pick(key)}>{key}</button>)}
    </SlidingTabs>
    {showAgents&&<>
      <h3 className="list-section">دستیارها</h3>
      {agents.map(({pal,agent})=><AgentRow key={agent} pal={pal} preview="دیدن گفت‌وگو" open={()=>{
        const current=chat.threads.filter(t=>t.agent===agent&&hasMessages(t)).sort(byTime)[0]
        if(current)chat.resume(current.id)
        else chat.create(agent)
        close()
      }}/>)}
    </>}
    {showMessages&&<>
      <h3 className="list-section">پیام‌ها</h3>
      {items.map(({thread,index,result,key})=><AgentRow key={thread.id+'-'+key} pal={pals[thread.agent]}
        thread={thread} preview={excerpt(result,query)}
        open={()=>{chat.resume(thread.id,index);close()}}/>)}
    </>}
    {!showAgents&&!showMessages&&<div className="no-items" role="status"><Search size={27}/>
      <h3>{term?'نتیجه‌ای پیدا نشد':'هنوز پیامی نداری'}</h3>
      {term&&<p>عبارت دیگری را جست‌وجو کن.</p>}
    </div>}
  </Layer>
}
