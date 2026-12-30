import {DataTexture, FloatType, RGBAFormat, Vector3} from 'three'
import {dressDirection, silhouette} from './silhouette'
import type {Patterns} from './tailoring'

const count = 1024
const turn = Math.PI*2

// A meridian lookup preserves depth: at the same height a strand on
// the back can be under fabric while a strand on the chest is free.
// Store the fitted body's xyz and its *unwarped* latitude in each texel.
export function collarContact(blocks:Patterns) {
  const values = new Float32Array(count*4)
  const texture = new DataTexture(values,count,1,RGBAFormat,FloatType)
  const heights = new Float32Array(count)
  const point = new Vector3()
  let lastShape = -1
  let lastOutfit = -1

  function trace(a:Vector3,b:Vector3) {
    if (a.y < -.63 && b.y < -.63) return
    const start = Math.atan2(a.x,a.z)*count/turn
    let end = Math.atan2(b.x,b.z)*count/turn
    if (end-start > count/2) end -= count
    if (start-end > count/2) end += count
    if (start===end) return
    for (let i=Math.ceil(Math.min(start,end)); i<=Math.max(start,end); i++) {
      const t = (i-start)/(end-start)
      const bin = (i+count)%count
      heights[bin] = Math.max(heights[bin], a.y+t*(b.y-a.y))
    }
  }

  function fit(shape:number, outfit:number) {
    if (shape===lastShape && outfit===lastOutfit) return
    heights.fill(-1)
    const seam = blocks.neckline
    const a = new Vector3(), b = new Vector3()
    for (let i=0; i<seam.length; i+=3) {
      trace(dressDirection(a.fromArray(seam,i),shape),
        dressDirection(b.fromArray(seam,(i+3)%seam.length),shape))
    }
    // Include the raised edges of the worn shirt and lapels. The return
    // under the shell deliberately intersects the body and is excluded.
    const cut = ['','Velvet','Naval','Camel'][outfit]
    for (const {geometry,name} of blocks.garments) {
      if (!name.startsWith(cut+'_')) continue
      const positions = geometry.getAttribute('position')
      const indices = geometry.getIndex()!
      const directions = Array.from({length:positions.count},(_,i)=>
        dressDirection(new Vector3().fromBufferAttribute(positions,i),shape))
      for (let i=0; i<indices.count; i+=3) {
        const p = directions[indices.getX(i)]
        const q = directions[indices.getX(i+1)]
        const r = directions[indices.getX(i+2)]
        trace(p,q)
        trace(q,r)
        trace(r,p)
      }
    }
    for (let i=0; i<count; i++) {
      const angle = turn*i/count
      const y = heights[i]
      const radius = Math.sqrt(1-y*y)
      point.set(Math.sin(angle)*radius,y,Math.cos(angle)*radius)
      silhouette(point,shape).toArray(values,4*i)
      values[4*i+3] = y
    }
    texture.needsUpdate = true
    lastShape = shape
    lastOutfit = outfit
  }
  return {texture,fit}
}

export const clothGLSL = `
  uniform sampler2D neckline;
  uniform float dressed;

  vec3 pressFur(vec3 root,vec3 anchor,vec3 strand,out float pressure) {
    pressure=0.;
    if (dressed<.003 || root.y>.25) return strand;
    // The azimuth is measured on the same unit sphere as the pattern.
    float u=fract(atan(root.x,root.z+.0000001)/6.28318530718);
    vec4 edge=texture2D(neckline,vec2(fract(u+.5/1024.),.5));
    vec3 travel=anchor-edge.xyz;
    // A fluted shoulder can curve outwards rapidly at nearly constant
    // height. Limit the contact distance by the vertical clearance too.
    float distanceToEdge=min(length(travel),abs(travel.y)*1.14);
    float side=root.y>=edge.w?1.:-1.;
    float gap=side*distanceToEdge;
    // The hem climbs around the shoulders. Lay the first few rows of
    // fibres flat there before allowing the pile to build back up.
    float shoulder=smoothstep(.24,.59,abs(root.x));
    float zone=.211+.16*shoulder;
    pressure=dressed*(1.-smoothstep(.022+.069*shoulder,zone,gap));
    if(gap<=0.) return strand*(1.-.982*dressed);
    if(gap>=.54) return strand;

    // Project any downward tip motion onto the tangent of the seam. This
    // happens *after* combing, so motion cannot pull a strand back through.
    vec3 up=normalize(vec3(travel.x*.42,max(.0001,travel.y),travel.z*.42));
    vec3 freeTip=strand*(1.-.979*pressure);
    float penetration=min(0.,dot(freeTip,up)+.57*gap);
    freeTip-=dressed*penetration*up;
    float relax=smoothstep(.72*zone,zone,gap);
    freeTip.y=max(freeTip.y,-gap*(.25-.19*shoulder)-(1.-dressed+relax)*.32);
    // A long strand can reach the higher part of the collar sideways.
    // Constrain the swept tip as well as the height of its root.
    float sweep=dot(abs(freeTip.xz),vec2(1.1,.68))+max(0.,-freeTip.y);
    float taper=1.-smoothstep(.34,.54,gap);
    freeTip*=mix(1.,min(1.,.395*gap/max(.0001,sweep)),dressed*taper);
    float ridge=pressure*(1.-pressure);
    return freeTip+up*(.047*ridge*min(1.,length(strand)*7.));
  }
`
