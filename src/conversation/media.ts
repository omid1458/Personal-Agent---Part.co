// A comparison can show both phones. Only one of them may play or listen.
let owner:{interrupt:()=>void}|undefined

export function claimAudio(interrupt:()=>void){
  owner?.interrupt()
  const ticket={interrupt}
  owner=ticket
  return {
    active:()=>owner===ticket,
    release(){if(owner===ticket)owner=undefined}
  }
}

type Result=ArrayLike<{transcript:string}>&{isFinal:boolean}
interface BrowserRecognizer {
  start():void
  stop():void
  abort():void
  lang:string
  continuous:boolean
  interimResults:boolean
  onresult:((event:{results:ArrayLike<Result>})=>void)|null
  onerror:((event:{error:string})=>void)|null
  onend:(()=>void)|null
  onstart:(()=>void)|null
}
type Engine=new()=>BrowserRecognizer
export function recognitionEngine(){
  const browser=window as Window&{SpeechRecognition?:Engine,webkitSpeechRecognition?:Engine}
  return browser.SpeechRecognition??browser.webkitSpeechRecognition
}

type Events={
  ready:()=>void
  partial:(text:string)=>void
  done:(text:string)=>void
  fail:(message:string)=>void
}

const silence='صدایی نشنیدم. دوباره بگو یا بنویس.'
const problems:Record<string,string>={
  'no-speech':silence,
  'not-allowed':'دسترسی میکروفون بسته است. می‌توانی تایپ کنی یا نمونه را بشنوی.',
  'service-not-allowed':'تشخیص گفتار در این مرورگر مجاز نیست. با متن ادامه بده.',
  'audio-capture':'میکروفون در دسترس نیست. دوباره امتحان کن یا بنویس.',
  'network':'ارتباط با تشخیص گفتار قطع شد. از نمونه یا تایپ استفاده کن.',
  'language-not-supported':'مرورگر گفتار فارسی را پشتیبانی نمی‌کند. با متن ادامه بده.'
}

export function recognize(Recognition:Engine,events:Events){
  const engine=new Recognition()
  engine.lang='fa-IR'
  engine.continuous=false
  engine.interimResults=true
  let open=true
  let finishing=false
  let partial=''
  let timeout:ReturnType<typeof setTimeout>

  function close(){
    open=false
    clearTimeout(timeout)
    engine.onstart=engine.onresult=engine.onerror=engine.onend=null
    try{engine.abort()}catch{/* Browser already released input. */}
  }
  function cancel(){if(open)close()}
  function fail(message:string){
    if(!open)return
    close()
    events.fail(message)
  }
  function complete(text:string){
    if(!open)return
    if(!text)return fail(silence)
    close()
    events.done(text)
  }
  function finish(){
    if(!open||finishing)return
    finishing=true
    clearTimeout(timeout)
    timeout=setTimeout(()=>complete(partial),2400)
    try{engine.stop()}catch{complete(partial)}
  }
  engine.onstart=()=>{
    if(!open||finishing)return
    clearTimeout(timeout)
    timeout=setTimeout(finish,24000)
    events.ready()
  }
  engine.onresult=event=>{
    if(!open)return
    const items=Array.from(event.results)
    partial=items.map(result=>result[0]?.transcript??'').join(' ').trim()
    if(items.length&&items.every(item=>item.isFinal))complete(partial)
    else events.partial(partial)
  }
  engine.onerror=({error})=>fail(problems[error]??'صدا را دریافت نکردم. دوباره امتحان کن.')
  engine.onend=()=>complete(partial)
  timeout=setTimeout(()=>fail('اتصال به میکروفون طول کشید. دوباره امتحان کن.'),15000)
  try{engine.start()}catch{fail(problems['audio-capture'])}
  return {finish,cancel}
}
