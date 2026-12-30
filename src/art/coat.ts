import {brimWidth,brimFront,brimBack,hatDepth} from './fedora'
import {calm} from './climate'
import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh,
  ShaderMaterial, SphereGeometry, Vector3, Vector4
} from 'three'
import {colors, outfitIndex, type Look} from '../companions'
import {windGLSL} from './wind'
import {fitRoots,smoothScale} from './silhouette'
import {illustration, inkProjection} from './artDirection'
import {collarContact,clothGLSL} from './collar'
import type {Patterns} from './tailoring'

// Use one shared deformation for the undercoat and the individual tapered tufts.
// Even on a change of silhouette the hair roots stay on the skin.
const vertexShader=windGLSL+clothGLSL+inkProjection+`
  attribute vec4 fiber;
  varying vec3 vDye;
  varying vec3 vNormalView;
  varying vec3 vSurface;
  varying vec3 vTint;
  varying float vCompression;
  uniform float finish;
  uniform float outline;
  uniform vec4 hand;
  uniform vec3 sway;
  uniform float dyeProgress;
  uniform vec3 oldDye;
  uniform vec3 oldTip;
  attribute vec3 anchor;
  uniform float phase;
  uniform vec3 dye;
  uniform vec3 lightDye;
  uniform float glasses;
  uniform float cap;
  uniform float wet;
  uniform float jacket;
  uniform vec4 brim;
  uniform vec4 earBowl;
  void main() {
    vec3 p=anchor;
    float lift=fiber.w;
    if(finish>.5) p.xy*=${smoothScale};
    vec2 up=brim.zw;
    float height=dot(p.xy-brim.xy,up);
    float coverage=min(cap,1.);
    float ceiling=-.064;
    if(cap>1.5){
      // Follow the felt roll and feather the nap only under the brim.
      float x=dot(p.xy-brim.xy,vec2(up.y,-up.x))/${brimWidth};
      float z=(p.z-${hatDepth})/(p.z>${hatDepth}?${brimFront}:${brimBack});
      float reach=length(vec2(x,z));
      coverage=1.-smoothstep(.96,1.12,reach);
      ceiling=-.071+(.069*x*x+(z>0.?-.065:.071)*z*z)*min(reach,1.);
    }
    float underCap=coverage*smoothstep(-.246,.039,height-ceiling);
    vec3 strand=comb(position,fiber.xyz,lift,phase,hand,sway);
    // Rain pulls tufts into damp clumps. Protect the brows and glasses.
    float clump=.5+.24*sin(p.x*67.+3.*sin(15.*p.y+9.*p.z))
                   +.26*cos(p.x*31.-8.*p.y+1.6*sin(29.*p.z));
    float soak=wet*smoothstep(.03,.38,length(vec2(abs(p.x)-.31,p.y-.065)));
    strand*=1.-soak*(.32+.25*clump);
    strand.y-=soak*lift*(.057+.05*clump);
    // Part the fleece around the moving hearing ear. Test the closest
    // point of the entire strand so that brushing cannot cross the cup.
    if(earBowl.w>.01 && p.x>.18 && p.z>0.) {
      vec3 delta=p-earBowl.xyz;
      float t=clamp(-dot(delta,strand)/max(.000001,dot(strand,strand)),0.,1.);
      float proximity=length(delta+t*strand)/earBowl.w;
      strand*=mix(.025,1.,smoothstep(.275,.41,proximity));
    }
    float pressure;
    vec3 nap=pressFur(position,anchor,strand,pressure);
    if(jacket>.001){
      float front=max(0.,position.z/length(position.xz+vec2(.0001)));
      float chin=-.17-.195*pow(front,4.);
      float gap=position.y-chin;
      float warm=jacket*(1.-smoothstep(.035,.22,gap));
      pressure=max(pressure,warm);
      nap*=1.-.97*warm;
    }
    p+=nap*(1.-.967*underCap);
    p.xy-=coverage*up*max(0.,dot(p.xy-brim.xy,up)-ceiling)*(cap>1.5?.992:.95);
    p.xy*=1.+outline;
    vec3 n=normalize(normalMatrix*position);
    float key=dot(n,normalize(vec3(-.59,.8,.51)));
    float rim=pow(1.-abs(n.z),2.5);
    float band=smoothstep(-.82,1.,position.y-.31*position.x);
    float tuft=fract(521.01*sin(dot(position,vec3(31.4,78.21,11.8))));
    float groom=.047*cos(63.*p.x+24.*p.y+5.*cos(18.*p.y));
    float tintWave=smoothstep(0.,.42,1.42*dyeProgress-lift);
    vec3 tint=mix(mix(oldDye,dye,tintWave),mix(oldTip,lightDye,tintWave),.09+.82*band);
    vec3 shade=mix(vec3(.43,.23,.36),vec3(1.21,1.12,1.04),smoothstep(-.83,1.,key));
    float ambient=.78+.18*key+groom+.32*lift+tuft*.25;
    float eye=length(vec2(abs(p.x)-.304,p.y-.064));
    float shadow=exp(-eye*eye*46.)*.44+glasses*.48*exp(-pow(abs(eye-.247),2.)*66.);
    vDye=tint*shade*ambient*(1.-shadow*smoothstep(.55,.75,p.z));
    vDye+=(.43*rim*mix(tint,vec3(1.),.34)+.085*max(key,0.)*lift);
    // Keep individual fibres readable against the white onboarding scene.
    vDye*=1.-.30*smoothstep(0.,1.05,key+.43*rim);
    vDye*=1.-underCap*.39;
    vDye*=1.-.23*pressure;
    vDye*=1.-wet*(.19+.11*clump);
    vDye+=vec3(.39,.58,.82)*wet*pow(max(key,0.),12.)*(.035+.23*lift)*clump;
    vCompression=pressure;
    vNormalView=n;
    vSurface=p;
    vTint=tint*(1.-.25*underCap);
    gl_Position=projectLayer(p,outline);
  }
`
const fragmentShader=illustration+`
  varying vec3 vDye;
  varying vec3 vTint;
  varying vec3 vSurface;
  varying vec3 vNormalView;
  varying float vCompression;
  uniform float finish;
  uniform float outline;
  void main(){
    vec3 result=vDye;
    if(finish<.5 && vCompression>.01){
      // The short undercoat is visible when longer fibres lie flat. Keep
      // its grain in local space so it follows the garment through a turn.
      vec2 uv=vec2(vSurface.x-.29*vSurface.y+.38*vSurface.z,vSurface.y);
      float nap=sin(359.*uv.x+1.8*sin(47.*uv.y+126.*uv.x));
      float fine=1.-smoothstep(.85,3.,fwidth(uv.x)*359.);
      result*=1.+vCompression*fine*(.081*nap+.041*cos(235.*uv.y-153.*uv.x));
    }else if(finish>.5){
      vec2 uv=vSurface.xy;
      result=illustrate(finish,vTint,normalize(vNormalView),uv);
      float eyeDistance=length(vec2(abs(uv.x)-.307,uv.y-.068));
      result*=1.-.19*exp(-eyeDistance*eyeDistance*43.);
      if(outline>0.)result=strokeInk;
    }
    gl_FragColor=vec4(result,1.);
    #include <colorspace_fragment>
  }
`

function fur(count:number){
  const geometry=new BufferGeometry()
  // Tapered, indexed ribbons with a bend halfway along each strand.
  const positions=new Float32Array(count*5*3)
  const fibers=new Float32Array(count*5*4)
  const indices=new Uint32Array(count*9)
  const middle=new Vector3()
  const axis=new Vector3()
  const side=new Vector3()
  const tip=new Vector3()
  let seed=93354
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<count;i++){
    // Bias toward the visible hemisphere. Keep coverage around the silhouette as it turns.
    const z=1-1.49*random()
    const angle=2*Math.PI*random()
    const r=Math.sqrt(1-z*z)
    axis.set(r*Math.cos(angle),r*Math.sin(angle),z)
    const flow=axis.x*3.4+axis.y*5.3
    const spin=2*Math.PI*random()
    side.set(Math.cos(spin),Math.sin(spin),.16)
    side.addScaledVector(axis,-side.dot(axis)).normalize().multiplyScalar(.0038+.0067*random())
    const eyeDistance=Math.hypot(Math.abs(axis.x)-.30,axis.y-.06)
    const length = axis.z>.5 && eyeDistance<.24 ? .047+.035*random() : .094+.137*random()
    tip.copy(axis).multiplyScalar(length)
    tip.x+=.036*Math.sin(flow)+.061*(random()-.5)
    tip.y+=.032*Math.sin(flow+1.7)-.044+.06*(random()-.5)
    const v=i*5
    for(let k=0;k<5;k++)axis.toArray(positions,(v+k)*3)
    const f=v*4
    side.toArray(fibers,f)
    side.negate().toArray(fibers,f+4)
    middle.copy(tip).multiplyScalar(.54)
    middle.y+=.016*Math.cos(flow)+.008
    middle.addScaledVector(side,-.48).toArray(fibers,f+8)
    middle.addScaledVector(side,.96).toArray(fibers,f+12)
    fibers[f+11]=.52
    fibers[f+15]=.52
    tip.toArray(fibers,f+16)
    fibers[f+19]=1
    indices.set([v,v+1,v+2, v+1,v+3,v+2, v+2,v+3,v+4],i*9)
  }
  geometry.setIndex(new BufferAttribute(indices,1))
  geometry.setAttribute('position',new BufferAttribute(positions,3))
  geometry.setAttribute('fiber',new BufferAttribute(fibers,4))
  return geometry
}

export function coat(parent:Group,compact:boolean,blocks:Patterns){
  const collar=collarContact(blocks)
  const skin=new SphereGeometry(1,84,60)
  skin.setAttribute('fiber',new BufferAttribute(new Float32Array(skin.attributes.position.count*4),4))
  const uniforms={
    finish:{value:0},outline:{value:0},
    neckline:{value:collar.texture},dressed:{value:0},brim:{value:new Vector4()},
    earBowl:{value:new Vector4()},
    wet:{value:0},jacket:{value:0},phase:{value:0},glasses:{value:0},cap:{value:0},
    dye:{value:new Color()},lightDye:{value:new Color()},
    oldDye:{value:new Color()},oldTip:{value:new Color()},dyeProgress:{value:1},
    hand:{value:new Vector4(0,0,0,0)},sway:{value:new Vector3()}
  }
  const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide})
  const fleece=new Mesh(fur(compact?18000:49200),material)
  const fitSkin=fitRoots(skin)
  const fitFleece=fitRoots(fleece.geometry,5)
  const border={value:0}
  const outline=new Mesh(skin,new ShaderMaterial({
    uniforms:{...uniforms,outline:border},vertexShader,fragmentShader,side:BackSide
  }))
  const base=new Mesh(skin,material)
  base.name=fleece.name=outline.name='body'
  parent.add(base,fleece,outline)
  let previous=-1
  let contactShape=-1
  function draw(look:Look,phase:number,hand:Vector4,sway:Vector3,dt:number,still:boolean,bowl:Vector4,hat?:Group,climate=calm){
    uniforms.hand.value.copy(hand)
    uniforms.earBowl.value.copy(bowl)
    uniforms.sway.value.copy(sway)
    uniforms.finish.value=look.style
    fleece.visible=look.style===0
    outline.visible=look.style===1||look.style===2
    border.value = look.style===1 ? .052 : .015
    fitSkin(look.shape)
    const outfit=fleece.visible&&!climate.cold?outfitIndex(look):0
    const blend=still||previous<0?1:1-Math.exp(-dt*7)
    uniforms.wet.value+=(Number(climate.wet)-uniforms.wet.value)*blend
    uniforms.jacket.value=climate.cold?1:uniforms.jacket.value*(1-blend)
    if(outfit){
      collar.fit(look.shape,outfit)
      contactShape=look.shape
      uniforms.dressed.value=1
    }else{
      // Release the nap over several frames when the coat comes off.
      const relax=still||contactShape!==look.shape||!fleece.visible?0:Math.exp(-dt*12)
      uniforms.dressed.value*=relax
    }
    if(fleece.visible)fitFleece(look.shape)
    uniforms.phase.value=phase
    uniforms.glasses.value=Number(look.prop===1||climate.sunny)
    uniforms.cap.value=look.prop===6 ? 2 : Number(!!hat)
    if(hat){
      uniforms.brim.value.set(hat.position.x,hat.position.y,-Math.sin(hat.rotation.z),Math.cos(hat.rotation.z))
    }
    if(previous!==look.color){
      const palette=colors[look.color]
      uniforms.oldDye.value.copy(uniforms.dye.value)
      uniforms.oldTip.value.copy(uniforms.lightDye.value)
      uniforms.dyeProgress.value=previous<0?1:0
      uniforms.dye.value.set(palette.ink)
      uniforms.lightDye.value.set(palette.tip)
      previous=look.color
    }
    uniforms.dyeProgress.value=still?1:Math.min(1,uniforms.dyeProgress.value+dt/.32)
  }
  return {draw,release:()=>collar.texture.dispose()}
}
