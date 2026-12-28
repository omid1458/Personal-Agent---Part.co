import {AdditiveBlending, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial,
  Shape, ExtrudeGeometry} from 'three'
import {arc,ball,ink} from './parts'
import type {performanceCue} from './expression'
import type {Look} from '../companions'

type Pose=ReturnType<typeof performanceCue>

function heart() {
  const shape=new Shape()
  shape.moveTo(0,-.116)
  shape.bezierCurveTo(-.25,.04,-.071,.176,0,.066)
  shape.bezierCurveTo(.071,.176,.25,.04,0,-.116)
  const geometry=new ExtrudeGeometry(shape,{depth:.021,bevelSize:.009,bevelThickness:.009,bevelSegments:4})
  return new Mesh(geometry,new MeshStandardMaterial({color:'#e11154',roughness:.18}))
}

function createEye(face:Group,side:number){
  const socket=new Group()
  socket.position.set(.307*side,.065,.98)
  face.add(socket)
  const pupil=new Group()
  socket.add(pupil)
  const oval=ball(pupil,'#16121a',[0,0,0],[.066,.098,.061],.23)
  const point=ball(pupil,'#fff9e9',[-.018,.036,.058],[.016,.019,.01])
  point.material.emissive=new Color('#ffffff')
  const catchlight=ball(pupil,'#ccedff',[.023,-.022,.057],[.012,.013,.008])
  catchlight.material.emissive.set('#ffffff')
  const shine=new Mesh(new PlaneGeometry(.49,.49),new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,
    uniforms:{brightness:{value:0}},
    vertexShader:`
      varying vec2 point;
      void main(){
        point=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 point;
      uniform float brightness;
      void main(){
        vec2 q=abs(point);
        float star=exp(-1300.*q.x*q.y-12.*length(q));
        float bloom=exp(-22.*dot(q,q));
        gl_FragColor=vec4(1.,.92,.72,brightness*(2.*star+.24*bloom));
      }`
  }))
  shine.position.set(-.018,.034,.073)
  pupil.add(shine)
  const lid=arc(socket,[[-.106,.016,.04],[-.049,-.023,.055],[.03,-.027,.055],[.106,.016,.04]],.022,ink)
  const lash=arc(socket,[[side*.071,-.01,.039],[side*.11,-.01,.034],[side*.135,.003,.032]],.012,ink)
  const happy=arc(socket,[[-.083,-.022,.013],[0,.05,.02],[.083,-.022,.013]],.027,'#20151c')
  const brow=arc(socket,[[-.073,.16,.018],[0,.178,.01],[.073,.149,.017]],.021,'#251a22')
  const blush=heart()
  blush.position.z=.036
  socket.add(blush)
  const white=ball(socket,'#fff9f0',[0,0,-.011],[.14,.176,.043])
  const iris=ball(pupil,'#6d67a9',[0,-.022,.03],[.084,.093,.041])
  const inner=ball(pupil,'#1b1333',[0,.002,.049],[.062,.081,.039])
  const gleam=ball(pupil,'#fff',[-.029,.058,.094],[.028,.028,.011])
  gleam.material.emissive.set('#ffffff')
  const liner=arc(socket,[[side*-.114,.063,.029],[side*-.035,.13,.047],[side*.091,.137,.04],
    [side*.151,.156,.013]],.017,ink)
  return (look:Look,x:number,y:number,blink:number,pose:Pose,light:number)=>{
    const {mood,style}=look
    const anime=style===2
    const comic=style===1
    const expressive=!pose.attention&&!pose.closed
    const heartEyes=mood===4&&expressive
    const wink=(mood===5&&expressive)||pose.wink
    const peek=pose.peek*side>0
    const shut=(pose.closed&&!peek)||(wink&&side===1)
    const crescent=mood===2&&pose.glint===0&&expressive
    const startled=mood===6&&expressive
    pupil.visible=!shut&&!crescent&&!heartEyes
    lid.visible=lash.visible=shut
    happy.visible=!shut&&crescent
    blush.visible=heartEyes&&!shut
    blush.rotation.z=-side*.13
    white.visible=pupil.visible&&(comic||startled)
    liner.visible=anime&&pupil.visible
    iris.visible=inner.visible=gleam.visible=anime
    catchlight.visible=pose.glint>0||pose.size>1||anime
    shine.visible=pose.glint>0
    shine.material.uniforms.brightness.value=pose.glint*light
    shine.position.z=anime?.112:.083
    point.scale.setScalar(.016+pose.glint*.017)
    point.position.z=anime?.091:.057
    catchlight.position.z=anime?.098:.055
    pupil.scale.setScalar(Math.min(anime?1.18:1.55,pose.size))
    oval.position.z=anime?-.009:comic||startled?.022:0
    oval.scale.set(anime?.114:style===4?.082:.066,
      anime?.142:mood===0?.066:mood===3?.079:startled?.073:.101,.061)
    if(peek){
      socket.scale.y=.19+Math.abs(pose.peek)*.56
      pupil.position.set(-side*.033,-.044,0)
    }else{
      socket.scale.y=shut?1:(1-blink*.93)*(1-.065*Math.max(0,y))
      pupil.position.set(x*(anime?.027:.052),-y*.048,0)
    }
    happy.rotation.z=side*.13
    const tailored=style===3
    brow.visible=!shut&&(tailored||mood===3||mood===1||startled||pose.brows>0)
    const tilt=mood===3?.43:mood===1?-.22:-.03
    brow.rotation.z=side*(tilt-pose.brows*.25)
    brow.position.y=(startled?.098:anime||comic?.066:0)+pose.brows*(side===1?.069:.022)-.022*y
    brow.scale.x=tailored?1.24:mood===1&&side===-1?.69:1
    brow.scale.y=tailored?1.27:mood===1&&side===-1?.86:1
  }
}

export function face(body:Group) {
  const head=new Group()
  head.name='face'
  body.add(head)
  const eyes=[createEye(head,-1),createEye(head,1)]
  const grin=arc(head,[[-.081,-.124,1.01],[0,-.166,1.015],[.081,-.124,1.01]],.019,ink)
  const snout=ball(head,ink,[0,-.145,1.023],[.036,.044,.019])
  const tongue=ball(head,'#ff848e',[0,-.185,1.041],[.043,.021,.006])
  const flat=arc(head,[[-.06,-.154,1.011],[0,-.151,1.021],[.068,-.152,1.01]],.018,ink)
  return (look:Look,pose:Pose,x:number,y:number,blink:number,light:number,pressure:number)=>{
    head.position.z=look.style===0?0:-.091
    eyes.forEach(update=>update(look,x,y,blink,pose,light))
    const {mood}=look
    const speech=pose.speech
    const excited=pose.smile===1
    const solemn=mood===3&&!pose.attention&&!excited&&pose.smile<=.6
    const open=excited||pose.pondering||speech>0
    const startled=mood===6&&!pose.attention
    const playful=mood===5&&!pose.attention
    flat.visible=solemn&&!open
    grin.visible=!solemn&&!startled&&!open&&(mood!==0||pressure>.39||pose.smile>0)
    grin.scale.x=pose.smile>0?.7+pose.smile*.72:1
    grin.rotation.z=playful?-.18:0
    snout.visible=open||startled
    const height=speech?.019+.086*speech:excited?.069:startled?.078:.041
    snout.position.y=-.154
    snout.scale.set(speech?.083+.036*speech:excited?.103:startled?.064:.033,height,.018)
    tongue.visible=excited||speech>.37||(playful&&!pose.pondering)
    tongue.position.set(playful?.02:0,-.159-height*.5,1.042)
    tongue.scale.set(.045,playful?.046:height*.32,.006)
  }
}
