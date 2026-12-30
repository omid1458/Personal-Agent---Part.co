import {Vector3} from 'three'
import {loopSeconds,type Frame} from './state'
import {performanceCue} from './expression'

// An eyelid closes faster than it opens. The closed interval also survives
// the lower cadence of the smaller companions in the login scene.
function eyelid(seconds:number){
  const u=Math.min(1,Math.max(0,seconds<0?1+seconds/.065:1-(seconds-.083)/.13))
  return u*u*(3-2*u)
}
export function blinkAt(frame:Frame){
  if(frame.still||frame.focus>.5||frame.expression==='reading')return 0
  const t=(frame.time+(frame.partner??0)*1.23)%loopSeconds
  const age=frame.expressionAge??0
  switch(frame.expression){
    case 'hearing':return Math.max(eyelid(t-5.62),eyelid(age-.23))
    case 'thinking':return eyelid(age-.135)
    case 'working':return eyelid(t-2.36)
    case 'speaking':
    case 'narrating':return Math.max(eyelid(t-1.6),eyelid(t-5.85))
    default:return Math.max(eyelid(t-2.44),eyelid(t-6.64),eyelid(t-6.97))
  }
}

// A damped spring follows the head in yaw, lift and roll. The displacement
// is sampled at the hair tips, never at the fixed roots or the garment.
export function followThrough(){
  const head=new Vector3()
  const trailing=new Vector3()
  const velocity=new Vector3()
  const offset=new Vector3()
  let initialized=false
  return (yaw:number,height:number,roll:number,dt:number,still:boolean)=>{
    head.set(yaw,height,roll)
    if(!initialized||still){
      initialized=true
      velocity.setScalar(0)
      trailing.copy(head)
    }
    const steps=Math.max(1,Math.ceil(dt*120))
    const step=dt/steps
    for(let i=0;i<steps;i++){
      offset.subVectors(head,trailing)
      velocity.addScaledVector(offset,step*185).multiplyScalar(Math.exp(-step*14))
      trailing.addScaledVector(velocity,step)
    }
    offset.subVectors(head,trailing).multiplyScalar(5.2)
    return offset.clampScalar(-1,1)
  }
}

// Ease the rig in real time. Privacy and the actual caret direction are
// independent of this blend, so neither waits for an animation to settle.
export function actingTransition(){
  const channels=['pitch','yaw','tilt','lift','squash','size','brows','glint','speech'] as const
  let previous:ReturnType<typeof performanceCue>|undefined
  return (frame:Frame)=>{
    const pose=performanceCue(frame)
    if(previous&&!frame.still){
      for(const key of channels){
        const rate=key==='speech'?29:key==='squash'?21:13
        const lag=Math.exp(-rate*Math.min(.05,frame.dt))
        const delta=previous[key]-pose[key]
        if(Math.abs(delta)>.001)pose[key]+=delta*lag
      }
    }
    previous=pose
    return pose
  }
}
