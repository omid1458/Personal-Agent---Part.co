import {BackSide, BufferAttribute, BufferGeometry, Color, Group, Matrix4, Mesh, ShaderMaterial, Vector3, Vector4} from 'three'
import {brimWidth,brimBack} from './fedora'
import {colors, type Look} from '../companions'
import {rim, silhouette, smoothScale} from './silhouette'
import {illustration, inkProjection} from './artDirection'
import type {Patterns} from './tailoring'

const vertexShader = inkProjection + `
  uniform float flex;
  uniform mat4 hatSpace;
  uniform vec3 tuck;
  uniform float fedora;
  uniform float splay;
  uniform float listening;
  varying float band;
  varying vec3 normalView;
  uniform float border;
  varying vec2 grain;
  void main() {
    band = uv.x;
    grain = position.xy;
    float weight = uv.y;
    float angle = weight * flex;
    mat2 bend = mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    float turn = -.26*listening*weight;
    mat2 swivel = mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
    vec3 n = normal;
    n.xy = bend*n.xy;
    n.xz = swivel*n.xz;
    normalView = normalMatrix*n;
    vec3 p = position + normal*border;
    // Keep the entire socket buried, then roll and flex the free end.
    float upper = smoothstep(.02,.49,p.y);
    p.x *= .55 + .45*upper;
    p.x += splay*upper;
    p.xy = bend * (p.xy-vec2(0.,.24)) + vec2(0.,.24);
    p.z += weight*(.08*flex-.06*splay);
    p.xz = swivel*p.xz;
    p.y += .05*listening*weight;
    if(fedora>0.){
      // Bend behind the back edge in the moving hat's local coordinates.
      // Both lining and outline use the same clearance, even at full flex.
      vec3 q=(hatSpace*vec4(p,1.)).xyz;
      // The rolled edge rises to .05. Leave another half triangle of
      // clearance before easing the ear forward alongside the crown.
      float brim=1.-smoothstep(.118,.295,q.y);
      float x=q.x/mix(.69,${brimWidth}+.035,brim);
      float back=mix(.641,${brimBack}+.046,brim)*sqrt(max(.0,1.-x*x));
      float contact=smoothstep(-.31,-.132,q.y)*(1.-smoothstep(.97,1.04,abs(x)));
      p-=tuck*contact*max(0.,q.z+back);
    }
    gl_Position = projectLayer(p,border);
  }
`
const fragmentShader = illustration + `
  varying float band;
  varying vec3 normalView;
  varying vec2 grain;
  uniform vec3 base;
  uniform vec3 tip;
  uniform float finish;
  uniform float border;
  void main() {
    vec3 n = normalize(normalView);
    float blush = smoothstep(.44,.62,band);
    // Pick up the same dye gradient as the head at the ear socket.
    float tint = .46+.45*smoothstep(.04,.77,grain.y-.22*grain.x);
    vec3 outside = mix(base,tip,tint);
    vec3 lining = mix(vec3(.71,.133,.235),vec3(1.,.51,.52),smoothstep(.59,.96,band));
    vec3 pigment = mix(outside,lining,blush);
    vec3 color = illustrate(finish,pigment,n,grain);
    if (finish==0.) {
      float tuft = fract(sin(dot(floor(grain*204.),vec2(33.1,7.3)))*2241.);
      color = pigment*(.78+.38*n.z+.19*tuft);
    }
    if(finish==1. || finish==2.) {
      float edge = finish==1. ? .048 : .023;
      float line = 1.-smoothstep(edge-.025,edge+.028,abs(band-.53));
      color = mix(color,strokeInk,line*(finish==1. ? 1. : .49));
    } else {
      color *= 1.-.24*exp(-155.*(band-.616)*(band-.616));
    }
    color *= mix(.64,1.,smoothstep(.2,.62,grain.y));
    gl_FragColor = vec4(border>0.?strokeInk:color,1.);
    #include <colorspace_fragment>
  }
`

// A short brushed nap on the hearing ear follows the very same Blender
// weights as the rim. Keep the recessed lining and the socket clear.
function earNap(source:BufferGeometry) {
  const position = source.getAttribute('position')
  const normal = source.getAttribute('normal')
  const uv = source.getAttribute('uv')
  const index = source.getIndex()!
  const vertices:number[] = [], normals:number[] = [], weights:number[] = []
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  let seed = 9842
  const random = () => (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  for(let i=0; i<index.count; i+=3) {
    const start=index.getX(i), end=index.getX(i+1), third=index.getX(i+2)
    if(uv.getX(start)>.37 || position.getY(start)<.20)continue
    for(let k=0;k<8;k++) {
      const t=random(), u=random()*(1-t)
      a.fromBufferAttribute(position,start).multiplyScalar(1-t-u)
      a.addScaledVector(b.fromBufferAttribute(position,end),t)
      a.addScaledVector(b.fromBufferAttribute(position,third),u)
      const n = c.fromBufferAttribute(normal,start).multiplyScalar(1-t-u)
      n.addScaledVector(b.fromBufferAttribute(normal,end),t)
      n.addScaledVector(b.fromBufferAttribute(normal,third),u).normalize()
      const band = uv.getX(start)*(1-t-u) + uv.getX(end)*t + uv.getX(third)*u
      const bend = uv.getY(start)*(1-t-u) + uv.getY(end)*t + uv.getY(third)*u
      const length = .021+random()*.045
      vertices.push(a.x-.003,a.y-.002,a.z,a.x+.003,a.y+.002,a.z)
      a.addScaledVector(n,length)
      vertices.push(a.x+.017,a.y+.009*random(),a.z)
      for(let j=0;j<3;j++){
        normals.push(n.x,n.y,n.z)
        weights.push(band,bend)
      }
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3))
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(normals),3))
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(weights),2))
  return geometry
}

function ear(geometry:BufferGeometry, anime:boolean) {
  const uniforms = {
    hatSpace:{value:new Matrix4()},tuck:{value:new Vector3()},fedora:{value:0},
    flex:{value:0}, splay:{value:0}, listening:{value:0}, finish:{value:0}, border:{value:0},
    base:{value:new Color()}, tip:{value:new Color()}
  }
  const mesh = new Mesh(geometry,new ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  mesh.name = anime ? 'kitten-ear' : 'round-ear'
  const border = {value:0}
  const outline = new Mesh(geometry,new ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{...uniforms,border},side:BackSide
  }))
  mesh.add(outline)
  function style(finish:number) {
    uniforms.finish.value = finish
    border.value = finish === 1 ? .043 : finish === 2 ? .016 : 0
    outline.visible = border.value > 0
  }
  return {mesh,uniforms,style}
}

export function softEars(body:Group, blocks:Patterns) {
  const pair = new Group()
  pair.name = 'ears'
  body.add(pair)
  const ears = [-1,1].map(side => {
    const kitten = ear(blocks.pinna,true)
    const rounded = ear(blocks.round,false)
    pair.add(kitten.mesh,rounded.mesh)
    return {side,kitten,rounded}
  })
  const inverseHat = new Matrix4()
  let listening = 0
  return (look:Look, beat:number, hearing:boolean, inertia:number, dt:number, still:boolean, headwear?:Group) => {
    const {style,prop,shape,color} = look
    const anime = style === 2
    pair.visible = anime || style === 4 || style === 1
    listening += (Number(hearing)-listening)*(still ? 1 : 1-Math.exp(-dt*12))
    if (!pair.visible) return
    const hat = prop === 3 || prop === 6
    const covered = hat || prop === 2
    const fedora = prop===6 && headwear
    if(fedora){
      fedora.updateMatrix()
      inverseHat.copy(fedora.matrix).invert()
    }
    const swing = still ? 0 : .086
    for (const {side,kitten,rounded} of ears) {
      kitten.mesh.visible = anime
      rounded.mesh.visible = !anime
      const selected = anime ? kitten : rounded
      selected.style(style)
      const {mesh,uniforms} = selected
      const angle = anime ? .92 : .80
      const top = rim(shape,side === 1 ? angle : Math.PI-angle)
      const width = Math.abs(top.x)
      const reach = Math.max(.69, width)
      const amplitude = side === 1 ? 1 : .45
      const listen = amplitude*listening
      const widthScale = anime ? 1.08 : 1.03
      const height = anime ? 1.405 + .29*(top.y-.8) : 1.229 + .30*(top.y-.68)
      mesh.position.set(.56*top.x, .51*top.y, hat ? -.285 : prop === 2 ? .13 : -.065)
      mesh.scale.set(side*widthScale,(height-mesh.position.y)/(anime ? .85 : .71),1)
      mesh.rotation.y = side*.19
      uniforms.fedora.value = Number(!!fedora)
      if(fedora){
        mesh.updateMatrix()
        uniforms.hatSpace.value.multiplyMatrices(inverseHat,mesh.matrix)
        // Inverse of the ear's yaw and mirrored scale, per unit of hat depth.
        uniforms.tuck.value.set(-Math.sin(mesh.rotation.y)/mesh.scale.x,0,Math.cos(mesh.rotation.y))
      }
      uniforms.listening.value = listen
      const flutter = Math.sin(beat*2+side) + .36*Math.sin(beat*5-side)
      uniforms.flex.value = swing*flutter + side*inertia*.127 - .166*listen - (hat ? .145 : 0)
      uniforms.splay.value = (reach-width*.56)/widthScale - (anime ? .205 : .037) + (covered ? .059 : 0)
      uniforms.base.value.set(colors[color].ink)
      uniforms.tip.value.set(colors[color].tip)
    }
  }
}

// Hearing on a character with no natural pinnae brings up a soft ear at
// the side of the head. It inherits the same turn and breathing as the face.
export function listeningEar(body:Group, blocks:Patterns) {
  const {mesh,uniforms,style} = ear(blocks.round,false)
  mesh.name = 'listening-ear'
  const nap = new Mesh(earNap(blocks.round),mesh.material)
  mesh.add(nap)
  body.add(mesh)
  const socket = new Vector3()
  const bowl = new Vector4()
  return (look:Look, rise:number, phase:number, hearing:boolean) => {
    mesh.visible = hearing && (look.style === 0 || look.style === 3)
    if (!mesh.visible) return bowl.set(0,0,0,0)
    style(look.style)
    nap.visible=look.style===0
    // Sample the actual section of this shape at the ear's depth. Extruding a
    // point from the widest rim would detach the socket on concave lobes.
    const angle = look.prop === 2 ? .53 : .16
    const depth = look.style === 0 ? .50 : .42
    const radius = Math.sqrt(1-depth*depth)
    socket.set(radius*Math.cos(angle),radius*Math.sin(angle),depth)
    silhouette(socket,look.shape)
    const inset = (look.style === 0 ? 1 : smoothScale)*.89
    mesh.position.set(socket.x*inset,socket.y*inset,socket.z)
    mesh.rotation.z = look.prop === 2 ? -.97 : -1.55
    mesh.scale.set(.85,look.style === 0 ? .70 : .58,.81).multiplyScalar(rise)
    uniforms.flex.value = .075*Math.sin(phase*8)
    uniforms.base.value.set(colors[look.color].ink)
    uniforms.tip.value.set(colors[look.color].tip)
    // The Blender bowl is centred .35 units from the socket. Give the
    // surrounding coat this centre in the same local space as each root.
    const reach = mesh.scale.y*.35
    return bowl.set(mesh.position.x-Math.sin(mesh.rotation.z)*reach,
      mesh.position.y+Math.cos(mesh.rotation.z)*reach,mesh.position.z,rise)
  }
}
