import {type ReactNode} from 'react'
import {AnimatePresence,motion} from 'motion/react'
import {BorderBeam} from 'border-beam'
import {LoaderCircle} from 'lucide-react'

export function Sigil({size=38}:{size?:number}){
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="sigil">
    <path d="M5 42.5C11 42.5 14 17 21.75 17c8.2 0 9.8 30 19.2 30 8.5 0 10.1-22 18.05-25" stroke="currentColor" strokeWidth="8.3" strokeLinecap="round"/>
    <path d="M5 42.5C17 42.5 25 9 35 9c8.2 0 10.8 21.5 17 21.5" stroke="currentColor" strokeWidth="5.7" strokeLinecap="round" opacity=".65"/>
  </svg>
}

export function Brand({mark=true}:{mark?:boolean}){
  return <span className="brand" dir="ltr" aria-label="آوا">{mark&&<Sigil/>}<span>ava</span></span>
}

// Transitions.dev, Text States Swap (p6). Retain the component's movement,
// blur and 150ms timing while using keyed React children for both states.
export function TextSwap({label}:{label:string}){
  return <span className="p6-text" aria-live="polite">
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span className="p6-label" key={label}
        initial={{opacity:0,y:'var(--p6-translate-y)',filter:'blur(var(--p6-blur))'}}
        animate={{opacity:1,y:0,filter:'blur(0px)'}}
        exit={{opacity:0,y:-4,filter:'blur(2px)'}}
        transition={{duration:.15,ease:'easeInOut'}}>{label}</motion.span>
    </AnimatePresence>
  </span>
}

type ActionProps={
  label:string, icon?:ReactNode, busy?:boolean, disabled?:boolean, onClick?:()=>void,
  pendingLabel?:string, kind?:string, className?:string
}
export function Action({label,icon,onClick,busy=false,disabled=false,pendingLabel='در حال بررسی…',kind='primary',className=''}:ActionProps){
  return <button type={onClick?'button':'submit'} disabled={busy||disabled} aria-busy={busy} onClick={onClick}
    className={`action ${kind} ${className}`}>
    {busy?<LoaderCircle className="spin" size={20}/>:icon}
    <TextSwap label={busy?pendingLabel:label}/>
  </button>
}

export function Beam({children,still,light=false,active=true}:{children:ReactNode,still:boolean,light?:boolean,active?:boolean}){
  return <BorderBeam className="beam" size="md" borderRadius={32} colorVariant="colorful"
     active={active&&!still} strength={.91} duration={4} theme={light?'light':'dark'}>
    {children}
  </BorderBeam>
}
