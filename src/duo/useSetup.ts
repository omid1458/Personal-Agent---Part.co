import {useEffect, useRef, useState} from 'react'
import {useCompanions} from '../companions'
import type {Expression} from '../art/expression'

export type Variant=21|16
export type Service='kartamoon'|'cyject'
export type Page='login'|'nickname'|'intro'|'services'|'choose'|'notifications'|'preparing'|'done'|'conversation'

export const steps:Page[]=['nickname','intro','services','choose','notifications']

// The preview has a single, public test identity. Login fields live only in
// the sign-in form and are unmounted before any profile state is created.
export const demo={username:'demo',password:'ava123'}

export function useSetup(variant:Variant,setEditor:(id:Variant|null)=>void) {
  const [page,setPage]=useState<Page>('login')
  const [nickname,setNickname]=useState('')
  const [linked,setLinked]=useState<Service[]>([])
  const [reaction,react]=useState<Expression>('idle')
  const [editingName,setEditingName]=useState(false)
  const [returning,setReturning]=useState(false)
  const [taskExample,setTaskExample]=useState(false)
  const [configured,setConfigured]=useState(false)
  const focusAfterEdit=useRef<HTMLElement|null>(null)
  const friends=useCompanions(variant===21?2:0)

  useEffect(()=>{
    if(page!=='preparing')return
    const timer=window.setTimeout(()=>{
      setPage('done')
      react('delight')
    },1600)
    return ()=>clearTimeout(timer)
  },[page])

  function visit(next:Page,expression:Expression,back=false){
    setReturning(back)
    setPage(next)
    react(expression)
  }

  function back(){
    if(editingName){
      setEditingName(false)
      visit('done','idle',true)
      return
    }
    if(page==='intro')visit('nickname','curious',true)
    if(page==='services')visit('intro','present',true)
    if(page==='choose')visit('services','curious',true)
    if(page==='done'||page==='notifications')visit('choose','chosen',true)
  }

  function acceptName(value:string){
    setNickname(value)
    visit(editingName?'done':'intro','delight')
    setEditingName(false)
  }

  function editName(){
    setEditingName(true)
    visit('nickname','curious')
  }

  function openEditor(trigger?:HTMLElement){
    if(page!=='choose')return
    focusAfterEdit.current=trigger??null
    setEditor(variant)
  }

  function closeEditor(){
    setEditor(null)
    requestAnimationFrame(()=>focusAfterEdit.current?.focus({preventScroll:true}))
  }

  function toggleService(id:Service){
    setLinked(old=>old.includes(id)?old.filter(item=>item!==id):[...old,id])
  }

  function swapExample(){
    setTaskExample(value=>!value)
    react(taskExample?'delight':'present')
  }

  return {
    page,variant,nickname,linked,friends,editingName,returning,taskExample,swapExample,
    canBack:editingName||page==='intro'||page==='services'||page==='choose'||page==='notifications',
    reaction,react,back,acceptName,editName,openEditor,closeEditor,toggleService,
    enter:()=>visit('nickname','welcome'),
    introduce:()=>visit('services','curious'),
    choose:()=>visit('choose','chosen'),
    confirm:()=>configured?visit('done','delight'):visit('notifications','curious'),
    prepare:()=>{setConfigured(true);visit('preparing','thinking')},
    begin:()=>visit('conversation','idle')
  }
}

export type Setup=ReturnType<typeof useSetup>
