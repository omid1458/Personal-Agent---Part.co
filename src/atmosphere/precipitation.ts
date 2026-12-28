import {
  InstancedBufferAttribute,InstancedBufferGeometry,Mesh,PerspectiveCamera,PlaneGeometry,
  Scene,ShaderMaterial
} from 'three'
import {type Artwork,loopSeconds} from '../art/state'

export type Precipitation='rain'|'snow'|'storm'

const vertexShader=`
  attribute vec4 seed;
  uniform float seconds;
  uniform float aspect;
  uniform float snow;
  uniform float storm;
  varying vec2 cell;
  varying float intensity;
  varying float depth;
  varying float edge;
  void main(){
    float near=seed.z;
    float distanceZ=mix(8.2,3.8,near);
    float halfHeight=distanceZ*.57735027;
    float halfWidth=halfHeight*aspect;
    // Whole traversals keep the field continuous at the eight-second loop.
    float falls=mix(floor(7.+near*7.+storm*2.),floor(1.+near*1.6),snow);
    float cycle=seconds*6.2831853;
    float drop=fract(seed.y+seconds*falls);
    float shear=(.145+storm*.134)*(1.-snow);
    float drift=sin(cycle*(1.+step(.55,near))+seed.w*27.)*.044*snow;
    float x=fract(seed.x-shear*drop/aspect+drift+1.)*2.12-1.06;
    float y=1.09-drop*2.18;
    vec2 center=vec2(x*halfWidth,y*halfHeight);
    float scale=.86+seed.w*.46;
    float radius=.011*scale;
    float defocus=smoothstep(.79,.99,near);
    float height=mix((.07+.042*seed.x)*scale*(1.+storm*.3),radius*(1.55+1.35*defocus),snow);
    float width=mix(radius*.76,height,snow);
    vec2 local=position.xy*vec2(width,height);
    local.x+=shear*local.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(center+local,-distanceZ,1.);
    cell=position.xy;
    intensity=(.52+.44*near)*(1.-.48*defocus*snow);
    edge=(1.-smoothstep(.41,1.,drop))*smoothstep(.022,.11,drop);
    depth=near;
  }
`
const fragmentShader=`
  uniform float dark;
  uniform float snow;
  varying vec2 cell;
  varying float intensity;
  varying float depth;
  varying float edge;
  void main(){
    vec3 pearl=vec3(.99,1.,1.);
    vec3 low=mix(vec3(.18,.31,.48),vec3(.72,.86,1.),dark);
    float alpha;
    vec3 color;
    if(snow>.5){
      float r=length(cell);
      float focus=1.-smoothstep(.22,.91,abs(depth-.55)*1.95);
      float core=1.-smoothstep(.12+focus*.32,.96,r);
      float rim=1.-smoothstep(.66,1.,r);
      color=mix(low,pearl,smoothstep(.01,.28,core));
      alpha=core+.19*rim*(1.-dark);
    }else{
      float w=cell.x;
      float shine=1.-smoothstep(.01,.85,abs(w+.22));
      float taper=1.-smoothstep(.44,1.,abs(w));
      float tail=smoothstep(-1.,-.74,cell.y)*(1.-smoothstep(-.55,.99,cell.y));
      color=mix(low,pearl,.18+shine*.79);
      alpha=tail*taper*(.6+.26*depth);
    }
    gl_FragColor=vec4(color,alpha*intensity*edge);
  }
`

// A single instanced draw with actual depth. Only the falling particles
// animate. Cloud banks and the sky behind them stay anchored to the device.
export function precipitation():Artwork{
  const scene=new Scene()
  const camera=new PerspectiveCamera(60,1,.1,12)
  const geometry=new InstancedBufferGeometry()
  const quad=new PlaneGeometry(2,2)
  geometry.setIndex(quad.getIndex())
  geometry.setAttribute('position',quad.getAttribute('position'))
  const capacity=425
  const seeds=new Float32Array(capacity*4)
  let state=8241
  for(let i=0;i<seeds.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    seeds[i]=state/4294967296
  }
  geometry.setAttribute('seed',new InstancedBufferAttribute(seeds,4))
  const uniforms={
    seconds:{value:0},aspect:{value:1},dark:{value:0},snow:{value:0},storm:{value:0}
  }
  const material=new ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false})
  const field=new Mesh(geometry,material)
  field.frustumCulled=false
  scene.add(field)
  return {
    scene,camera,
    draw({aspect,time,climate,precipitation}){
      if(camera.aspect!==aspect){
        camera.aspect=aspect
        camera.updateProjectionMatrix()
      }
      const snow=precipitation==='snow'
      const storm=precipitation==='storm'
      geometry.instanceCount=snow?188:storm?capacity:305
      uniforms.aspect.value=aspect
      uniforms.seconds.value=time/loopSeconds
      uniforms.dark.value=Number(!!climate?.dark)
      uniforms.snow.value=Number(snow)
      uniforms.storm.value=Number(storm)
    }
  }
}
