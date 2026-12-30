import {precipitation,type Precipitation} from '../atmosphere/precipitation'
import {ClimateContext} from './climate'
import {useContext, useEffect, useLayoutEffect, useRef} from 'react'
import {InstancedMesh,type Mesh} from 'three'
import {crewStills} from '../stills'
import {Poster} from './Poster'
import type {Pal} from '../companions'
import {friend} from './friend'
import {characters} from './characters'
import {surface} from './surfaces'
import {caretPosition} from './caret'
import {mountRenderer} from './renderers'
import {protectedLook, type Expression} from './expression'
import {loopSeconds, type Artwork, type Frame} from './state'

type Props={
  id:string
  compact:boolean
  still:boolean
  focus?:boolean
  pal?:Pal
  pals?:readonly Pal[]
  happy?:boolean
  selected?:number
  expression?:Expression
  cueId?:number
  speechPaused?:boolean
  falling?:Precipitation
  partner?:number
}

function release(art:Artwork) {
  art.release?.()
  art.scene.traverse(node=>{
    const mesh=node as Mesh
    if(mesh instanceof InstancedMesh)mesh.dispose()
    mesh.geometry?.dispose()
    if (Array.isArray(mesh.material)) mesh.material.forEach(item=>item.dispose())
    else mesh.material?.dispose()
  })
}

async function buildScene(id:string,compact:boolean) {
  if (id==='weather')return precipitation()
  if (id==='friends') return friend(compact)
  if (id==='crew') return characters()
  return surface(id)
}

export function Stage({id,compact,still,focus=false,pal,pals,happy=false,selected,expression,partner,cueId,speechPaused,falling}:Props){
  const climate=useContext(ClimateContext)
  const slot=useRef<HTMLSpanElement>(null)
  const demand=useRef({focus,still,pal,pals,happy,selected,expression,partner,cueId,speechPaused,falling,climate})
  const redraw=useRef<()=>void>(()=>{})
  useLayoutEffect(()=>{
    demand.current={focus,still,pal,pals,happy,selected,expression,partner,cueId,speechPaused,falling,climate}
    redraw.current()
  },[focus,still,pal,pals,happy,selected,expression,partner,cueId,speechPaused,falling,climate])
  useEffect(()=>{
    const container=slot.current!
    const {element,renderer,release:recycle}=mountRenderer(container,id,compact)
    if(!renderer)return recycle
    const host=element.closest<HTMLElement>('.phone')!
    const pointerZone=id==='friends'?container.parentElement!:host
    let failed=false
    renderer.debug.onShaderError=()=>{
      failed=true
      element.dataset.render='fallback'
    }
    const frame:Frame={time:0,x:0,y:0,pressure:0,focus:0,aspect:.462,still,
      dt:0,gazeX:.5,gazeY:1.28,brushX:0,brushY:0,speed:0,brush:0,happyAge:-1}
    let active=true, visible=true, lost=false
    let scene:Artwork|undefined
    let raf=0, last=0, width=0, height=0
    const target={x:0,y:0,press:0,speed:0,brush:0,caretX:.5,caretY:1.28}
    // Only the scene attached to the form should pay for caret tracking.
    const formScope=element.closest('.studio,.agent-settings,.scroller')??
      element.closest('.header-portrait')?.closest('.conversation-content')??
      element.closest('.chat-view,.cal-agent')
    const watchesForm=(id==='crew'||id==='friends')&&!!formScope
    let watching=false
    let dirty=false
    let previousControl:HTMLElement|undefined
    let hadLetter=false
    let previousDirection=''
    function observeCaret(){
      if(!watchesForm||!active)return
      dirty=true
      wake()
    }
    function measureCaret(){
      dirty=false
      const hidden=protectedLook(demand.current.expression)
      const field=hidden?null:formScope?.querySelector<HTMLInputElement|HTMLTextAreaElement>(
        'input[type=tel]:focus,input[type=email]:focus,input:is([name=nickname],[name=username],[name=agent-name],[name=agent-title]):focus,textarea:focus'
      )
      const otp=hidden?null:formScope?.querySelector<HTMLInputElement>('.otp-field')
      // The composer keeps keyboard focus after sending. Let the character
      // look up to think or reply until the user actually starts a new draft.
      const cue=demand.current.expression
      const replying=cue==='thinking'||cue==='working'||cue==='speaking'||cue==='acknowledge'
      const control=replying&&field instanceof HTMLTextAreaElement&&!field.value?null:field||otp
      watching=!!control
      if(!control||!element.clientWidth){
        previousControl=undefined
        return
      }
      if(otp){
        const box=otp.getBoundingClientRect()
        const stageBox=element.getBoundingClientRect()
        const digit=Math.min(5,otp.selectionStart??otp.value.length)
        target.caretX=(box.left+box.width*(digit+.5)/6-stageBox.left)/stageBox.width
        target.caretY=(box.top+box.height*.5-stageBox.top)/stageBox.height
      }else{
        const pos=caretPosition(control,element)
        target.caretX=pos.x
        target.caretY=pos.y
      }
      // Never interpolate across a field boundary or from the previous
      // keyboard's leading edge. Smooth motion starts at the correct caret.
      const hasLetter=/\p{L}/u.test(control.value)
      if(control!==previousControl||control.dir!==previousDirection||hadLetter!==hasLetter){
        frame.focus=1
        frame.gazeX=target.caretX
        frame.gazeY=target.caretY
      }
      previousControl=control
      previousDirection=control.dir
      hadLetter=hasLetter
    }
    let down=false
    let lastCue:number|undefined
    const draw=(now:number)=>{
      raf=0
      if (!active || !visible || document.hidden || lost || failed || !scene) return
      const elapsed=Math.max(0,(now-last)/1000)
      const newCue=frame.expression!==demand.current.expression || lastCue!==demand.current.cueId
      if(!dirty && !newCue && elapsed< (compact?.052:.015) && !demand.current.still) {
        raf=requestAnimationFrame(draw)
        return
      }
      if(dirty)measureCaret()
      const dt=Math.min(.1,elapsed)
      last=now
      frame.dt=dt
      frame.still=demand.current.still
      frame.partner=demand.current.partner
      frame.speechPaused=demand.current.speechPaused
      if(id==='weather'){
        frame.precipitation=demand.current.falling
        frame.climate=demand.current.climate
      }
      if(id==='friends'){
        const climate=demand.current.climate
        if(climate!==frame.climate){
          frame.climate=climate
          element.dataset.climate=[climate.cold&&'coat',climate.wet&&'wet',climate.sunny&&'shades'].filter(Boolean).join(' ')||'mild'
        }
      }
      if (newCue) {
        lastCue=demand.current.cueId
        frame.expressionAge=0
        frame.expression=demand.current.expression
      } else frame.expressionAge=(frame.expressionAge??0)+dt
      const ease=1-Math.exp(-dt*8)
      frame.selected=demand.current.selected
      frame.happyAge=demand.current.happy ? (frame.still?3:Math.max(0,frame.happyAge)+dt) : -1
      const attention=frame.still?1:1-Math.exp(-dt*18)
      frame.gazeX+=(target.caretX-frame.gazeX)*attention
      frame.gazeY+=(target.caretY-frame.gazeY)*attention
      const focus=Number(demand.current.focus||watching)
      frame.focus+=(focus-frame.focus)*(frame.still?1:ease)
      if (!frame.still) {
        frame.time=(frame.time+dt)%loopSeconds
        frame.x+=(target.x-frame.x)*ease
        frame.y+=(target.y-frame.y)*ease
        frame.pressure+=(target.press-frame.pressure)*Math.min(1,2*ease)
        frame.brushX+=(target.x-frame.brushX)*attention
        frame.brushY+=(target.y-frame.brushY)*attention
        frame.speed+=(target.speed-frame.speed)*attention
        frame.brush+=(target.brush-frame.brush)*attention
        target.speed*=Math.exp(-dt*5.1)
        target.brush*=Math.exp(-dt*(down?1.88:3.85))
        if(!down) target.press*=Math.exp(-dt*4.8)
      }
      frame.pal=demand.current.pal
      frame.pals=demand.current.pals
      try {
        scene.draw(frame)
        renderer.render(scene.scene,scene.camera)
      }catch{
        failed=true
        element.dataset.render='fallback'
      }
      if(failed || lost) return
      if(frame.expression && element.dataset.pose!==frame.expression)element.dataset.pose=frame.expression
      if(element.dataset.render!=='ready')element.dataset.render='ready'
      if(!frame.still) raf=requestAnimationFrame(draw)
    }
    function wake() {
      if(active && scene && visible && !raf && !lost) raf=requestAnimationFrame(draw)
    }
    function resize(){
      const w=element.clientWidth,h=element.clientHeight
      if(!w||!h || (width===w && height===h)) return
      width=w
      height=h
      frame.aspect=w/h
      observeCaret()
      wake()
    }
    function move(e:PointerEvent){
      const bounds=element.getBoundingClientRect()
      if(!bounds.width||!bounds.height)return
      const clamp=(n:number)=>Math.min(1,Math.max(-1,n))
      const x=clamp(2*(e.clientX-bounds.x)/bounds.width-1)
      const y=clamp(2*(e.clientY-bounds.y)/bounds.height-1)
      target.speed=clamp((x-target.x)*12)
      target.brush=down?1:.65
      target.x=x
      target.y=y
    }
    function press(e:PointerEvent){
      move(e)
      down=true
      target.press=1
      target.brush=1
    }
    function up(){down=false}
    function leave(){down=false; target.x=0; target.y=0}
    function suspend(e:Event){e.preventDefault(); lost=true; element.dataset.render='fallback'}
    function resume(){lost=false;failed=false;wake()}
    const sizes=new ResizeObserver(resize)
    const intersect=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; wake()})
    sizes.observe(element)
    intersect.observe(host)
    document.addEventListener('visibilitychange',wake)
    element.addEventListener('webglcontextlost',suspend)
    element.addEventListener('webglcontextrestored',resume)
    if(!compact&&id!=='friends'){
      pointerZone.addEventListener('pointermove',move)
      pointerZone.addEventListener('pointerdown',press)
      pointerZone.addEventListener('pointerup',up)
      pointerZone.addEventListener('pointercancel',leave)
      pointerZone.addEventListener('pointerleave',leave)
    }
    const fontsReady=()=>{if(active)observeCaret()}
    if(watchesForm)document.fonts.ready.then(fontsReady)
    const track=['ava-caret','beforeinput','compositionend','input','select','keydown','keyup','click','focusin','focusout','scroll','transitionend','animationend']
    if(watchesForm){
      for(const event of track)host.addEventListener(event,observeCaret,true)
      document.addEventListener('selectionchange',observeCaret)
    }
    redraw.current=()=>{
      if(watchesForm&&document.activeElement?.matches('[name=username],[name=nickname],[name=agent-name],[name=agent-title],textarea')&&formScope?.contains(document.activeElement)){
        dirty=true
        cancelAnimationFrame(raf)
        draw(performance.now())
        return
      }
      if(protectedLook(demand.current.expression)){
        previousControl=undefined
        watching=false
        // Close every eyelid before the field paints, even on the
        // lower frame rate used by the two smaller companions.
        cancelAnimationFrame(raf)
        draw(performance.now())
        return
      }
      observeCaret()
      wake()
    }
    resize()
    buildScene(id,compact).then(art=>{
      if(!active){release(art);return}
      scene=art
      wake()
    }).catch(error=>{
      if(!active)return
      element.dataset.render='fallback'
      console.warn('Could not load artwork',id,error)
    })
    return ()=>{
      active=false
      redraw.current=()=>{}
      for(const event of track)host.removeEventListener(event,observeCaret,true)
      document.removeEventListener('selectionchange',observeCaret)
      cancelAnimationFrame(raf)
      intersect.disconnect()
      sizes.disconnect()
      document.removeEventListener('visibilitychange',wake)
      pointerZone.removeEventListener('pointermove',move)
      pointerZone.removeEventListener('pointerdown',press)
      pointerZone.removeEventListener('pointerup',up)
      pointerZone.removeEventListener('pointercancel',leave)
      pointerZone.removeEventListener('pointerleave',leave)
      element.removeEventListener('webglcontextlost',suspend)
      element.removeEventListener('webglcontextrestored',resume)
      if(scene) release(scene)
      recycle()
    }
  },[id,compact])
  return <>
    <span ref={slot} className="stage-slot" aria-hidden="true"/>
    {id==='crew'&&<img className="still-art" alt="" src={happy?crewStills.crewJoy:crewStills.crew}/>}
    {pal&&<span className="still-pal" aria-hidden="true">
      <Poster look={pal} expression={happy?'delight':expression}/>
    </span>}
  </>
}
