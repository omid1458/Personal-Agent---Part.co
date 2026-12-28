const assert = require('node:assert/strict')
const { base, preview, convo } = require('./journey.cjs')

// A correct input direction can still paint one frame facing the previous
// caret. Observe the first head transform sent to WebGL after each edit.
function observeHead() {
  const gl = WebGL2RenderingContext.prototype
  const locate = gl.getUniformLocation
  const upload = gl.uniformMatrix4fv
  const matrices = new WeakSet()
  gl.getUniformLocation = function (program, name) {
    const location = locate.apply(this, arguments)
    if (location && name === 'modelViewMatrix') matrices.add(location)
    return location
  }
  gl.uniformMatrix4fv = function (location, transpose, matrix) {
    if (window.measureTurn && matrices.has(location) && this.canvas === window.trackedAvatar) {
      // The unshifted head in art/friend.ts sits six units from the camera.
      // Ignore the smaller offset meshes for the eyes, clothes and props.
      if (Math.abs(matrix[14] + 6) < 0.00001 && matrix[10] > 0.65 && matrix[10] <= 1.01) {
        window.firstTurn = matrix[8]
        window.measureTurn = false
      }
    }
    return upload.apply(this, arguments)
  }
}

module.exports = async function gaze(browser) {
  const page = await base(browser, 390, 844, {
    hasTouch: true, locale: 'fa-IR', reducedMotion: 'no-preference'
  })
  page.setDefaultTimeout(10000)
  async function check(field, avatar, text, direction) {
    await page.locator(field).evaluate((input, { avatar, text }) => {
      window.trackedAvatar = document.querySelector(avatar)
      window.measureTurn = true
      input.focus()
      if (text === undefined) return
      input.select()
      const event = { data: text, inputType: text ? 'insertText' : 'deleteContentBackward', bubbles: true }
      input.dispatchEvent(new InputEvent('beforeinput', { ...event, cancelable: true }))
      const prototype = Object.getPrototypeOf(input)
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, text)
      input.setSelectionRange(text.length, text.length)
      input.dispatchEvent(new InputEvent('input', event))
    }, { avatar, text })
    await page.waitForFunction(() => window.measureTurn === false)
    const turn = await page.evaluate(() => window.firstTurn)
    assert.equal(Math.sign(turn), direction, 'Unexpected first frame at ' + field + ' for ' + (text ?? 'focus'))
  }
  try {
    await page.addInitScript(observeHead)
    await page.addInitScript(() => {
      const keyboard = new EventTarget()
      keyboard.getLayoutMap = async () => new Map([['KeyA', 'a']])
      Object.defineProperty(navigator, 'keyboard', { value: keyboard, configurable: true })
    })
    await page.goto(preview.href + '?v=21')
    const lead = '[data-partner="0"] .stage[data-render=ready]'
    const portrait = '.presence .stage[data-render=ready]'
    await page.locator(lead).waitFor()
    const right = 1
    const left = -1
    await check('[name=username]', lead, undefined, right)
    await page.evaluate(() => {
      navigator.keyboard.dispatchEvent(new Event('layoutchange'))
      const target = document.activeElement
      target.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', key: 'a', bubbles: true }))
      target.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      const composing = {data:'s', inputType:'insertCompositionText', isComposing:true, bubbles:true}
      target.dispatchEvent(new InputEvent('beforeinput', composing))
      target.value='s'
      target.dispatchEvent(new InputEvent('input', composing))
    })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())))
    assert.equal(await page.locator('[name=username]').getAttribute('dir'), 'rtl')
    await check('[name=username]', lead, 'آ', right)
    await page.evaluate(() => document.activeElement.dispatchEvent(new CompositionEvent('compositionend', {data:'آ',bubbles:true})))
    await check('[name=username]', lead, 'A', left)
    await check('[name=username]', lead, 'ش', right)
    await check('[name=username]', lead, '', right)
    await convo(page, 21)
    await page.locator(portrait).waitFor()
    await check('.composer textarea', portrait, 'Hi', left)
    await check('.composer textarea', portrait, 'ن', right)
    console.log('First rendered head turn follows the caret in login and chat')
  } finally {
    await page.close()
  }
}
