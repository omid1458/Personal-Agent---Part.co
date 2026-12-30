import {Group} from 'three'
import type {Look} from '../companions'
import {arc, ball, ink} from './parts'

export function finishes(body:Group) {
  const anime=new Group()
  const comic=new Group()
  const clay=new Group()
  for(const side of [-1,1]){
    const cheek=ball(anime,'#ff838a',[side*.521,-.103,.833],[.142,.055,.022])
    cheek.rotation.z=side*.12
    for(let i=0;i<3;i++){
      const x=side*(.45+i*.07)
      arc(anime,[[x,-.128,.862],[x+.017,-.094,.865],[x+.025,-.065,.857]],.011,'#f55277')
    }
    arc(comic,[[side*.51,-.175,.85],[side*.573,-.113,.85],[side*.612,-.056,.835]],.017,ink)
    arc(comic,[[side*.582,-.2,.82],[side*.629,-.154,.818],[side*.675,-.109,.794]],.014,ink)
    ball(clay,'#fc7f74',[side*.516,-.105,.789],[.144,.099,.063],.72)
    for(let k=0;k<3;k++){
      ball(clay,'#ffdebd',[side*(.475+.05*k),-.101+(k%2?-.021:.017),.849],[.014,.014,.009])
    }
  }
  for(const group of [comic,anime,clay])group.name='trim'
  body.add(comic,anime,clay)
  return (look:Look)=>{
    comic.visible=look.style===1
    anime.visible=look.style===2
    clay.visible=look.style===4
  }
}
