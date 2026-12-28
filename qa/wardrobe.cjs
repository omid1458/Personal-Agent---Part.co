const assert = require('node:assert/strict')
const sharp = require('sharp')
const { phones,base, welcome, create} = require('./journey.cjs')

// A masked crown can paint over the jacket and eyes even when every
// expected layer exists. Compare the actual pixels below the brim.
async function centerPixels(hero) {
  const image = await hero.screenshot()
  return sharp(image).resize(160,160,{fit:'contain'})
    .extract({left:56,top:76,width:48,height:48}).removeAlpha().raw().toBuffer()
}

module.exports = async function wardrobe(browser) {
  const id = 16
  for (const [width, height] of phones) {
    const page = await base(browser,width,height,{hasTouch:true,reducedMotion:'reduce'})
    const find = selector => page.locator(selector)
    const tab = key => find('[data-trait='+key+']').tap()
    const pick = (key,n) => find('.choices.'+key+' button').nth(n).tap()
    const chosen = key => find('.choices.'+key+' [aria-pressed=true]').getAttribute('aria-label')
    const layers = () => find('.header-portrait .render-layer').evaluateAll(nodes =>
      nodes.map(el => el.style.backgroundPosition))
    const clothes = ['بدون لباس','مخمل یشمی','کت سرمه‌ای','بافت شتری']
    async function settings() {
      await find('.open-profile').tap()
      await find('[data-pref=appearance]').tap()
      await tab('outfit')
    }
    const errors = []
    page.on('pageerror',error => errors.push(error.message))
    try {
      page.setDefaultTimeout(15000)
      if (width === 390) {
        await page.addInitScript(() => {
          const original = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function(type,...args) {
            return type.includes('webgl') ? null : original.call(this,type,...args)
          }
        })
      }
      await welcome(page,id)
      assert.equal(await find('.start-direct').innerText(), 'رد کردن تور آموزشی')
      await find('.start-direct').tap()
      await find('.dashboard').waitFor()
      assert.equal(await find('.new-agent,.tour-tip').count(),0)
      await find('[data-tab=agent]').tap()
      await find('.new-agent h2:focus').waitFor()
      await page.keyboard.press('Escape')
      await find('.conversation[data-empty=true][data-home=true]').waitFor()
      await find('[data-tab=inbox]').tap()
      assert.equal(await find('.history-item,.start-agent').count(),0)
      await find('.new-chat').tap()
      await tab('shape')
      await pick('shape',3)
      await tab('outfit')
      assert.equal(await chosen('outfit'),clothes[0])
      await pick('outfit',2)
      for (const style of [1,2,3,4,0]) {
        await tab('style')
        await pick('style',style)
        await tab('outfit')
        assert.equal(await chosen('outfit'),clothes[2])
        for (const outfit of [0,1,3,2]) {
          await pick('outfit',outfit)
          assert.equal(await chosen('outfit'),clothes[outfit])
          const fallback = find('.studio-hero .render-layer')
          assert.equal(await fallback.count(),outfit ? 3 : 2)
        }
        await tab('prop')
        const hero = find('.studio-hero .still-pal')
        const reference = width === 390 ? await centerPixels(hero) : null
        for (const prop of [3,6,2]) {
          await pick('prop',prop)
          const trimmed = prop !== 2 || [1,2,4].includes(style)
          assert.equal(await hero.locator('[data-crop=crown]').count(),Number(trimmed))
          assert.equal(await hero.locator('[data-crop=lower]').count(),Number(trimmed))
          if (reference) {
            const pixels = await centerPixels(hero)
            const difference = pixels.reduce((sum,v,i) => sum + Math.abs(v-reference[i]),0)
            assert.ok(difference / pixels.length < 3,
              'Face or jacket obscured for style '+style+' and accessory '+prop)
          }
        }
        await pick('prop',0)
      }
      await create(page,'چکاوک')
      const original = await layers()
      assert.equal(original.length,3)
      await settings()
      assert.equal(await chosen('outfit'),clothes[2])
      await pick('outfit',3)
      await tab('style')
      await pick('style',2)
      await find('.profile-cancel').tap()
      assert.deepEqual(await layers(),original)
      await settings()
      assert.equal(await chosen('outfit'),clothes[2])
      await pick('outfit',3)
      await find('.profile-save').tap()
      assert.notDeepEqual(await layers(),original)
      await settings()
      assert.equal(await chosen('outfit'),clothes[3])
      await find('.reset-look').tap()
      assert.equal(await chosen('outfit'),clothes[2])
      await find('.profile-save').tap()
      assert.deepEqual(await layers(),original)
      await find('.open-history').tap()
      await find('.new-chat').tap()
      await tab('outfit')
      assert.equal(await chosen('outfit'),clothes[0])
      assert.deepEqual(errors,[])
      console.log('V'+id+' independent clothing, cancel, save, reset and fresh agent passed')
    } finally {
      await page.close()
    }
  }
}
