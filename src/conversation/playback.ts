import {lines,type Clip} from './assistant'
import question from '../../assets/voice/question.mp3'
import appointment from '../../assets/voice/appointment.mp3'
import meetings from '../../assets/voice/meetings.mp3'
import week from '../../assets/voice/week.mp3'
import branches from '../../assets/voice/branches.mp3'
import product from '../../assets/voice/product.mp3'
import design from '../../assets/voice/design.mp3'
import prep from '../../assets/voice/prep.mp3'
import progress from '../../assets/voice/progress.mp3'
import report from '../../assets/voice/report.mp3'
import note from '../../assets/voice/note.mp3'
import notes from '../../assets/voice/notes.mp3'
import reminder from '../../assets/voice/reminder.mp3'
import hello from '../../assets/voice/hello.mp3'
import help from '../../assets/voice/help.mp3'
import prepProduct from '../../assets/voice/prepProduct.mp3'
import prepDesign from '../../assets/voice/prepDesign.mp3'
import needNote from '../../assets/voice/needNote.mp3'
import noNotes from '../../assets/voice/noNotes.mp3'

const recordings:Record<Clip,string>={
  question,appointment,meetings,week,branches,product,design,prep,prepProduct,prepDesign,
  progress,report,note,notes,needNote,noNotes,reminder,hello,help
}

type Events={done:()=>void,fail:()=>void,progress?:(value:number)=>void}

// Reuse the element started by the user's tap for the following reply.
let player:HTMLAudioElement|undefined

export function play(clip:Clip,events:Events,spoken?:string){
  let active=true
  let retrying=false
  let halt=()=>{}
  const timer=window.setTimeout(()=>end(false),20000)
  function stop(){
    if(!active)return
    active=false
    clearTimeout(timer)
    halt()
  }
  function end(played:boolean){
    if(!active)return
    stop()
    if(played)events.done()
    else events.fail()
  }
  function localSpeech(){
    // A rejected play promise and the media error event can both fire.
    if(!active||retrying)return
    retrying=true
    halt()
    try{
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^fa([-_]|$)/i.test(v.lang))
      if(!voice)return end(false)
      const speech=new SpeechSynthesisUtterance(spoken??lines[clip])
      speech.lang='fa-IR'
      speech.voice=voice
      speech.onend=()=>end(true)
      speech.onerror=()=>end(false)
      halt=()=>{
        speech.onend=speech.onerror=null
        speechSynthesis.cancel()
      }
      speechSynthesis.speak(speech)
    }catch{end(false)}
  }
  if(spoken){
    localSpeech()
    return stop
  }
  try{
    const sound=player??=new Audio()
    sound.ontimeupdate=()=>{
      if(active&&sound.duration)events.progress?.(sound.currentTime/sound.duration)
    }
    sound.onended=()=>end(true)
    sound.onerror=localSpeech
    halt=()=>{
      sound.ontimeupdate=sound.onended=sound.onerror=null
      sound.pause()
      sound.removeAttribute('src')
    }
    sound.src=recordings[clip]
    sound.play().catch(localSpeech)
  }catch{localSpeech()}
  return stop
}
