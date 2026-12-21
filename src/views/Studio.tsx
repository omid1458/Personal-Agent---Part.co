import {useId,useRef,useState,useLayoutEffect} from 'react'
import {AudioLines, Check, ChevronLeft, ChevronRight, CircleEllipsis, Ear, Pencil, RotateCcw, Settings, Smile, X} from 'lucide-react'
import {TraitButtons,traits,type Trait} from '../Traits'
import {Stage} from '../art/Stage'
import {colors, type Pal,type Companions} from '../companions'
import {Poster} from '../art/Poster'
import {Action} from '../EntryParts'
import type {Entry} from '../useEntry'
import type {Expression} from '../art/expression'
import {displayName} from '../duo/names'

export function Portrait({pal}:{pal:Pal}){
  return <span className="portrait" aria-hidden="true" style={{background:colors[pal.color].paper}}>
    <Poster look={pal}/>
  </span>
}

type StageProps={pal:Pal,compact:boolean,still:boolean,happy?:boolean,expression?:Expression}
export function PalStage({pal,compact,still,happy=false,expression}:StageProps){
  return <div className="pal-stage" data-no-swipe="">
    <Stage id="friends" pal={pal} compact={compact} still={still} happy={happy}
      expression={expression}/>
  </div>
}

export function Selectors({friends:f}:{friends:Companions}){
  return <div className="selectors" role="group" aria-label="انتخاب دستیار">
    {f.pals.map((pal,i)=><button type="button" key={i} onClick={()=>f.select(i)}
      aria-pressed={i===f.index} aria-label={pal.name} title={pal.name}>
      <Portrait pal={pal}/>{i===f.index&&<i><Check size={12} strokeWidth={3}/></i>}
    </button>)}
  </div>
}

export function Switcher({friends:f}:{friends:Companions}){
  return <div className="switcher">
    <button type="button" className="pal-prev" onClick={()=>f.change(-1)} aria-label="دستیار قبلی"><ChevronRight/></button>
    <div aria-live="polite" aria-atomic="true">
      <strong className="pal-name" key={f.index} dir="auto">{f.current.name}</strong><p>{f.current.role}</p>
    </div>
    <button type="button" className="pal-next" onClick={()=>f.change(1)} aria-label="دستیار بعدی"><ChevronLeft/></button>
  </div>
}

const preview=[
  ['idle','آماده',Smile],['hearing','شنیدن',Ear],['thinking','فکر کردن',CircleEllipsis],
  ['working','کار کردن',Settings],['speaking','صحبت',AudioLines]
] as const

type EditorProps={
  friends:Companions
  entry:Pick<Entry,'overlay'|'dismiss'>
  still:boolean
  compact:boolean
  expression?:Expression
  onReact?:(cue:Expression)=>void
  titleId?:string
}


export function Studio({friends:f,entry,still,compact,expression,onReact,titleId='dialog-title'}:EditorProps){
  const errorId=useId()
  const [trait,setTrait]=useState<Trait>('style')
  const [manner,setManner]=useState<Expression>('idle')
  const name=useRef<HTMLInputElement>(null)
  const [error,setError]=useState(false)
  const editing=!!f.draft
  const standalone=entry.overlay==='edit'
  function cancel(){
    f.cancel()
    if(standalone)entry.dismiss()
  }
  const model=f.draft||f.current
  const panel=useRef<HTMLDivElement>(null)
  const editButton=useRef<HTMLButtonElement>(null)
  const wasEditing=useRef(false)
  useLayoutEffect(()=>{
    if(editing)panel.current?.focus({preventScroll:true})
    else if(wasEditing.current)editButton.current?.focus({preventScroll:true})
    panel.current?.closest('.overlay')?.scrollTo(0,0)
    wasEditing.current=editing
    setError(false)
  },[editing])
  return <div ref={panel} data-style={model.style} tabIndex={-1} className={'studio '+(editing?'editing':'choosing')} style={{background:colors[model.color].paper}}>
    <header className="studio-bar">
      <button type="button" className="studio-close" aria-label={editing?'لغو تغییرات':'بستن'} onClick={editing?cancel:entry.dismiss}><X size={22}/></button>
      <h2 id={titleId}>{editing?'شخصی‌سازی':'دستیار من'}</h2>
      {editing?<button type="button" aria-label="بازنشانی ظاهر و نام" className="restore" onClick={()=>{f.reset();setError(false);setManner('idle');onReact?.('idle')}}>
        <RotateCcw size={20}/></button>:<span/>}
    </header>
    <div className="studio-hero">
      <PalStage pal={model} still={still} compact={compact} expression={error?'curious':expression==='listening'?'listening':manner}/>
    </div>
    {editing&&<div className="manner" role="group" aria-label="پیش‌نمایش رفتار">
      {preview.map(([cue,label,Icon])=><button key={cue} type="button" data-cue={cue}
        aria-pressed={manner===cue} onClick={()=>{setManner(cue);onReact?.(cue)}}>
        <Icon size={18} aria-hidden="true"/>{label}
      </button>)}
    </div>}
    {editing?<form className="editor" noValidate onSubmit={ev=>{
        ev.preventDefault()
        const saved=onReact?displayName(model.name):model.name.trim()
        if(!saved){setError(true);name.current?.focus();onReact?.('curious');return}
        f.commit(saved)
        if(standalone)entry.dismiss()
      }}>
        <label className="name-field"><span>نام دستیار</span>
          <input ref={name} required autoComplete="off" type="text" maxLength={18} dir="auto"
            value={model.name} aria-invalid={error} aria-describedby={error?errorId:undefined}
            onFocus={()=>onReact?.('listening')} onBlur={()=>onReact?.(manner)} onChange={e=>{setError(false);f.update({name:e.target.value})}}/>
        </label>
        {error&&<p className="issue" role="alert" id={errorId}>یک نام برای دستیار بنویسید.</p>}
        <div className="trait-tabs" role="group" aria-label="ویژگی دستیار">
          {(Object.keys(traits) as Trait[]).map(key=>
            <button type="button" data-trait={key} key={key} onClick={()=>setTrait(key)}
              aria-pressed={key===trait}>{traits[key]}</button>)}
        </div>
        <div className="trait-options">
          <TraitButtons key={trait} trait={trait} look={model} value={model[trait]} choose={v=>{
            f.update({[trait]:v})
            if(trait==='mood')setManner('idle')
          }}/>
        </div>
        <div className="edit-actions">
          <Action label="ذخیره" className="save-pal" icon={<Check size={18}/>}/>
          <button type="button" className="cancel-pal" onClick={cancel}>لغو</button>
        </div>
      </form>:
      <div className="choose-pal">
        <Switcher friends={f}/>
        <Selectors friends={f}/>
        <button type="button" className="pal-edit" ref={editButton} onClick={f.start}><Pencil size={17}/>شخصی‌سازی</button>
        <Action label={'ادامه با '+f.current.name} className="select-pal" onClick={entry.dismiss}/>
      </div>}
  </div>
}
