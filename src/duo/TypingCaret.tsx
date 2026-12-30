import {useLayoutEffect,useRef} from 'react'
import {motion,useSpring} from 'motion/react'
import {caretPosition} from '../art/caret'

// Skiper #106's spring, driven by the same shaped text measurement as the eyes.
const spring={stiffness:500,damping:30,mass:.5}
type Field=HTMLInputElement|HTMLTextAreaElement

function editable(field:Element|null):field is Field{
  if(!(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement))return false
  if(field instanceof HTMLInputElement&&!['text','search'].includes(field.type))return false
  return field.hasAttribute('dir')&&!field.disabled&&!field.readOnly&&
    field.name!=='password'&&!field.autocomplete.includes('password')&&
    field.autocomplete!=='one-time-code'&&!field.closest('[inert]')
}

export function TypingCaret({still}:{still:boolean}){
  const beam=useRef<HTMLSpanElement>(null)
  const x=useSpring(0,spring)
  const y=useSpring(0,spring)
  useLayoutEffect(()=>{
    if(still)return
    const line=beam.current!
    const phone=line.closest<HTMLElement>('.duo')!
    const contrast=matchMedia('(forced-colors:active)')
    let active:Field|undefined
    let composing=false
    let frame=0
    let retryHitTest=false
    let direction=''
    let lastX=0
    let lastY=0
    const size=new ResizeObserver(()=>schedule())
    const changes=new MutationObserver(()=>schedule())

    function hide(){
      line.hidden=true
      active?.removeAttribute('data-soft-caret')
    }
    function clear(){
      cancelAnimationFrame(frame)
      frame=0
      retryHitTest=false
      hide()
      changes.disconnect()
      size.disconnect()
      active=undefined
      composing=false
    }
    function measure(){
      frame=0
      const field=active
      if(!field||field!==document.activeElement||!field.isConnected){clear();return}
      if(composing||contrast.matches||!editable(field)||document.hidden||
        field.selectionStart===null||field.selectionStart!==field.selectionEnd){
        hide()
        return
      }
      const style=getComputedStyle(field)
      const box=field.getBoundingClientRect()
      const host=phone.getBoundingClientRect()
      if(!host.width||!host.height||!box.width||!box.height||style.textAlign==='center'){
        hide()
        return
      }
      const point=caretPosition(field,phone)
      const height=Math.min(box.height,parseFloat(style.fontSize)*1.25)
      const left=point.x*host.width+host.left
      const top=point.y*host.height+host.top
      // Native handles are preferable whenever the line is clipped or covered.
      if(top<box.top||top>box.bottom||left<box.left-1||left>box.right+1||
        document.elementFromPoint(Math.max(box.left+1,Math.min(box.right-1,left)),top)!==field){
        hide()
        // WebKit can still hit the transition overlay for a paint after
        // completion. Retry once, otherwise keep the native caret.
        if(retryHitTest){
          retryHitTest=false
          schedule()
        }
        return
      }
      retryHitTest=false
      const nextX=point.x*phone.offsetWidth-phone.clientLeft-1
      const nextY=point.y*phone.offsetHeight-phone.clientTop-height/2
      const jump=line.hidden||direction!==style.direction||
        Math.abs(nextY-lastY)>2||Math.abs(nextX-lastX)>box.width*.55
      direction=style.direction
      if(jump){
        x.jump(nextX)
        y.jump(nextY)
        // Motion paints on its next frame. Position the beam before showing
        // it, especially when switching between Persian and Latin.
        line.style.transform='translateX('+nextX+'px) translateY('+nextY+'px)'
      }else{
        x.set(nextX)
        y.set(nextY)
      }
      if(nextX!==lastX||nextY!==lastY){
        for(const animation of line.getAnimations())if(animation instanceof CSSAnimation)animation.currentTime=0
      }
      lastX=nextX
      lastY=nextY
      line.style.height=height+'px'
      line.hidden=false
      field.setAttribute('data-soft-caret','')
    }
    function schedule(){
      if(active&&!frame)frame=requestAnimationFrame(measure)
    }
    function sync(event?:Event){
      if(event?.type==='focusout'||event?.type==='blur'){clear();return}
      const field=document.activeElement
      if(!editable(field)||!phone.contains(field)){clear();return}
      if(active!==field){
        clear()
        active=field
        size.observe(field)
        size.observe(phone)
        changes.observe(field,{attributes:true,attributeFilter:['dir','readonly','type']})
      }
      if(event?.type==='ava-caret')retryHitTest=true
      if(event?.type==='compositionstart'){composing=true;hide();return}
      if(event?.type==='compositionend')composing=false
      if(event?.type==='input'&&direction!==field.dir)hide()
      schedule()
    }
    const events=['focusin','focusout','input','ava-caret','select','compositionstart','compositionend',
      'selectionchange','visibilitychange','scroll','transitionend','animationend']
    for(const name of events)document.addEventListener(name,sync,true)
    window.addEventListener('blur',sync)
    window.addEventListener('focus',sync)
    contrast.addEventListener('change',sync)
    sync()
    return ()=>{
      clear()
      for(const name of events)document.removeEventListener(name,sync,true)
      window.removeEventListener('blur',sync)
      window.removeEventListener('focus',sync)
      contrast.removeEventListener('change',sync)
    }
  },[still,x,y])
  return <motion.span hidden ref={beam} className="typing-caret" aria-hidden style={{x,y}}/>
}
