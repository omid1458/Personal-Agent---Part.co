import {useRef, useEffect, type ReactNode} from 'react'
import {ContextMenu as Menu} from '@animate-ui/react/primitives/base-ui/context-menu'
import {CalendarDays,CloudSun,House,Ellipsis,Info,LayoutGrid,Mail,Pause,Play,RotateCcw,Smartphone,X} from 'lucide-react'
import type {Entry} from './useEntry'

export type Controls={
  appearance?:()=>void
  grid:()=>void
  replay:()=>void
  pause:()=>void
  info:()=>void
}
type Props={children:ReactNode,entry?:Entry,controls:Controls,still:boolean,switchLabel?:string,openCalendar?:()=>void,openHome?:()=>void}

export function ArtworkMenu({children,entry,controls,still,switchLabel,openCalendar,openHome}:Props){
  const trigger=useRef<HTMLDivElement>(null)
  const more=useRef<HTMLButtonElement>(null)
  const isOpen=useRef(false)
  function show(){
    if(isOpen.current) return
    const rect=more.current!.getBoundingClientRect()
    trigger.current!.dispatchEvent(new MouseEvent('contextmenu',{
      bubbles:true,cancelable:true,clientX:rect.x+rect.width*.5,clientY:rect.y+rect.height*.83
    }))
  }
  return <Menu.Root onOpenChange={(open)=>{isOpen.current=open}}>
    <Menu.Trigger className="art-trigger" ref={trigger}>
      {children}
      <button type="button" className="more" aria-haspopup="menu" aria-label={openCalendar?'گزینه‌های گفت‌وگو':'گزینه‌های پیش‌نمایش'} ref={more} onClick={show}>
        <Ellipsis size={21}/>
      </button>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner className="menu-position" sideOffset={6} collisionPadding={12}>
        <Menu.Popup dir="rtl" className="context-popup" aria-label={openCalendar?'گزینه‌های گفت‌وگو':'گزینه‌های پیش‌نمایش'}>
          {openHome&&<Menu.Item onClick={openHome}><House/>خانه</Menu.Item>}
          {openCalendar&&<>
            <Menu.Item onClick={openCalendar}><CalendarDays/>تقویم</Menu.Item>
            <Menu.Separator/>
          </>}
          {entry&&entry.view!=='choose'&&entry.view!=='done'&&!entry.checking&&<>
          <Menu.Item onClick={()=>entry.go('work')}><Mail/>ورود با ایمیل کاری</Menu.Item>
          <Menu.Item onClick={()=>entry.go('mobile')}><Smartphone/>ورود با موبایل</Menu.Item>
          <Menu.Separator/>
          </>}
          {controls.appearance&&<Menu.Item onClick={controls.appearance}><CloudSun/>زمان و آب‌وهوا</Menu.Item>}
          <Menu.Item onClick={controls.grid}><LayoutGrid/>{switchLabel??'مشاهدهٔ همهٔ طرح‌ها'}</Menu.Item>
          <Menu.Item onClick={controls.replay}><RotateCcw/>شروع دوباره</Menu.Item>
          <Menu.Item onClick={controls.pause}>{still?<Play/>:<Pause/>}{still?'پخش حرکت':'توقف حرکت'}</Menu.Item>
          <Menu.Item onClick={controls.info}><Info/>راهنما و منابع</Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
}

const references=[
  ['Muse · Onboarding','https://mobbin.com/flows/e5a8e1bd-c38b-4775-b4bd-bf713e3afe38?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','ورود با کد شش‌رقمی و امکان ارسال دوباره'],
  ['Muse · AI agent','https://mobbin.com/flows/e2e83b76-ab77-401f-852d-2d4518045326?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','پرتره، نام و ویرایش شخصیت در طرح ۱۶'],
  ['Grok Bot · Mentioning a bot','https://mobbin.com/flows/4fb28b2d-90f8-43cf-a2c7-053afe440731?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','نمایش هویت دستیار فعال در طرح‌های ۲۱ و ۱۳'],
  ['pillowtalk · Onboarding','https://mobbin.com/flows/1813caf4-a39a-4a47-b1b4-28a5e60cba19?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','تغییر رنگ هنگام موفقیت و نمایش پیشرفت در طرح ۲۱'],
  ['Google Gemini · Onboarding','https://mobbin.com/flows/5271df1b-ad6c-423c-b6d1-72cd5e23cb25?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','انتخاب دستیار بر پایهٔ نیاز کاری در طرح ۱۷'],
  ['ChatGPT · Onboarding','https://mobbin.com/flows/a3d88c2e-f61e-4b0c-9b0b-d2f452c2b516?tab=screens&utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp','فرم تک‌مرحله‌ای ایمیل و نمایش مقصد کد در طرح‌های ۱۷ و ۱۳']
]
const credits=[
  ['Libraries.dev · Border Beam','https://libraries.dev/beam.html','نور متحرک دور دکمهٔ موبایل'],
  ['Transitions.dev · Text States Swap','https://transitions.dev/studio.html?lib=text-states-swap','تغییر متن دکمه، نسخهٔ اقتباسی'],
  ['Animate UI · Context Menu','https://animate-ui.com/docs/primitives/base-ui/context-menu','منوی لمس طولانی'],
  ['Bencho · One-time code','https://bencho.dev/blocks/one-time-code','کد شش‌رقمی با پشتیبانی از ارقام فارسی'],
  ['Skiper UI · Skiper63','https://skiper-ui.com/v1/skiper63','گوشه‌های پیوستهٔ نشان اسکن'],
]

export function Guide({close}:{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{dialog.current?.showModal()},[])
  return <dialog className="guide" aria-labelledby="guide-title" ref={dialog} onClose={close}
    onClick={ev=>{if(ev.target===ev.currentTarget)dialog.current?.close()}}>
    <div className="guide-body">
      <header><h2 id="guide-title">راهنمای پیش‌نمایش</h2>
        <button onClick={()=>dialog.current?.close()} aria-label="بستن"><X size={20}/></button>
      </header>
      <p>آوا دستیار شخصی مدیران است. ورود، ارسال کد و اسکن چهره در این پیش‌نمایش شبیه‌سازی می‌شوند. اطلاعات فرم فقط در همین صفحه می‌ماند.</p>
      <div className="try">
        <span>شمارهٔ نمونه <bdi>۰۹۱۲۳۴۵۶۷۸۹</bdi></span>
        <span>ایمیل نمونه <bdi>demo@example.com</bdi></span>
        <span>کد ورود <bdi>۱۲۳۴۵۶</bdi></span>
      </div>
      <p>روی فضای خالی به چپ یا راست بکشید تا طرح عوض شود. برای دیدن منو، بالای صفحه را نگه دارید یا سه‌نقطه را بزنید.</p>
      <p>با زدن تصویر دستیار، شخصیت و ظاهرش را انتخاب کنید. روی موهایش دست بکشید تا حرکتشان را ببینید. تغییرات هر دستیار تا وقتی در همان طرح هستید حفظ می‌شود.</p>
      <p className="keys">کلیدهای ۱ تا ۴ به‌ترتیب برای طرح‌های ۱۶، ۲۱، ۱۷ و ۱۳، پیکان‌ها برای جابه‌جایی، R برای بازپخش و Esc برای بازگشت به مجموعه.</p>
      <h3>مسیرهای بررسی‌شده در Mobbin</h3>
      <div className="credits">
        {references.map(([name,url,role])=><a key={name} href={url} target="_blank" rel="noreferrer"><bdi dir="ltr">{name}</bdi><span>{role}</span></a>)}
      </div>
      <h3>اجزای رابط</h3>
      <div className="credits">
        {credits.map(([name,url,role])=><a key={name} href={url} target="_blank" rel="noreferrer"><bdi dir="ltr">{name}</bdi><span>{role}</span></a>)}
      </div>
      <p>مدل‌های پنج همراه کنجکاو در Blender ساخته شده‌اند. شخصیت‌های «دستیار من» و حرکت سه‌بعدی با Three.js اجرا می‌شوند. تغییر حالت‌های رابط با Motion اجرا می‌شود.</p>
      <details><summary>مجوزهای نرم‌افزار و قلم</summary><pre dir="ltr">{document.getElementById('notices')?.textContent}</pre></details>
    </div>
  </dialog>
}
