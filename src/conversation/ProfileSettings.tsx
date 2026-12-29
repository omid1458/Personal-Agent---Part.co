import {WarningIcon} from '../WarningIcon'
import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react'
import {
  AudioLines,Check,ChevronDown,ChevronLeft,Cloud,Info,LogOut,
  Orbit,Play,RefreshCw,Square
} from '../icons'
import {Stage} from '../art/Stage'
import {useAtmosphere} from '../atmosphere/Atmosphere'
import {themes,type Theme} from '../atmosphere/appearance'
import {initialPals} from '../companions'
import {lines} from './assistant'
import {Layer} from './Layer'
import {About,ReleaseInfo} from './ReleaseInfo'
import {useVoice} from './useVoice'
import {persianVoices,tones,voiceKey,voiceTitle,type Tone,type VoiceId} from './voices'
import type {Workspace} from './workspace'

const labels={adaptive:'پویا',system:'سیستم',light:'روشن',dark:'تیره'}
const titles={main:'تنظیمات',sound:'صدای دستیار',release:'به‌روزرسانی',about:'دربارهٔ آوا',leave:'خروج از حساب'}
type Screen=keyof typeof titles

type Props={
  work:Workspace
  active:boolean
  still:boolean
  temporary:boolean
  signOut:()=>boolean
  close:()=>void
}

function DisplayPreferences(){
  const {appearance,city,condition,live,display}=useAtmosphere()
  const {theme,systemStill,reduceMotion,updateAppearance,temporary}=appearance
  const group=useId()
  return <>
    <fieldset className="theme-picker">
      <legend>ظاهر برنامه</legend>
      <div className="theme-options">
        {(Object.keys(labels) as Theme[]).map(value=><label key={value} data-choice={value}>
          <input type="radio" name={group} value={value} aria-label={themes[value]}
            checked={theme===value} onChange={()=>updateAppearance({theme:value})}/>
          <span className="theme-preview" aria-hidden>
            <i/><i/>
            {theme===value&&<span><Check size={13} strokeWidth={3}/></span>}
          </span>
          {labels[value]}
        </label>)}
      </div>
    </fieldset>
    <div className="settings-group">
      <button type="button" className="settings-row change-sky" onClick={()=>display(true)}>
        <Cloud size={21} aria-hidden/>
        <span>زمان و آب‌وهوا<small>{live?city:'پیش‌نمایش'} · {condition}</small></span>
        <ChevronLeft size={18} aria-hidden/>
      </button>
      <button type="button" className="settings-row motion-switch" role="switch" aria-checked={systemStill||reduceMotion}
        aria-disabled={systemStill} onClick={()=>{if(!systemStill)updateAppearance({reduceMotion:!reduceMotion})}}>
        <Orbit size={21} aria-hidden/>
        <span>کاهش حرکت{systemStill&&<small>در تنظیمات دستگاه فعال است</small>}</span>
        <span className="switch-track" aria-hidden><i/></span>
      </button>
    </div>
    {temporary&&<p className="settings-note" role="status"><WarningIcon/>ذخیره در مرورگر ممکن نیست. ظاهر تا بارگذاری دوباره حفظ می‌شود.</p>}
  </>
}

function useDeviceVoices(){
  const [voices,refresh]=useState(persianVoices)
  useEffect(()=>{
    const engine=window.speechSynthesis
    function update(){
      const list=persianVoices()
      const focused=document.activeElement
      if(focused instanceof HTMLInputElement&&focused.matches('.voice-choice input')&&
        focused.value.startsWith('local:')&&!list.some(item=>voiceKey(item)===focused.value)){
        focused.closest('.voice-options')?.querySelector<HTMLInputElement>('input[value="ava"]')?.focus()
      }
      refresh(list)
    }
    engine?.addEventListener?.('voiceschanged',update)
    update()
    return ()=>engine?.removeEventListener?.('voiceschanged',update)
  },[])
  return voices
}

type SoundProps=Pick<Props,'work'|'active'|'still'|'temporary'> & {voices:SpeechSynthesisVoice[]}

function distinctName(names:string[],index:number){
  const name=names[index]
  if(names.indexOf(name)===names.lastIndexOf(name))return name
  const order=names.slice(0,index+1).filter(item=>item===name).length
  return name+' · '+order.toLocaleString('fa-IR')
}

function SoundPreferences({work,active,still,temporary,voices}:SoundProps){
  const [agent,select]=useState<number|undefined>(work.agents.length?work.mainAgent:undefined)
  const group=useId()
  const selected=agent===undefined?work.defaultVoice:work.voiceFor(agent)
  const available=voiceTitle(selected,voices)!==undefined
  const effective=available?selected:'ava'
  const voice=useVoice(active,effective)
  const speaking=voice.activity==='speaking'
  const pal=agent===undefined?initialPals[0]:work.agents[agent].profile
  const personal=agent!==undefined&&!!work.options(agent).voiceId
  const selectedRadio=useRef<HTMLInputElement>(null)
  const resetting=useRef(false)
  useLayoutEffect(()=>{
    if(resetting.current&&!personal){
      resetting.current=false
      selectedRadio.current?.focus()
    }
  },[personal])
  const agentNames=work.agents.map(item=>item.profile.name)
  const voiceNames=voices.map(item=>item.name)
  function sample(){
    if(speaking)voice.cancel()
    else voice.speak({kind:'hello',clip:'hello',text:lines.hello})
  }
  function choice(id:VoiceId,title:string,detail:string){
    return <label className="settings-row voice-choice" key={id}>
      <input type="radio" name={group} value={id} ref={effective===id?selectedRadio:undefined} checked={selected===id} onChange={()=>{
        voice.cancel()
        work.saveVoice(agent,id)
      }}/>
      <span><bdi>{title}</bdi><small>{detail}</small></span>
      <span className="choice-check" aria-hidden>{selected===id&&<Check size={15} strokeWidth={3}/>}</span>
    </label>
  }

  return <div className="sound-preferences">
    {work.agents.length>0&&<label className="sound-target">
      <span>انتخاب دستیار</span>
      <select aria-label="انتخاب دستیار" value={agent??'default'} onChange={event=>{
        voice.cancel()
        select(event.target.value==='default'?undefined:Number(event.target.value))
      }}>
        {work.agents.map(({rowId},index)=><option key={rowId} value={index}>
          {distinctName(agentNames,index)}{index===work.mainAgent?' · اصلی':''}
        </option>)}
        <option value="default">صدای پیش‌فرض</option>
      </select>
      <ChevronDown size={18} aria-hidden/>
    </label>}
    <div className="voice-sampler" data-playing={speaking}>
      <div className="sound-portrait" aria-hidden>
        <Stage id="friends" compact={false} pal={pal} still={still||!active}
          expression={speaking?'speaking':'ready'}/>
      </div>
      <button type="button" className="settings-action preview-voice" aria-pressed={speaking} onClick={sample}>
        {speaking?<Square size={14} fill="currentColor"/>:<Play size={14} fill="currentColor"/>}
        {speaking?'توقف پخش':'شنیدن نمونه'}
      </button>
      {voice.error&&<p className="settings-note" role="alert"><WarningIcon/>{voice.error}</p>}
    </div>
    {!available&&<p className="settings-note" role="status"><WarningIcon/>صدای انتخابی در دسترس نیست. فعلاً صدای آوا پخش می‌شود.</p>}
    {temporary&&<p className="settings-note" role="status"><WarningIcon/>تغییر صدا تا بارگذاری دوباره حفظ می‌شود.</p>}
    <fieldset className="voice-options">
      <legend>لحن صدای آوا</legend>
      <div className="settings-group">
        {(Object.keys(tones) as Tone[]).map(id=>choice(id,tones[id].title,tones[id].detail))}
      </div>
      {voices.length>0&&<>
        <h3>صداهای فارسی دستگاه</h3>
        <div className="settings-group">
          {voices.map((item,index)=>choice(voiceKey(item),distinctName(voiceNames,index),'صدای فارسی روی دستگاه'))}
        </div>
      </>}
    </fieldset>
    {personal&&<button type="button" className="use-default" onClick={()=>{
      voice.cancel()
      resetting.current=true
      work.saveVoice(agent)
    }}>بازگشت به صدای پیش‌فرض</button>}
    {agent===undefined&&<p className="settings-note">این انتخاب برای دستیارهایی است که هنوز صدای اختصاصی ندارند.</p>}
    {!voices.length&&<p className="settings-note">صدای فارسی روی دستگاه پیدا نشد. سه لحن آوا برای پاسخ‌های نمونه در دسترس است.</p>}
  </div>
}

export function ProfileSettings({work,active,still,temporary,signOut,close}:Props){
  const [screen,go]=useState<Screen>('main')
  const [exitFailed,setExitFailed]=useState(false)
  const voices=useDeviceVoices()
  const previous=useRef<Screen|undefined>(undefined)
  const main=screen==='main'
  const voice=voiceTitle(work.voiceFor(work.mainAgent),voices)??'آوا'
  function back(){
    if(main){close();return}
    setExitFailed(false)
    previous.current=screen
    go('main')
  }
  function restore(value:Screen){return previous.current===value||undefined}
  if(screen==='leave')return <Layer key="leave" title={titles.leave} close={back}
    className="confirm-account" still={still}>
    <p>با خروج، دستیارها، پیام‌ها و پروفایل این نشست پاک می‌شوند و به صفحهٔ ورود برمی‌گردی. برنامه‌های تقویم در مرورگر می‌مانند.</p>
    {exitFailed&&<p role="alert"><WarningIcon/>مرورگر نتوانست اطلاعات نشست را پاک کند. برای خروج دوباره تلاش کن.</p>}
    <div className="choice-actions">
      <button type="button" data-initial-focus onClick={back}>انصراف</button>
      <button type="button" className="danger sign-out" onClick={()=>{if(!signOut())setExitFailed(true)}}>
        {exitFailed?'تلاش دوباره':'خروج از حساب'}
      </button>
    </div>
  </Layer>

  return <Layer key={screen} full title={titles[screen]} still={still} className={'profile-settings settings-'+screen}
    backLabel={main?'بازگشت به پروفایل':'بازگشت به تنظیمات'} close={back}>
    {main&&<div className="settings-overview">
      <DisplayPreferences/>
      <h3>صدا</h3>
      <div className="settings-group">
        <button type="button" className="settings-row open-sound" data-initial-focus={restore('sound')} onClick={()=>go('sound')}>
          <AudioLines size={21} aria-hidden/>
          <span>{titles.sound}</span>
          <bdi className="settings-value">{voice}</bdi>
          <ChevronLeft size={18} aria-hidden/>
        </button>
      </div>
      <h3>اطلاعات برنامه</h3>
      <div className="settings-group">
        <button type="button" className="settings-row open-release" data-initial-focus={restore('release')} onClick={()=>go('release')}>
          <RefreshCw size={20} aria-hidden/>
          <span>{titles.release}</span>
          <bdi className="settings-value" dir="ltr">{__AVA_VERSION__}</bdi>
          <ChevronLeft size={18} aria-hidden/>
        </button>
        <button type="button" className="settings-row open-about" data-initial-focus={restore('about')} onClick={()=>go('about')}>
          <Info size={21} aria-hidden/><span>{titles.about}</span><ChevronLeft size={18} aria-hidden/>
        </button>
      </div>
      <h3>حساب کاربری</h3>
      <div className="settings-group">
        <button type="button" className="settings-row danger leave-account" data-initial-focus={restore('leave')}
          onClick={()=>go('leave')}>
          <LogOut size={20} aria-hidden/>
          <span>{titles.leave}<small>بازگشت به ورود سازمانی</small></span>
          <ChevronLeft size={18} aria-hidden/>
        </button>
      </div>
    </div>}
    {screen==='sound'&&<SoundPreferences work={work} active={active} still={still} temporary={temporary} voices={voices}/>}
    {screen==='release'&&<ReleaseInfo/>}
    {screen==='about'&&<About/>}
  </Layer>
}
