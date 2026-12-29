import {useId,useLayoutEffect,useRef} from 'react'
import {CircleAlert} from '../icons'

const permissions={
  call:{
    title:'اجازهٔ دسترسی به میکروفون',
    reason:'برای مکالمهٔ صوتی، آوا در این تماس بعد از هر پاسخ دوباره گوش می‌دهد. هر وقت خواستی می‌توانی میکروفون را خاموش کنی.'
  },
  dictation:{
    title:'اجازهٔ دسترسی به میکروفون',
    reason:'آوا صدایت را به متن تبدیل می‌کند. پیش از ارسال می‌توانی پیام را بخوانی و ویرایش کنی.'
  },
  calendar:{
    title:'اجازهٔ دسترسی به میکروفون',
    reason:'آوا توضیحاتت را به متن تبدیل می‌کند تا پیش از ثبت در تقویم، برنامه را بررسی کنی.'
  },
  notifications:{
    title:'اجازهٔ نمایش اعلان‌ها',
    reason:'این مجوز به آوا اجازه می‌دهد یادآوری‌ها را در مرورگر نشان دهد. در این نسخه اعلان‌ها نمونه‌اند.'
  }
}

export type PermissionRequest={
  purpose:keyof typeof permissions
  allow:()=>void
  decline:()=>void
}

export function PermissionDialog({request}:{request:PermissionRequest}){
  const dialog=useRef<HTMLDialogElement>(null)
  const label=useId()
  const description=useId()
  const {title,reason}=permissions[request.purpose]
  useLayoutEffect(()=>{
    const node=dialog.current!
    node.showModal()
    return ()=>node.close()
  },[])
  function choose(accept:boolean){
    const node=dialog.current
    if(!node?.open)return
    node.close()
    if(accept)request.allow()
    else request.decline()
  }
  return <dialog ref={dialog} className="permission-dialog" data-purpose={request.purpose}
    dir="rtl" aria-labelledby={label} aria-describedby={description}
    onCancel={event=>{event.preventDefault();choose(false)}}
    onKeyDown={event=>{
      // Keep an enclosing sheet from handling the same Escape or Tab.
      event.stopPropagation()
      if(event.key==='Escape'){
        event.preventDefault()
        choose(false)
      }else if(event.key==='Tab'){
        event.preventDefault()
        const [decline,allow]=event.currentTarget.querySelectorAll('button')
        const next=event.target===decline?allow:decline
        next.focus({preventScroll:true})
      }
    }}>
    <CircleAlert size={33} strokeWidth={1.7} aria-hidden/>
    <h2 id={label}>{title}</h2>
    <p id={description}>{reason}</p>
    <div className="permission-actions">
      <button type="button" className="permission-decline" onClick={()=>choose(false)}>رد کردن</button>
      <button type="button" className="permission-allow" onClick={()=>choose(true)}>اجازه می‌دهم</button>
    </div>
  </dialog>
}
