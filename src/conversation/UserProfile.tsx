import {useId,useRef,useState,type FormEvent} from 'react'
import {AtSign,BriefcaseBusiness,Camera,ChevronLeft,Settings,Trash2,UserRound} from 'lucide-react'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {accountIssue,restoreAccount,type Account} from './account'
import {Layer} from './Layer'
import {ProfileSettings} from './ProfileSettings'
import type {Workspace} from './workspace'

export function AccountPhoto({account}:{account:Account}){
  return <span className="account-photo" aria-hidden>
    {account.photo?<img src={account.photo} alt=""/>:<UserRound strokeWidth={1.65}/>}
  </span>
}

async function processPhoto(file:File){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('یک عکس JPG، PNG یا WebP انتخاب کن.')
  if(file.size>10*1024*1024)throw Error('حجم عکس باید حداکثر ۱۰ مگابایت باشد.')
  const url=URL.createObjectURL(file)
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    const size=Math.min(image.naturalWidth,image.naturalHeight)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const context=canvas.getContext('2d')!
    context.fillStyle='#f3e9e0'
    context.fillRect(0,0,256,256)
    context.drawImage(image,(image.naturalWidth-size)/2,(image.naturalHeight-size)/2,size,size,0,0,256,256)
    return canvas.toDataURL('image/jpeg',.88)
  }catch{
    throw Error('عکس باز نشد. یک فایل دیگر انتخاب کن.')
  }finally{
    URL.revokeObjectURL(url)
  }
}

const fields=[
  {key:'nickname',label:'نام مستعار',icon:UserRound,placeholder:'چطور صدات کنیم؟',limit:96},
  {key:'username',label:'نام کاربری',icon:AtSign,placeholder:'شناسهٔ دلخواه',limit:32},
  {key:'role',label:'سمت شغلی',icon:BriefcaseBusiness,placeholder:'مثلاً مدیر محصول',limit:64}
] as const

type Props={
  work:Workspace
  active:boolean
  temporary:boolean
  save:(value:Account)=>void
  signOut:()=>boolean
  close:()=>void
  still:boolean
}

export function UserProfile({work,active,save,signOut,close,still,temporary}:Props){
  const id=useId()
  const picker=useRef<HTMLInputElement>(null)
  const pickButton=useRef<HTMLButtonElement>(null)
  const [draft,setDraft]=useState(work.account)
  const [issue,setIssue]=useState<ReturnType<typeof accountIssue>>()
  const [busy,setBusy]=useState(false)
  const [photoError,setPhotoError]=useState('')
  const [view,setView]=useState<'profile'|'settings'|'return'>('profile')

  async function choosePhoto(file:File){
    setPhotoError('')
    setBusy(true)
    try{
      const photo=await processPhoto(file)
      setDraft(old=>({...old,photo}))
    }catch(error){
      setPhotoError((error as Error).message)
    }finally{
      setBusy(false)
    }
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(busy)return
    const mistake=accountIssue(draft)
    setIssue(mistake)
    if(mistake){
      event.currentTarget.querySelector<HTMLInputElement>('[name='+mistake.field+']')?.focus()
      return
    }
    save(restoreAccount(displayName(draft.nickname),draft))
  }
  if(view==='settings')return <ProfileSettings work={work} active={active} still={still} temporary={temporary}
    signOut={signOut} close={()=>setView('return')}/>
  return <Layer title="پروفایل من" className="user-profile" full close={close} still={still}
    action={<button className="profile-save" type="submit" form={id} aria-disabled={busy}>ذخیره</button>}>
    <form id={id} onSubmit={submit} noValidate>
      <div className="account-portrait">
        <input hidden type="file" accept="image/jpeg,image/png,image/webp" ref={picker}
          tabIndex={-1} aria-label="فایل تصویر پروفایل" onChange={event=>{
            const file=event.target.files?.[0]
            event.target.value=''
            if(file)void choosePhoto(file)
          }}/>
        <button type="button" className="pick-photo" ref={pickButton} aria-disabled={busy} aria-busy={busy}
          aria-describedby={photoError?id+'-photo-error':undefined} onClick={()=>{if(!busy)picker.current?.click()}}>
          <AccountPhoto account={draft}/>
          <span className="camera"><Camera size={17}/></span>
          {busy?'در حال آماده‌سازی…':draft.photo?'تغییر عکس':'افزودن عکس'}
        </button>
        {draft.photo&&<button type="button" className="clear-photo danger" aria-disabled={busy}
          onClick={()=>{
            if(busy)return
            setDraft({...draft,photo:undefined})
            setPhotoError('')
            pickButton.current?.focus()
          }}><Trash2 size={16}/>حذف عکس</button>}
      </div>
      {photoError&&<p className="issue" id={id+'-photo-error'} role="alert">{photoError}</p>}
      {temporary&&<p className="issue" role="status">ذخیره در مرورگر در دسترس نیست. تغییرات موقتی است.</p>}
      <div className="account-fields">
        {fields.map(({key,label,icon:Icon,placeholder,limit})=>{
          const invalid=issue?.field===key
          return <div key={key}>
            <label htmlFor={id+key}><Icon size={19} aria-hidden/>{label}</label>
            <input id={id+key} name={key} value={draft[key]} maxLength={limit} required={key==='nickname'}
              dir={textDirection(draft[key])} placeholder={placeholder} autoCorrect="off" autoCapitalize="off"
              autoComplete="off" aria-invalid={invalid} aria-describedby={invalid?id+'-error':undefined}
              onChange={event=>{
                setDraft({...draft,[key]:event.target.value})
                if(invalid)setIssue(undefined)
              }}/>
            {invalid&&<p role="alert" className="issue" id={id+'-error'}>{issue.message}</p>}
          </div>
        })}
      </div>
      <p className="account-caption">دستیارها تو را با نام مستعارت صدا می‌زنند. شناسهٔ اینجا برای پروفایل آواست.</p>
      <button type="button" className="open-settings settings-row" data-initial-focus={view==='return'||undefined}
        onClick={()=>setView('settings')}>
        <Settings size={21} aria-hidden/>
        <span>تنظیمات<small>ظاهر، صدا و حساب کاربری</small></span>
        <ChevronLeft size={19} aria-hidden/>
      </button>
    </form>
  </Layer>
}
