import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {prompts,type Reply} from './assistant'
import {claimAudio,recognitionEngine,recognize} from './media'
import {play} from './playback'

type Activity='idle'|'connecting'|'listening'|'finishing'|'sample'|'speaking'
type Channel={
  lease:ReturnType<typeof claimAudio>
  cancel?:()=>void
  finish?:()=>void
}
type Send=(question:string,via:'voice'|'example')=>void
const playError='صدا پخش نشد. دوباره امتحان کن.'

export function useVoice(enabled:boolean){
  const [activity,setActivity]=useState<Activity>('idle')
  const [partial,caption]=useState('')
  const [error,report]=useState('')
  const [muted,setMuted]=useState(false)
  const current=useRef<Channel|null>(null)
  const quiet=useRef(false)

  function cancel(){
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
    if(!enabled)cancel()
    return ()=>cancel()
  },[enabled])
  useEffect(()=>{
    function hidden(){if(document.hidden)cancel()}
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',cancel)
    return ()=>{
      document.removeEventListener('visibilitychange',hidden)
      window.removeEventListener('pagehide',cancel)
    }
  },[])

  function listen(send:Send){
    const channel=reserve()
    const Engine=recognitionEngine()
    if(!Engine)return fail('تشخیص گفتار در این مرورگر در دسترس نیست. نمونه را امتحان کن یا بنویس.')
    setActivity('connecting')
    try{
      const mic=recognize(Engine,{
        ready:()=>{if(owns(channel))setActivity('listening')},
        partial:text=>{if(owns(channel))caption(text)},
        done:text=>{
          if(!owns(channel))return
          cancel()
          send(text,'voice')
        },
        fail:message=>{if(owns(channel))fail(message)}
      })
      channel.cancel=mic.cancel
      channel.finish=mic.finish
    }catch{fail('میکروفون در دسترس نیست. با متن ادامه بده.')}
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
    channel.cancel=play('question',{
      progress:time=>{
        if(owns(channel))caption(words.slice(0,Math.ceil(time*words.length)).join(' '))
      },
      done:submit,fail:submit
    })
  }
  function speak(reply:Reply){
    if(quiet.current)return
    const channel=reserve()
    setActivity('speaking')
    channel.cancel=play(reply.clip,{
      done:()=>{if(owns(channel))cancel()},
      fail:()=>{if(owns(channel))fail(reply.spoken?'صدای فارسی دستگاه در دسترس نیست. پاسخ را می‌توانی بخوانی.':playError)}
    },reply.spoken)
  }
  function toggleMute(){
    quiet.current=!quiet.current
    setMuted(quiet.current)
    if(quiet.current&&activity!=='listening'&&activity!=='connecting'&&activity!=='finishing')cancel()
  }
  return {activity,partial,error,muted,listen,finish,example,speak,cancel,reserve,toggleMute}
}
