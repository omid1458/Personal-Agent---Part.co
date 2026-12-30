import {
  BufferAttribute,BufferGeometry,Color,DoubleSide,Group,InstancedMesh,
  Mesh,MeshStandardMaterial,Object3D,ShaderMaterial,SphereGeometry,Vector3
} from 'three'
import type {Look} from '../companions'
import {arc,ball,hoop,ink} from './parts'
import {tailor} from './silhouette'
import type {Climate} from './climate'

// The collar is lower at the chin, rising at the sides and at the back.
// Keep this curve in sync with the pressure field in coat.ts.
function neckline(azimuth:number){
  return -.17-.195*Math.max(0,Math.cos(azimuth))**4
}

// Pattern coordinates follow the quilt through every silhouette. Fade fine
// stitching below a pixel, so the small dock portrait stays steady.
function jacketMaterial(){
  return new ShaderMaterial({
    side:DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 normalView;
      varying vec2 panel;
      varying vec3 dye;
      void main(){
        normalView=normalMatrix*normal;
        panel=uv;
        dye=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 normalView;
      varying vec2 panel;
      varying vec3 dye;
      void main(){
        vec3 n=normalize(normalView);
        if(n.z<0.)n=-n;
        float sun=dot(n,normalize(vec3(-.44,.82,.59)));
        float rim=pow(1.-max(0.,n.z),3.);
        vec2 uv=vec2(min(panel.x,1.-panel.x)*6.2831853,panel.y);
        float stitch=195.*uv.x;
        float detail=1.-smoothstep(.85,3.1,fwidth(stitch));
        float trough=abs(fract(uv.y*3.+.5)-.5);
        float seam=1.-smoothstep(.016,.052+fwidth(uv.y),trough);
        float dart=1.-smoothstep(.008,.025+fwidth(uv.x),abs(uv.x-.73+.2*uv.y));
        float edge=1.-smoothstep(.006,.026+fwidth(uv.x),abs(uv.x-.115));
        float teeth=1.-smoothstep(.023,.043+fwidth(uv.x)*.5,uv.x);
        float zip=1.-smoothstep(.054,.064+fwidth(uv.x)*.5,uv.x);
        float rib=sin(stitch*.32+2.*sin(21.*uv.y))*.026;
        vec3 cloth=dye*(.82+.45*sun+rib+.021*detail*cos(stitch-233.*uv.y));
        float gloss=pow(max(0.,dot(n,normalize(vec3(-.53,.39,.86)))),24.);
        cloth+=vec3(.12,.098,.073)*gloss+sqrt(dye)*.19*rim;
        cloth*=1.-.35*seam-.20*dart-.13*edge;
        float hem=(.5+.5*cos(stitch*.7))*smoothstep(.012,.04,trough)*(1.-smoothstep(.04,.09,trough));
        cloth+=vec3(.35,.22,.11)*hem*detail;
        vec3 metal=vec3(.16,.095,.07)*(.89+.64*cos(177.*uv.y)*detail);
        cloth=mix(cloth,vec3(.046,.029,.028),zip);
        cloth=mix(cloth,metal,teeth);
        gl_FragColor=vec4(cloth,1.);
        #include <colorspace_fragment>
      }
    `
  })
}

function winterCoat(){
  const jacket=new Group()
  const across=72, down=42
  const mesh=new BufferGeometry()
  const positions=new BufferAttribute(new Float32Array((across+1)*(down+1)*3),3)
  const indices:number[]=[]
  const dye=new Color()
  const colors=new BufferAttribute(new Float32Array(positions.count*3),3)
  const panel=new BufferAttribute(new Float32Array(positions.count*2),2)
  for(let row=0;row<=down;row++){
    const t=row/down
    const seam=(1-Math.cos(t*Math.PI*6))*.5
    dye.set(row<14?'#ff8b38':'#dc4926').multiplyScalar(.74+.26*seam)
    for(let i=0;i<=across;i++){
      const index=row*(across+1)+i
      colors.setXYZ(index,dye.r,dye.g,dye.b)
      panel.setXY(index,i/across,t)
      if(i===across||row===down)continue
      const next=index+across+1
      indices.push(index,next,index+1,next,next+1,index+1)
    }
  }
  mesh.setAttribute('position',positions)
  mesh.setAttribute('color',colors)
  mesh.setIndex(indices)
  mesh.setAttribute('uv',panel)
  jacket.add(new Mesh(mesh,jacketMaterial()))
  const pull=hoop(jacket,[0,0,0],.052,.014,'#ffecb7')
  pull.scale.y=1.48
  pull.material.metalness=.35
  const cord=ball(jacket,'#ffefcb',[0,0,0],[.024,.059,.022])
  const point=new Vector3()
  function place(angle:number,t:number,shape:number,plush:boolean){
    const latitude=Math.asin(neckline(angle))
    const y=latitude-(Math.PI/2+latitude)*t
    const section=t*3
    const quilt=Math.abs(Math.sin(section*Math.PI))**.61
    const loft=.117*quilt*(t<1/3?1.26:1)
    const stitching=.026*Math.exp(-((Math.abs(Math.sin(angle))-.65+t*.15)**2)*720)
    const radius=1.081+loft-stitching
    point.set(Math.sin(angle)*Math.cos(y),Math.sin(y),Math.cos(angle)*Math.cos(y))
    return tailor(point.multiplyScalar(radius),shape,plush)
  }
  let key=-1
  function fit(look:Look){
    const plush=look.style===0
    const nextKey=look.shape*2+Number(plush)
    if(key===nextKey)return
    key=nextKey
    for(let row=0;row<=down;row++){
      for(let i=0;i<=across;i++){
        const p=place(Math.PI*2*i/across,row/down,look.shape,plush)
        positions.setXYZ(row*(across+1)+i,p.x,p.y,p.z)
      }
    }
    positions.needsUpdate=true
    mesh.computeVertexNormals()
    mesh.computeBoundingSphere()
    const anchor=place(0,.15,look.shape,plush)
    pull.position.set(0,anchor.y+.01,anchor.z+.054)
    cord.position.set(0,anchor.y+.09,anchor.z+.048)
  }
  jacket.name='winter-jacket'
  return {jacket,fit}
}

function sunglasses(){
  const shades=new Group()
  const lenses=[]
  for(const side of [-1,1]){
    const lens=ball(shades,'#17243b',[side*.316,.073,1.083],[.278,.234,.061],.18)
    lens.material.transparent=true
    lens.material.depthWrite=false
    lenses.push(lens)
    const rim=hoop(shades,[side*.316,.073,1.096],.263,.032,ink)
    rim.scale.y=.87
    arc(shades,[[side*.574,.13,1.059],[side*.79,.106,.77],[side*.97,.06,.33]],.028,ink)
    const glint=arc(shades,[[side*.316-.159,.16,1.14],[side*.316-.124,.198,1.139],[side*.316-.062,.218,1.135]],.013,'#c9eeff')
    glint.material.emissive.set('#6c99c5')
    ball(shades,'#e6b672',[side*.576,.107,1.116],[.021,.021,.014])
  }
  arc(shades,[[-.064,.127,1.108],[0,.149,1.12],[.064,.127,1.108]],.029,ink)
  shades.name='sun-glasses'
  return {shades,lenses}
}

function waterBeads(){
  const shape=new SphereGeometry(1,12,10)
  const material=new MeshStandardMaterial({
    color:'#b0dcff',roughness:.18,transparent:true,opacity:.59,depthWrite:false
  })
  const water=new InstancedMesh(shape,material,12)
  const sparkle=new InstancedMesh(shape,new MeshStandardMaterial({color:'#fff',emissive:'#ceefff'}),12)
  const drops=new Group()
  drops.name='rain-beads'
  drops.add(water,sparkle)
  const bead=new Object3D()
  const point=new Vector3()
  // Each drop keeps its own meridian and advances down the actual surface.
  function slide(look:Look,phase:number){
    const plush=look.style===0
    for(let i=0;i<water.count;i++){
      const t=(i*.382+phase*(1+i%3)/(2*Math.PI))%1
      const latitude=1.08-t*1.52
      const angle=(i%2===0?-1:1)*(.72+.102*(i%6))
      const size=(.026+.007*(i%4))*Math.min(1,t*9,(1-t)*6)
      const radius=plush?1.056:1.008
      point.set(Math.sin(angle)*Math.cos(latitude),Math.sin(latitude),Math.cos(angle)*Math.cos(latitude))
      bead.position.copy(tailor(point.multiplyScalar(radius),look.shape,plush))
      if(plush)bead.position.y-=.036
      bead.scale.set(size,size*(1.15+.77*t),size*.86)
      bead.rotation.z=.35*point.x
      bead.updateMatrix()
      water.setMatrixAt(i,bead.matrix)
      bead.position.x-=size*.26
      bead.position.z+=size*.78
      bead.position.y+=size*.46
      bead.scale.setScalar(size*.29)
      bead.updateMatrix()
      sparkle.setMatrixAt(i,bead.matrix)
    }
    water.instanceMatrix.needsUpdate=sparkle.instanceMatrix.needsUpdate=true
  }
  return {drops,slide}
}

export function weatherGear(body:Group){
  const {jacket,fit}=winterCoat()
  const {shades,lenses}=sunglasses()
  const {drops,slide}=waterBeads()
  body.add(jacket,shades,drops)
  let opacity=0
  return (look:Look,sky:Climate,phase:number,attentive:boolean,dt:number,still:boolean)=>{
    jacket.visible=sky.cold
    if(jacket.visible)fit(look)
    drops.visible=sky.wet
    if(drops.visible)slide(look,phase)
    shades.visible=sky.sunny
    const target=attentive?.17:.92
    opacity+=(target-opacity)*(still?1:1-Math.exp(-dt*20))
    for(const lens of lenses)lens.material.opacity=opacity
  }
}
