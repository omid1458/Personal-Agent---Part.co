import {useRef,useLayoutEffect} from 'react'
import {FaceGlyph} from '../FaceGlyph'
import {Action} from '../EntryParts'
import type {Entry} from '../useEntry'
import {Signal, Wave, type Flow} from './Methods'

export function GlassFace({scan='ready'}:{scan?:Entry['scan']}){
  return <span className="glass-face" aria-hidden="true" data-scan={scan}>
    <i className="opalescence"/>
    <i className="lens"/>
    <span className="scan-depth"/>
    <FaceGlyph check={scan==='matched'}/>
    <i className="scan-line"/>
  </span>
}

export function Scan(flow:Flow){
  const {entry:e}=flow
  const cancel=useRef<HTMLButtonElement>(null)
  const notes={ready:'شروع اسکن',scanning:'در حال اسکن…',matched:'چهره تأیید شد'}
  useLayoutEffect(()=>{
    if(e.scan==='scanning')cancel.current?.focus({preventScroll:true})
  },[e.scan])
  return <div className="face-panel" data-scan={e.scan}>
    <Wave {...flow}/>
    <div className="scan-center">
      <GlassFace scan={e.scan}/>
      <Signal count={41}/>
      <h2 id="dialog-title">ورود با چهره</h2>
      <p>این اسکن نمایشی است و دوربین خاموش می‌ماند.</p>
    </div>
    {e.scan==='ready'?<Action label={notes.ready} onClick={e.startScan} className="scan-start"/>:
      <p className="scan-status" role="status">{notes[e.scan]}</p>}
    <button type="button" ref={cancel} className="alternative scan-cancel" onClick={e.dismiss}>لغو</button>
  </div>
}
