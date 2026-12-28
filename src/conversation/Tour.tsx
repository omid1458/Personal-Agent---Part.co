import {useId,type ReactNode} from 'react'
import {ChevronLeft,ChevronRight,Sparkles,X} from 'lucide-react'
import {persian} from '../model'
import {traits,type Trait} from '../Traits'

export const steps=['name',...Object.keys(traits) as Trait[],'save'] as const
export type MakerStep=typeof steps[number]
const instructions:Record<MakerStep,string>={
  name:'اول برای دستیار خودت یک اسم انتخاب کن.',
  style:'سبک تصویرش رو انتخاب کن. مثلاً پشمالو یا انیمه.',
  shape:'اینجا می‌تونی فرم بدنش رو عوض کنی.',
  outfit:'لباس دلخواهت رو امتحان کن یا بدون لباس ادامه بده.',
  prop:'می‌تونی عینک، کلاه یا لوازم دیگه بهش اضافه کنی.',
  mood:'حالتی رو انتخاب کن که در حالت عادی توی صورتش می‌بینی.',
  color:'رنگ دلخواهت رو روی خود دستیار ببین.',
  save:'با «ساخت دستیار» وارد اولین گفت‌وگوت می‌شی.'
}

type CoachProps={
  children:ReactNode
  skip:()=>void
  next?:()=>void
  back?:()=>void
  counter?:string
  last?:boolean
}
export function Coach({children,skip,next,back,counter,last}:CoachProps){
  const id=useId()
  return <aside className="coach" aria-labelledby={id}>
    <button type="button" className="coach-dismiss" onClick={skip} aria-label="رد کردن تور"><X size={17}/></button>
    <div className="coach-copy" role="status" aria-atomic="true">
      {counter&&<span><Sparkles size={12}/>{counter}</span>}
      <p id={id}>{children}</p>
    </div>
    {back&&<button type="button" className="coach-back" aria-label="مرحلهٔ قبل" onClick={back}><ChevronRight size={17}/></button>}
    {next&&<button type="button" className="coach-next" onClick={next}>
      {last?'پایان':'بعدی'}{!last&&<ChevronLeft size={14}/>}
    </button>}
  </aside>
}

export function MakerCoach({step,move,skip}:{step:MakerStep,move:(step:MakerStep)=>void,skip:()=>void}){
  const index=steps.indexOf(step)
  return <Coach skip={skip} counter={persian(index+1)+' از '+persian(steps.length)}
    back={index>0?()=>move(steps[index-1]):undefined}
    next={index<steps.length-1?()=>move(steps[index+1]):undefined}>
    {instructions[step]}
  </Coach>
}

export const dockSteps=[
  ['calendar','برنامه‌ات اینجاست. با + کار یا رویداد تازه بساز.'],
  ['home','در خانه می‌تونی برنامهٔ امروز و کارهای مهم رو یک‌جا ببینی.'],
  ['agent','با دکمهٔ وسط، گفت‌وگو با دستیار اصلی‌ات رو باز کن.'],
  ['inbox','برای انتخاب دستیار اصلی یا تنظیماتش، روی دستیار نگه دار.'],
  ['apps','از اینجا به کارها، خبرها، ایده‌ها و کتابخانه دسترسی داری.']
] as const
export function TourDock({step,move}:{step:number,move:(next?:number)=>void}){
  const last=step===dockSteps.length-1
  const [slot,hint]=dockSteps[step]
  return <div className="dock-tour" data-stop={slot}>
    <Coach skip={()=>move()} counter={persian(step+1)+' از '+persian(dockSteps.length)}
      back={step?()=>move(step-1):undefined} next={()=>move(last?undefined:step+1)} last={last}>
      {hint}
    </Coach>
  </div>
}
