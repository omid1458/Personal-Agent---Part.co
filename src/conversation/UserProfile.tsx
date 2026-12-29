import {WarningIcon} from '../WarningIcon'
import {useId,useRef,useState,type FormEvent} from 'react'
import {AtSign,BriefcaseBusiness,Building2,Camera,Check,ChevronLeft,MessagesSquare,Pencil,Settings,Trash2,UserRound} from '../icons'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {accountIssue,photoTones,restoreAccount,type Account} from './account'
import {Layer} from './Layer'
import {ProfileSettings} from './ProfileSettings'
import {titles,type Section,type Workspace} from './workspace'
import {tools} from './Home'
import {Poster} from '../art/Poster'

const initials=new Intl.Segmenter('fa',{granularity:'grapheme'})
const defaultTone=photoTones.indexOf('خاکستری')

export function AccountPhoto({account}:{account:Account}){
  const words=displayName(account.nickname).split(' ')
  const mark=words.length>1?[words[0],words.at(-1)!].map(word=>initials.segment(word).containing(0)?.segment).join(''):''

  return <span className="account-photo" data-tone={account.tone??defaultTone} aria-hidden>
    {account.photo?<img src={account.photo} alt=""/>:mark?<bdi>{mark.toLocaleUpperCase()}</bdi>:<UserRound fill="currentColor" strokeWidth={1.15}/>}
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
  {key:'role',label:'سمت شغلی',icon:BriefcaseBusiness,placeholder:'مثلاً مدیر محصول',limit:64},
  {key:'team',label:'تیم',icon:Building2,placeholder:'مثلاً طراحی محصول',limit:64}
] as const

type Props={
  work:Workspace
  navigate:(section:Section)=>void
  active:boolean
  temporary:boolean
  save:(value:Account)=>void
  signOut:()=>boolean
  close:()=>void
  still:boolean
}

export function UserProfile({work,active,save,signOut,close,still,temporary,navigate}:Props){
  const [view,setView]=useState<'overview'|'edit'|'settings'>('overview')
  const from=useRef<'edit'|'portrait'|'settings'|undefined>(undefined)
  const {account,agents,mainAgent}=work
  const primary=agents[mainAgent]?.profile
  function show(source:'edit'|'portrait'|'settings'){
    from.current=source
    setView(source==='portrait'?'edit':source)
  }
  function back(){setView('overview')}
  if(view==='settings')return <ProfileSettings work={work} active={active} still={still} temporary={temporary}
    signOut={signOut} close={back}/>
  if(view==='edit')return <ProfileEditor account={account} save={save} close={back} still={still} temporary={temporary}/>
  return <Layer title="پروفایل من" className="profile-overview" full close={close} still={still}
    backLabel="بازگشت به خانه" action={<button type="button" className="edit-account"
      data-initial-focus={from.current==='edit'||undefined} onClick={()=>show('edit')}>ویرایش</button>}>
    <div className="profile-summary">
      <div className="profile-identity">
        <button type="button" className="edit-portrait" aria-label="ویرایش عکس و مشخصات"
          data-initial-focus={from.current==='portrait'||undefined} onClick={()=>show('portrait')}>
          <AccountPhoto account={account}/>
          <span className="portrait-mark"><Pencil size={16} aria-hidden/></span>
        </button>
        <h3><bdi>{account.nickname}</bdi></h3>
        {account.username&&<bdi className="account-handle" dir="ltr">@<bdi>{account.username}</bdi></bdi>}
        {(account.role||account.team)&&<p>
          <bdi>{account.role}</bdi>{account.role&&account.team&&' · '}<bdi>{account.team}</bdi>
        </p>}
      </div>
      {temporary&&<p className="issue" role="status"><WarningIcon/>تغییرات تا بارگذاری دوباره در دسترس‌اند.</p>}
      <div className="settings-group">
        <button type="button" className="settings-row open-settings" data-initial-focus={from.current==='settings'||undefined}
          onClick={()=>show('settings')}>
          <Settings size={21} aria-hidden/><span>تنظیمات<small>ظاهر، صدا و حساب کاربری</small></span>
          <ChevronLeft size={19} aria-hidden/>
        </button>
        <button type="button" className="settings-row" data-destination="inbox" onClick={()=>navigate('inbox')}>
          <MessagesSquare size={21} aria-hidden/><span>دستیارها
            {primary&&<small>دستیار اصلی · <bdi>{primary.name}</bdi></small>}
          </span>
          {primary&&<span className="profile-pal" aria-hidden><Poster look={primary}/></span>}
          <ChevronLeft size={19} aria-hidden/>
        </button>
      </div>
      <div className="settings-group" role="group" aria-label="فضای کار">
        {tools.map(([section,Icon])=><button type="button" className="settings-row" key={section}
          data-destination={section} onClick={()=>navigate(section)}>
          <Icon size={21} aria-hidden/><span>{titles[section]}</span><ChevronLeft size={19} aria-hidden/>
        </button>)}
      </div>
    </div>
  </Layer>
}

function ProfileEditor({account,save,close,still,temporary}:Pick<Props,'save'|'close'|'still'|'temporary'>&{account:Account}){
  const id=useId()
  const picker=useRef<HTMLInputElement>(null)
  const pickButton=useRef<HTMLButtonElement>(null)
  const [draft,setDraft]=useState(account)
  const [issue,setIssue]=useState<ReturnType<typeof accountIssue>>()
  const [busy,setBusy]=useState(false)
  const [photoError,setPhotoError]=useState('')
  const dirty=fields.some(({key})=>(draft[key]??'')!==(account[key]??''))||
    draft.photo!==account.photo||(draft.tone??0)!==(account.tone??0)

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
    if(busy||!dirty)return
    const mistake=accountIssue(draft)
    setIssue(mistake)
    if(mistake){
      event.currentTarget.querySelector<HTMLInputElement>('[name='+mistake.field+']')?.focus()
      return
    }
    save(restoreAccount(displayName(draft.nickname),draft))
  }
  return <Layer title="ویرایش پروفایل" className="user-profile" full close={close} still={still}
    action={<button className="profile-save" type="submit" form={id} disabled={busy||!dirty}>ذخیره</button>}>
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
      {photoError&&<p className="issue" id={id+'-photo-error'} role="alert"><WarningIcon/>{photoError}</p>}
      {temporary&&<p className="issue" role="status"><WarningIcon/>ذخیره در مرورگر در دسترس نیست. تغییرات موقتی است.</p>}
      {!draft.photo&&<div className="portrait-tones" role="group" aria-label="رنگ تصویر پروفایل">
        {photoTones.map((tone,i)=>{
          const selected=i===(draft.tone??defaultTone)
          return <button type="button" key={tone} data-tone={i} aria-label={tone} aria-pressed={selected}
            onClick={()=>setDraft(old=>({...old,tone:i}))}>
            <span aria-hidden>{selected&&<Check size={18} strokeWidth={2.5}/>}</span>
          </button>
        })}
      </div>}
      <div className="account-fields">
        {fields.map(({key,label,icon:Icon,placeholder,limit})=>{
          const invalid=issue?.field===key
          return <div key={key}>
            <label htmlFor={id+key}><Icon size={19} aria-hidden/>{label}</label>
            <input id={id+key} name={key} value={draft[key]??''} maxLength={limit} required={key==='nickname'}
              dir={textDirection(draft[key]??'')} placeholder={placeholder} autoCorrect="off" autoCapitalize="off"
              autoComplete="off" aria-invalid={invalid} aria-describedby={invalid?id+'-error':undefined}
              onChange={event=>{
                setDraft({...draft,[key]:event.target.value})
                if(invalid)setIssue(undefined)
              }}/>
            {invalid&&<p role="alert" className="issue" id={id+'-error'}><WarningIcon/>{issue.message}</p>}
          </div>
        })}
      </div>
      <p className="account-caption">دستیارها تو را با نام مستعارت صدا می‌زنند. شناسهٔ اینجا برای پروفایل آواست.</p>
    </form>
  </Layer>
}
