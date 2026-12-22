import type {Frame} from './state'
import {joy} from './joy'

export type Expression =
  | 'idle' | 'private' | 'checking' | 'mistake' | 'welcome' | 'curious'
  | 'listening' | 'present' | 'linking' | 'linked' | 'unlinked'
  | 'chosen' | 'thinking' | 'delight' | 'reading'
  | 'ready' | 'hearing' | 'working' | 'speaking' | 'narrating'

export function protectedLook(action?:Expression) {
  return action==='private'||action==='checking'||action==='mistake'
}

// Rig values are measured in body radii and radians. Each cue is local to
// the current interaction, independent of the eight-second breathing cycle.
export function performanceCue(frame:Frame) {
  const action=frame.expression
  const age=frame.still?4:frame.expressionAge??0
  const index=frame.partner??0
  const live=frame.still?0:1
  const pulse=(speed:number)=>live*Math.sin(age*speed)
  const settle=1-Math.exp(-age*11)
  const pop=Math.exp(-age*3.3)
  const beat=pop*pulse(12)
  const turn=index===1?1:-1
  const closed=protectedLook(action)
  const pose={
    closed, tilt:0, pitch:0, yaw:0, lift:0, squash:0, glint:0,
    smile:0, size:1, brows:0, pondering:false, wink:false, speech:0, attention:false
  }
  switch(action){
    case 'ready':
      pose.size=1.12
      pose.smile=.72
      pose.brows=.67
      pose.glint=.13
      pose.tilt=.045+.03*pulse(2)
      break
    case 'reading':
      pose.size=1.16
      pose.glint=.24
      pose.brows=.46
      pose.smile=.36
      break
    case 'private':
      pose.pitch=.14*settle
      pose.tilt=turn*.105*settle
      pose.lift=-.048*settle
      pose.smile=.58
      break
    case 'checking':
      pose.pitch=.145+.07*pulse(11)
      pose.lift=.03*pulse(10)
      pose.pondering=true
      break
    case 'mistake':
      pose.yaw=.22*pulse(32)*pop
      pose.tilt=turn*.16
      pose.lift=-.08
      pose.pondering=true
      break
    case 'curious':
      pose.size=1.18
      pose.tilt=.155+.18*beat
      pose.brows=.55
      break
    case 'listening':
      pose.size=1.13
      pose.smile=.74
      pose.tilt=-.08+.08*beat
      pose.glint=.25
      break
    case 'present':
      pose.pitch=.15
      pose.tilt=.11*pulse(3)
      pose.brows=.7
      pose.smile=.72
      break
    case 'linking':
      pose.yaw=.27*pulse(6)
      pose.pitch=.1
      pose.pondering=true
      break
    case 'unlinked':
      pose.yaw=.24*beat
      pose.brows=.85
      break
    case 'thinking':
      pose.yaw=.11*pulse(5)-.12
      pose.tilt=.14+.09*pulse(3)
      pose.pitch=-.12
      pose.pondering=true
      pose.brows=.9
      pose.attention=true
      pose.size=.96
      break
    case 'hearing':
      pose.tilt=-.18*settle+.033*pulse(6)
      pose.yaw=-.14*settle
      pose.size=1.27+.045*pulse(9)
      pose.glint=.33+.22*pulse(4)
      pose.brows=.75
      pose.smile=.46
      pose.attention=true
      break
    case 'working':
      pose.pitch=.16+.045*pulse(9)
      pose.yaw=.17*pulse(6)
      pose.tilt=.055*pulse(8)
      pose.pondering=true
      pose.attention=true
      pose.brows=.33
      pose.size=.9
      break
    case 'narrating':
    case 'speaking':
      pose.speech=.52+.26*pulse(19)+.17*pulse(29)+.055*pulse(7)
      pose.lift=pose.speech*.061
      pose.glint=.27+.17*pulse(4.5)
      pose.tilt=.09*pulse(3.2)
      pose.pitch=.075*pulse(7)
      pose.smile=.91
      pose.brows=.6
      pose.attention=true
      break
    case 'chosen':
      pose.wink=age>.14&&age<.42
      pose.tilt=.29*beat
      pose.lift=.1*beat
      pose.smile=.6
      pose.glint=age<.8?.56*pop:0
      break
    case 'welcome':
    case 'linked':
    case 'delight': {
      const jump=joy(age,index*2)
      const strength=action==='linked'?.65:1
      pose.lift=jump.hop*1.24*strength
      pose.tilt=jump.roll*strength*turn
      pose.squash=jump.squash*strength
      pose.smile=1
      pose.glint=(action==='delight'?.68:.38)+.44*Math.exp(-age*1.2)
      pose.size=1.22+.15*beat
      pose.wink=action==='linked'&&age>.18&&age<.43
      break
    }
    case 'idle':
      pose.size=1.09
      pose.smile=.50
  }
  return pose
}
