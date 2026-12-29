import {AnimatePresence,motion} from 'motion/react'
import type {ReactNode} from 'react'

export function Badge({className,label,children}:{className:string,label?:string,children?:ReactNode}){
  return <span className={'notice-badge '+className} role={label?'img':undefined}
    aria-label={label} aria-hidden={!label}>
    <span key={String(children)}>{children}</span>
  </span>
}

export function Thinking({label,still}:{label:string,still:boolean}){
  return <span role="status" aria-atomic="true" className="ai-thinking">
    <span className="sr-text">{label}</span>
    <span aria-hidden className="ai-phases">
      <AnimatePresence initial={false}>
        <motion.span key={label} className="ai-shimmer" data-text={label}
          initial={still?false:{y:8,opacity:0,filter:'blur(2px)'}}
          animate={{y:0,opacity:1,filter:'blur(0px)'}}
          exit={{y:still?0:-8,opacity:0,filter:still?'none':'blur(2px)'}}
          transition={{duration:still?0:.15,ease:'easeInOut'}}>
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  </span>
}
