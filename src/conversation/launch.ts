import {flushSync} from 'react-dom'

let endFlight:(()=>void)|undefined

function bounds(rect:DOMRect,frame:DOMRect){
  const x=(value:number)=>100*value/frame.width+'%'
  const y=(value:number)=>100*value/frame.height+'%'
  return [y(rect.top-frame.top),x(frame.right-rect.right),y(frame.bottom-rect.bottom),x(rect.left-frame.left)].join(' ')
}

// Expand from the actual writing surface, independently of the tabs below.
export function launch(button:HTMLElement,change:()=>void){
  endFlight?.()
  if(!button.isConnected||button.closest('[inert]'))return
  const root=document.documentElement
  const screen=button.closest<HTMLElement>('.conversation')
  const dock=button.closest<HTMLElement>('.agent-orbit')
  const sharedDock=button.matches('.day-widget,.note-widget')
  const bar=dock??(sharedDock?screen?.querySelector<HTMLElement>('.hub-nav'):null)
  function open(){
    flushSync(change)
    if(!dock)return
    const field=screen?.querySelector<HTMLTextAreaElement>('.composer textarea')
    if(!field)return
    field.focus({preventScroll:true})
    const end=field.value.length
    field.setSelectionRange(end,end)
    field.scrollTop=field.scrollHeight
  }
  if(!screen||root.hasAttribute('data-still')||document.hidden){
    open()
    return
  }
  const surface=dock??button.closest<HTMLElement>('.widget')??button
  const frame=screen.getBoundingClientRect()
  if(!frame.width||!frame.height){open();return}
  const box=surface.getBoundingClientRect()
  // Continue the press from its current size, even on a very short tap.
  if(!box.width||!box.height){open();return}
  const width=Math.min(box.width,surface.offsetWidth*frame.width/screen.offsetWidth*.957)
  const height=box.height*width/box.width
  const origin=new DOMRect(box.x+(box.width-width)/2,box.y+(box.height-height)/2,width,height)
  const radius=Math.min(height/2,parseFloat(getComputedStyle(surface).borderTopLeftRadius))
  const properties={
    '--launch-from':bounds(box,frame),
    '--launch-pressed':bounds(origin,frame),
    '--launch-round':radius+'px',
  }
  for(const [key,value] of Object.entries(properties))root.style.setProperty(key,value)
  let transition:ViewTransition|undefined
  let timer:number|undefined
  let committed=false
  const motionPolicy=new MutationObserver(()=>{
    if(root.hasAttribute('data-still'))cancel()
  })
  function clean(){
    if(endFlight!==cancel)return
    endFlight=undefined
    motionPolicy.disconnect()
    window.clearTimeout(timer)
    window.removeEventListener('pointerdown',cancel,true)
    window.removeEventListener('keydown',cancel,true)
    window.removeEventListener('resize',cancel)
    screen!.style.removeProperty('view-transition-name')
    bar?.style.removeProperty('view-transition-name')
    for(const key of Object.keys(properties))root.style.removeProperty(key)
    root.style.removeProperty('--launch-to')
    root.style.removeProperty('--landing-round')
    delete root.dataset.launch
    delete root.dataset.landing
    document.dispatchEvent(new Event('ava-caret'))
  }
  function cancel(event?:Event){
    // A newer activation and Escape supersede a pending capture. Resizing or
    // opting out of motion should finish the requested navigation immediately.
    const finish=root.hasAttribute('data-still')||event?.type==='resize'||
      (event instanceof KeyboardEvent&&event.key!=='Escape')
    transition?.skipTransition()
    clean()
    if(finish&&!committed&&button.isConnected)open()
  }
  function commit(){
    if(committed||endFlight!==cancel||!screen!.isConnected)return
    committed=true
    // Capture the entire old page before the reveal mask takes effect.
    root.dataset.launch=dock?'dock':sharedDock?'section':'card'
    open()
    if(dock)dock.style.removeProperty('view-transition-name')
    const target=screen!.querySelector<HTMLElement>('.sheet-layer .layer-panel,.chat-view[data-prompt=true]')
    if(target){
      const landing=target.getBoundingClientRect()
      root.style.setProperty('--launch-to',bounds(landing,frame))
      root.style.setProperty('--landing-round',getComputedStyle(target).borderRadius)
      root.dataset.landing=target.classList.contains('chat-view')?'prompt':'panel'
    }
    if(transition)screen!.style.viewTransitionName='ava-destination'
  }
  endFlight=cancel
  motionPolicy.observe(root,{attributes:true,attributeFilter:['data-still']})
  window.addEventListener('pointerdown',cancel,true)
  window.addEventListener('keydown',cancel,true)
  window.addEventListener('resize',cancel)

  if(document.startViewTransition){
    screen.style.viewTransitionName='ava-launcher'
    if(bar)bar.style.viewTransitionName='ava-bar'
    try{
      transition=document.startViewTransition(commit)
    }catch{
      screen.style.removeProperty('view-transition-name')
    }
    if(transition){
      transition.ready.catch(()=>{}) // Capture can be interrupted by navigation or keyboard resize.
      transition.finished.then(clean,clean)
      return
    }
  }
  // Without a captured Home, keep normal pane transitions so the destination
  // is visible immediately. The dock has its own self-contained glass reveal.
  if(!dock||committed){
    clean()
    if(!committed)open()
    return
  }
  try{
    commit()
    timer=window.setTimeout(clean,720)
  }catch(error){
    clean()
    throw error
  }
}
