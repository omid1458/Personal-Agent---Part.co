import {Group, Mesh, MeshStandardMaterial, OctahedronGeometry} from 'three'
import {arc, ball, hoop} from './parts'
import type {Frame} from './state'

// Cues sit in the camera plane so they stay readable during head turns.
export function signals(root:Group){
  const waves=new Group()
  const thoughts=new Group()
  const dial=new Group()
  const voice=new Group()
  for(const k of [0,1]){
    const x=.066+k*.125
    const h=.12+k*.09
    arc(waves,[[x,-h,.04],[x+.058+k*.021,.016,.04],[x,h,.04]],.026,'#5a4788')
  }
  for(const i of [0,1,2]){
    const dot=ball(thoughts,'#675292',[(i-1)*.172,0,0],[.066,.066,.066])
    dot.material.emissive.set('#1a1033')
  }
  hoop(dial,[0,0,0],.123,.042,'#f9a733')
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const point=ball(dial,'#ffa32b',[.165*Math.cos(a),.165*Math.sin(a),0],[.047,.042,.043])
    point.rotation.z=a
  }
  for(const side of [-1,1]){
    const gem=new Mesh(new OctahedronGeometry(.088),new MeshStandardMaterial({color:'#ffbb38'}))
    gem.position.set(.276*side,.095*side,0)
    gem.scale.y=1.5
    dial.add(gem)
    for(let i=0;i<2;i++){
      const x=side*(1.17+.116*i)
      const h=.115+i*.086
      arc(voice,[[x,-h,0],[x+side*.059,0,0],[x,h,0]],.026,'#6453a0')
    }
  }
  root.add(waves,thoughts,dial,voice)
  return (frame:Frame,headY:number)=>{
    const {expression,still,pal}=frame
    const age=still?3:frame.expressionAge??0
    const phase=still?0:age
    const rise=still?1:1-Math.exp(-age*12)*Math.cos(age*15)
    const style=pal?.style??0
    const high=pal?.prop===2
    const leftTrim=pal?.prop===4||pal?.prop===5
    const crown=style===2||style===1||style===4||pal?.prop===3||pal?.prop===6
    waves.visible=expression==='hearing'
    thoughts.visible=expression==='thinking'
    dial.visible=expression==='working'
    voice.visible=expression==='speaking'
    if(waves.visible){
      const highEar=style===2||style===4||style===1
      const sideEar = !highEar && !high
      const side = sideEar ? 1.36 : 1.285
      waves.position.set(side,headY+(highEar ? .85 : high ? .54 : .19),.9)
      waves.rotation.z=highEar?.27:0
      // The side ear sits farther out. Reserve room for the spring overshoot.
      const pulse = rise*(.91+.08*Math.sin(phase*10))
      waves.scale.set(sideEar ? .76*pulse : pulse,pulse,1)
    }
    if(thoughts.visible){
      thoughts.position.set(leftTrim?1.05:crown?-1.19:-1.04,headY+(crown?1.29:1.06),1.17)
      thoughts.scale.setScalar(rise)
      thoughts.children.forEach((dot,i)=>{
        const bob=.5+.5*Math.sin(phase*8-i*1.52)
        dot.position.y=.097*bob
        dot.scale.setScalar(.041+.043*bob)
      })
    }
    if(dial.visible){
      dial.position.set(leftTrim?1.1:-1.18,headY+(leftTrim?1.02:.77),1.21)
      dial.scale.setScalar(rise)
      dial.rotation.z=-phase*2
    }
    if(voice.visible){
      voice.position.set(0,headY-.26,1.18)
      voice.scale.set(rise,rise*(1.03+.23*Math.sin(phase*15)),1)
    }
    return {rise,phase}
  }
}
