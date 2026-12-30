import {useLayoutEffect,useRef,type KeyboardEvent,type ReactNode,type Ref} from 'react'

type TabProps={
  className?:string
  label:string
  children:ReactNode
  ref?:Ref<HTMLDivElement>
}

// Transitions.dev Tabs Sliding. offsetLeft is measured in the physical
// coordinate system, independent of RTL order and page entrance transforms.
export function SlidingTabs({className='',label,children,ref}:TabProps){
  const pill=useRef<HTMLSpanElement>(null)
  useLayoutEffect(()=>{
    const marker=pill.current!
    const rail=marker.parentElement!
    function position(){
      const selected=rail.querySelector<HTMLButtonElement>('button[aria-pressed=true]')
      marker.hidden=!selected?.offsetWidth||!selected.offsetHeight
      if(!selected||marker.hidden)return
      marker.style.width=selected.offsetWidth+'px'
      marker.style.height=selected.offsetHeight+'px'
      marker.style.transform='translate('+selected.offsetLeft+'px,'+selected.offsetTop+'px)'
    }
    const observer=new ResizeObserver(position)
    function watch(){
      observer.disconnect()
      observer.observe(rail)
      rail.querySelectorAll('button').forEach(button=>observer.observe(button))
      position()
    }
    const changes=new MutationObserver(records=>{
      if(records.some(record=>record.type==='childList'))watch()
      else position()
    })
    changes.observe(rail,{attributes:true,attributeFilter:['aria-pressed'],childList:true,subtree:true})
    watch()
    return ()=>{
      changes.disconnect()
      observer.disconnect()
    }
  },[])

  function navigate(event:KeyboardEvent<HTMLDivElement>){
    const choices=[...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
    const index=choices.indexOf(event.target as HTMLButtonElement)
    if(index<0||event.altKey||event.metaKey||event.ctrlKey)return
    const steps:Record<string,number>={
      ArrowLeft:(index+1)%choices.length,ArrowRight:(index+choices.length-1)%choices.length,
      Home:0,End:choices.length-1
    }
    const next=choices[steps[event.key]]
    if(!next)return
    event.preventDefault()
    next.focus({preventScroll:true})
    next.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    next.click()
  }

  return <div ref={ref} className={'sliding-tabs '+className} role="group" aria-label={label} onKeyDown={navigate}>
    <span ref={pill} className="sliding-pill" aria-hidden/>
    {children}
  </div>
}
