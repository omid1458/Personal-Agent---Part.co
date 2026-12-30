const assert = require('node:assert/strict')
const {base, welcome, create} = require('./journey.cjs')
const {version} = require('../package.json')

module.exports = async function states(browser) {
  const page = await base(browser, 375, 812, {reducedMotion:'reduce'})
  const failures = []
  page.on('pageerror', error => failures.push(error.message))
  page.setDefaultTimeout(7500)
  const find = selector => page.locator(selector)
  const click = selector => find(selector).click()
  const draft = find('.composer textarea')
  async function checkStill(selector) {
    const running = await find(selector).evaluate(node => node.getAnimations({subtree:true})
      .filter(animation => animation.playState === 'running')
      .map(animation => animation.animationName || animation.transitionProperty || 'animated'))
    assert.deepEqual(running, [], 'Reduced motion must keep ' + selector + ' still')
  }
  try {
    await welcome(page, 16)
    await click('.start-direct')
    await find('.agent-orbit').press('Enter')
    await find('.composer textarea:focus').waitFor()
    await page.keyboard.insertText('پیش‌نویس')
    await click('.open-history')
    await find('.home-menu-trigger').press('Enter')
    await checkStill('.profile-dropdown')
    assert.equal(await find('.profile-dropdown [data-destination]').count(), 0)
    await page.keyboard.press('Escape')
    await find('.profile-dropdown').waitFor({state:'detached'})
    // The current build intentionally hides the legacy tools hub.
    // Keep the historical task/construction assertions for builds where it is enabled.
    if (await find('.tools-info').count() === 0) {
      await click('[data-tab=apps]')
      await find('.app-grid [data-destination=tasks]').press('Enter')
      const back = find('[data-section=tasks] .section-back')
      const rect = await back.boundingBox()
      assert.ok(rect && rect.x > 300 && rect.width >= 44 && rect.height >= 44,
        'Tasks must have the standard RTL Back button on the right')
      assert.equal(await back.getAttribute('aria-label'), 'بازگشت به خانه')
      await back.press('Enter')
      await find('.home-menu-trigger:focus').waitFor()
      await click('[data-tab=apps]')
      await find('.construction-sheet [data-scene=construction]').waitFor()
      assert.equal(await find('.app-grid').count(), 0)
      await checkStill('[data-scene=construction]')
      await page.keyboard.press('Escape')
      await find('[data-tab=apps]:focus').waitFor()
    }

    await click('[data-tab=inbox]')
    await click('.new-chat')
    await create(page, 'نیلا')
    assert.equal(await draft.inputValue(), 'پیش‌نویس', 'Creating the first assistant should preserve the initial draft')
    assert.equal(await find('.art-trigger .presence-status').count(), 0)
    const profile = await find('.open-profile').boundingBox()
    const call = await find('.to-talk').boundingBox()
    const name = await find('.name-tag').boundingBox()
    // The compact iOS-style header keeps profile and call controls on one row.
    assert.ok(profile.y >= 4 && call.y >= profile.y && call.y + call.height <= 100,
      'Keep the compact header controls inside the safe area')
    assert.ok(name.y + name.height < 172, 'Compact header on a 375 × 812 phone')
    assert.equal(await find('.chat-log').evaluate(el => getComputedStyle(el).maskImage), 'none')
    await draft.fill('گزارش فردا')
    await page.context().setOffline(true)
    await find('[data-scene=offline]').first().waitFor()
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    assert.equal(await find('[data-scene=offline]').count(), 1)
    await checkStill('[data-scene=offline]')
    assert.equal(await draft.inputValue(), 'گزارش فردا')
    await page.context().setOffline(false)
    await find('[data-signal=online]').waitFor()
    assert.equal(await find('[data-scene=offline]').count(), 0)
    assert.equal(await draft.inputValue(), 'گزارش فردا')
    await click('.send-message')
    await find('.waiting-turn .ai-thinking').waitFor()
    const fade = await find('.chat-log').evaluate(el => ({
      start:el.getBoundingClientRect().top,
      clear:parseFloat(getComputedStyle(el).scrollPaddingTop),
      mask:getComputedStyle(el).maskImage
    }))
    // The compact ChatGPT-style header uses a clean chat edge instead of the old fade mask.
    assert.ok(fade.start <= 100 && fade.mask === 'none')
    assert.ok(fade.start + fade.clear > name.y + name.height)
    assert.deepEqual(await find('.name-tag').boundingBox(), name)
    await checkStill('.waiting-turn .ai-thinking')
    await find('.turn .answer').waitFor()
    assert.equal(await find('.ai-thinking').count(), 0)
    await click('.open-history')
    await click('[data-tab=home]')
    await click('.home-menu-trigger')
    await click('.open-account')
    await click('.open-settings')
    await click('.open-release')
    await page.route('https://api.github.com/**', route => route.fulfill({status:503}))
    await click('.check-update')
    await find('.release-check [data-scene=error]').waitFor()
    await checkStill('.release-check [data-scene=error]')
    await page.route('https://api.github.com/**', route => route.fulfill({json:{tag_name:'v'+version}}))
    await click('.check-update')
    await find('.release-check[data-result=current]').waitFor()
    assert.equal(await find('[data-scene=error]').count(), 0)
    assert.deepEqual(failures, [])
    console.log('V16 RTL task return, construction, connectivity, drafts, state text and retry passed')
  } finally {
    await page.close()
  }
}
