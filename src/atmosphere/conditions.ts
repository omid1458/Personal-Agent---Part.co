export const periods = {
  dawn:'سپیده‌دم', morning:'صبح', noon:'ظهر', afternoon:'بعدازظهر', dusk:'غروب', night:'شب'
}
export const skies = {
  clear:'صاف', partly:'نیمه‌ابری', cloud:'ابری', rain:'بارانی', storm:'رعدوبرق', snow:'برفی', fog:'مه‌آلود'
}
export const cities = {
  tehran:['تهران',35.69,51.39], mashhad:['مشهد',36.30,59.61], isfahan:['اصفهان',32.65,51.67],
  shiraz:['شیراز',29.61,52.53], tabriz:['تبریز',38.08,46.29], karaj:['کرج',35.83,50.99],
  rasht:['رشت',37.28,49.58], sari:['ساری',36.56,53.06], ahvaz:['اهواز',31.32,48.67],
  urmia:['ارومیه',37.55,45.07], ardabil:['اردبیل',38.25,48.30], arak:['اراک',34.09,49.69],
  ilam:['ایلام',33.64,46.42], bandar:['بندرعباس',27.18,56.27], bojnord:['بجنورد',37.47,57.33],
  bushehr:['بوشهر',28.92,50.84], birjand:['بیرجند',32.87,59.22], khorramabad:['خرم‌آباد',33.49,48.35],
  zahedan:['زاهدان',29.50,60.86], zanjan:['زنجان',36.67,48.48], semnan:['سمنان',35.58,53.39],
  sanandaj:['سنندج',35.31,46.99], shahrekord:['شهرکرد',32.33,50.86], qazvin:['قزوین',36.27,50.01],
  qom:['قم',34.64,50.88], kerman:['کرمان',30.28,57.08], kermanshah:['کرمانشاه',34.31,47.07],
  kish:['کیش',26.54,53.97], gorgan:['گرگان',36.84,54.44], hamadan:['همدان',34.80,48.51],
  yasuj:['یاسوج',30.67,51.59], yazd:['یزد',31.90,54.36]
} as const

export type Period=keyof typeof periods
export type Sky=keyof typeof skies
export type City=keyof typeof cities
export type Preferences={city:City,period:Period|'auto',weather:Sky|'auto'}
export type Forecast={weather:Sky,temperature:number}

export function periodAt(hour:number):Period{
  if(hour<5||hour>=19)return 'night'
  if(hour<7)return 'dawn'
  if(hour<11)return 'morning'
  if(hour<14)return 'noon'
  if(hour<17)return 'afternoon'
  return 'dusk'
}

export function skyFor(code:number):Sky|undefined{
  if(code===0||code===1)return 'clear'
  if(code===2)return 'partly'
  if(code===3)return 'cloud'
  if(code===45||code===48)return 'fog'
  if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return 'rain'
  if([71,73,75,77,85,86].includes(code))return 'snow'
  if([95,96,97,99].includes(code))return 'storm'
}

export function decodeWeather(payload:unknown):Forecast|undefined{
  const current=(payload as {current?:{weather_code:number,temperature_2m:number}}|null)?.current
  if(!current||!Number.isFinite(current.temperature_2m))return
  const weather=skyFor(current.weather_code)
  if(weather)return {weather,temperature:Math.round(current.temperature_2m)}
}

const defaults:Preferences={city:'tehran',period:'auto',weather:'auto'}
export function readPreferences(raw:string|null):Preferences{
  try{
    const options=JSON.parse(raw??'null')
    if(!options)return defaults
    return {
      city:typeof options.city==='string'&&Object.hasOwn(cities,options.city)?options.city:defaults.city,
      period:typeof options.period==='string'&&Object.hasOwn(periods,options.period)?options.period:defaults.period,
      weather:typeof options.weather==='string'&&Object.hasOwn(skies,options.weather)?options.weather:defaults.weather
    }
  }catch{return defaults}
}
