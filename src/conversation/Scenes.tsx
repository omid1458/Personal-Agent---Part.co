import {Component,type ReactNode,useEffect,useRef} from 'react'
import {Hammer,RefreshCw,WifiOff} from 'lucide-react'
import {ClimateContext,calm} from '../art/climate'
import {Poster} from '../art/Poster'

type SceneName='offline'|'error'|'construction'

// These three short reactions share Ava's portrait and the app's color grading.
// The hard hat has its own silhouette, so it needs a bare, round head.
export function Scene({name}:{name:SceneName}){
  const construction=name==='construction'
  const look={color:construction?1:2,shape:0,style:0,prop:0,mood:construction?2:6}
  return <span className="scene" data-scene={name} aria-hidden>
    <ClimateContext.Provider value={calm}>
      <span className="scene-face">
        <Poster look={look}/>
        {name==='offline'&&<span className="signal-cut"><Poster look={look}/></span>}
        {construction&&<span className="safety-helmet"/>}
      </span>
    </ClimateContext.Provider>
    {construction?<><span className="site-barrier"/><Hammer className="site-hammer"/></>:
      <span className="scene-sign">{name==='offline'?<WifiOff/>:<RefreshCw/>}</span>}
  </span>
}

type BoundaryProps={children:ReactNode,home?:()=>void}

// Keep the workspace, message draft and planner mounted during a view failure.
export class ScreenBoundary extends Component<BoundaryProps>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <RetryScreen retry={()=>this.setState({failed:false})}
      home={this.props.home&&(()=>{
        this.props.home?.()
        this.setState({failed:false})
      })}/>
  }
}

function RetryScreen({retry,home}:{retry:()=>void,home?:()=>void}){
  const title=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{title.current?.focus({preventScroll:true})},[])
  return <div className="retry-screen">
    {/* Recovery must work even when the shared portrait renderer failed. */}
    <span className="scene" data-scene="error" aria-hidden>
      <span className="scene-face">😯</span>
      <span className="scene-sign">!</span>
    </span>
    <h2 tabIndex={-1} ref={title} role="alert">این صفحه باز نشد</h2>
    <button className="settings-action" type="button" onClick={retry}>تلاش دوباره</button>
    {home&&<button type="button" onClick={home}>بازگشت به خانه</button>}
  </div>
}
