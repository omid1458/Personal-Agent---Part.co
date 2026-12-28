type Direction='rtl'|'ltr'
type KeyboardSource=Partial<EventTarget>&{
  getLayoutMap:()=>Promise<ReadonlyMap<string,string>>
}
let leading:Direction='rtl'
let composing:HTMLInputElement|HTMLTextAreaElement|undefined

// Never assume an English keyboard from the browser UI language. Anchor
// mixed paragraphs to their first actual letter, including after a paste.
export function textDirection(value:string):Direction{
  const first=value.match(/\p{L}/u)?.[0]
  if(!first)return leading
  if(!/\p{Script=Latin}/u.test(first))return 'rtl'
  // Some Persian IMEs first expose a provisional Latin syllable to React.
  if(composing?.value===value&&composing.dir==='rtl')return 'rtl'
  return 'ltr'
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
    if(event.type==='compositionstart'){
      composing=field
      return
    }
    if(event.type==='compositionend'||event.type==='focusout')composing=undefined
    if(event.type==='focusout'){
      version++
      if(!field.value)field.dir='rtl'
      return
    }
    let direction=textDirection(field.value)
    // Browser key codes can describe US hardware while an IME is inserting
    // Persian. Use the actual replacement string before native caret paint.
    if(event instanceof InputEvent&&event.type==='beforeinput'){
      if(!event.data||event.defaultPrevented)return
      const start=field.selectionStart??field.value.length
      if(/\p{L}/u.test(field.value.slice(0,start)))return
      direction=textDirection(event.data+field.value.slice(field.selectionEnd??start))
      if(event.isComposing&&field.dir==='rtl'&&direction==='ltr')return
    }
    if(event.type==='input'||event.type==='compositionend'){
      version++
      if(direction==='rtl')leading='rtl'
    }
    if(field.dir!==direction)field.dir=direction
  }
  async function layoutChanged(){
    // A soft keyboard has no reliable layout map. Some hybrid devices even
    // dispatch layoutchange for a disconnected physical keyboard.
    if(navigator.maxTouchPoints||!keyboard?.getLayoutMap)return
    const reading=++version
    const field=document.activeElement
    try{
      const map=await keyboard.getLayoutMap()
      if(reading!==version||field!==document.activeElement)return
      const letter=map.get('KeyA')
      if(!letter||!/^\p{L}$/u.test(letter))return
      leading=textDirection(letter)
      if(isTextField(field)&&!/\p{L}/u.test(field.value)&&field.dir!==leading){
        field.dir=leading
        field.dispatchEvent(new Event('ava-caret'))
      }
    }catch{/* Character events cover browsers with restricted layout access. */}
  }
  function reset(){
    version++
    leading='rtl'
    const field=document.activeElement
    if(isTextField(field)&&!field.value){
      field.dir='rtl'
      field.dispatchEvent(new Event('ava-caret'))
    }
  }
  // An initial getLayoutMap() often reports the browser's default US layout.
  // Change an empty Persian field only on an explicit layout switch.
  const events=['beforeinput','input','compositionstart','compositionend','focusin','focusout']
  for(const name of events)document.addEventListener(name,sync,true)
  window.addEventListener('focus',reset)
  keyboard?.addEventListener?.('layoutchange',layoutChanged)
  return ()=>{
    version++
    leading='rtl'
    composing=undefined
    for(const name of events)document.removeEventListener(name,sync,true)
    window.removeEventListener('focus',reset)
    keyboard?.removeEventListener?.('layoutchange',layoutChanged)
  }
}
