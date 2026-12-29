import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {prompts,type Reply} from './assistant'
import {claimAudio,recognitionEngine,recognize} from './media'
import {play} from './playback'
import type {PermissionRequest} from '../duo/PermissionDialog'
import type {VoiceId} from './voices'

type Activity='idle'|'connecting'|'listening'|'finishing'|'sample'|'speaking'
type Channel={
  lease:ReturnType<typeof claimAudio>
  cancel?:()=>void
  finish?:()=>void
  silence?:()=>void
}
type Send=(question:string,via:'voice'|'example')=>void
const playError='صدا پخش نشد. دوباره امتحان کن.'

export function useVoice(enabled:boolean,voiceId:VoiceId='ava'){
  const [activity,setActivity]=useState<Activity>('idle')
  const [partial,caption]=useState('')
  const [error,report]=useState('')
  const [muted,setMuted]=useState(false)
  const current=useRef<Channel|null>(null)
  const quiet=useRef(false)
  const accepted=useRef(false)
  const [permission,ask]=useState<PermissionRequest>()

  function cancel(){
    ask(undefined)
    const channel=current.current
    if(channel){
      current.current=null
      channel.lease.release()
      channel.cancel?.()
    }
    caption('')
    setActivity('idle')
    report('')
  }
  function disconnect(){
    accepted.current=false
    cancel()
  }
  function reserve():Channel{
    cancel()
    const channel={lease:claimAudio(cancel)}
    current.current=channel
    return channel
  }
  function owns(channel:Channel){
    return current.current===channel&&channel.lease.active()
  }
  function fail(message:string){
    cancel()
    report(message)
  }
  useLayoutEffect(()=>{
    if(!enabled)disconnect()
    return disconnect
  },[enabled,voiceId])
  useEffect(()=>{
    function hidden(){if(document.hidden)disconnect()}
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',disconnect)
    return ()=>{
      document.removeEventListener('visibilitychange',hidden)
      window.removeEventListener('pagehide',disconnect)
    }
  },[])

  function listen(send:Send,purpose:'dictation'|'calendar'|'call',pause?:()=>void){
    const channel=reserve()
    const Engine=recognitionEngine()
    if(!Engine)return fail(purpose!=='call'?'امکان تبدیل صدا به متن در این مرورگر نیست. پیامت را بنویس.':
      'تشخیص گفتار در این مرورگر در دسترس نیست. نمونه را امتحان کن یا بنویس.')
    function decline(){
      if(!owns(channel))return
      disconnect()
      pause?.()
    }
    function allow(){
      if(!owns(channel)||!Engine)return
      if(document.hidden)return decline()
      ask(undefined)
      accepted.current=true
      start(channel,Engine,send,pause)
    }
    if(accepted.current)allow()
    else ask({purpose,allow,decline})
  }
  function start(channel:Channel,Engine:NonNullable<ReturnType<typeof recognitionEngine>>,send:Send,pause?:()=>void){
    setActivity('connecting')
    function failed(message:string){
      if(!owns(channel))return
      accepted.current=false
      pause?.()
      fail(message)
    }
    try{
      const mic=recognize(Engine,{
        ready:()=>{if(owns(channel))setActivity('listening')},
        partial:text=>{if(owns(channel))caption(text)},
        done:text=>{
          if(!owns(channel))return
          cancel()
          send(text,'voice')
        },
        fail:failed
      })
      channel.cancel=mic.cancel
      channel.finish=mic.finish
    }catch{failed('میکروفون در دسترس نیست. با متن ادامه بده.')}
  }
  function finish(){
    if(!current.current?.finish)return
    setActivity('finishing')
    current.current.finish()
  }
  function example(send:Send){
    if(quiet.current){send(prompts.meetings,'example');return}
    const channel=reserve()
    const words=prompts.meetings.split(' ')
    setActivity('sample')
    function submit(){
      if(!owns(channel))return
      cancel()
      send(prompts.meetings,'example')
    }
    channel.silence=submit
    channel.cancel=play('question',{
      progress:time=>{
        if(owns(channel))caption(words.slice(0,Math.ceil(time*words.length)).join(' '))
      },
      done:submit,fail:submit
    })
  }
  function speak(reply:Reply,complete?:()=>void){
    if(quiet.current){cancel();complete?.();return}
    const channel=reserve()
    setActivity('speaking')
    function finished(){
      if(!owns(channel))return
      cancel()
      complete?.()
    }
    channel.silence=finished
    channel.cancel=play(reply.clip,{
      done:finished,
      fail:()=>{if(owns(channel))fail(reply.spoken?'صدای فارسی دستگاه در دسترس نیست. پاسخ را می‌توانی بخوانی.':playError)}
    },reply.spoken,voiceId)
  }
  function toggleMute(){
    quiet.current=!quiet.current
    setMuted(quiet.current)
    // Muting skips playback without releasing a pending turn or the mic.
    if(quiet.current)current.current?.silence?.()
  }
  return {activity,partial,error,muted,permission,disconnect,listen,finish,example,speak,cancel,reserve,toggleMute}
}
