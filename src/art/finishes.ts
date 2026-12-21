import {Color, Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry} from 'three'
import {colors, type Look} from '../companions'
import {arc, ball, ink} from './parts'

function kitten(side:number){
  const ear=new Group()
  const profile=new Shape()
  profile.moveTo(-.34,0)
  profile.quadraticCurveTo(-.18,.32,.14,.56)
  profile.quadraticCurveTo(.29,.64,.31,.47)
  profile.quadraticCurveTo(.37,.13,.31,-.08)
  profile.lineTo(-.34,0)
  function layer(fill:string,scale:number,z:number){
    const geometry=new ExtrudeGeometry(profile,{depth:.052,bevelSegments:4,bevelThickness:.062,bevelSize:.034})
    const part=new Mesh(geometry,new MeshStandardMaterial({color:fill}))
    part.scale.set(scale,scale,1)
    part.position.z=z
    ear.add(part)
    return part
  }
  layer(ink,1,-.04)
  const shell=layer('#ffdeb3',.93,0)
  layer('#ff99a3',.66,.08)
  ear.position.set(.56*side,.775,-.06)
  ear.scale.x=side
  return {ear,shell}
}

function waistcoat(){
  const group=new Group()
  const coal='#232333'
  const cream='#fff8e4'
  ball(group,coal,[0,-.696,.52],[.794,.35,.29],.82)
  ball(group,cream,[0,-.607,.779],[.362,.272,.088])
  for(const side of [-1,1]){
    ball(group,'#424257',[side*.454,-.68,.78],[.132,.389,.072]).rotation.z=-side*.78
    ball(group,'#861d36',[side*.171,-.524,.951],[.183,.139,.081]).rotation.z=side*.19
    arc(group,[[side*.069,-.547,1.017],[side*.151,-.535,1.029],[side*.212,-.504,1.021]],.010,'#5b0d1f')
    // Two upturned ends of a waxed moustache.
    arc(group,[[side*.013,-.106,1.065],[side*.077,-.12,1.071],[side*.18,-.147,1.061],
      [side*.242,-.114,1.037]],.035,'#3b2425')
    ball(group,'#372126',[side*.084,-.124,1.068],[.102,.063,.029]).rotation.z=-side*.25
  }
  ball(group,'#411120',[0,-.526,.989],[.084,.092,.068])
  ball(group,'#d8ad67',[0,-.742,.866],[.039,.039,.025])
  return group
}

export function finishes(body:Group) {
  const anime=new Group()
  const comic=new Group()
  const clay=new Group()
  const suit=waistcoat()
  const ears=[kitten(-1),kitten(1)]
  const buns:ReturnType<typeof ball>[]=[]
  for(const side of [-1,1]){
    const cheek=ball(anime,'#ff838a',[side*.521,-.103,.833],[.142,.055,.022])
    cheek.rotation.z=side*.12
    for(let i=0;i<3;i++){
      const x=side*(.45+i*.07)
      arc(anime,[[x,-.128,.862],[x+.017,-.094,.865],[x+.025,-.065,.857]],.011,'#f55277')
    }
    arc(comic,[[side*.51,-.175,.85],[side*.573,-.113,.85],[side*.612,-.056,.835]],.017,ink)
    arc(comic,[[side*.582,-.2,.82],[side*.629,-.154,.818],[side*.675,-.109,.794]],.014,ink)
    buns.push(ball(clay,'#fff',[side*.663,.685,-.15],[.345,.31,.275],.88))
    ball(clay,'#f4af99',[side*.681,.697,.082],[.186,.154,.052],.84)
    ball(clay,'#fc7f74',[side*.516,-.105,.789],[.144,.099,.063],.72)
    for(let k=0;k<3;k++){
      ball(clay,'#ffdebd',[side*(.475+.05*k),-.101+(k%2?-.021:.017),.849],[.014,.014,.009])
    }
  }
  anime.add(...ears.map(e=>e.ear))
  for(const group of [comic,anime,suit,clay])group.name='trim'
  body.add(comic,anime,suit,clay)
  const hue=new Color()
  return (look:Look,beat:number,hearing:boolean)=>{
    comic.visible=look.style===1
    anime.visible=look.style===2
    suit.visible=look.style===3
    clay.visible=look.style===4
    if(!anime.visible&&!clay.visible)return
    hue.set(colors[look.color].ink)
    const covered=[2,3,6].includes(look.prop)
    for(const [i,{ear,shell}] of ears.entries()){
      const side=i*2-1
      ear.position.x=side*(covered?.67:.56)
      ear.rotation.z=side*((hearing?-.22:-.03)+.075*Math.sin(beat*2+side))
      shell.material.color.copy(hue)
      buns[i].material.color.copy(hue)
    }
  }
}
