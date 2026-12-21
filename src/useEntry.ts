import {useEffect,useRef,useState} from 'react'
import {inputIssue, type Method, type PreviewStep, type View} from './model'

type Feedback='type'|'check'|'ok'|'no'
type Scan='ready'|'scanning'|'matched'
type Overlay='face'|'agents'|'edit'|null

export function useEntry(initial:PreviewStep, preferred:Method){
  const [view,setView]=useState<View>(initial)
  const [overlay,setOverlay]=useState<Overlay>(null)
  const [scan,setScan]=useState<Scan>('ready')
  const previewCode=initial==='code'
  const [source,setSource]=useState<Method|null>(previewCode?preferred:null)
  const [origin,setOrigin]=useState<View>(previewCode?preferred:'start')
  const [values,setValues]=useState({
    mobile:previewCode && preferred==='mobile'?'9123456789':'',
    work:previewCode && preferred==='work'?'demo@example.com':''
  })
  const [error,setError]=useState('')
  const [status,setStatus]=useState<Feedback>('type')
  const [busy,setBusy]=useState(false)
  const [revision,setRevision]=useState(0)
  const timer=useRef(0)
  const locked=useRef(false)
  const input=useRef<HTMLInputElement>(null)
  const returnFocus=useRef<HTMLElement|null>(null)
  const cancel=()=>{
    clearTimeout(timer.current)
    locked.current=false
    setBusy(false)
  }
  useEffect(()=>()=>clearTimeout(timer.current),[])
  function go(next:View){
    cancel()
    setError('')
    setStatus('type')
    setScan('ready')
    setOverlay(null)
    setRevision(r=>r+1)
    setView(next)
  }
  function reset(){
    setValues({mobile:'',work:''})
    setSource(null)
    setOrigin('start')
    go('start')
  }
  function open(which:NonNullable<Overlay>, trigger?:HTMLElement){
    if(locked.current||status==='check'||status==='ok')return
    returnFocus.current=trigger??(document.activeElement as HTMLElement)
    input.current?.blur()
    setScan('ready')
    setOverlay(which)
  }
  function dismiss(){
    cancel()
    setScan('ready')
    setOverlay(null)
    const focus=returnFocus.current
    requestAnimationFrame(()=>{if(focus?.isConnected)focus.focus({preventScroll:true})})
  }
  function startScan(){
    if(locked.current||overlay!=='face')return
    locked.current=true
    setScan('scanning')
    timer.current=window.setTimeout(()=>{
      setScan('matched')
      timer.current=window.setTimeout(()=>go('choose'),720)
    },2100)
  }
  function edit(method:Method,value:string){
    if(locked.current)return
    setError('')
    setValues(old=>({...old,[method]:value}))
  }
  function request(method:Method){
    if(locked.current||overlay||status==='check'||status==='ok')return
    const issue=inputIssue(method,values[method])
    if(issue){
      input.current?.focus()
      setError(issue)
      return
    }
    locked.current=true
    setBusy(true)
    setOrigin(view)
    setSource(method)
    input.current?.blur()
    timer.current=window.setTimeout(()=>go('code'),610)
  }
  function feedback(message:Feedback){
    if(locked.current||overlay)return
    setStatus(message)
    if(message==='ok'){
      locked.current=true
      timer.current=window.setTimeout(()=>go('choose'),680)
    }
  }
  function back(){
    if(view==='code')go(origin)
    else if(view==='done')go('choose')
    else if(view==='choose')reset()
    else go('start')
  }
  return {view,overlay,scan,source,values,error,status,busy,input,revision,
    open,dismiss,startScan,edit,request,go,feedback,back,reset,
    checking:busy||status==='check'||status==='ok'}
}
export type Entry=ReturnType<typeof useEntry>
