import {WarningIcon} from '../WarningIcon'
import {SlidingTabs} from './SlidingTabs'
import {useId,useRef,useState,type FormEvent} from 'react'
import {Bell,Check,ChevronLeft,ClipboardList,Plus,Repeat2,RotateCcw,SlidersHorizontal,Trash2} from '../icons'
import {motion} from 'motion/react'
import {Stage} from '../art/Stage'
import {TraitButtons,traits,type Trait} from '../Traits'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {Layer} from './Layer'
import {repeats,type Task,type Workspace} from './workspace'

function Switch({label,checked,change}:{label:string,checked:boolean,change:()=>void}){
  return <button type="button" className="setting-switch" role="switch" aria-checked={checked} onClick={change}>
    <span>{label}</span><i aria-hidden/>
  </button>
}

type Props={
  agent:number
  work:Workspace
  close:()=>void
  still:boolean
}
type Group='appearance'|'instructions'|'routines'

export function AgentSettings({agent,work,close,still}:Props){
  const formId=useId()
  const name=useRef<HTMLInputElement>(null)
  const routineInput=useRef<HTMLInputElement>(null)
  const [model,edit]=useState(work.agents[agent].profile)
  const [behavior,setBehavior]=useState(work.options(agent))
  const [routines,setRoutines]=useState(()=>work.planner.items.filter(row=>
    row.agent===agent&&row.kind!=='event'&&row.repeat!=='once'))
  const [routine,setRoutine]=useState('')
  const [frequency,setFrequency]=useState<'daily'|'weekly'>('daily')
  const counter=useRef(0)
  const [expanded,expand]=useState<Group>()
  const [trait,pick]=useState<Trait>('style')
  const [error,setError]=useState(false)
  const [reading,watch]=useState(false)
  const appearance=['style','outfit','mood','prop'] as const

  function save(event:FormEvent){
    event.preventDefault()
    const cleanName=displayName(model.name)
    if(!cleanName){
      setError(true)
      name.current?.focus()
      return
    }
    work.editAgent(agent,{...model,name:cleanName,role:displayName(model.role)})
    work.saveSettings(agent,behavior,displayName(routine)?[...routines,newRoutine()]:routines,cleanName)
    close()
  }
  function newRoutine():Task{
    return {agent,id:--counter.current,date:work.planner.day,done:false,title:displayName(routine),repeat:frequency}
  }
  function addRoutine(){
    if(!displayName(routine))return
    setRoutines([...routines,newRoutine()])
    setRoutine('')
    routineInput.current?.focus()
  }
  function disclosure(key:Group,title:string,Icon:typeof SlidersHorizontal){
    return <button type="button" className="pref-link" aria-expanded={expanded===key}
      data-pref={key} onClick={event=>{
        const trigger=event.currentTarget
        expand(expanded===key?undefined:key)
        if(expanded!==key)requestAnimationFrame(()=>{
          trigger.parentElement?.scrollIntoView({block:'nearest',behavior:still?'instant':'smooth'})
        })
      }}>
      <Icon size={19}/><span>{title}</span><ChevronLeft size={17} aria-hidden/>
    </button>
  }
  function options(key:Trait){
    return <TraitButtons trait={key} key={key} look={model} value={model[key]}
      choose={index=>edit({...model,[key]:index})}/>
  }

  return <Layer full title="تنظیمات دستیار" className="agent-settings" close={close} still={still}
    action={<button type="submit" form={formId} className="profile-save">ذخیره</button>}>
    <form id={formId} onSubmit={save} noValidate>
      <div className="profile-model">
        <Stage id="friends" pal={model} compact={false} still={still} expression={reading?'reading':'idle'}/>
      </div>
      <div className="pref-group profile-fields" onFocus={()=>watch(true)} onBlur={()=>watch(false)}>
        <input ref={name} name="agent-name" aria-label="نام دستیار" dir={textDirection(model.name)} maxLength={18} required
          placeholder="نام دستیار" autoComplete="off" value={model.name} aria-invalid={error}
          aria-describedby={error?formId+'-error':undefined}
          onChange={event=>{setError(false);edit({...model,name:event.target.value})}}/>
        {error&&<p className="issue" id={formId+'-error'} role="alert"><WarningIcon/>نام دستیار را وارد کن.</p>}
        <input name="agent-title" value={model.role} dir={textDirection(model.role)} maxLength={48} aria-label="عنوان دستیار"
          placeholder="عنوان دستیار (اختیاری)" autoComplete="off" onChange={event=>edit({...model,role:event.target.value})}/>
      </div>
      <h3>ظاهر دستیار</h3>
      <div className="pref-group">
        <div className="profile-palette">
          {options('color')}
          {options('shape')}
        </div>
        {disclosure('appearance','سبک، لباس، چهره و لوازم',SlidersHorizontal)}
        {expanded==='appearance'&&<div className="extra-traits">
          <SlidingTabs className="trait-tabs" label="جزئیات ظاهر">
            {appearance.map(key=><button type="button" key={key} data-trait={key} aria-pressed={key===trait}
              onClick={()=>pick(key)}>{traits[key]}</button>)}
          </SlidingTabs>
          <motion.div key={trait} initial={still?false:{opacity:0,y:4}} animate={{opacity:1,y:0}}>
            {options(trait)}
          </motion.div>
        </div>}
        <button type="button" className="pref-link reset-look" onClick={()=>{
          const {name,role}=model
          edit({...work.agents[agent].original,name,role})
        }}><RotateCcw size={17}/>بازنشانی ظاهر</button>
      </div>
      <h3>رفتار دستیار</h3>
      <div className="pref-group">
        {disclosure('instructions','دستورهای پاسخ',ClipboardList)}
        {expanded==='instructions'&&<div className="response-options">
          <Switch label="اول خلاصه را نشان بده" checked={behavior.brief}
            change={()=>setBehavior({...behavior,brief:!behavior.brief})}/>
          <Switch label="سؤال بعدی را پیشنهاد بده" checked={behavior.followUp}
            change={()=>setBehavior({...behavior,followUp:!behavior.followUp})}/>
        </div>}
      </div>
      <div className="pref-group">
        {disclosure('routines','کارهای تکرارشونده',Repeat2)}
        {expanded==='routines'&&<div className="routine-options">
          {routines.map(item=><div key={item.id} className="routine-item">
            <bdi>{item.title}</bdi><small>{repeats[item.repeat]}</small>
            <button type="button" aria-label={'حذف '+item.title} onClick={()=>{
              setRoutines(routines.filter(r=>r.id!==item.id))
              routineInput.current?.focus()
            }}>
              <Trash2 size={17}/></button>
          </div>)}
          <div className="add-routine">
            <input ref={routineInput} dir={textDirection(routine)} placeholder="عنوان کار" aria-label="عنوان کار تکرارشونده" maxLength={80}
              value={routine} onChange={event=>setRoutine(event.target.value)}
              onKeyDown={event=>{
                if(event.key==='Enter'&&!event.nativeEvent.isComposing){event.preventDefault();addRoutine()}
              }}/>
            <select aria-label="زمان تکرار" value={frequency} onChange={e=>setFrequency(e.target.value==='daily'?'daily':'weekly')}>
              <option value="daily">هر روز</option><option value="weekly">هر هفته</option>
            </select>
            <button type="button" aria-label="افزودن کار تکراری" disabled={!displayName(routine)} onClick={addRoutine}>
              {displayName(routine)?<Check size={19}/>:<Plus size={19}/>}
            </button>
          </div>
          <p>بعد از ذخیره، این موارد در بخش کارها دیده می‌شوند.</p>
        </div>}
      </div>
      <div className="pref-group alert-pref">
        <Bell size={19} aria-hidden/>
        <Switch label="نشان پیام تازه" checked={behavior.notify}
          change={()=>setBehavior({...behavior,notify:!behavior.notify})}/>
      </div>
      <p className="preference-hint">وقتی بیرون از این گفت‌وگو هستی، پاسخ تازه را در اعلان‌ها و فهرست دستیارها می‌بینی.</p>
    </form>
  </Layer>
}
