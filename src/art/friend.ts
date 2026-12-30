import {DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, Vector4} from 'three'
import {initialPals} from '../companions'
import {coat} from './coat'
import {face} from './face'
import {finishes} from './finishes'
import {patterns,tailoredSuit} from './tailoring'
import {softEars,listeningEar} from './ears'
import {signals} from './signals'
import {wardrobe} from './wardrobe'
import {joy} from './joy'
import {actingTransition,blinkAt,followThrough} from './acting'
import {calm} from './climate'
import {weatherGear} from './weatherGear'
import {cycle, type Artwork} from './state'

export async function friend(compact:boolean):Promise<Artwork>{
  const blocks=await patterns()
  const scene=new Scene()
  const camera=new OrthographicCamera(-1,1,1,-1,.1,20)
  camera.position.z=6
  scene.add(new HemisphereLight(0xfffcf8,0xffd5c2,1.78))
  const sun=new DirectionalLight('#fff8f2',2.1)
  sun.position.set(-3,4.1,5)
  const edge=new DirectionalLight('#ecf5ff',3)
  edge.position.set(5,3,-3)
  scene.add(sun,edge)
  const body=new Group()
  scene.add(body)
  body.name='character'
  const groom=coat(body,compact,blocks)
  const expression=face(body)
  const finish=finishes(body)
  const suit=tailoredSuit(body,blocks)
  const ears=softEars(body,blocks)
  const listen=listeningEar(body,blocks)
  const dress=wardrobe(body)
  const gear=weatherGear(body)
  const perform=actingTransition()
  const signalRoot=new Group()
  signalRoot.name='signals'
  scene.add(signalRoot)
  const signal=signals(signalRoot)
  const rhythm=[1,2,3,1,2,3,2]
  const hand=new Vector4()
  let previous=initialPals[0]
  let age=2
  let glanceX=0,glanceY=0
  const follow=followThrough()
  return {
    scene,camera,release:groom.release,
    draw(frame){
      const {time,x,y,aspect,pressure,still}=frame
      const look=frame.pal??initialPals[0]
      const cue=perform(frame)
      const climate=frame.climate??calm
      const greeting=joy(frame.happyAge,0)
      const reading=frame.focus*(1-greeting.grin)
      const gazeX=Math.tanh((frame.gazeX-.5)*4)
      const gazeY=Math.tanh((frame.gazeY-.5)*1.7)
      const turnX=cue.closed?0:(1-reading)*x+reading*gazeX
      const turnY=cue.closed?0:(1-reading)*y+reading*gazeY
      if(look.shape!==previous.shape||look.prop!==previous.prop||look.mood!==previous.mood||look.style!==previous.style||look.outfit!==previous.outfit||look.color!==previous.color){
        age=0
      }
      age+=frame.dt
      const bounce=age>1||still?0:Math.sin(11*age)*Math.exp(-6.3*age)
      previous=look
      const angle=time*cycle+(frame.partner??0)*1.79
      const breath=angle*rhythm[look.mood]
      const lift=Math.sin(breath-.21)
      const blink=blinkAt(frame)
      const hat=look.prop===3||look.prop===6
      const tall=hat||look.style===2||look.style===1||look.style===4
      // Keep the lens fixed through speech pauses and state changes.
      const extent=tall?1.76:1.65
      const halfHeight=Math.max(extent,extent/aspect)
      camera.left=-halfHeight*aspect
      camera.right=-camera.left
      camera.top=halfHeight
      camera.bottom=-halfHeight
      camera.updateProjectionMatrix()
      const expansion=pressure*.086+.11*bounce-greeting.squash*.94-cue.squash*.85
      const resting=1-reading
      body.position.y=lift*.096+pressure*.078+(tall?-.13:0)+greeting.hop*1.38
      body.rotation.set(.057+.16*turnY+.042*Math.cos(breath)*resting,
        turnX*.29+(Math.sin(angle)*.17-.08)*resting,
        .052*Math.sin(breath+.43)+.064*(look.mood===1?1:-1)-pressure*.28+bounce*.21+greeting.roll)
      body.rotation.x+=cue.pitch
      body.rotation.y+=cue.yaw*resting
      body.rotation.z+=cue.tilt
      body.position.y+=cue.lift
      sun.intensity=climate.dark?1.42:climate.wet?1.64:climate.sunny?2.45:2.1
      edge.intensity=climate.dark?4.1:3
      edge.color.set(climate.dark?'#b4cfff':climate.sunny?'#fff5ce':'#ecf5ff')
      body.scale.set(1+expansion-.018*lift,1+.017*lift-.5*expansion,1)
      // The drag is measured in the moving body's frame. The longer settling
      // time of the coat lets the tips trail a sudden turn of the head.
      const yaw=body.rotation.y
      const sway=follow(yaw,body.position.y,body.rotation.z,frame.dt,still)
      hand.set(frame.brushX*halfHeight*aspect-yaw, -frame.brushY*halfHeight-body.position.y,
        frame.speed,still?0:frame.brush)
      const glasses=look.prop===1||look.prop===7
      const dressed=climate.sunny&&glasses?{...look,prop:0}:look
      const brim=dress(dressed,breath,pressure,cue.tilt,cue.lift)
      const hearing=frame.expression==='hearing'
      const {rise,phase}=signal(frame,body.position.y)
      const bowl=listen(look,rise,phase,hearing)
      const drag=sway.x
      groom.draw(look,angle,hand,sway,frame.dt,still,bowl,brim,climate)
      gear(look,climate,angle,reading>.1||cue.closed||cue.attention||cue.wink,frame.dt,still)
      const mood=greeting.grin>.55?2:reading>.5||frame.expression==='reading'?1:look.mood
      const gleam=still?1:1+.38*Math.sin(angle*7)
      const scanning=frame.expression==='working'
      const thinking=frame.expression==='thinking'
      // Blend only autonomous glances. The caret still leads immediately.
      const targetX=thinking?-.6:scanning?.69*Math.tanh(5*Math.sin(angle*8)):.29*Math.tanh(3*Math.sin(angle*2))
      const targetY=thinking?-.86:scanning?.68:.23*lift
      const easing=still?1:1-Math.exp(-Math.min(frame.dt,.05)*13)
      glanceX+=(targetX-glanceX)*easing
      glanceY+=(targetY-glanceY)*easing
      const gaze=turnY+resting*glanceY
      const pupilX=turnX+resting*glanceX
      expression(mood===look.mood?look:{...look,mood},cue,pupilX,gaze,blink,gleam,pressure)
      finish(look)
      suit(climate.cold?{...look,outfit:0}:look,breath,drag,still)
      ears(look,breath,hearing,drag,frame.dt,still,brim)
    }
  }
}
