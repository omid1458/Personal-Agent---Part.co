import {
  CatmullRomCurve3, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  Object3D, OrthographicCamera, Scene, TubeGeometry, Vector3
} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {colors,initialPals,type Pal} from '../companions'
import crewBytes from '../../assets/crew.glb'
import {cycle, type Artwork} from './state'
import {gaze} from './gaze'
import {joy} from './joy'

// Eye positions are local to the Blender rig. The iris is nested under the
// white of the eye, so blinking and steering can be animated independently.
const composition=[
  {name:'Petal', u:.165,v:.615, radius:.138,roll:-.24,depth:.02},
  {name:'Comet', u:.342,v:.305, radius:.122,roll:.16,depth:-.14},
  {name:'Bonbon',u:.495,v:.681, radius:.178,roll:-.08,depth:.18},
  {name:'Prism', u:.685,v:.318, radius:.14,roll:-.17,depth:-.15},
  {name:'Pebble',u:.848,v:.652, radius:.144,roll:.27,depth:0}
]
// Roster order is coral, blue, green, violet. The gold star watches all four.
const actorsByRole=[2,0,4,3]
export const rolePositions=actorsByRole.map(index=>composition[index])
export const crewAspect=1.58

function keepInside(center:number,radius:number){
  const edge=radius+.008
  return Math.max(edge,Math.min(1-edge,center))
}

function rig(actor:Object3D){
  // The star's tips reach beyond a unit sphere. Measure each Blender shell once
  // so that a rotated, stretching character can jump without cropping its tips.
  const mesh=actor.getObjectByName(actor.name+'_shell') as Mesh
  const positions=mesh.geometry.getAttribute('position')
  const point=new Vector3()
  let radiusSquared=0
  for(let i=0;i<positions.count;i++){
    radiusSquared=Math.max(radiusSquared,point.fromBufferAttribute(positions,i).lengthSq())
  }
  const radius=Math.sqrt(radiusSquared)
  const {color}=mesh.material as MeshStandardMaterial
  const eyes:Object3D[]=[]
  const pupils:Object3D[]=[]
  actor.traverse(node=>{
    if(node.name.endsWith('_eye'))eyes.push(node)
    if(node.name.endsWith('_iris'))pupils.push(node)
    if(!(node instanceof Mesh))return
    const material=node.material as MeshStandardMaterial
    if(node.name.endsWith('_white')){
      material.emissive=material.color.clone()
      material.emissiveIntensity=.17
    }
    if(material.name==='pupil')material.roughness=.36
  })
  const grin=new Group()
  const ink=new MeshStandardMaterial({color:'#151129',roughness:.46})
  function arc(x:number,y:number,z:number,width:number,curve:number){
    const path=new CatmullRomCurve3([
      new Vector3(x-width,y,z),new Vector3(x,y+curve,z+.012),new Vector3(x+width,y,z)
    ])
    grin.add(new Mesh(new TubeGeometry(path,16,.033,8,false),ink))
  }
  const left=eyes[0].position,right=eyes[1].position
  for(const {position} of eyes)arc(position.x,position.y-.04,position.z+.115,.108,.105)
  arc((left.x+right.x)/2,left.y-.218,left.z+.109,.114,-.075)
  actor.add(grin)
  return {actor,eyes,pupils,grin,radius,color,original:color.clone()}
}

export async function characters():Promise<Artwork>{
  const gltf=await new GLTFLoader().parseAsync(crewBytes.slice().buffer,'')
  const actors=composition.map(({name})=>rig(gltf.scene.getObjectByName(name)!))
  let previous:readonly Pal[]|undefined
  const emphasis=actors.map(()=>0)
  const scene=new Scene()
  const camera=new OrthographicCamera(-.5,.5,1,-1,.01,8)
  camera.position.z=4
  scene.add(gltf.scene,new HemisphereLight(0xfffaff,0xffe3f1,1.6))
  const key=new DirectionalLight(0xfff6ed,2.22)
  const fill=new DirectionalLight(0xffc8d8,2.12)
  const rim=new DirectionalLight(0xcbd6ff,1.68)
  key.position.set(-3,5.1,4.3)
  fill.position.set(-3,-1.4,-3)
  rim.position.set(4,1.7,-2)
  scene.add(key,fill,rim)
  return {
    scene,camera,
    draw({time,aspect,pressure,still,gazeX,gazeY,happyAge,selected,pals,dt}){
      if(pals&&pals!==previous){
        actorsByRole.forEach((index,i)=>{
          const {color,original}=actors[index]
          const dye=pals[i].color
          if(dye===initialPals[i].color)color.copy(original)
          else color.set(colors[dye].ink)
        })
        previous=pals
      }
      camera.top=.5/aspect
      camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      const phase=time*cycle
      const fit=Math.min(1,crewAspect/aspect)
      const lead=selected==null?undefined:actorsByRole[selected]
      actors.forEach(({actor,eyes,pupils,grin,radius},index)=>{
        const pose=composition[index]
        const bounce=joy(happyAge,index)
        const beat=phase*2+index*1.79
        emphasis[index]+=(Number(lead===index)-emphasis[index])*(still?1:1-Math.exp(-dt*11))
        const active=emphasis[index]
        const highlight=lead===undefined?1:.92+active*.14
        const size=pose.radius*fit*(1+.018*Math.cos(beat)+pressure*.035)*highlight
        actor.scale.set(size*(1-bounce.squash*.55),size*(1+bounce.squash),size)
        const extent=radius*Math.max(actor.scale.x,actor.scale.y)
        const u=keepInside(.5+(pose.u-.5)*fit+.009*Math.sin(phase+index),extent)
        const v=keepInside(pose.v+.023*Math.sin(beat)-.074*active-bounce.hop,extent*aspect)
        const roll=pose.roll+.075*Math.cos(beat)+bounce.roll
        const peer=lead!==undefined && lead!==index ? composition[lead] : null
        const look=gaze(u,v,peer?.u??gazeX,peer?.v??gazeY,aspect,roll)
        actor.position.set(u-.5,(.5-v)/aspect,pose.depth)
        actor.rotation.set(look.pitch+.028*Math.cos(beat),look.yaw,roll,'ZXY')
        for(const iris of pupils){
          iris.position.x=look.pupilX
          iris.position.y=look.pupilY
        }
        const blink=still?0:Math.exp(-420*Math.sin(phase+index*1.1+.5)**2)
        for(const eye of eyes){
          eye.visible=bounce.grin<.55 && active<.8
          eye.scale.y=Math.max(.03,1-.94*blink-bounce.grin)
        }
        grin.visible=bounce.grin>=.55||active>=.8
        grin.scale.y=Math.max(active,bounce.grin)
      })
    }
  }
}
