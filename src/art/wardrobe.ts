import {Group, Mesh, MeshStandardMaterial, TorusGeometry, CylinderGeometry} from 'three'
import {arc, ball, hoop, ink} from './parts'
import type {Look} from '../companions'
import {rim} from './silhouette'

function glasses(){
  const frames=new Group()
  for(const side of [-1,1]){
    const rim=new Mesh(new TorusGeometry(.256,.036,14,62),new MeshStandardMaterial({color:ink,roughness:.28}))
    rim.position.set(side*.316,.075,1.04)
    rim.rotation.y=.11*side
    frames.add(rim)
    arc(frames,[[side*.568,.10,1.018],[side*.695,.13,.842],[side*.91,.04,.42]],.03,ink)
    ball(frames,'#e5b689',[side*.568,.105,1.051],[.017,.017,.01])
  }
  arc(frames,[[-.07,.098,1.067],[0,.116,1.081],[.07,.098,1.067]],.029,ink)
  return frames
}

function headphones(){
  const group=new Group()
  const navy='#263358'
  arc(group,[[-1.12,.01,0],[-1.02,.65,-.215],[-.61,1.06,-.32],[0,1.17,-.36],
    [.61,1.06,-.32],[1.02,.65,-.215],[1.12,.01,0]],.074,navy)
  for(const side of [-1,1]){
    const pad=new Group()
    pad.position.set(1.058*side,-.035,.16)
    pad.rotation.z=.093*side
    group.add(pad)
    ball(pad,navy,[0,0,0],[.189,.4,.352])
    ball(pad,'#fff3cb',[.126*side,0,0],[.164,.346,.323])
    ball(pad,'#f4a23e',[.26*side,.023,0],[.054,.194,.212])
  }
  return group
}

function cap(){
  const group=new Group()
  const color='#273c36'
  group.rotation.z=-.235
  ball(group,color,[0,0,0],[.717,.432,.684],.62)
  ball(group,color,[0,-.095,.56],[.749,.083,.583]).rotation.x=.022
  ball(group,'#f5de89',[0,.432,0],[.082,.059,.082])
  ball(group,'#fff8dd',[0,.133,.655],[.084,.098,.032]).rotation.x=-.35
  return group
}

function ribbon(){
  const group=new Group()
  group.rotation.z=.51
  for(const side of [-1,1]){
    const loop=ball(group,'#f23a77',[side*.174,.034,0],[.191,.185,.092])
    loop.rotation.y=side*.19
    const fold=ball(group,'#a01455',[side*.145,.01,.078],[.09,.028,.016])
    fold.rotation.z=side*.245
    const tail=ball(group,'#ca215c',[side*.108,-.14,-.021],[.079,.17,.035])
    tail.rotation.z=side*.49
  }
  ball(group,'#ffb3c9',[0,.006,.055],[.105,.113,.113])
  return group
}

function daisy(){
  const group=new Group()
  group.rotation.y=.27
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/4
    const petal=ball(group,i%2?'#fff5fb':'#fff9e6',
      [.169*Math.sin(angle),.169*Math.cos(angle),0],[.081,.148,.055])
    petal.rotation.z=-angle
    petal.rotation.x=.22
  }
  ball(group,'#ffab20',[0,0,.048],[.127,.127,.10],.58)
  for(const side of [-1,1]){
    ball(group,'#6cab6c',[side*.27,-.11,-.097],[.18,.075,.05]).rotation.z=-side*.43
  }
  return group
}

function fedora(){
  const group=new Group()
  group.rotation.z=-.11
  const felt='#282337'
  ball(group,felt,[0,-.074,.09],[1.016,.079,.92],.86)
  function band(y:number,top:number,bottom:number,height:number,color:string){
    const piece=new Mesh(new CylinderGeometry(top,bottom,height,56),new MeshStandardMaterial({color,roughness:.68}))
    piece.position.y=y
    piece.scale.z=.93
    group.add(piece)
  }
  band(.153,.523,.711,.49,felt)
  ball(group,felt,[0,.385,0],[.524,.083,.488],.74)
  band(.034,.65,.704,.123,'#814047')
  ball(group,'#ffcf82',[-.414,.042,.493],[.052,.049,.036])
  return group
}

function monocle(){
  const group=new Group()
  const gold='#dda54f'
  const ring=hoop(group,[.316,.064,1.08],.235,.028,gold)
  ring.material.metalness=.42
  ring.rotation.y=.13
  ball(group,gold,[.528,-.073,1.06],[.045,.04,.031])
  for(let i=0;i<12;i++){
    const t=i/11
    const link=hoop(group,[.532+.285*t,-.09-.435*Math.sin(t*2.52),1.05-.33*t],.032,.0105,gold)
    link.rotation.y = i%2 ? .83 : .22
    link.scale.y=1.28
  }
  return group
}

export function wardrobe(body:Group) {
  const items=[glasses(),headphones(),cap(),ribbon(),daisy(),fedora(),monocle()]
  for(const item of items){
    item.name='accessory'
    body.add(item)
  }
  let prior=''
  return (look:Look,breath:number,pressure:number,tilt:number,lift:number)=>{
    const {prop,shape,style}=look
    const key=shape+'-'+style
    if(key!==prior){
      prior=key
      const plush=style===0
      const crown=rim(shape,Math.PI/2,plush)
      const top = Math.min(.99,crown.y) + (plush ? .055 : 0)
      items[2].position.set(.113,top-.094,.155)
      items[5].position.set(.042,top-(plush ? .125 : .066),.1)
      items[1].scale.set(Math.min(1.09,rim(shape,0,plush).x*.74+.217),top*.45+.54,1)
      for(const [item,angle] of [[items[3],2.31],[items[4],.77]] as const){
        const anchor=rim(shape,angle,plush)
        item.position.copy(anchor).multiplyScalar(plush ? .88 : .81)
        item.position.z = plush ? .66 : shape===4 ? .712 : .56
      }
    }
    items.forEach((item,i)=>item.visible=prop===i+1)
    items[0].position.y=.018*Math.sin(breath*2)+pressure*.06+lift*.4
    items[0].rotation.z=-tilt*.25
    items[2].rotation.z=-.16-tilt*.18
    items[3].rotation.z=.51+tilt*.35+.064*Math.sin(breath*2)
    items[4].rotation.z=tilt*.71+.083*Math.sin(breath*2)
    items[5].rotation.z=-.11-tilt*.29
    return prop===6?items[5]:prop===3?items[2]:undefined
  }
}
