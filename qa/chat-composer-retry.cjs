const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { convo, preview } = require('./journey.cjs')

const sizes = [[320, 568], [390, 844], [568, 320]]

async function check(engine, browserType) {
  const browser = await browserType.launch()
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  try {
    await convo(page, 16)
    assert.equal(await page.locator('.suggestions').count(), 0, 'Initial chat has no suggestion chips')
    assert.equal(await page.locator('.welcome-bubble').count(), 1, 'Initial welcome remains visible')
    assert.equal(await page.locator('.composer textarea').count(), 1, 'Composer remains editable')
    assert.equal(await page.locator('.sample-meeting').count(), 0, 'Suggestion starter is removed')
    assert.equal(await page.locator('.chat-view').evaluate(node => getComputedStyle(node, '::before').backgroundImage), 'none', 'Orange wash is removed')

    await page.locator('.composer textarea').fill('یک پیش‌نویس کوتاه')
    assert.notEqual(await page.locator('.composer textarea').inputValue(), '', 'Composer accepts editable text')
    assert.equal(await page.locator('.composer textarea').evaluate(node => node === document.activeElement), true, 'Composer keeps focus after editing')

    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(80)
      const geometry = await page.evaluate(({ width, height }) => {
        const box = selector => document.querySelector(selector)?.getBoundingClientRect()
        const form = box('.composer')
        const mic = box('.composer .dictate')
        const plus = box('.add-tools')
        const send = box('.send-message')
        const textarea = box('.composer textarea')
        const inside = (child, parent) => child.left >= parent.left - 1 && child.right <= parent.right + 1
        return {
          width,
          height,
          form,
          mic,
          plus,
          send,
          textarea,
          layout: {
            micInside: inside(mic, form),
            plusInside: inside(plus, form),
            sendRight: send.right >= form.right - 12 && send.right <= form.right + 1,
            noHorizontalOverflow: [form, mic, plus, send, textarea].every(item => item.left >= -1 && item.right <= width + 1)
          }
        }
      }, { width, height })
      assert.equal(geometry.layout.micInside, true, `${engine} ${width}x${height}: mic stays inside the composer`)
      assert.equal(geometry.layout.plusInside, true, `${engine} ${width}x${height}: plus stays inside the composer`)
      assert.equal(geometry.layout.sendRight, true, `${engine} ${width}x${height}: send stays on the right`)
      assert.equal(geometry.layout.noHorizontalOverflow, true, `${engine} ${width}x${height}: composer stays within viewport`)
      await page.screenshot({ path: `qa/chat-retry-${engine}-${width}x${height}.png` })
    }

    await page.locator('.to-talk').click()
    const callPermission = page.locator('.permission-dialog[data-purpose=call]')
    if (await callPermission.count()) await callPermission.locator('.permission-decline').click()
    await page.locator('.talk-view').waitFor()
    assert.equal(await page.locator('.talk-mic').count(), 1, `${engine}: voice call path opens`) 
    await page.locator('.close-talk').click()
    await page.locator('[data-mode=chat] .composer').waitFor()
    console.log(`${engine} passed initial chat, responsive composer, and voice-call path`)
  } finally {
    await page.close()
    await browser.close()
  }
}

(async () => {
  await check('chromium', chromium)
  await check('webkit', webkit)
})().catch(error => {
  console.error(error)
  process.exitCode = 1
})
