import {useId,useLayoutEffect,useRef} from 'react'

// The red and green channels encode where each point on the curved edge
// samples the scrolling content. Neutral grey preserves the flat centre.
function roundedRim(width:number,height:number,radius:number){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const context=canvas.getContext('2d')
  if(!context)return
  const map=context.createImageData(width,height)
  const edge=Math.min(radius*.55,17)
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const dx=x+.5-Math.max(radius,Math.min(width-radius,x+.5))
      const dy=y+.5-Math.max(radius,Math.min(height-radius,y+.5))
      const distance=Math.hypot(dx,dy)
      const depth=Math.min(1,Math.max(0,radius-distance)/edge)
      const bend=-Math.sin(Math.sqrt(depth)*Math.PI)*124/Math.max(1,distance)
      const i=4*(width*y+x)
      map.data[i]=128+dx*bend
      map.data[i+1]=128+dy*bend
      map.data[i+3]=255
    }
  }
  context.putImageData(map,0,0)
  return canvas.toDataURL()
}

// WebKit uses the CSS material. On engines that support SVG backdrop
// filters, refresh the edge map once the dock has settled after a resize.
export function GlassRim(){
  const id='glass-'+useId().replace(/[^a-z0-9-]/gi,'')
  const image=useRef<SVGFEImageElement>(null)
  useLayoutEffect(()=>{
    const picture=image.current!
    const host=picture.ownerSVGElement?.parentElement
    if(!host||!CSS.supports('backdrop-filter','url(#'+id+')')||
      CSS.supports('-webkit-touch-callout','none')||CSS.supports('-moz-appearance','none'))return
    let timer=0
    function measure(){
      if(!host||!host.clientWidth||!host.clientHeight)return
      const {clientWidth:width,clientHeight:height}=host
      const corner=parseFloat(getComputedStyle(host).borderTopLeftRadius)
      const data=roundedRim(width,height,Math.min(corner,width/2,height/2))
      if(!data)return
      picture.setAttribute('href',data)
      host.style.setProperty('--optical-surface','var(--dock-filter) url(#'+id+')')
    }
    const observer=new ResizeObserver(()=>{
      window.clearTimeout(timer)
      timer=window.setTimeout(measure,80)
    })
    observer.observe(host)
    return ()=>{
      observer.disconnect()
      window.clearTimeout(timer)
      host.style.removeProperty('--optical-surface')
    }
  },[id])
  return <svg className="rim-optics" width="0" height="0" aria-hidden focusable="false">
    <filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feImage ref={image} width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="19" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </svg>
}
