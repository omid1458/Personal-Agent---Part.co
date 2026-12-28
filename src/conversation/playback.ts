import {lines,type Clip} from './assistant'
import {persianVoices,tones,voiceKey,type VoiceId,type Tone} from './voices'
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

export function play(clip:Clip,events:Events,spoken?:string,id:VoiceId='ava'){
  let active=true
  let halt=()=>{}
  let triedRecording=false
  let triedSpeech=false
  let attempt=0
  const preset=tones[id as Tone]??tones.ava
  const timer=window.setTimeout(()=>end(false),spoken?60000:20000)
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
    if(!active||triedSpeech)return
    triedSpeech=true
    const ticket=++attempt
    halt()
    const voices=persianVoices()
    const choice=voices.find(voice=>voiceKey(voice)===id)
    const voice=choice??voices[0]
    const failed=()=>{
      if(!active||ticket!==attempt)return
      if(spoken||triedRecording)end(false)
      else recording()
    }
    // Personal responses must be read by a local voice. A fixed recording
    // with unrelated content cannot substitute for a calendar summary.
    if(!voice||(!choice&&!spoken&&!triedRecording))return failed()
    try{
      const speech=new SpeechSynthesisUtterance(spoken??lines[clip])
      speech.lang=voice.lang
      speech.voice=voice
      speech.rate=preset.rate
      speech.pitch=preset.pitch
      speech.onend=()=>{if(ticket===attempt)end(true)}
      speech.onerror=failed
      halt=()=>{
        speech.onend=speech.onerror=null
        speechSynthesis.cancel()
      }
      speechSynthesis.speak(speech)
    }catch{failed()}
  }
  function recording(fromFile=false){
    if(!active||triedRecording&&!fromFile)return
    triedRecording=true
    const ticket=++attempt
    halt()
    function fallback(unsupported=false){
      if(!active||ticket!==attempt)return
      // Windows WebKit can decode a file even when it rejects the same
      // MP3 as a data URL. Only try the companion file in a local checkout.
      if(unsupported&&!fromFile&&location.protocol==='file:')return recording(true)
      if(triedSpeech)end(false)
      else localSpeech()
    }
    try{
      const sound=player??=new Audio()
      sound.ontimeupdate=()=>{
        if(active&&ticket===attempt&&sound.duration)events.progress?.(sound.currentTime/sound.duration)
      }
      sound.onended=()=>{if(ticket===attempt)end(true)}
      sound.onerror=()=>{
        // A queued event for the previous source can reach the reused player.
        if(sound.error)fallback(sound.error.code===4)
      }
      halt=()=>{
        sound.ontimeupdate=sound.onended=sound.onerror=null
        sound.pause()
        sound.removeAttribute('src')
      }
      sound.defaultPlaybackRate=preset.rate
      sound.preservesPitch=preset.rate===1
      sound.src=fromFile?new URL('../assets/voice/'+clip+'.mp3',location.href).href:recordings[clip]
      sound.playbackRate=preset.rate
      sound.play().catch(error=>fallback(error?.name==='NotSupportedError'))
    }catch{fallback()}
  }
  if(spoken||id.startsWith('local:'))localSpeech()
  else recording()
  return stop
}
