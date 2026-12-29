const { chromium, webkit } = require('playwright')
const onboarding = require('./onboarding.cjs')
const states = require('./states.cjs')
const interactions = require('./interactions.cjs')
const notifications = require('./notifications.cjs')
const navigation = require('./navigation.cjs')
const scope = require('./scope.cjs')
const wardrobe = require('./wardrobe.cjs')
const calendar = require('./calendar.cjs')
const atmosphere = require('./atmosphere.cjs')
const call = require('./call.cjs')
const permissions = require('./permissions.cjs')
const tasks = require('./tasks.cjs')
const conversation = require('./conversation.cjs')
const management = require('./management.cjs')
const settings = require('./settings.cjs')

async function main() {
  const engine = process.argv[2] || 'chrome'
  if (!['chrome', 'chromium', 'webkit'].includes(engine)) {
    throw new Error('Choose chrome, chromium or webkit')
  }
  const browser = engine === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: engine === 'chrome' ? 'chrome' : undefined })
  try {
    console.log(engine, browser.version())
    await atmosphere(browser)
    await onboarding(browser)
    await permissions(browser)
    await tasks(browser)
    await notifications(browser)
    await states(browser)
    await interactions(browser)
    await conversation(browser)
    await call(browser)
    await management(browser)
    await settings(browser)
    await wardrobe(browser)
    await navigation(browser)
    await scope(browser)
    console.log('V16 passed navigation and independent agent settings')
    await calendar(browser)
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
