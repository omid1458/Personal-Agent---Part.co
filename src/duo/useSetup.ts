import {useState} from 'react'
import {initialPals} from '../companions'
import type {Expression} from '../art/expression'

export type Variant=21|16
export type Service='kartamoon'|'cyject'
export type Page='login'|'nickname'|'intro'|'services'|'notifications'|'welcome'|'conversation'
export type Start='tour'|'direct'

export const steps:Page[]=['nickname','intro','services','notifications']

// Credentials stay in the native form and unmount before profile setup.
export const demo={username:'demo',password:'ava123'}

export function useSetup(variant:Variant) {
  const [page,setPage]=useState<Page>('login')
  const [nickname,setNickname]=useState('')
  const [linked,setLinked]=useState<Service[]>([])
  const [reaction,react]=useState<Expression>('idle')
  const [returning,setReturning]=useState(false)
  const [taskExample,setTaskExample]=useState(false)
  const [start,setStart]=useState<Start>('direct')
  // Ava introduces the product. The workspace only contains user-created agents.
  const [mascot]=useState(()=>({...initialPals[variant===21?2:0],name:'آوا',role:''}))

  function visit(next:Page,expression:Expression,back=false){
    setReturning(back)
    setPage(next)
    react(expression)
  }

  function back(){
    if(page==='intro')visit('nickname','curious',true)
    if(page==='services')visit('intro','present',true)
    if(page==='notifications')visit('services','curious',true)
    if(page==='welcome')visit('notifications','curious',true)
  }

  function acceptName(value:string){
    setNickname(value)
    visit('intro','delight')
  }

  function toggleService(id:Service){
    setLinked(old=>old.includes(id)?old.filter(item=>item!==id):[...old,id])
  }

  function swapExample(){
    setTaskExample(value=>!value)
    react(taskExample?'delight':'present')
  }

  function begin(path:Start){
    setStart(path)
    visit('conversation','idle')
  }

  return {
    page,variant,nickname,linked,mascot,returning,taskExample,swapExample,start,
    canBack:page==='intro'||page==='services'||page==='notifications'||page==='welcome',
    reaction,react,back,acceptName,toggleService,begin,
    enter:()=>visit('nickname','welcome'),
    introduce:()=>visit('services','curious'),
    notifications:()=>visit('notifications','curious'),
    welcome:()=>visit('welcome','welcome')
  }
}

export type Setup=ReturnType<typeof useSetup>
