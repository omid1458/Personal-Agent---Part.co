import {useId, useRef, type CSSProperties, type PointerEvent, type ReactNode} from 'react'
import {CalendarDays, Check, ChartNoAxesColumn, ListChecks, NotebookPen, Pencil} from 'lucide-react'
import {Action, Sigil} from '../EntryParts'
import {colors, type Companions, type Pal} from '../companions'
import {persian} from '../model'
import {Wave, type Flow} from './Methods'
import {PalStage, Portrait, Switcher} from './Studio'
import {Stage} from '../art/Stage'
import {crewAspect,rolePositions} from '../art/characters'

const fields=[
  {title:'جلسه‌ها', Icon:CalendarDays},
  {title:'یادداشت‌ها', Icon:NotebookPen},
  {title:'کارهای تیم', Icon:ListChecks},
  {title:'گزارش روز', Icon:ChartNoAxesColumn}
]

function palette(pal:Pal):CSSProperties{
  const color=colors[pal.color]
  return {'--dye':color.ink,'--tip':color.tip,'--paper':color.paper} as CSSProperties
}

type SelectionFlow={
  entry:Pick<Flow['entry'],'open'|'go'>
  friends:Companions
  compact:boolean
  still:boolean
  expressive?:boolean
}

function Edit({flow,small=false}:{flow:SelectionFlow,small?:boolean}){
  const {friends,entry}=flow
  return <button type="button" className={'customize'+(small?' edit-icon':'')}
      aria-label={'شخصی‌سازی '+friends.current.name} onClick={event=>{
        friends.start()
        entry.open('edit',event.currentTarget)
      }}>
    <Pencil size={small?18:16}/>{!small&&'شخصی‌سازی'}
  </button>
}

function Confirm({entry,friends}:SelectionFlow){
  return <Action label={'انتخاب '+friends.current.name} className="confirm-choice" onClick={()=>entry.go('done')}/>
}

type OptionsProps={
  flow:SelectionFlow
  label:string
  groupId?:string
  render:(pal:Pal,index:number,selected:boolean)=>ReactNode
}

function Options({flow,label,groupId,render}:OptionsProps){
  const uid=useId()
  const group=groupId??uid
  const {friends}=flow
  return <div role="radiogroup" aria-label={label} className="options">
    {friends.pals.map((pal,index)=>{
      const selected=friends.index===index
      return <label className="option" key={index} style={palette(pal)} data-choice={index} data-selected={selected}>
        <input type="radio" name={group} id={group+'-'+index} value={index} checked={selected}
          onChange={()=>friends.select(index)} aria-label={pal.name+'، '+pal.role}/>
        {render(pal,index,selected)}
      </label>
    })}
  </div>
}

function Mark({selected}:{selected:boolean}){
  return <span className="mark" aria-hidden="true">{selected&&<Check size={15} strokeWidth={3}/>}</span>
}

export function Spotlight(flow:SelectionFlow){
  const {friends:f,compact,still}=flow
  const origin=useRef<{x:number,y:number,pointerId:number}|null>(null)
  function finish(e:PointerEvent<HTMLElement>){
    const start=origin.current
    if(!start || start.pointerId!==e.pointerId)return
    origin.current=null
    if(e.type!=='pointerup')return
    const dx=e.clientX-start.x, dy=e.clientY-start.y
    if(Math.abs(dx)>85 && Math.abs(dx)>Math.abs(dy)*1.8){
      f.change(dx>0?1:-1)
    }
  }
  return <div className="spotlight choice" style={palette(f.current)}>
    <h1 tabIndex={-1}>{flow.expressive?'دستیارت را انتخاب کن':'دستیار خود را انتخاب کنید'}</h1>
    <div className="cast" data-no-swipe=""
      onPointerDown={event=>{
        if(!event.isPrimary||event.button!==0||(event.target as Element).closest('.neighbor'))return
        origin.current={x:event.clientX,y:event.clientY,pointerId:event.pointerId}
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerCancel={finish} onLostPointerCapture={finish} onPointerUp={finish}>
      {[-1,1].map(direction=>{
        const pal=f.pals[(f.index+direction+f.pals.length)%f.pals.length]
        return <button type="button" key={direction} className={'neighbor '+(direction===1?'next':'previous')}
          aria-label={'نمایش '+pal.name} onClick={()=>f.change(direction)}>
          <Portrait pal={pal}/>
        </button>
      })}
      <PalStage pal={f.current} still={still} compact={compact} expression={flow.expressive?'chosen':undefined}/>
    </div>
    <div className="block">
      <Switcher friends={f}/>
      <div aria-hidden="true" className="pagination">
        {f.pals.map((_,i)=><i key={i} data-current={i===f.index}/>)}
      </div>
      <span className="sr-text" aria-live="polite">{persian(f.index+1)} از {persian(f.pals.length)}</span>
      <Edit flow={flow}/>
      <Confirm {...flow}/>
    </div>
  </div>
}

export function Club(flow:SelectionFlow){
  const {friends:f,compact,still}=flow
  return <div className="team choice block">
    <header>
      <h1 tabIndex={-1}>{flow.expressive?'دستیارت را انتخاب کن':'دستیار شما کیست؟'}</h1>
      <p>{flow.expressive?'می‌توانی نام و ظاهرش را تغییر بدهی.':'یکی از چهار دستیار را انتخاب کنید.'}</p>
    </header>
    <Options flow={flow} label="دستیارها" render={(pal,i,active)=><>
      <Mark selected={active}/>
      <span className="member-art" aria-hidden="true">
        {active?<Stage id="friends" pal={pal} compact={compact} still={still} expression={flow.expressive?'chosen':undefined}/>:<Portrait pal={pal}/>}
      </span>
      <strong dir="auto">{pal.name}</strong>
      <span className="job">{fields[i].title}</span>
    </>}/>
    <div className="active-role">
      <span aria-live="polite">{f.current.role}</span>
      <Edit flow={flow}/>
    </div>
    <Confirm {...flow}/>
  </div>
}

function Purpose(flow:Flow){
  const {friends:f,compact,still}=flow
  return <div className="purpose choice block" style={palette(f.current)}>
    <Wave {...flow}/>
    <header>
      <Sigil size={48}/>
      <h1 tabIndex={-1}>برای چه کاری دستیار می‌خواهید؟</h1>
    </header>
    <Options flow={flow} label="حوزهٔ کاری" render={(_,i,active)=>{
      const {Icon,title}=fields[i]
      return <><Icon size={19}/>{title}{active&&<Check size={16} strokeWidth={2.75}/>}</>
    }}/>
    <div className="orbit">
      <div className="rings" aria-hidden="true"><i/><i/><i/></div>
      <PalStage pal={f.current} compact={compact} still={still}/>
    </div>
    <div className="proposal">
      <div aria-live="polite" aria-atomic="true">
        <strong className="pal-name" dir="auto">{f.current.name}</strong>
        <p>{f.current.role}</p>
      </div>
      <Edit flow={flow} small/>
    </div>
    <Confirm {...flow}/>
  </div>
}

function Lineup(flow:Flow){
  const {friends:f,compact,still}=flow
  const group=useId()
  return <div className="roster choice block">
    <div className="crew" data-no-swipe="" aria-hidden="true">
      <Stage id="crew" compact={compact} still={still} pals={f.pals} selected={f.index}/>
      {rolePositions.map(({name,u,v,radius},index)=>
        <label key={name} className="toy-target" htmlFor={group+'-'+index}
          style={{
            left:`calc(50% + ${u-.5} * min(100cqw, ${100*crewAspect}cqh))`,
            top:`${(v-(f.index===index ? .05 : 0))*100}%`,
            width:`max(44px, ${radius*1.9} * min(100cqw, ${100*crewAspect}cqh))`
          }}/>
      )}
    </div>
    <header>
      <h1 tabIndex={-1}>انتخاب دستیار</h1>
      <Edit flow={flow}/>
    </header>
    <Options flow={flow} groupId={group} label="انتخاب دستیار" render={(pal,_,active)=><>
      <Portrait pal={pal}/>
      <span className="summary">
        <strong dir="auto">{pal.name}</strong>
        <span className="job">{pal.role}</span>
      </span>
      <Mark selected={active}/>
    </>}/>
    <Confirm {...flow}/>
  </div>
}

export function Choose(flow:Flow){
  switch(flow.edition.id){
    case 'sorbet':return <Spotlight {...flow}/>
    case 'pals':return <Club {...flow}/>
    case 'current':return <Purpose {...flow}/>
    default:return <Lineup {...flow}/>
  }
}
