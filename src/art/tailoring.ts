import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh,
  MeshStandardMaterial, ShaderMaterial, Vector3
} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from '../../assets/tailoring.glb'
import {outfitIndex, type Look} from '../companions'
import {tailor} from './silhouette'
import {illustration, inkProjection} from './artDirection'

type Block = {geometry:BufferGeometry, dye:Color, name:string}
export type Patterns = {pinna:BufferGeometry, round:BufferGeometry, garments:Block[], neckline:number[]}

async function parsePatterns():Promise<Patterns> {
  const {scene} = await new GLTFLoader().parseAsync(bytes.slice().buffer, '')
  const garments:Block[] = []
  const pinna = (scene.getObjectByName('Pinna') as Mesh).geometry
  const round = (scene.getObjectByName('RoundEar') as Mesh).geometry
  pinna.computeVertexNormals()
  round.computeVertexNormals()
  scene.traverse(node => {
    if (!(node instanceof Mesh)) return
    const fabric = node.material as MeshStandardMaterial
    if (node.geometry !== pinna && node.geometry !== round) {
      garments.push({geometry:node.geometry, dye:fabric.color.clone(), name:node.name})
    }
    fabric.dispose()
  })
  const neckline = scene.getObjectByName('Block_Shell')!.userData.neckline as number[]
  return {pinna, round, garments, neckline}
}

let blocks:Promise<Patterns> | undefined
export function patterns() {
  return blocks ??= parsePatterns()
}

const vertexShader = inkProjection + `
  attribute vec3 pattern;
  uniform float drape;
  varying vec2 grain;
  varying vec3 normalView;
  varying vec2 panelUV;
  uniform float border;
  void main(){
    grain = normalize(pattern).xy;
    panelUV = uv;
    normalView = normalMatrix * normal;
    // Keep the neckline stitched in. Adjacent fabric layers move together.
    float fall = smoothstep(.395,.83,-grain.y);
    float wave = sin(11.*grain.x + 3.*grain.y) * fall * drape;
    vec3 fitted = position * (1. + wave);
    fitted.xy *= 1.+border;
    gl_Position = projectLayer(fitted,border);
  }
`

const fragmentShader = illustration + `
  uniform float finish;
  uniform float lapel;
  uniform vec3 dye;
  uniform float gloss;
  uniform float knit;
  uniform float metal;
  uniform float shell;
  uniform float herringbone;
  varying vec2 grain;
  varying vec3 normalView;
  varying vec2 panelUV;
  uniform float border;

  // Fade a thread as it approaches a pixel to avoid flickering in thumbnails.
  float thread(float phase) {
    return sin(phase)*(1.-smoothstep(.85,3.05,fwidth(phase)));
  }
  void main() {
    if (border>0.) {
      gl_FragColor = vec4(strokeInk,1.);
      #include <colorspace_fragment>
      return;
    }
    vec3 n = normalize(normalView);
    if(n.z<0.) n = -n;
    vec3 light = normalize(vec3(-.57,.82,.69));
    float diffuse = dot(n,light);
    float edge = pow(clamp(1.-n.z,0.,1.),2.);
    float key = max(dot(n,normalize(vec3(-.36,.53,.88))),0.);
    float specular = pow(key,mix(18.,42.,metal));
    float weft = thread(260.*grain.y+150.*grain.x);
    float warp = thread(240.*grain.x-128.*grain.y);
    float rib = thread(191.*grain.x + 2.8*sin(9.*grain.y));
    float twill = thread(175.*grain.y + 6.28*abs(fract(grain.x*16.)-.5));
    float textureGain = mix(.067*(weft+warp),.21*rib,knit)+.114*twill*herringbone;
    // Broad folds survive at mobile size. Sateen catches a narrow strip
    // of the softbox. Wool gets a warm diffuse edge and a matte core.
    float nap = .035*sin(48.*grain.x + 9.*grain.y)*shell;
    float shade = .64 + .43*diffuse + textureGain + nap;
    vec3 cloth = dye*shade;
    float band = pow(max(0.,1.-abs(n.x-.15)),5.);
    cloth += vec3(.79,.88,1.)*gloss*(.14*specular+.038*band+.08*edge);
    cloth += sqrt(dye)*edge*.14;
    cloth += metal*(dye*(.36+band) + vec3(1.,.86,.52)*specular);
    float seam = smoothstep(.029,.121,panelUV.y);
    cloth *= mix(1.,.72+.28*seam,shell);
    float width = min(panelUV.x, 1.-panelUV.x);
    float rolled = smoothstep(.0,.13,width);
    cloth *= 1.-.39*lapel*(1.-rolled);
    float dart = abs(abs(grain.x)-.674+(.53+grain.y)*.35);
    cloth *= 1.-.20*exp(-1900.*dart*dart)*shell;
    float crease = abs(grain.x) - (.515 + .64*(grain.y+.36));
    float contact = exp(-300.*crease*crease)*smoothstep(.31,.43,-grain.y);
    cloth *= 1.-.4*contact*shell;
    float stitching = smoothstep(.5,.8,cos(122.*grain.y+grain.x*77.));
    float hem = 1.-smoothstep(.01,.045,abs(width-.105));
    cloth += lapel*sqrt(dye)*hem*stitching*.17;
    cloth += .028*sqrt(dye)*shell*stitching*(1.-smoothstep(.002,.012,abs(panelUV.y-.143)));
    if (finish==1. || finish==2.) {
      vec3 print = illustrate(finish,dye,n,grain);
      float line = finish==1. ? .086 : .043;
      float borderInk = lapel*(1.-smoothstep(.02,line+.04,width));
      float upperEdge = shell*(1.-smoothstep(.066,.066+line*.39,panelUV.y));
      cloth = mix(cloth,print,finish==1. ? .75 : .50);
      cloth = mix(cloth,strokeInk,max(upperEdge,borderInk)*.94);
      cloth *= 1.-.3*contact*shell;
    } else if (finish==4.) {
      cloth = mix(cloth,illustrate(finish,dye,n,grain),.29);
    } else if (finish==0.) {
      float slub = fract(sin(dot(floor(grain*239.),vec2(34.1,78.2)))*4501.);
      cloth += (slub-.5)*.084*sqrt(dye);
    }
    gl_FragColor = vec4(cloth,1.);
    #include <colorspace_fragment>
  }
`

function cut({geometry:source,dye,name}:Block, drape:{value:number}) {
  const [cut, fabric] = name.split('_')
  const shell = fabric === 'Shell'
  const rest = source.getAttribute('position')
  const geometry = new BufferGeometry()
  const positions = new BufferAttribute(new Float32Array(rest.count*3),3)
  geometry.setAttribute('pattern', rest)
  geometry.setAttribute('uv', source.getAttribute('uv'))
  geometry.setAttribute('position', positions)
  geometry.setIndex(source.getIndex())
  const uniforms = {
    finish:{value:0}, border:{value:0}, lapel:{value:Number(['Serge','Cashmere','Satin'].includes(fabric))},
    drape, dye:{value:dye.clone()}, shell:{value:Number(shell)},
    knit:{value:Number(fabric === 'Rib')},
    herringbone:{value:Number(fabric === 'Cashmere')},
    gloss:{value:['Silk','Satin','Knot','Wine','Onyx','Horn'].includes(fabric) ? .65 : .07},
    metal:{value:Number(fabric === 'Gold')}
  }
  const material = new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide})
  const mesh = new Mesh(geometry,material)
  mesh.name = name
  const border = {value:0}
  const outline = shell ? new Mesh(geometry,new ShaderMaterial({
    uniforms:{...uniforms,border}, vertexShader,fragmentShader,side:BackSide
  })) : null
  if (outline) mesh.add(outline)
  const point = new Vector3()
  let previousShape = -1
  let previousPlush = false
  function dress({shape,style}:Look, outfit:number) {
    mesh.visible = shell || cut === ['Velvet','Naval','Camel'][outfit]
    if (!mesh.visible) return
    uniforms.finish.value = style
    if (outline) {
      border.value = style === 1 ? .052 : style === 2 ? .015 : 0
      outline.visible = border.value > 0
      uniforms.dye.value.set(['#143d35','#162a4b','#ad7145'][outfit])
      uniforms.herringbone.value = Number(outfit === 2)
    }
    const plush = style === 0
    if (previousShape === shape && previousPlush === plush) return
    previousPlush = plush
    previousShape = shape
    for (let i=0; i<rest.count; i++) {
      tailor(point.fromBufferAttribute(rest,i),shape,plush)
      positions.setXYZ(i,point.x,point.y,point.z)
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return {mesh, dress}
}

export function tailoredSuit(parent:Group, blocks:Patterns) {
  const outfit = new Group()
  outfit.name = 'tailoring'
  parent.add(outfit)
  const drape = {value:0}
  const panels = blocks.garments.map(block=>cut(block,drape))
  for (const panel of panels) outfit.add(panel.mesh)
  let current = -1
  let shape = -1
  let style = -1
  return (look:Look, beat:number, inertia:number, still:boolean) => {
    const index = outfitIndex(look)-1
    outfit.visible = index >= 0
    if (!outfit.visible) return
    drape.value = still ? 0 : .0037*Math.sin(beat) + .002*inertia
    if (current === index && shape === look.shape && style === look.style) return
    for (const panel of panels) panel.dress(look, index)
    style = look.style
    current = index
    shape = look.shape
  }
}
