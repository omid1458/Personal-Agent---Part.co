import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial
} from 'three'
import {ball} from './parts'
import {rim} from './silhouette'

// Hat-local measurements are shared with the ear and fleece shaders. The
// back brim is shorter so the ear sockets can stay on the head as it turns.
export const brimWidth = .958
export const brimFront = .866
export const brimBack = .696
export const hatDepth = .14

type Ring = [radius:number, height:number, crease?:number]

// Revolve the sections with welded seams. The last coordinate controls the
// paired pinches beside the front ridge and the hollow at the top.
function feltSurface(rings:Ring[], color:string, brim=false) {
  const segments = 80
  const vertices:number[] = []
  const faces:number[] = []
  for(const [row,[radius,y,crease=0]] of rings.entries()){
    for(let i=0;i<segments;i++){
      const angle = 2*Math.PI*i/segments
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      if(brim){
        const roll = .069*x*x + (z>0 ? -.065 : .071)*z*z
        const ease = radius**3
        vertices.push(x*radius*brimWidth, y+roll*ease, z*radius*(z>0?brimFront:brimBack))
      }else{
        const pinch = Math.exp(-22*(Math.abs(x)-.54)**2)*Math.max(z,0)
        const width = radius*(1-.21*crease*pinch)
        vertices.push(x*width,y+crease*(.035*z-.079*pinch),z*width*.91)
      }
      if(row===0)continue
      const a = (row-1)*segments+i
      const b = (row-1)*segments+(i+1)%segments
      faces.push(a,b,a+segments,b,b+segments,a+segments)
    }
  }
  const surface = new BufferGeometry()
  surface.setAttribute('position',new Float32BufferAttribute(vertices,3))
  surface.setIndex(faces)
  surface.computeVertexNormals()
  return new Mesh(surface,new MeshStandardMaterial({color,side:DoubleSide,roughness:brim ? .91 : .82}))
}

export function fedora(){
  const hat = new Group()
  const felt = '#373044'
  const brim = feltSurface([
    [.01,-.084],[.58,-.084],[.74,-.084],[.85,-.083],[.94,-.081],[.985,-.073],
    [1,-.053],[.994,-.031],[.976,-.023],[.92,-.023],[.81,-.024],[.71,-.023],[.54,-.022]
  ],felt,true)
  const crown = feltSurface([
    [.644,-.071],[.66,-.019],[.649,.06],[.63,.143],[.605,.229,.43],
    [.58,.319,.85],[.559,.382,1],[.527,.416,1],[.487,.429,.94],[.445,.428,.87],
    [.407,.405,.7],[.359,.366,.55],[.288,.332,.32],[.155,.317,.1],[.001,.313]
  ],felt)
  const ribbon = feltSurface([
    [.648,-.024],[.669,-.008],[.667,.024],[.649,.108],[.642,.122],[.631,.125]
  ],'#8b4651')
  hat.add(brim,crown,ribbon)
  const knot = ball(hat,'#70333f',[-.47,.053,.421],[.125,.069,.044],.74)
  knot.rotation.y = -.72
  ball(hat,'#e8b66c',[-.494,.054,.454],[.037,.037,.027],.33)
  return hat
}

// Seat the band across the forehead. One vertex would put the entire hat
// on the highest spike of the diamond, or sink it into the lobed head.
export function seatFedora(hat:Group,shape:number,plush:boolean){
  let height=0
  for(let i=-4;i<=4;i++){
    const sample = rim(shape,Math.PI/2+i*.11,plush)
    height += sample.y+.11*sample.x
  }
  hat.position.set(.012,height/9-.025+(plush ? .03 : 0),hatDepth)
}
