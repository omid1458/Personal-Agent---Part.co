import {WarningIcon} from '../WarningIcon'
import {SlidingTabs} from '../conversation/SlidingTabs'
import {useId,useRef,useState,useLayoutEffect} from 'react'
import {AudioLines, Check, ChevronLeft, ChevronRight, CircleEllipsis, Ear, Pencil, RotateCcw, Settings, Smile, X} from '../icons'
import {TraitButtons,traits,type Trait} from '../Traits'
import {Stage} from '../art/Stage'
import {colors, type Pal,type Companions} from '../companions'
import {Poster} from '../art/Poster'
import {Action} from '../EntryParts'
import type {Entry} from '../useEntry'
import type {Expression} from '../art/expression'
import {displayName} from '../duo/names'
import {MakerCoach,type MakerStep} from '../conversation/Tour'
import {textDirection} from '../duo/direction'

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

type DesignerProps={
  model:Pal
  still:boolean
  compact:boolean
  update:(patch:Partial<Pal>)=>void
  commit:(name:string)=>void
  cancel:()=>void
  creating?:boolean
  skipTour?:()=>void
  expression?:Expression
  onReact?:(cue:Expression)=>void
}

export function Designer({model,still,compact,update,commit,cancel,creating,expression,onReact,skipTour}:DesignerProps){
  const [trait,setTrait]=useState<Trait>('style')
  const [manner,setManner]=useState<Expression>('idle')
  const errorId=useId()
  const name=useRef<HTMLInputElement>(null)
  const [error,setError]=useState(false)
  const [step,guide]=useState<MakerStep>('name')
  const form=useRef<HTMLFormElement>(null)
  function checkName(){
    const saved=creating||onReact?displayName(model.name):model.name.trim()
    if(!saved){
      setError(true)
      guide('name')
      name.current?.focus()
      onReact?.('curious')
    }
    return saved
  }
  function move(next:MakerStep){
    if(step==='name'&&!checkName())return
    if(next==='name')name.current?.focus()
    else if(next!=='save')setTrait(next)
    guide(next)
  }
  useLayoutEffect(()=>{
    if(!skipTour)return
    const selector=step==='name'?'.name-field':step==='save'?'.save-pal':'.trait-options'
    form.current?.querySelector(selector)?.scrollIntoView({block:'nearest'})
  },[step,!!skipTour])
  return <>
    <div className="studio-hero">
      <PalStage pal={model} still={still} compact={compact} expression={error?'curious':creating?expression:expression==='listening'?'listening':manner}/>
    </div>
    {!creating&&<div className="manner" role="group" aria-label="پیش‌نمایش رفتار">
      {preview.map(([cue,label,Icon])=><button key={cue} type="button" data-cue={cue}
        aria-pressed={manner===cue} onClick={()=>{setManner(cue);onReact?.(cue)}}>
        <Icon size={18} aria-hidden="true"/>{label}
      </button>)}
    </div>}
    <form ref={form} className="editor" noValidate data-step={skipTour?step:undefined} onSubmit={ev=>{
        ev.preventDefault()
        const saved=checkName()
        if(saved)commit(saved)
      }}>
        {skipTour&&<MakerCoach step={step} move={move} skip={skipTour}/>}
        <label className="name-field"><span>نام دستیار</span>
          <input ref={name} name="agent-name" required autoComplete="off" type="text" maxLength={18} dir={textDirection(model.name)}
            enterKeyHint={skipTour?'next':'done'} onKeyDown={e=>{
              if(skipTour&&e.key==='Enter'&&!e.nativeEvent.isComposing){
                e.preventDefault()
                if(checkName()){e.currentTarget.blur();move('style')}
              }
            }}
            value={model.name} placeholder={creating?"یک اسم انتخاب کن":undefined} aria-invalid={error} aria-describedby={error?errorId:undefined}
            onFocus={()=>{if(skipTour)guide('name');onReact?.('listening')}} onBlur={()=>onReact?.(manner)} onChange={e=>{setError(false);update({name:e.target.value})}}/>
        </label>
        {error&&<p className="issue" role="alert" id={errorId}><WarningIcon/>یک نام برای دستیار بنویسید.</p>}
        <SlidingTabs className="trait-tabs" label="ویژگی دستیار">
          {(Object.keys(traits) as Trait[]).map(key=>
            <button type="button" data-trait={key} key={key} onClick={()=>{setTrait(key);if(skipTour)guide(key)}}
              aria-pressed={key===trait}>{traits[key]}</button>)}
        </SlidingTabs>
        <div className="trait-options">
          <TraitButtons key={trait} trait={trait} look={model} value={model[trait]} choose={v=>{
            update({[trait]:v})
            if(skipTour)guide(trait)
            if(creating)onReact?.(trait==='mood'?'idle':'chosen')
            if(trait==='mood')setManner('idle')
          }}/>
        </div>
        <div className="edit-actions">
          <Action label={creating?"ساخت دستیار":"ذخیره"} className="save-pal" icon={<Check size={18}/>}/>
          {!creating&&<button type="button" className="cancel-pal" onClick={cancel}>لغو</button>}
        </div>
      </form>
  </>
}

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
  const [resets,reset]=useState(0)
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
  },[editing])
  return <div ref={panel} data-style={model.style} tabIndex={-1} className={'studio '+(editing?'editing':'choosing')} style={{background:colors[model.color].paper}}>
    <header className="studio-bar">
      <button type="button" className="studio-close" aria-label={editing?'لغو تغییرات':'بستن'} onClick={editing?cancel:entry.dismiss}><X size={22}/></button>
      <h2 id={titleId}>{editing?'شخصی‌سازی':'دستیار من'}</h2>
      {editing?<button type="button" aria-label="بازنشانی ظاهر و نام" className="restore" onClick={()=>{f.reset();reset(n=>n+1);onReact?.('idle')}}>
        <RotateCcw size={20}/></button>:<span/>}
    </header>
    {editing?<Designer key={resets} model={model} still={still} compact={compact} expression={expression}
      onReact={onReact} update={f.update} cancel={cancel} commit={name=>{
        f.commit(name)
        if(standalone)entry.dismiss()
      }}/>:<>
      <div className="studio-hero"><PalStage pal={model} still={still} compact={compact} expression={expression}/></div>
      <div className="choose-pal">
        <Switcher friends={f}/>
        <Selectors friends={f}/>
        <button type="button" className="pal-edit" ref={editButton} onClick={f.start}><Pencil size={17}/>شخصی‌سازی</button>
        <Action label={'ادامه با '+f.current.name} className="select-pal" onClick={entry.dismiss}/>
      </div>
    </>}
  </div>
}
