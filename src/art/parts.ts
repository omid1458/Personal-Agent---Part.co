import {CatmullRomCurve3,Group,Mesh,MeshStandardMaterial,SphereGeometry,TorusGeometry,TubeGeometry,Vector3} from 'three'

export type Point=[number,number,number]

export function ball(node:Group,color:string,center:Point,scale:Point,roughness=.37){
  const mesh=new Mesh(new SphereGeometry(1,32,22),new MeshStandardMaterial({color,roughness}))
  mesh.scale.set(...scale)
  mesh.position.set(...center)
  node.add(mesh)
  return mesh
}

export function arc(node:Group,points:Point[],radius:number,color:string){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
  const mesh=new Mesh(new TubeGeometry(path,32,radius,10,false),new MeshStandardMaterial({color,roughness:.34}))
  node.add(mesh)
  return mesh
}

export const ink='#231b23'

export function hoop(node:Group,center:Point,radius:number,thickness:number,color:string){
  const ring=new Mesh(new TorusGeometry(radius,thickness,12,52),new MeshStandardMaterial({color,roughness:.29}))
  ring.position.set(...center)
  node.add(ring)
  return ring
}
