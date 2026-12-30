import {WebGLRenderer} from 'three'

// A view change can replace five scenes at once. Recycle the actual canvases
// so WebKit never has to evict a live context while it collects detached ones.
const skies:WebGLRenderer[]=[]
const tiles:WebGLRenderer[]=[]
const portraits:WebGLRenderer[]=[]
const waves:WebGLRenderer[]=[]
const smallWaves:WebGLRenderer[]=[]

function createRenderer(canvas:HTMLCanvasElement,compact:boolean,wave:boolean,weather:boolean){
  const context=canvas.getContext('webgl2',{
    alpha:true,antialias:!wave,powerPreference:'low-power'
  })
  if(!context)return null
  try{
    const renderer=new WebGLRenderer({canvas,context,alpha:true})
    // Keep the backing store stable across keyboard and viewport resizes.
    // The live CSS proportions feed the camera and shaders in Stage.
    const density=compact ? .92 : Math.min(2.15,Math.max(devicePixelRatio,1.65))
    if(weather)renderer.setDrawingBufferSize(480,960,1.4)
    else renderer.setDrawingBufferSize(410,wave?300:460,density)
    return renderer
  }catch{
    return null
  }
}

export function mountRenderer(slot:HTMLElement,id:string,compact:boolean){
  const wave=id==='wave'||id==='ribbon'
  const pool=id==='weather'?skies:wave?(compact?smallWaves:waves):(compact?tiles:portraits)
  let spare=pool.pop()
  while(spare?.getContext().isContextLost()){
    spare.dispose()
    spare=pool.pop()
  }
  const element=spare?.domElement??document.createElement('canvas')
  element.className='stage'
  element.dataset.art=id
  delete element.dataset.render
  delete element.dataset.pose
  delete element.dataset.climate
  slot.append(element)
  const renderer=spare??createRenderer(element,compact,wave,id==='weather')
  if(!renderer)element.dataset.render='fallback'
  function release(){
    element.remove()
    if(!renderer)return
    renderer.debug.onShaderError=null
    renderer.renderLists.dispose()
    if(renderer.getContext().isContextLost()){
      renderer.dispose()
      return
    }
    pool.push(renderer)
  }
  return {element,renderer,release}
}
