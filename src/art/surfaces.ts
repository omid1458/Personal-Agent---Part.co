import {Mesh,OrthographicCamera,PlaneGeometry,Scene,ShaderMaterial,TextureLoader,Vector2} from 'three'
import thread from '../../assets/thread.png'
import {cycle, type Artwork} from './state'
import {waveGLSL} from './wave'
import {ribbon} from './ribbon'

const vertexShader=`
  varying vec2 screen;
  void main(){
    screen=vec2(uv.x,1.-uv.y);
    gl_Position=vec4(position.xy,0.,1.);
  }
`
const base=`
  varying vec2 screen;
  uniform float t;
  uniform float press;
  uniform float aspect;
  uniform vec2 hand;
  uniform sampler2D art;
  float grain(){
    return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  }
`
const ocean=waveGLSL+`
  void main(){
    vec2 uv=screen;
    uv.x+=hand.x*.03;
    uv.y+=sin(uv.x*3.+t)*.028-.04*press;
    vec4 shade=blueWave(uv,t,.65+press*.35);
    shade.rgb+=.018*grain();
    gl_FragColor=shade;
  }
`
// Only the lit knot moves. The logo, fields and blackpoint stay anchored.
const silk=`
  void main(){
    vec2 p=screen;
    vec2 uv=vec2((p.x-.5)*.984+.5, .321+(p.y-.48)*min(.66,.52/aspect));
    vec2 delta=uv-vec2(.50,.321);
    float bend=.062*sin(t+delta.x*2.)+.033*hand.x-.1*press;
    float c=cos(bend),s=sin(bend);
    vec2 twist=mat2(c,-s,s,c)*vec2(delta.x,delta.y*1.88);
    uv+=twist/vec2(1.,1.88)-delta;
    uv.x+=.018*cos(uv.y*16.+t)+.015*sin(-2.*t+uv.x*6.);
    uv.y+=.015*cos(t*2.+uv.x*6.3)+.014*sin(uv.y*12.-t)+.008*hand.y;
    vec3 col=texture2D(art,vec2(uv.x,1.-uv.y)).rgb;
    float light=uv.x+.6*uv.y-.7-.53*sin(t);
    col+=col*vec3(.32,.51,.3)*exp(-light*light*28.);
    col*=1.+.24*press+.062*cos(2.*t+uv.x*7.);
    col*=smoothstep(.0,.085,p.y)*(1.-smoothstep(.86,1.,p.y));
    gl_FragColor=vec4(col,1.);
  }
`

export async function surface(id:string):Promise<Artwork>{
  const isWave=id==='wave'||id==='ribbon'
  const image=isWave?null:await new TextureLoader().loadAsync(thread)
  const scene=new Scene()
  const camera=new OrthographicCamera(-1,1,1,-1,0,2)
  camera.position.z=1
  const uniforms={
    t:{value:0},press:{value:0},aspect:{value:1},
    hand:{value:new Vector2()},art:{value:image}
  }
  const material=new ShaderMaterial({
    vertexShader,fragmentShader:base+(id==='ribbon'?ribbon:isWave?ocean:silk),uniforms,
    transparent:isWave,depthWrite:false,depthTest:false
  })
  scene.add(new Mesh(new PlaneGeometry(2,2),material))
  return {
    scene,camera,
    draw({time,x,y,pressure,aspect}){
      uniforms.t.value=cycle*time
      uniforms.hand.value.set(x,y)
      uniforms.press.value=pressure
      uniforms.aspect.value=aspect
    },
    release(){image?.dispose()}
  }
}
