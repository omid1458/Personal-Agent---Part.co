const assert = require('node:assert/strict')
const { base, convo, preview } = require('./journey.cjs')

async function dictationPermissions(browser) {
  const page = await base(browser, 320, 568, { hasTouch:true, reducedMotion:'reduce' })
  const find = selector => page.locator(selector)
  async function allowDictation() {
    await find('.dictate').tap()
    await find('.permission-allow').tap()
  }
  async function denyMic() {
    await page.evaluate(() => window.denyMic())
    await find('.chat-view [role=alert]').waitFor()
  }
  page.setDefaultTimeout(7000)
  try {
    await page.addInitScript(() => {
      window.SpeechRecognition = class {
        start() {
          if (window.failOnStart) throw new Error('Microphone unavailable')
          window.denyMic = () => this.onerror({ error:'not-allowed' })
        }
        abort() {}
      }
    })
    await convo(page, 16)
    const field = find('.composer textarea')
    await field.fill('پیش‌نویس')
    await find('.dictate').press('Enter')
    await find('dialog[data-purpose=dictation]:modal').waitFor()
    await page.keyboard.press('Escape')
    await find('.dictate:focus').waitFor()

    await allowDictation()
    await find('.dictation').waitFor()
    await denyMic()
    await page.keyboard.type('!')
    assert.equal(await field.inputValue(), 'پیش‌نویس!', 'Typing should resume immediately after mic denial')

    await allowDictation()
    await find('.dictation').waitFor()
    await find('.to-talk').focus()
    await denyMic()
    assert.equal(await find('.to-talk:focus').count(), 1, 'Mic denial should respect a new focus target')

    await page.evaluate(() => { window.failOnStart = true })
    await allowDictation()
    await find('.chat-view [role=alert]').waitFor()
    // A synchronous error leaves the original mic button mounted. Some engines focus it on tap.
    assert.equal(await find('.dictate:focus, .composer textarea:focus').count(), 1, 'Start failure lost keyboard focus')

    await page.evaluate(() => {
      Object.defineProperty(window, 'SpeechRecognition', { value:undefined })
      Object.defineProperty(window, 'webkitSpeechRecognition', { value:undefined })
    })
    for (let attempt = 0; attempt < 2; attempt++) {
      await find('.dictate').tap()
      await find('.chat-view [role=alert]').waitFor()
      assert.equal(await find('.dictate:focus, .composer textarea:focus').count(), 1, 'Unsupported dictation lost keyboard focus')
    }
    console.log('V16 dictation consent cancellation, typing after denial and focus retention passed')
  } finally {
    await page.close()
  }
}

module.exports = async function permissions(browser) {
  const page = await base(browser, 320, 568, { hasTouch:true, reducedMotion:'reduce' })
  const find = selector => page.locator(selector)
  const tap = selector => find(selector).tap()
  page.setDefaultTimeout(7000)
  try {
    await page.addInitScript(() => {
      window.requests = 0
      Object.defineProperty(window,'Notification',{configurable:true,value:{
        permission:'default',
        requestPermission() {
          window.requests++
          return new Promise((resolve, reject) => {
            window.answerRequest = result => {
              if (result === 'error') return reject(new Error('Unavailable'))
              Notification.permission = result
              resolve(result)
            }
          })
        }
      }})
    })
    await page.goto(preview.href)
    await find('[name=username]').fill('demo')
    await find('[name=password]').fill('ava123')
    await tap('.submit-login')
    await find('[name=nickname]').fill('امید')
    await tap('.save-name')
    await tap('.services-next')
    await tap('.request-notifications')
    await find('dialog[data-purpose=notifications]:modal').waitFor()
    await tap('.permission-decline')
    assert.equal(await page.evaluate(() => window.requests), 0)
    await find('.request-notifications:focus').waitFor()
    await tap('.request-notifications')
    await tap('.permission-allow')
    await find('[data-state=pending]').waitFor()
    assert.equal(await page.evaluate(() => window.requests), 1)
    await page.evaluate(() => window.answerRequest('error'))
    await find('[data-state=error] .warning-icon').waitFor()
    await tap('.request-notifications')
    await tap('.permission-allow')
    await page.evaluate(() => window.answerRequest('default'))
    await find('[data-state=default] .request-notifications').waitFor()
    await tap('.request-notifications')
    await page.evaluate(() => {
      Notification.permission = 'denied'
      window.dispatchEvent(new Event('focus'))
    })
    await find('[data-state=denied] .notification-next:focus').waitFor()
    assert.equal(await find('.permission-dialog').count(), 0)
    await page.evaluate(() => {
      Notification.permission = 'default'
      window.dispatchEvent(new Event('focus'))
    })
    await tap('.request-notifications')
    await tap('.permission-allow')
    assert.equal(await page.evaluate(() => window.requests), 3)
    await tap('.notification-next')
    await page.evaluate(() => window.answerRequest('granted'))
    await find('.welcome-scene').waitFor()
    assert.equal(await find('.notification-page,.permission-dialog').count(), 0)
    console.log('V16 notification consent, refusal, retry, external change and late resolution passed')
  } finally {
    await page.close()
  }
  await dictationPermissions(browser)
}
