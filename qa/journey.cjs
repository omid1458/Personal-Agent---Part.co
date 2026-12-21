const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')

const preview = pathToFileURL(resolve(__dirname, '../outputs/Ava-Duo.html'))

async function base(browser, width, height, options) {
  const page = await browser.newPage({ viewport: { width, height }, ...options })
  await page.route(/^https?:/, route => route.abort('internetdisconnected'))
  return page
}

async function convo(page, id) {
  await page.goto(preview.href + '?v=' + id)
  await page.locator('[name=username]').fill('demo')
  await page.locator('[name=password]').fill('ava123')
  await page.locator('.submit-login').click()
  await page.locator('[name=nickname]').fill('امید')
  await page.locator('.save-name').click()
  await page.locator('.intro-next').click()
  await page.locator('.services-next').click()
  await page.locator('.confirm-choice').tap()
  await page.locator('.notification-next').click()
  await page.locator('.begin-talk').click()
  await page.locator('[data-mode=talk]').waitFor()
}

async function answer(page, kind) {
  await page.locator('[data-answer="' + kind + '"]').last().waitFor({ timeout: 12000 })
}

async function send(page, text) {
  await page.locator('.composer textarea').fill(text)
  await page.locator('.send-message').click()
}

module.exports = { base, convo, answer, send }
