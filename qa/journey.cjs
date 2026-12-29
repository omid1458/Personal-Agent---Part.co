const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')

const phones = [[390, 844], [320, 568]]
const preview = pathToFileURL(resolve(__dirname, '../outputs/Ava-V16.html'))

async function base(browser, width, height, options) {
  const page = await browser.newPage({ viewport: { width, height }, ...options })
  await page.route(/^https?:/, route => route.abort('internetdisconnected'))
  return page
}

async function declineCall(page) {
  // Engines without speech recognition show the text fallback immediately.
  const prompt = page.locator('.permission-dialog[data-purpose=call]')
  await prompt.or(page.locator('.talk-view .voice-error')).first().waitFor()
  if (await prompt.count()) await prompt.locator('.permission-decline').click()
}

async function welcome(page, id) {
  await page.goto(preview.href)
  await page.locator('.phone[data-version="' + id + '"]').waitFor()
  await page.locator('[name=username]').fill('demo')
  await page.locator('[name=password]').fill('ava123')
  await page.locator('.submit-login').click()
  await page.locator('[name=nickname]').fill('امید')
  await page.locator('.save-name').click()
  await page.locator('.services-next').click()
  await page.locator('.notification-next').click()
  await page.locator('.start-paths:not([inert])').waitFor()
}

async function create(page, name, color) {
  const first = await page.locator('.conversation[data-empty=true]').count()
  const editor = page.locator('.new-agent')
  await editor.locator('[name=agent-name]').fill(name)
  if (color !== undefined) {
    await editor.locator('[data-trait=color]').click()
    await editor.locator('.choices.color button').nth(color).click()
  }
  await editor.locator('.save-pal').click()
  if (first) {
    await page.locator('.dashboard').waitFor()
    await page.locator('[data-tab=inbox]').click()
    await page.locator('[data-tab=agent]').click()
  }
  await page.locator('[data-mode=chat] .composer').waitFor()
}

async function convo(page, id) {
  await welcome(page, id)
  await page.locator('.start-direct').click()
  await page.locator('.conversation[data-empty=true][data-home=true] .dashboard').waitFor()
  await page.locator('[data-tab=inbox]').click()
  await page.locator('.new-chat').click()
  await create(page, 'باربد')
}

async function openTasks(page) {
  await page.locator('.home-menu-trigger').tap()
  await page.locator('.profile-dropdown [data-destination=tasks]').tap()
  await page.locator('[data-section=tasks]').waitFor()
}

async function answer(page, kind) {
  await page.locator('[data-answer="' + kind + '"]').last().waitFor({ timeout: 12000 })
}

async function send(page, text) {
  await page.locator('.composer textarea').fill(text)
  await page.locator('.send-message').click()
}

module.exports = { declineCall, phones, preview, base, welcome, create, convo, openTasks, answer, send }
