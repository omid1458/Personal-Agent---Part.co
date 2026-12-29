import {useEffect,useRef,useState} from 'react'
import {ArrowUpLeft,LayoutGrid,LoaderCircle,RefreshCw,Shirt,Star,UserRound} from 'lucide-react'
import {Scene} from './Scenes'
import {Brand} from '../EntryParts'

const repository='omid1458/Personal-Agent---Part.co'
const releases='https://github.com/'+repository+'/releases'
const latest='https://api.github.com/repos/'+repository+'/releases/latest'
const dateFormat=new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'Asia/Tehran'})

function compare(tag:string){
  const current=__AVA_VERSION__.split('.').map(Number)
  const parts=tag.replace(/^v/i,'').split('.').map(Number)
  for(let i=0;i<3;i++){
    if(parts[i]!==current[i])return parts[i]-current[i]
  }
  return 0
}

type Lookup=
  | {state:'idle'|'loading'}
  | {state:'error',reason:string}
  | {state:'available'|'current'|'preview',tag:string,date?:string}

async function getRelease(signal:AbortSignal):Promise<Lookup>{
  const response=await fetch(latest,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})
  if(response.status===404)return {state:'error',reason:'انتشار عمومی آوا در گیت‌هاب پیدا نشد. دسترسی به مخزن را بررسی کن.'}
  if(response.status===403||response.status===429)return {state:'error',reason:'گیت‌هاب فعلاً امکان بررسی را نمی‌دهد. کمی بعد دوباره امتحان کن.'}
  if(!response.ok)return {state:'error',reason:'گیت‌هاب نتوانست اطلاعات نسخه را برگرداند. دوباره امتحان کن.'}
  const entry=await response.json().catch(error=>{
    if(signal.aborted)throw error
    return null
  })
  if(!entry)return {state:'error',reason:'اطلاعات نسخه خوانا نیست. دوباره امتحان کن.'}
  const tag=entry?.tag_name
  if(typeof tag!=='string'||!/^v?(?:0|[1-9]\d{0,7})(?:\.(?:0|[1-9]\d{0,7})){2}$/i.test(tag)||entry.draft||entry.prerelease){
    return {state:'error',reason:'شمارهٔ نسخهٔ منتشرشده قابل مقایسه نیست.'}
  }
  const published=typeof entry.published_at==='string'?Date.parse(entry.published_at):NaN
  const date=Number.isFinite(published)?dateFormat.format(published):undefined
  const result=compare(tag)
  return {state:result>0?'available':result===0?'current':'preview',tag,date}
}

function ReleaseCheck(){
  const [lookup,show]=useState<Lookup>({state:'idle'})
  const request=useRef<AbortController|null>(null)
  const checking=lookup.state==='loading'
  useEffect(()=>()=>{request.current?.abort();request.current=null},[])

  async function check(){
    if(request.current)return
    const controller=new AbortController()
    request.current=controller
    show({state:'loading'})
    const timer=window.setTimeout(()=>controller.abort(),9000)
    try{
      const result=await getRelease(controller.signal)
      if(request.current===controller)show(result)
    }catch{
      if(request.current===controller)show({state:'error',reason:controller.signal.aborted
        ?'گیت‌هاب به‌موقع پاسخ نداد. دوباره امتحان کن.'
        :'بررسی نسخه ممکن نشد. اتصال اینترنت را بررسی کن.'})
    }finally{
      clearTimeout(timer)
      if(request.current===controller)request.current=null
    }
  }

  return <section className="release-check" data-result={lookup.state}>
    <button type="button" className="settings-action check-update" aria-disabled={checking}
      aria-busy={checking} onClick={check}>
      {checking?<LoaderCircle className="checking" size={19}/>:<RefreshCw size={17}/>}
      {checking?'در حال بررسی…':lookup.state==='error'?'تلاش دوباره':'بررسی به‌روزرسانی'}
    </button>
    <div role="status" aria-live="polite" aria-atomic="true">
      {lookup.state==='error'&&<><Scene name="error"/><p>{lookup.reason}</p></>}
      {'tag' in lookup&&<>
        <strong>{lookup.state==='available'?'نسخهٔ تازه آماده است':lookup.state==='current'
          ?'آوا به‌روز است':'این پیش‌نمایش از آخرین انتشار جدیدتر است'}</strong>
        <p>آخرین انتشار <bdi dir="ltr">{lookup.tag}</bdi>{lookup.date&&' · '+lookup.date}</p>
      </>}
    </div>
    {lookup.state==='available'&&<a href={releases+'/tag/'+lookup.tag} rel="noreferrer" target="_blank">
      دریافت نسخه از گیت‌هاب<ArrowUpLeft size={17}/>
    </a>}
    {lookup.state==='error'&&<a href={releases} rel="noreferrer" target="_blank">
      دیدن انتشارها در گیت‌هاب<ArrowUpLeft size={17}/>
    </a>}
  </section>
}

const changes=[
  {icon:LayoutGrid,title:'خانه و نوار پایین',detail:'کارت‌ها زمینهٔ یکدست دارند. وقتی کاری نمانده، یک لبخند چشمک‌زن می‌بینی.'},
  {icon:Star,title:'مدیریت دستیارها',detail:'انگشتت را روی دستیار نگه دار تا نامش را عوض کنی، دستیار اصلی‌ات را انتخاب کنی یا او را حذف کنی.'},
  {icon:UserRound,title:'پروفایل من',detail:'رنگ تصویر، نام، سمت و تیمت را ویرایش کن. کارها، خوراک روز، ایده‌ها و کتابخانه هم اینجا هستند.'},
  {icon:Shirt,title:'ظاهر دستیار',detail:'یقهٔ کت سرمه‌ای و لبهٔ کلاه شاپو بهتر با فرم دستیار هماهنگ می‌شوند.'}
]

export function ReleaseInfo(){
  return <div className="release-info">
    <div className="release-header">
      <Brand/>
      <strong>نسخهٔ <bdi dir="ltr">{__AVA_VERSION__}</bdi></strong>
      <small>تاریخ ساخت پیش‌نمایش · <time dateTime={__AVA_BUILT_AT__}>{dateFormat.format(new Date(__AVA_BUILT_AT__))}</time></small>
    </div>
    <ReleaseCheck/>
    <h3>تغییرات این نسخه</h3>
    <div className="settings-group">
      {changes.map(({icon:Icon,title,detail})=><div className="settings-row change-row" key={title}>
        <Icon size={20} aria-hidden/><span>{title}<small>{detail}</small></span>
      </div>)}
    </div>
  </div>
}

export function About(){
  return <div className="about-ava">
    <div className="release-header"><Brand/><strong>دستیار شخصی مدیران</strong></div>
    <section className="settings-group">
      <p>آوا به مدیران کمک می‌کند روزشان را برنامه‌ریزی و کارهای تیم را پیگیری کنند. می‌توانی دستیار خودت را بسازی، با او حرف بزنی و قرارهایت را در تقویم ثبت کنی.</p>
      <p>در این پیش‌نمایش، ورود سازمانی و پاسخ دستیارها آزمایشی‌اند. برنامه‌های تقویم را می‌توانی روی همین دستگاه ذخیره کنی.</p>
    </section>
    <h3>اطلاعات و حریم خصوصی</h3>
    <section className="settings-group">
      <p>پروفایل، دستیارها و صدای انتخابی در همین برگه نگه داشته می‌شوند. با خروج از حساب، این اطلاعات و گفت‌وگوها پاک می‌شوند.</p>
      <p>تقویم، ظاهر و شهر انتخابی در مرورگر می‌مانند. برای هوای زنده، آوا از مختصات شهر انتخابی استفاده می‌کند.</p>
      <p>خواندن متن‌های شخصی به صدای فارسی نصب‌شده روی دستگاه نیاز دارد. برای تبدیل گفتار به متن، دسترسی به میکروفون را از مرورگر کنترل کن.</p>
    </section>
  </div>
}
