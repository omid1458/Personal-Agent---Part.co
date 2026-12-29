import {useLayoutEffect,useRef,type ButtonHTMLAttributes} from 'react'

type Activate = (button:HTMLButtonElement)=>void
type Press = {id:number,x:number,y:number,timer:number,stopWatching:()=>void}

// A second finger can land anywhere on the screen. Listen only for the
// lifetime of the press, including when keyboard focus is outside the dock.
export function watchForCancellation(cancel:()=>void){
  const controller=new AbortController()
  const {signal}=controller
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return
    event.preventDefault()
    cancel()
  },{capture:true,signal})
  window.addEventListener('touchstart',event=>{
    if(event.touches.length>1)cancel()
  },{passive:true,signal})
  window.addEventListener('blur',cancel,{signal})
  return ()=>controller.abort()
}

// A touch can produce both a native contextmenu and a synthetic click.
// Treat the whole sequence as one interaction, including scroll cancellation.
export function useAgentPress(open:Activate,manage?:Activate){
  const ref=useRef<HTMLButtonElement>(null)
  const press=useRef<Press>(undefined)
  const consumed=useRef(false)

  function finish(){
    if(!press.current)return
    window.clearTimeout(press.current.timer)
    press.current.stopWatching()
    press.current=undefined
  }
  function cancel(){
    if(press.current)consumed.current=true
    finish()
  }
  function menu(button:HTMLButtonElement){
    finish()
    if(!manage||!button.isConnected||button.closest('[inert]'))return
    consumed.current=true
    manage(button)
  }

  useLayoutEffect(()=>{
    const button=ref.current
    if(!button||!manage)return
    const list=button.closest('.hub-scroll')
    function endTouch(event:TouchEvent){
      if(consumed.current&&event.cancelable)event.preventDefault()
    }
    button.addEventListener('touchend',endTouch,{passive:false})
    list?.addEventListener('scroll',cancel)
    return ()=>{
      cancel()
      button.removeEventListener('touchend',endTouch)
      list?.removeEventListener('scroll',cancel)
    }
  },[manage!==undefined])

  const handlers:ButtonHTMLAttributes<HTMLButtonElement>={
    'aria-keyshortcuts':manage?'Shift+F10':undefined,
    onPointerDown(event){
      cancel()
      if(!event.isPrimary)return
      consumed.current=false
      if(!manage||event.button!==0)return
      const button=event.currentTarget
      press.current={id:event.pointerId,x:event.clientX,y:event.clientY,
        stopWatching:watchForCancellation(cancel),
        timer:window.setTimeout(()=>menu(button),460)}
    },
    onPointerMove(event){
      const start=press.current
      if(start?.id===event.pointerId&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>9)cancel()
    },
    onPointerCancel:cancel,onPointerUp:finish,onPointerLeave:cancel,
    onContextMenu(event){
      if(!manage)return
      event.preventDefault()
      if(consumed.current)return
      menu(event.currentTarget)
    },
    onKeyDown(event){
      if(manage&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)){
        event.preventDefault()
        menu(event.currentTarget)
      }
    },
    onClick(event){
      if(event.detail&&consumed.current)return
      open(event.currentTarget)
    }
  }
  return {ref,...handlers}
}
