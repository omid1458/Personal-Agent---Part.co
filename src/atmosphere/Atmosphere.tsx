import {WarningIcon} from '../WarningIcon'
import {ClimateContext,climateAt} from '../art/climate'
import {useAppearance} from './appearance'
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {Cloud,CloudFog,CloudLightning,CloudRain,Cloudy,RefreshCw,Sparkles,
  Snowflake,Clock5,Clock8,Clock12,Clock6,Clock10,Clock3,Check,X,Radio} from '../icons'
import {cities,periods,skies,periodAt,readPreferences,decodeWeather,
  type Forecast,type Preferences,type City,type Period,type Sky} from './conditions'

const periodIcons={dawn:Clock5,morning:Clock8,noon:Clock12,afternoon:Clock3,dusk:Clock6,night:Clock10}
const skyIcons={clear:Sparkles,partly:Cloud,cloud:Cloudy,rain:CloudRain,storm:CloudLightning,snow:Snowflake,fog:CloudFog}
const storeKey='ava.atmosphere.1'
function restore(){
  try{return readPreferences(localStorage.getItem(storeKey))}
  catch{return readPreferences(null)}
}

function useWeather(city:City,live:boolean){
  const [reading,report]=useState<Forecast & {city:City}>()
  const [state,setState]=useState<'loading'|'ready'|'offline'>('loading')
  const [request,retry]=useState(0)
  useEffect(()=>{
    if(!live){report(undefined);return}
    let disposed=false
    let fetching=false
    let controller:AbortController
    let due=0
    let schedule=0
    const [,latitude,longitude]=cities[city]
    const location=new URLSearchParams({
      latitude:String(latitude),longitude:String(longitude),current:'weather_code,temperature_2m'
    })
    async function refresh(){
      if(document.hidden||fetching||disposed||Date.now()<due)return
      window.clearTimeout(schedule)
      fetching=true
      controller=new AbortController()
      const timer=window.setTimeout(()=>controller.abort(),9000)
      setState('loading')
      try{
        const response=await fetch('https://api.open-meteo.com/v1/forecast?'+location,{
          signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
        })
        const result=response.ok&&decodeWeather(await response.json())
        if(disposed)return
        if(!result)throw new Error('Missing current weather')
        report({...result,city})
        setState('ready')
        due=Date.now()+15*60*1000
      }catch{
        if(!disposed){
          report(undefined)
          setState('offline')
          due=Date.now()+5*60*1000
        }
      }finally{
        clearTimeout(timer)
        fetching=false
        if(!disposed)schedule=window.setTimeout(refresh,Math.max(0,due-Date.now()))
      }
    }
    void refresh()
    function reconnect(){
      due=0
      void refresh()
    }
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('online',reconnect)
    return ()=>{
      disposed=true
      controller?.abort()
      clearTimeout(schedule)
      document.removeEventListener('visibilitychange',refresh)
      window.removeEventListener('online',reconnect)
    }
  },[city,live,request])
  return {forecast:live&&reading?.city===city?reading:undefined,state,refresh:()=>retry(n=>n+1)}
}

function useSettings(){
  const [prefs,setPrefs]=useState(restore)
  const [weatherTemporary,setWeatherTemporary]=useState(false)
  const [now,tick]=useState(()=>new Date())
  const [open,display]=useState(false)
  const live=prefs.weather==='auto'
  const {forecast,state,refresh}=useWeather(prefs.city,live)
  const period=prefs.period==='auto'?periodAt(now.getHours()):prefs.period
  const weather=prefs.weather==='auto'?forecast?.weather:prefs.weather
  function select(change:Partial<Preferences>){
    const value={...prefs,...change}
    setPrefs(value)
    try{
      localStorage.setItem(storeKey,JSON.stringify(value))
      setWeatherTemporary(false)
    }catch{setWeatherTemporary(true)}
  }
  useEffect(()=>{
    const update=()=>tick(new Date())
    const handle=window.setInterval(update,15000)
    document.addEventListener('visibilitychange',update)
    window.addEventListener('pageshow',update)
    return ()=>{
      window.clearInterval(handle)
      document.removeEventListener('visibilitychange',update)
      window.removeEventListener('pageshow',update)
    }
  },[])
  const appearance=useAppearance(period)
  const {dark,palette,theme}=appearance
  useLayoutEffect(()=>{
    const root=document.documentElement
    root.dataset.period=period
    root.dataset.palette=palette
    root.dataset.theme=theme
    root.dataset.sky=weather??'unknown'
    root.dataset.night=String(dark)
  },[period,weather,dark,palette,theme])
  const Icon=weather?skyIcons[weather]:periodIcons[period]
  const city=cities[prefs.city][0]
  const temperature=forecast?forecast.temperature.toLocaleString('fa-IR')+'°':''
  const condition=weather?skies[weather]:state==='offline'?'هوا در دسترس نیست':'دریافت هوا…'
  const climate={...climateAt(period,weather,forecast?.temperature),dark}
  return {prefs,select,open,display,period,dark,weather,Icon,condition,temperature,city,live,state,refresh,now,climate,appearance,weatherTemporary}
}
const Appearance=createContext<ReturnType<typeof useSettings>|null>(null)
export function useAtmosphere(){
  const context=useContext(Appearance)
  if(!context)throw new Error('Missing appearance provider')
  return context
}

export function Atmosphere({children}:{children:ReactNode}){
  const settings=useSettings()
  return <Appearance.Provider value={settings}>
    <ClimateContext.Provider value={settings.climate}>{children}</ClimateContext.Provider>
    {settings.open&&<AppearanceSheet/>}
  </Appearance.Provider>
}

function AppearanceSheet(){
  const sheet=useRef<HTMLDialogElement>(null)
  const {prefs,select,display,live,state,refresh,city,temperature,condition,period,Icon,weatherTemporary}=useAtmosphere()
  useLayoutEffect(()=>{sheet.current?.showModal()},[])
  const retry=live&&state==='offline'
  return <dialog className="weather-sheet" ref={sheet} onClose={()=>display(false)}
    aria-labelledby="sky-title" onClick={e=>{if(e.target===e.currentTarget)sheet.current?.close()}}>
    <div className="weather-inner">
      <header><h2 id="sky-title">زمان و آب‌وهوا</h2>
        <button type="button" onClick={()=>sheet.current?.close()} aria-label="بستن"><X size={20}/></button>
      </header>
      <div className="sky-sample">
        <Icon size={34} strokeWidth={1.6}/>
        <div><strong>{periods[period]}{live?' در '+city:' · پیش‌نمایش'}</strong>
          <p role="status">{retry&&<WarningIcon/>}{condition} <bdi>{temperature}</bdi></p></div>
        {retry&&<button type="button" onClick={refresh} aria-label="تلاش دوباره برای دریافت هوا"><RefreshCw size={18}/></button>}
      </div>
      <fieldset><legend>زمان روز</legend>
        <div className="sky-choices">
          <button type="button" aria-pressed={prefs.period==='auto'} onClick={()=>select({period:'auto'})}>
            <Clock3 size={18}/>ساعت دستگاه</button>
          {(Object.keys(periods) as Period[]).map(key=>{
            const Glyph=periodIcons[key]
            return <button type="button" aria-pressed={prefs.period===key} key={key}
              onClick={()=>select({period:key})}><Glyph size={18}/>{periods[key]}</button>
          })}
        </div>
      </fieldset>
      <fieldset><legend>وضعیت آسمان</legend>
        <div className="sky-choices">
          <button type="button" aria-pressed={live} onClick={()=>select({weather:'auto'})}>
            <Radio size={18}/>هوای زنده</button>
          {(Object.keys(skies) as Sky[]).map(key=>{
            const Glyph=skyIcons[key]
            return <button type="button" key={key} aria-pressed={prefs.weather===key}
              onClick={()=>select({weather:key})}><Glyph size={18}/>{skies[key]}</button>
          })}
        </div>
      </fieldset>
      <label className="sky-city">شهر برای هوای زنده
        <select value={prefs.city} onChange={e=>select({city:e.target.value as City,weather:'auto'})}>
          {Object.entries(cities).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {weatherTemporary&&<p role="status" className="weather-temporary"><WarningIcon/>مرورگر انتخابت را ذخیره نکرد. این تغییر تا بارگذاری دوباره می‌ماند.</p>}
      <footer>
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">هوا از <bdi>Open-Meteo</bdi></a>
        <button type="button" className="sky-done" onClick={()=>sheet.current?.close()}><Check size={19}/>انجام شد</button>
      </footer>
    </div>
  </dialog>
}
