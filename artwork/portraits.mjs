// Bake small WebGL portraits for chat history, controls and no-WebGL mode.
// npm run portraits -- chrome  (or use Playwright's installed Chromium)
import assert from 'node:assert/strict'
import {rename} from 'node:fs/promises'
import {rendererSource} from './renderer.mjs'
import {chromium} from 'playwright'
import sharp from 'sharp'

const tile = 128
const browser = await chromium.launch({channel:process.argv[2],args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('pageerror',error=>errors.push(String(error)))
  await page.addScriptTag({content:rendererSource})
  const {columns,rows,frames} = await page.evaluate(async size=>{
    const {colors,looks,styles,tempers,extras,outfits,columns,rows,portrait} = art
    const frames = []
    function collect(look,expression,climate) {
      const layers = portrait(look,expression,climate)
      for (const [layer,index] of Object.entries(layers)) {
        if (index===undefined) continue
        if (frames[index] && frames[index].layer!==layer) throw Error('Atlas overlap '+index)
        frames[index] ??= {layer,look,expression,climate,...art.placement(index)}
      }
    }
    for (const style of styles.keys()) {
      for (const shape of looks.keys()) {
        const base = {style,shape,color:0,mood:0,prop:0,outfit:0}
        for (const outfit of outfits.keys()) {
          for (const color of colors.keys()) collect({...base,outfit,color})
        }
        for (const mood of tempers.keys()) collect({...base,mood})
        for (const prop of extras.keys()) {
          collect({...base,prop})
          for (const color of colors.keys()) collect({...base,prop,color},'hearing')
        }
        for (const climate of [{cold:true},{wet:true},{sunny:true}]) collect(base,undefined,{wet:false,dark:false,cold:false,sunny:false,...climate})
        for (const action of ['thinking','working','speaking']) {
          for (const prop of [0,3,4]) collect({...base,prop},action)
        }
      }
    }

    const {scene,camera,draw} = await art.friend(false)
    const renderer = new art.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(size,size)
    const body = scene.getObjectByName('character')
    const signals = scene.getObjectByName('signals')
    const baseNames = ['body','trim','ears']
    window.bake = ({layer,look,expression,climate})=>{
      for (const child of body.children) child.visible = true
      draw({time:0,dt:0,aspect:1,still:true,climate,expression,expressionAge:3,pal:look,
        x:0,y:0,focus:0,gazeX:.5,gazeY:.5,pressure:0,brushX:0,brushY:0,brush:0,speed:0,happyAge:-1})
      signals.position.y = -.101-body.position.y
      body.position.set(0,-.101,0)
      body.scale.set(1,1,1)
      body.rotation.set(0,0,0)
      camera.top = camera.right = 1.62
      camera.left = camera.bottom = -1.62
      camera.updateProjectionMatrix()
      signals.visible = layer==='signal'
      for (const node of body.children) {
        const base = baseNames.includes(node.name)
        // The invisible head still masks the far side of the band and jacket.
        const head = layer==='body' || layer==='crown'
        const mask = base && !head && layer!=='face'
        const selected = head ? base :
          layer==='signal' ? node.name==='listening-ear' : node.name===layer
        node.visible &&= selected || mask
        if (base) node.traverse(part=>{
          part.renderOrder = mask ? -1 : 0
          if(part.material) part.material.colorWrite = !mask
        })
      }
      renderer.render(scene,camera)
      return renderer.domElement.toDataURL('image/png').split(',')[1]
    }
    return {columns,rows,frames}
  },tile*2)
  const cells = []
  const occupied = new Set()
  for (const [index,frame] of frames.entries()) {
    assert.ok(frame,'Missing tile '+index)
    const height = frame.half ? tile/2 : tile
    const left = frame.column*tile
    const top = frame.row*tile
    assert.ok(left+tile<=columns*tile && top+height<=rows*tile,'Atlas overflow '+index)
    for (let y=top; y<top+height; y+=tile/2) {
      const key = y+','+left
      assert.ok(!occupied.has(key),'Atlas collision '+index)
      occupied.add(key)
    }
    const png = Buffer.from(await page.evaluate(data=>window.bake(data),frame),'base64')
    const input = await sharp(png).resize(tile,tile).extract({left:0,top:0,width:tile,height}).png().toBuffer()
    const {channels} = await sharp(input).stats()
    assert.ok(channels[3]?.max>110,'Empty '+frame.layer+' '+index)
    cells.push({input,top,left})
  }
  assert.deepEqual(errors,[])
  const filename = 'assets/portraits.webp'
  const {size} = await sharp({create:{
    width:tile*columns,height:tile*rows,channels:4,background:'#00000000'
  }}).composite(cells).webp({quality:93,alphaQuality:97,effort:5}).toFile(filename+'.tmp')
  await rename(filename+'.tmp',filename)
  console.log(cells.length+' avatar layers, '+Math.round(size/1024)+' KiB')
} finally {
  await browser.close()
}
