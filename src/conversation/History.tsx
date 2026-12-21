import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {ChevronLeft, Search, X} from 'lucide-react'
import {Poster} from '../art/Poster'
import type {Pal} from '../companions'
import type {ConversationState,Thread} from './useConversation'
import {matchingText,normalize} from './assistant'
import {Layer} from './Layer'
import {time,type Workspace} from './workspace'

type Props={chat:ConversationState,pals:Pal[],work:Workspace}
const starters=[
  'برای جلسهٔ مشهد چه چیزی لازم داری؟',
  'بگو چه چیزی را یادداشت کنم.',
  'می‌خوای وضعیت طراحی رو بررسی کنم؟',
  'از گزارش امروز تیم محصول شروع کنیم؟'
]

function byTime(a:Thread,b:Thread){
  return b.updated-a.updated||b.id-a.id
}

function hasMessages(t:Thread){
  return Boolean(t.pending||t.turns.length||t.draft.trim()||t.stopped)
}

function summary(t:Thread){
  if(t.pending)return 'در حال پاسخ به «'+t.pending.turn.question+'»'
  if(t.draft.trim())return 'پیش‌نویس · '+t.draft
  if(t.stopped)return 'متوقف شد · '+t.stopped
  return t.turns.at(-1)?.answer.text??starters[t.agent]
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
        {unread&&<i className="unread-dot" aria-label="پاسخ تازه" role="img"/>}
        <span dir="auto">{preview}</span>
      </span>
    </span>
    {!thread&&<ChevronLeft size={17} aria-hidden/>}
  </button>
}

export function History({chat,pals,work}:Props){
  const threads=chat.threads.filter(hasMessages).sort(byTime)
  const unused=pals.map((pal,agent)=>({pal,agent})).filter(item=>!threads.some(t=>t.agent===item.agent))
  return <div className="history-list">
    {threads.map(t=><AgentRow key={t.id} thread={t} pal={pals[t.agent]} open={()=>chat.resume(t.id)}
      preview={summary(t)} unread={t.unread&&work.options(t.agent).notify}/>)}
    {unused.length>0&&<>
      {threads.length>0&&<h2 className="list-section">گفت‌وگو با دستیارهای دیگر</h2>}
      {unused.map(({pal,agent})=><AgentRow key={'new'+agent} pal={pal}
        preview={starters[agent]} open={()=>chat.create(agent)}/>)}
    </>}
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
    const pending=[thread.draft,thread.pending?.turn.question,thread.stopped].flatMap((result,index)=>{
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
      <input data-initial-focus ref={field} type="search" aria-label="جست‌وجو در گفت‌وگوها" dir="auto"
        autoComplete="off" value={query} onChange={event=>search(event.target.value)} placeholder="نام دستیار یا متن پیام"/>
      {query&&<button type="button" aria-label="پاک کردن جست‌وجو" onClick={()=>{search('');field.current?.focus()}}>
        <X size={18}/></button>}
    </div>
    <div className="filters-row" role="group" aria-label="نوع نتیجه">
      {['همه','دستیارها','پیام‌ها'].map(key=><button type="button" key={key} aria-pressed={filter===key}
        onClick={()=>pick(key)}>{key}</button>)}
    </div>
    {showAgents&&<>
      <h3 className="list-section">دستیارها</h3>
      {agents.map(({pal,agent})=><AgentRow key={agent} pal={pal} preview={starters[agent]} open={()=>{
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

export function NewChat({chat,pals,close,still}:SheetProps){
  return <Layer title="گفت‌وگوی تازه" className="new-layer" close={close} still={still}>
    {pals.map((pal,agent)=><AgentRow key={agent} pal={pal} preview={starters[agent]}
      open={()=>{chat.create(agent);close()}}/>)}
  </Layer>
}
