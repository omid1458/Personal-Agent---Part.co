import {outfitIndex, type Look} from '../companions'
import type {Climate} from './climate'
import {protectedLook, type Expression} from './expression'

// Only the crown changes with a hat. Pack two upper halves per square,
// keeping the collar and pressed fleece independent of headwear.
export const columns = 32
export const rows = 32
const variations = 6*6 // silhouettes × dyes
const pressed = 5*variations
const faces = pressed + 3*variations
const tailoring = faces + 5*7
const props = tailoring + 5*6*3
const cues = props + 2 + 5*5*6
const weather = cues + 144 + 7
// The fuzzy and smooth head blocks each have six fitted coats and raindrop
// patterns. The sunglasses sit at the same bridge across all silhouettes.
const crowns = weather + 12 + 12 + 1

export function placement(index:number) {
  if (index < crowns) return {column:index%columns, row:Math.floor(index/columns), half:false}
  const tile = index-crowns
  const row = Math.ceil(crowns/columns) + Math.floor(tile/columns)/2
  return {column:tile%columns,row,half:true}
}

function crown({prop,style,shape,color}:Look) {
  const offset = shape*6+color
  if (prop===3 || prop===6) {
    const hat = prop===3 ? 0 : 1
    return crowns+(hat*5+style)*variations+offset
  }
  if (prop===2 && style!==0 && style!==3) {
    const ears = [1,2,4].indexOf(style)
    return crowns+(10+ears)*variations+offset
  }
}

function accessory({style,prop,shape}:Look) {
  if (!prop) return
  if (prop===1 || prop===7) return props+Number(prop===7)
  // The head and both ears occlude the back parts of each accessory.
  return props+2+(prop-2)*30+style*6+shape
}

function signal({style,shape,prop,color}:Look, cue?:Expression) {
  const naturalEars = style!==0 && style!==3
  const leftTrim = prop===4 || prop===5
  const tall = naturalEars || prop===3 || prop===6
  if (cue==='hearing') {
    if (naturalEars) return cues+144
    return cues+Number(style===3)*72+Number(prop===2)*36+shape*6+color
  }
  if (cue==='thinking') return cues+145+(leftTrim ? 2 : Number(tall))
  if (cue==='working') return cues+148+Number(leftTrim)
  if (cue==='speaking') return cues+150
}

export function portrait(look:Look, expression?:Expression, climate?:Climate) {
  const {style,shape,color} = look
  const outfit = climate?.cold ? 0 : outfitIndex(look)
  const fit = Number(style!==0)*6+shape
  const sunny = climate?.sunny && !protectedLook(expression) && expression!=='reading' && expression!=='listening' && expression!=='composing' && expression!=='hearing'
  const base = style===0 && outfit>0 ? pressed+(outfit-1)*variations : style*variations
  const cue = signal(look,expression)
  let mood = look.mood
  if (expression==='peek') mood=5
  if (expression==='delight'||expression==='welcome') mood=2
  if (expression==='reading'||expression==='listening'||(expression==='ready'&&mood===3)||cue!==undefined) mood=1
  return {
    body:base+shape*6+color,
    crown:crown(look),
    tailoring:outfit ? tailoring+style*18+shape*3+outfit-1 : undefined,
    face:protectedLook(expression)&&expression!=='peek' ? undefined : faces+style*7+mood,
    accessory:sunny&&(look.prop===1||look.prop===7)?undefined:accessory(look),
    'winter-jacket':climate?.cold ? weather+fit : undefined,
    'rain-beads':climate?.wet ? weather+12+fit : undefined,
    'sun-glasses':sunny ? weather+24 : undefined,
    signal:cue
  }
}
