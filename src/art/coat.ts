import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh,
  ShaderMaterial, SphereGeometry, Vector3, Vector4
} from 'three'
import {colors, type Look} from '../companions'
import {windGLSL} from './wind'

// Use one shared deformation for the undercoat and the individual tapered tufts.
// Even on a change of silhouette the hair roots stay on the skin.
const vertexShader=windGLSL+`
  attribute vec4 fiber;
  varying vec3 vDye;
  varying vec3 vNormalView;
  varying vec3 vSurface;
  varying vec3 vTint;
  uniform float finish;
  uniform float outline;
  uniform vec4 hand;
  uniform float sway;
  uniform float dyeProgress;
  uniform vec3 oldDye;
  uniform vec3 oldTip;
  uniform float shape;
  uniform float phase;
  uniform vec3 dye;
  uniform vec3 lightDye;
  uniform float glasses;
  uniform float cap;
  vec3 silhouette(vec3 p) {
    float a=atan(p.y,p.x+.000001);
    float radius=length(p.xy);
    vec2 body=vec2(1.,.91);
    vec2 surfaceXY=p.xy;
    float depth=.83;
    float wave=.024*sin(3.*a+.35)+.018*cos(5.*a+.6);
    if(shape<.5) {
      body=vec2(1.04-.17*p.y,.93);
      wave+=.075*sin(3.*a-.34);
    } else if(shape<1.5) {
      body=vec2(1.11,.84);
      wave+=.116*cos(5.*a-1.2);
    } else if(shape<2.5) {
      body=vec2(.99,.94);
      wave-=.102*cos(4.*a+.27);
    } else if(shape<3.5) {
      body=vec2(1.,.99);
      wave+=.145*cos(6.*a+.53);
    } else if(shape<4.5) {
      surfaceXY=sign(p.xy)*pow(abs(p.xy),vec2(.49));
      body=vec2(1.02,.92);
      depth=.84;
      wave=0.;
    } else {
      // Rounded bevels with a broader crown and a short, tapered chin.
      float bevel=pow(abs(p.x)+abs(p.y),.78);
      body=vec2(1.14+.12*p.y,1.08)/max(1.,bevel);
      depth=.84;
      wave=0.;
    }
    float ripple=1.+wave*pow(radius,3.);
    return vec3(surfaceXY*body*ripple,p.z*depth);
  }
  void main() {
    vec3 p=silhouette(position);
    float lift=fiber.w;
    // The felt crown presses the fleece down under its tilted brim.
    float hatDistance=length((p.xy-vec2(.18,.91))*vec2(1.,1.52));
    float underCap=cap*(1.-smoothstep(.65,.86,hatDistance));
    p+=comb(position,fiber.xyz,lift,phase,hand,sway)*(1.-.83*underCap);
    if(finish>.5) p.xy*=1.067;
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
    float ambient=.78+.18*key+groom+.30*lift+tuft*.32;
    float eye=length(vec2(abs(p.x)-.304,p.y-.064));
    float shadow=exp(-eye*eye*46.)*.44+glasses*.48*exp(-pow(abs(eye-.247),2.)*66.);
    vDye=tint*shade*ambient*(1.-shadow*smoothstep(.55,.75,p.z));
    vDye+=(.43*rim*mix(tint,vec3(1.),.34)+.085*max(key,0.)*lift);
    vDye*=1.-underCap*.39;
    vNormalView=n;
    vSurface=p;
    vTint=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragmentShader=`
  varying vec3 vDye;
  varying vec3 vTint;
  varying vec3 vSurface;
  varying vec3 vNormalView;
  uniform float finish;
  uniform float outline;
  void main(){
    vec3 result=vDye;
    if(finish>.5){
      vec3 n=normalize(vNormalView);
      float key=dot(n,normalize(vec3(-.57,.79,.64)));
      float edge=pow(1.-abs(n.z),2.3);
      float light=smoothstep(-.86,.94,key);
      vec2 uv=vSurface.xy;
      float gloss=max(dot(n,normalize(vec3(-.32,.52,.76))),0.);
      if(finish<1.5){
        // Two cel-shaded layers, a reflected rim and a print halftone.
        float tones=.51+.48*smoothstep(-.13,-.09,key)+.24*smoothstep(.71,.74,key);
        result=vTint*tones;
        vec2 halftone=mat2(.866,-.5,.5,.866)*uv*18.;
        float dotSize=clamp(.24-key*.37,.0,.43);
        float fleck=smoothstep(dotSize-.06,dotSize+.036,length(fract(halftone)-.5));
        result*=.52+.48*fleck;
        result+=.14*smoothstep(.65,.92,edge);
        result=mix(result,vec3(1.,.975,.87),.86*smoothstep(.986,.992,gloss));
      }else if(finish<2.5){
        result=vTint*(.57+.47*light+.20*smoothstep(.53,.58,key));
        result+=vec3(.29,.215,.38)*edge+.17*pow(gloss,17.);
        result=mix(result,vec3(1.,.97,1.),.9*smoothstep(.989,.992,gloss));
      }else if(finish<3.5){
        // Brushed velvet, warm reflected light and a subtle diagonal weave.
        float weave=.028*sin(dot(uv,vec2(218.,86.)))*sin(dot(uv,vec2(-89.,223.)));
        result=mix(vTint,vec3(.09,.043,.053),.20)*(.33+.81*light+weave);
        result+=vec3(.26,.205,.135)*edge;
      }else{
        // A faint stippled matte finish for the sculpted clay.
        float grain=fract(sin(dot(floor(uv*244.),vec2(31.7,47.41)))*3489.72);
        result=mix(vTint,vec3(1.,.925,.84),.21)*(.53+.63*light+.032*grain);
        result+=.14*pow(gloss,8.)+.16*edge;
      }
      float eyeDistance=length(vec2(abs(uv.x)-.307,uv.y-.068));
      result*=1.-.19*exp(-eyeDistance*eyeDistance*43.);
      if(outline>0.)result=vec3(.023,.013,.043);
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
    side.addScaledVector(axis,-side.dot(axis)).normalize().multiplyScalar(.004+.008*random())
    const eyeDistance=Math.hypot(Math.abs(axis.x)-.30,axis.y-.06)
    const length=axis.z>.5&&eyeDistance<.24?.047+.035*random():.09+.127*random()
    tip.copy(axis).multiplyScalar(length)
    tip.x+=.036*Math.sin(flow)+.061*(random()-.5)
    tip.y+=.032*Math.sin(flow+1.7)-.044+.06*(random()-.5)
    const v=i*5
    for(let k=0;k<5;k++)axis.toArray(positions,(v+k)*3)
    const f=v*4
    side.toArray(fibers,f)
    side.negate().toArray(fibers,f+4)
    middle.copy(tip).multiplyScalar(.52)
    middle.y+=.012*Math.cos(flow)
    middle.addScaledVector(side,-.53).toArray(fibers,f+8)
    middle.addScaledVector(side,1.06).toArray(fibers,f+12)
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

export function coat(parent:Group,compact:boolean){
  const skin=new SphereGeometry(1,84,60)
  skin.setAttribute('fiber',new BufferAttribute(new Float32Array(skin.attributes.position.count*4),4))
  const uniforms={
    finish:{value:0},outline:{value:0},
    shape:{value:0},phase:{value:0},glasses:{value:0},cap:{value:0},
    dye:{value:new Color()},lightDye:{value:new Color()},
    oldDye:{value:new Color()},oldTip:{value:new Color()},dyeProgress:{value:1},
    hand:{value:new Vector4(0,0,0,0)},sway:{value:0}
  }
  const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide})
  const fleece=new Mesh(fur(compact?18000:49200),material)
  const border={value:0}
  const outline=new Mesh(skin,new ShaderMaterial({
    uniforms:{...uniforms,outline:border},vertexShader,fragmentShader,side:BackSide
  }))
  const base=new Mesh(skin,material)
  base.name=fleece.name=outline.name='body'
  parent.add(base,fleece,outline)
  let previous=-1
  return (look:Look,phase:number,hand:Vector4,sway:number,dt:number,still:boolean)=>{
    uniforms.hand.value.copy(hand)
    uniforms.sway.value=sway
    uniforms.finish.value=look.style
    fleece.visible=look.style===0
    outline.visible=look.style===1||look.style===2
    border.value=look.style===1?.052:.015
    uniforms.shape.value=look.shape
    uniforms.phase.value=phase
    uniforms.glasses.value=Number(look.prop===1)
    uniforms.cap.value=Number(look.prop===3||look.prop===6)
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
}
