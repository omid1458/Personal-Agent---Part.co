import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {MotionConfig} from 'motion/react'
import {AnimateUIProvider} from '@animate-ui/react/provider'
import {Info, Pause, Play, RotateCcw, X} from 'lucide-react'
import {SquiCircleFilterStatic} from '../Squircle'
import {Atmosphere,useAtmosphere} from '../atmosphere/Atmosphere'
import {trackTypingDirection} from './direction'
import {Device} from './Device'
import {checkPersianWeight} from './typography'
import {demo, type Variant} from './useSetup'
import '../../vendor/bencho/LabelInput.css'
import '../entry.css'
import '../experience.css'
import '../studio.css'
import '../gallery.css'
import '../choice.css'
import './device.css'
import './login.css'
import './onboarding.css'
import './studio.css'
import '../conversation/conversation.css'
import '../conversation/talk.css'
import '../conversation/chat.css'
import '../conversation/hub.css'
import '../conversation/layers.css'
import '../calendar/calendar.css'
import '../calendar/sheets.css'
import '../atmosphere/sky.css'
import '../atmosphere/materials.css'
import '../atmosphere/weather.css'
import '../conversation/home.css'
import '../conversation/presence.css'
import '../conversation/tour.css'

const variants:Variant[]=[21,16]
const requested=Number(new URL(location.href).searchParams.get('v'))
const initial=variants.find(version=>version===requested)
const mobile=matchMedia('(max-width:739px), (max-height:539px) and (pointer:coarse)')
const motion=matchMedia('(prefers-reduced-motion: reduce)')

function Guide({close}:{close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog className="guide" ref={ref} aria-labelledby="guide-title" onClose={close}
    onClick={event=>{if(event.target===event.currentTarget)ref.current?.close()}}>
    <div className="guide-body">
      <header>
        <h2 id="guide-title">ورود آزمایشی به آوا</h2>
        <button type="button" onClick={()=>ref.current?.close()} aria-label="بستن"><X size={20}/></button>
      </header>
      <p>برای امتحان هر دو طرح از حساب نمونه استفاده کنید.</p>
      <div className="try">
        <span>نام کاربری سازمانی <bdi>{demo.username}</bdi></span>
        <span>رمز عبور <bdi>{demo.password}</bdi></span>
      </div>
      <p>بعد از معرفی آوا، تور آموزشی را انتخاب کن یا مستقیم دستیار خودت را بساز. در گفت‌وگو با دکمهٔ میکروفون می‌توانی «پخش نمونهٔ صوتی» را امتحان کنی.</p>
      <p>از نوار پایین یا منوی سه‌نقطهٔ چت وارد «تقویم» شو. روز را انتخاب کن و برای ثبت کار یا رویداد روی + بزن. برای امتحان نماها، «دیدن برنامهٔ نمونه» را انتخاب کن.</p>
      <p>به دستیار بگو «فردا ساعت ۹ گزارش فروش رو یادم بنداز». روز و ساعت را بررسی و پیش‌نویس را ثبت کن. یادآور هنگام باز بودن آوا نمایش داده می‌شود.</p>
      <p>مجوز اعلان و میکروفون با انتخاب خودت از مرورگر درخواست می‌شود. مرورگر ممکن است صدا را برای تشخیص گفتار ارسال کند.</p>
      <p>کارها و رویدادهای هر طرح در همین مرورگر با نام مستعارت ذخیره می‌شوند. ساعت‌ها به وقت تهران هستند. گفت‌وگوها، دستیارها و نشانک‌ها تا شروع دوباره یا بارگذاری صفحه می‌مانند.</p>
      <p>ورود، اتصال ابزارها و پاسخ‌های دستیار آزمایشی‌اند. برای ویرایش دستیار روی نامش در بالای مکالمه بزن.</p>
      <p>با دکمهٔ وسط نوار پایین به دستیار فعال برگرد. از «خانه» خلاصهٔ روزت را ببین و روی وضعیت هوا بزن تا شهر، نور و آسمان را عوض کنی. همین تنظیمات در منوی سه‌نقطه هم هستند.</p>
      <div className="guide-links">
        <a href="https://mobbin.com/screens/0a9953c0-5cc7-41a1-8218-88b5eaebca60?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">جدول هفته در Google Calendar</a>
        <a href="https://mobbin.com/flows/962651f8-b9e1-4fcb-9919-8f4a33d24f35?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">افزودن کار در Todoist</a>
        <a href="https://mobbin.com/screens/365eabc0-4a33-4d0c-81ee-60ce8a8b5af9?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">انتخاب تاریخ در Notion</a>
        <a href="https://mobbin.com/screens/ab52f517-d159-4cc6-a9a2-4bc947f62fbb?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">برنامه‌ریزی از گفت‌وگو در Saturn</a>
        <a href="https://mobbin.com/flows/498edf36-1e0f-4a2d-88a0-c22c7d7eda64" target="_blank" rel="noreferrer">مسیر راه‌اندازی در Mobbin</a>
        <a href="https://mobbin.com/screens/cc262e68-b24f-4279-b444-2341621f25bc" target="_blank" rel="noreferrer">صفحهٔ آماده‌سازی</a>
        <a href="https://mobbin.com/flows/22073a81-38e2-452b-a0d6-7cfb587b8c0c" target="_blank" rel="noreferrer">اولین گفت‌وگوی Grok Bot</a>
        <a href="https://mobbin.com/flows/6415ca5c-7ec6-49a7-b9da-2e97af7f5476?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">تنظیمات دستیار در Grok Bot</a>
        <a href="https://mobbin.com/flows/de710871-0f9f-4098-a99a-5213a621d99d?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">ویرایش ظاهر و فهرست چت‌های Grok Bot</a>
        <a href="https://mobbin.com/flows/db653040-e50f-4a3a-a7ef-806498004e04?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">جست‌وجو در Grok Bot</a>
        <a href="https://mobbin.com/screens/707990c5-15ab-4feb-943e-4184f883cf1d?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">کتابخانهٔ Muse</a>
        <a href="https://mobbin.com/screens/9abeafc8-c608-4e49-a4cd-296575e8f72c?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">ایده‌های Muse</a>
        <a href="https://mobbin.com/screens/bdf883d5-6784-4f32-bbc4-3c299352525b?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">فید Muse</a>
        <a href="https://mobbin.com/screens/2991c22f-10e1-4821-b3af-98fad33f2921?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp" target="_blank" rel="noreferrer">کارهای Muse</a>
        <a href="https://mobbin.com/flows/b186adf7-df27-4193-94f9-35787cf26766" target="_blank" rel="noreferrer">انجام کار در Muse</a>
        <a href="https://mobbin.com/flows/e513c0fe-fd2a-4f92-b7e7-756c9a8e9996" target="_blank" rel="noreferrer">گفت‌وگوی صوتی ChatGPT</a>
      </div>
      <details><summary>مجوزهای نرم‌افزار و قلم</summary><pre dir="ltr">{document.getElementById('notices')?.textContent}</pre></details>
    </div>
  </dialog>
}

function Preview(){
  const sky=useAtmosphere()
  useLayoutEffect(trackTypingDirection,[])
  const [narrow,setNarrow]=useState(mobile.matches)
  const [selected,select]=useState<Variant|undefined>(initial)
  const [active,activate]=useState<Variant>(initial??21)
  const [editorFor,setEditorFor]=useState<Variant|null>(null)
  const [epochs,setEpochs]=useState({21:0,16:0})
  const [guide,showGuide]=useState(false)
  const [still,setStill]=useState(motion.matches)
  const single=selected??(narrow?editorFor??active:undefined)
  function choose(version?:Variant){
    select(version)
    const url=new URL(location.href)
    url.search=version?'?v='+version:''
    try{history.replaceState(null,'',url)}catch{/* File previews can restrict history changes. */}
  }
  function replay(version?:Variant){
    setEpochs(state=>({
      21:state[21]+Number(version!==16),
      16:state[16]+Number(version!==21)
    }))
  }
  function pause(){setStill(value=>!value)}
  const info=()=>showGuide(true)
  useLayoutEffect(()=>{
    document.documentElement.toggleAttribute('data-still',still)
  },[still])
  useLayoutEffect(()=>{
    const measure=()=>{
      const viewport=window.visualViewport
      if(!viewport||viewport.scale!==1)return
      const root=document.documentElement.style
      root.setProperty('--available',viewport.height+'px')
      root.setProperty('--offset',viewport.offsetTop+'px')
    }
    const resize=()=>setNarrow(mobile.matches)
    const sync=()=>setStill(motion.matches)
    measure()
    mobile.addEventListener('change',resize)
    motion.addEventListener('change',sync)
    window.visualViewport?.addEventListener('resize',measure)
    window.visualViewport?.addEventListener('scroll',measure)
    return ()=>{
      mobile.removeEventListener('change',resize)
      motion.removeEventListener('change',sync)
      window.visualViewport?.removeEventListener('resize',measure)
      window.visualViewport?.removeEventListener('scroll',measure)
    }
  },[])
  const pauseLabel=still?'پخش حرکت':'توقف حرکت'
  const policy=still?'always':'never'
  return <AnimateUIProvider reducedMotion={policy}>
    <MotionConfig reducedMotion={policy}>
      <div className="filters" aria-hidden="true"><SquiCircleFilterStatic/></div>
      <main className="duo-board">
        {!narrow&&<header className="board-tools" inert={editorFor!==null}>
          <div className="board-brand">آوا<span>دستیار شخصی مدیران</span></div>
          <nav aria-label="انتخاب طرح">
            {[undefined,...variants].map(id=><button key={id??'both'} onClick={()=>choose(id)}
              aria-pressed={single===id}>{id?<bdi>V{id}</bdi>:'هر دو'}</button>)}
          </nav>
          <div className="tools">
            <button aria-label={pauseLabel} title={pauseLabel} onClick={pause}>
              {still?<Play size={18}/>:<Pause size={18}/>}</button>
            <button aria-label="شروع دوباره" title="شروع دوباره" onClick={()=>replay(single)}><RotateCcw size={18}/></button>
            <button aria-label="راهنمای ورود آزمایشی" title="راهنمای ورود آزمایشی" onClick={info}><Info size={19}/></button>
          </div>
        </header>}
        <div className="compare">
          {variants.map(id=>{
            const visible=!single||single===id
            const other=id===21?16:21
            const controls={appearance:()=>sky.display(true),grid:()=>choose(other),pause,replay:()=>replay(id),info}
            const blocked=editorFor!==null&&editorFor!==id
            return <div className="version" key={id} inert={blocked} hidden={!visible}
              onPointerDownCapture={()=>activate(id)} onFocusCapture={()=>activate(id)}>
              <div className="frame">
                <Device key={epochs[id]} variant={id} still={still||blocked} controls={controls} visible={visible}
                  paused={blocked||guide||sky.open}
                  setEditor={setEditorFor} switchLabel={'نمایش طرح V'+other}/>
              </div>
              {!narrow&&<div className="caption"><bdi>V{id}</bdi>{id===21?'جمع آوا':'پشمالو'}</div>}
            </div>
          })}
        </div>
      </main>
      {guide&&<Guide close={()=>showGuide(false)}/>}
    </MotionConfig>
  </AnimateUIProvider>
}

createRoot(document.getElementById('app')!).render(<Atmosphere><Preview/></Atmosphere>)
void checkPersianWeight()
