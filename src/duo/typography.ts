// Some WebKit builds advance variable glyphs correctly but paint every weight
// with the font’s thinnest outline. Detect the painted result, not the browser.
export async function checkPersianWeight(){
  try{
    const sample='سلام'
    const faces=await document.fonts.load('600 36px IRANYekanXVF',sample)
    if(!faces.length)return
    const canvas=document.createElement('canvas')
    canvas.width=144
    canvas.height=64
    const pen=canvas.getContext('2d',{willReadFrequently:true})
    if(!pen)return
    const ink=(weight:number)=>{
      pen.clearRect(0,0,canvas.width,canvas.height)
      pen.font=weight+' 36px IRANYekanXVF'
      pen.textAlign='center'
      pen.fillText(sample,72,42)
      const pixels=pen.getImageData(0,0,canvas.width,canvas.height).data
      let sum=0
      for(let alpha=3;alpha<pixels.length;alpha+=4)sum+=pixels[alpha]
      return sum
    }
    if(ink(850)<ink(100)*1.25)document.documentElement.classList.add('thin-glyphs')
  }catch{
    // Keep native rendering if font loading or pixel reads are unavailable.
  }
}
