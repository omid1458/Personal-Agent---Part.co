import {BufferAttribute, Vector3, type BufferGeometry} from 'three'

// Every attachment starts in coordinates on the same unit dress form.
// A shape change is rare. Project the vertices once, leaving the shaders
// free to animate only the fibres, embroidery and flexible tips each frame.
export const smoothScale = 1.067

export function silhouette(point:Vector3, shape:number) {
  const {x,y,z} = point
  if (shape === 4) {
    return point.set(Math.sign(x)*Math.abs(x)**.49*1.02, Math.sign(y)*Math.abs(y)**.49*.92, z*.84)
  }
  if (shape === 5) {
    const bevel = Math.max(1, (Math.abs(x)+Math.abs(y))**.78)
    return point.set((1.14+.12*y)*x/bevel, 1.08*y/bevel, .84*z)
  }
  const a = Math.atan2(y, x + .000001)
  let wave = .024*Math.sin(3*a+.35) + .018*Math.cos(5*a+.6)
  let width = 1
  let height = .99
  switch (shape) {
    case 0:
      width = 1.04-.17*y
      height = .93
      wave += .075*Math.sin(3*a-.34)
      break
    case 1:
      width = 1.11
      height = .84
      wave += .116*Math.cos(5*a-1.2)
      break
    case 2:
      width = .99
      height = .94
      wave -= .102*Math.cos(4*a+.27)
      break
    case 3:
      wave += .145*Math.cos(6*a+.53)
      break
  }
  const ripple = 1+wave*(x*x+y*y)**1.5
  return point.set(x*width*ripple, y*height*ripple, z*.83)
}

export function fitRoots(geometry:BufferGeometry, stride=1) {
  const source = geometry.getAttribute('position')
  const roots = new BufferAttribute(new Float32Array(source.count * 3), 3)
  geometry.setAttribute('anchor', roots)
  const point = new Vector3()
  let original:Float32Array | undefined
  let last = -1
  return (shape:number) => {
    if (shape === last) return
    // The box stretches the equator and centre meridian. Distribute the
    // hairs in dress-form space there so the cheeks stay evenly covered.
    // Only keep one original direction per ribbon, allocated on first use.
    const redistribute = stride>1 && (shape===4 || last===4)
    if (redistribute) original ??= new Float32Array(3*source.count/stride)
    for (let i=0; i<source.count; i+=stride) {
      point.fromBufferAttribute(source,i)
      if (redistribute && original) {
        const offset = 3*i/stride
        if (shape===4) {
          point.toArray(original,offset)
          dressDirection(point,shape)
        } else point.fromArray(original,offset)
        for (let j=i; j<i+stride; j++) source.setXYZ(j,point.x,point.y,point.z)
      }
      silhouette(point, shape)
      for (let j=i; j<i+stride; j++) roots.setXYZ(j, point.x, point.y, point.z)
    }
    if (redistribute) source.needsUpdate = true
    last = shape
    roots.needsUpdate = true
  }
}

// On the square body, uniform dress-form steps would stretch the narrow
// placket into a huge gap. Reparameterize the sphere before projecting it.
export function dressDirection(point:Vector3, shape:number) {
  point.normalize()
  if (shape === 4) {
    point.x = Math.sign(point.x)*Math.abs(point.x)**(1/.49)
    point.y = Math.sign(point.y)*Math.abs(point.y)**(1/.49)
    point.normalize()
  }
  return point
}

export function tailor(point:Vector3, shape:number, plush=false) {
  const radius = point.length()
  silhouette(dressDirection(point, shape), shape)
  const width = plush ? 1.032 : smoothScale
  return point.set(point.x*width, point.y*width, point.z*(plush ? 1.027 : 1)).multiplyScalar(radius)
}

export function rim(shape:number, angle:number, plush=false) {
  const point = silhouette(new Vector3(Math.cos(angle), Math.sin(angle), 0), shape)
  return point.multiplyScalar(plush ? 1 : smoothScale)
}
