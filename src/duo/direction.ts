type Direction='rtl'|'ltr'
type KeyboardSource=Partial<EventTarget>&{
  getLayoutMap:()=>Promise<ReadonlyMap<string,string>>
}
let leading:Direction='rtl'

// Never assume an English keyboard from the browser UI language. Anchor
// mixed paragraphs to their first actual letter, including after a paste.
export function textDirection(value:string):Direction{
  const first=value.match(/\p{L}/u)?.[0]
  if(!first)return leading
  return /\p{Script=Latin}/u.test(first)?'ltr':'rtl'
}

function isTextField(field:EventTarget|null):field is HTMLInputElement|HTMLTextAreaElement{
  return (field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement)&&field.matches('.duo [dir]')
}

export function trackTypingDirection(){
  const keyboard=(navigator as Navigator&{keyboard?:KeyboardSource}).keyboard
  let version=0
  function sync(event:Event){
    const field=event.target
    if(!isTextField(field))return
    let direction=textDirection(field.value)
    if(event instanceof KeyboardEvent||event instanceof InputEvent&&event.type==='beforeinput'){
      const key=event instanceof KeyboardEvent
      if(key&&(event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1))return
      const next=key?event.key:event.data
      if(!next)return
      const start=field.selectionStart??field.value.length
      if(/\p{L}/u.test(field.value.slice(0,start)))return
      direction=textDirection(next+field.value.slice(field.selectionEnd??start))
    }
    if(field.dir!==direction)field.dir=direction
  }
  async function layoutChanged(){
    if(!keyboard?.getLayoutMap)return
    const reading=++version
    try{
      const map=await keyboard.getLayoutMap()
      if(reading!==version)return
      const letter=map.get('KeyA')
      if(!letter||!/^\p{L}$/u.test(letter))return
      leading=textDirection(letter)
      const field=document.activeElement
      if(isTextField(field)&&!field.value.match(/\p{L}/u)&&field.dir!==leading){
        field.dir=leading
        field.dispatchEvent(new Event('ava-caret'))
      }
    }catch{/* Character events remain available in restricted webviews. */}
  }
  // On touchscreens a hardware map can disagree with the soft keyboard.
  // Read before focus only for hardware; beforeinput covers mobile and IMEs.
  function readHardware(){
    if(!navigator.maxTouchPoints)void layoutChanged()
  }
  const events=['keydown','beforeinput','input','compositionend','focusin','focusout','keyup']
  for(const name of events)document.addEventListener(name,sync,true)
  readHardware()
  window.addEventListener('focus',readHardware)
  keyboard?.addEventListener?.('layoutchange',layoutChanged)
  return ()=>{
    version++
    leading='rtl'
    for(const name of events)document.removeEventListener(name,sync,true)
    window.removeEventListener('focus',readHardware)
    keyboard?.removeEventListener?.('layoutchange',layoutChanged)
  }
}
