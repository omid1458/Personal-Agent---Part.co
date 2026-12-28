import {useEffect,useState,useSyncExternalStore} from 'react'
import type {Period} from './conditions'

export const themes={
  adaptive:'زمان و آب‌وهوا',
  system:'هماهنگ با سیستم',
  light:'روشن',
  dark:'تیره'
}
export type Theme=keyof typeof themes
type Appearance={theme:Theme,reduceMotion:boolean}
const defaults:Appearance={theme:'adaptive',reduceMotion:false}
const storageKey='ava.display.1'
const scheme=matchMedia('(prefers-color-scheme: dark)')
const motion=matchMedia('(prefers-reduced-motion: reduce)')

function initial():Appearance{
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey)??'null')
    return {
      theme:typeof saved?.theme==='string'&&Object.hasOwn(themes,saved.theme)?saved.theme:defaults.theme,
      reduceMotion:saved?.reduceMotion===true
    }
  }catch{return defaults}
}
function listen(notify:()=>void){
  scheme.addEventListener('change',notify)
  motion.addEventListener('change',notify)
  return ()=>{
    scheme.removeEventListener('change',notify)
    motion.removeEventListener('change',notify)
  }
}

export function useAppearance(period:Period){
  const [appearance,change]=useState(initial)
  const [temporary,setTemporary]=useState(false)
  const systemDark=useSyncExternalStore(listen,()=>scheme.matches)
  const systemStill=useSyncExternalStore(listen,()=>motion.matches)
  useEffect(()=>{
    const update=(event:StorageEvent)=>{
      if(event.key===storageKey||event.key===null)change(initial())
    }
    window.addEventListener('storage',update)
    return ()=>window.removeEventListener('storage',update)
  },[])
  function updateAppearance(next:Partial<Appearance>){
    const value={...appearance,...next}
    change(value)
    try{
      localStorage.setItem(storageKey,JSON.stringify(value))
      setTemporary(false)
    }catch{setTemporary(true)}
  }
  const {theme,reduceMotion}=appearance
  const byTime=period==='dusk'||period==='night'
  const dark=theme==='adaptive'?byTime:theme==='system'?systemDark:theme==='dark'
  const palette=theme==='adaptive'?period:dark?'night':'noon'
  return {dark,palette,theme,systemStill,reduceMotion,temporary,updateAppearance}
}
