import assert from 'node:assert/strict'
import {chromium, webkit} from 'playwright'
import {rendererSource} from '../artwork/renderer.mjs'

// Test the animated meshes. A screenshot of the static fallback cannot catch
// a bad socket, or a few fibres crossing a lapel as the head turns.
async function measure() {
  const size = 448
  const renderer = new art.WebGLRenderer({alpha:true, antialias:true})
  renderer.setSize(size,size)
  const gl = renderer.getContext()
  const rig = await art.friend(false)
  const {scene,camera} = rig
  const body = scene.getObjectByName('character')
  const jacket = body.getObjectByName('tailoring')
  const skins = body.children.filter(node => node.name==='body')
  const hair = skins.find(node => node.geometry.attributes.fiber.count > 80000)
  const skin = skins.find(node => node.material===hair.material && node!==hair)
  const uniforms = hair.material.uniforms
  const frame = {
    aspect:1, time:0, dt:1/24, x:0, y:0, focus:0, gazeX:.5, gazeY:.47,
    pressure:0, brush:0, brushX:0, brushY:0, speed:0, happyAge:-1,
    expression:'idle', expressionAge:2, still:false
  }

  function pose(pal, overrides={}) {
    rig.draw({...frame,...overrides,pal:{color:2,prop:0,mood:1,...pal}})
  }

  function pixels() {
    renderer.render(scene,camera)
    const rgba = new Uint8Array(size*size*4)
    gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    return rgba
  }

  // Flood the alpha mask from the centre of the face. The rolled rims and
  // the fitted suit must join the body even at maximum ear flex.
  function detachedPixels(image) {
    const center = (size/2)*size + size/2
    const queue = new Uint32Array(size*size)
    const alpha = i => image[4*i+3] > 64
    if (!alpha(center)) throw Error('The rendered character has no centre')
    queue[0] = center
    image[4*center+3] = 0
    const steps = [1,-1,size,-size]
    let length = 1
    for (let k=0; k<length; k++) {
      for (const step of steps) {
        const i = queue[k]+step
        if (!alpha(i)) continue
        queue[length++] = i
        image[4*i+3] = 0
      }
    }
    let rest = 0
    for (let i=0; i<size*size; i++) if (alpha(i)) rest++
    return rest
  }

  scene.getObjectByName('signals').visible = false
  let joins = 0
  for (const style of [1,2,4]) {
    for (const shape of art.looks.keys()) {
      for (const outfit of art.outfits.keys()) {
        for (const prop of [0,2,3,6]) {
          pose({style,shape,outfit,prop},{expression:'hearing',time:shape+.2,dt:.5})
          const ears = body.getObjectByName('ears')
          const pinnae = ears.children.filter(ear => ear.visible)
          if (!ears.visible || pinnae.length!==2 || jacket.visible!==Boolean(outfit)) {
            throw Error('Missing ears or incorrect outfit')
          }
          const loose = detachedPixels(pixels())
          if (loose > 12) throw Error(JSON.stringify({style,shape,outfit,prop,loose}))
          joins++
        }
      }
    }
  }

  // Render skin depth only, then repeat with hair. Pixels that disappear
  // inside the cloth mask are strands obscuring the garment. Omit a 2 px
  // antialiased edge. The unrestrained pass is a positive control.
  function compare(mask, dressed, free) {
    const solid = i => mask[4*i+3]===255
    const offsets = [-2,2,-size*2,size*2,-2*size+2,2*size-2,2*size+2,-2*size-2]
    let area=0, spill=0, control=0
    for (let i=0; i<size*size; i++) {
      if (!solid(i) || !offsets.every(step => solid(i+step))) continue
      area++
      if (dressed[4*i+3]<224) spill++
      if (free[4*i+3]<224) control++
    }
    return {area,spill,control}
  }

  const trials = []
  skin.renderOrder = hair.renderOrder = -10
  skin.material.colorWrite = false
  for (const shape of art.looks.keys()) {
    for (let outfit=1; outfit<art.outfits.length; outfit++) {
      for (const [i,yaw] of [-.47,0,.47].entries()) {
        pose({style:0,shape,outfit},{
          time:.37+shape*.9+outfit,pressure:i===1?0:.6,brush:1,
          brushX:i*.38-.38,brushY:.12,speed:i-1
        })
        for (const node of body.children) node.visible = [skin,hair,jacket].includes(node)
        body.scale.setScalar(1)
        body.position.set(0,-.074,0)
        body.rotation.set([.21,-.14,.11][i],yaw,.11*(1-i))
        camera.top = camera.right = 1.56
        camera.bottom = camera.left = -1.56
        camera.updateProjectionMatrix()
        if (!uniforms.neckline.value.image.data.every(Number.isFinite)) throw Error('Invalid collar')
        hair.visible = false
        const mask = pixels()
        hair.visible = true
        const dressed = pixels()
        uniforms.dressed.value = 0
        const free = pixels()
        trials.push({shape,outfit,yaw,...compare(mask,dressed,free)})
      }
    }
  }
  pose({style:0,shape:3,outfit:2})
  const release = []
  for (let i=0; i<18; i++) {
    release.push(uniforms.dressed.value)
    pose({style:0,shape:3,outfit:0},{dt:1/30})
  }
  pose({style:0,shape:2,outfit:1})
  pose({style:0,shape:2,outfit:0},{still:true})
  return {joins,trials,release,still:uniforms.dressed.value,glError:gl.getError()}
}

const engine = process.argv[2] || 'chrome'
assert.ok(['chrome','chromium','webkit'].includes(engine))
const browser = engine==='webkit' ? await webkit.launch() : await chromium.launch({
  channel:engine==='chrome' ? 'chrome' : undefined,
  args:['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console',message => {if (message.type()==='error') errors.push(message.text())})
  await page.addScriptTag({content:rendererSource})
  const {joins,trials,release,still,glError} = await page.evaluate(measure)
  assert.deepEqual(errors,[])
  assert.equal(glError,0)
  assert.ok(release.every((value,i) => i===0 ? value===1 : value<release[i-1]))
  assert.ok(release.at(-1)<.002)
  assert.equal(still,0)
  for (const trial of trials) {
    const {area,control,spill} = trial
    assert.ok(area>7000 && control>70 && spill/area<.0005,JSON.stringify(trial))
  }
  const total = key => trials.reduce((sum,t) => sum+t[key],0)
  console.log(engine,browser.version(),{joins,trials:trials.length,
    area:total('area'),spill:total('spill'),control:total('control')})
} finally {
  await browser.close()
}
