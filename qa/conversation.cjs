const assert = require('node:assert/strict')
const { base, convo, send, welcome } = require('./journey.cjs')

async function checkDirectStart(browser) {
  const page = await base(browser, 390, 844, { hasTouch:true, reducedMotion:'reduce' })
  const find = selector => page.locator(selector)
  try {
    await welcome(page, 16)
    await find('.start-direct').tap()
    await find('[data-tab=inbox]').tap()
    assert.equal(await find('.history-item').count(), 0)
    await find('.agent-orbit').tap()
    await send(page, 'یادداشت کن نمودار فروش آذر را برای فاطمه بفرستم')
    await find('.open-history').tap()
    await find('[data-tab=home]').tap()
    await find('.home-menu-trigger .bell-count').waitFor()
    await find('.home-menu-trigger').tap()
    await find('.open-notifications').tap()
    await find('.notice-row[data-unread=true]').tap()
    await find('.turn[data-located=true]').waitFor()
    await find('.save-reply').tap()
    await find('.open-history').tap()
    await find('.note-widget').tap()
    const list = find('.library-list')
    assert.match(await list.innerText(), /نمودار فروش آذر/)
    await find('.library-tabs button').first().tap()
    await list.locator('.unsave').waitFor()
    await list.locator('.locate-message').tap()
    await find('.turn[data-located=true]').waitFor()
    await find('.open-history').tap()
    await find('[data-tab=inbox]').tap()
    await find('.history-item').tap()
    assert.match(await find('.turn .question').innerText(), /نمودار فروش آذر/)
    assert.equal(await find('.open-profile').getAttribute('aria-label'), 'ساخت دستیار')
    await find('.open-profile').tap()
    await find('.new-agent').waitFor()
    console.log('V16 direct chat, background reply, notes, bookmarks and first assistant entry passed')
  } finally {
    await page.close()
  }
}

async function checkHomeComposer(page) {
  const find = selector => page.locator(selector)
  const field = find('.composer textarea')
  const draft = 'مرور جلسهٔ تیم'
  await field.fill(draft)
  await find('.open-history').tap()
  await find('[data-tab=home]').tap()
  await page.evaluate(() => document.fonts.ready)
  for (const [width,height] of [[320,568],[360,800],[375,667],[430,932],[390,844]]) {
    await page.setViewportSize({width,height})
    await page.waitForFunction(h => document.querySelector('.phone').clientHeight === h, height)
    const home = find('.dashboard')
    assert.equal(await home.getByRole('button').count(), 5, 'Only the menu and four cards should be interactive')
    const menu = find('.home-menu-trigger')
    const cards = home.locator('.widgets > button')
    const prompt = find('.agent-orbit')
    const box = await prompt.boundingBox()
    const tabs = await find('.hub-nav').boundingBox()
    assert.ok(box.y + box.height <= tabs.y && tabs.y + tabs.height <= height)
    const visible = await cards.evaluateAll((items,limit) => items.map(item => {
      const rect = item.getBoundingClientRect()
      const center = document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2)
      return rect.top >= 0 && rect.bottom <= limit && item.contains(center)
    }), box.y)
    assert.deepEqual(visible, [true,true,true,true], 'All four cards must clear the prompt at ' + width)
    const avatar = await menu.boundingBox()
    // Home keeps the title on the right and the profile control on the left.
    assert.ok(avatar.x + avatar.width <= width/2 + 1 && avatar.width >= 44 && avatar.height >= 44)
    assert.ok(await menu.locator('.account-photo').isVisible())
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    await menu.tap()
    const dropdown = find('.profile-dropdown')
    const panel = await dropdown.boundingBox()
    assert.equal(await menu.getAttribute('aria-expanded'), 'true')
    assert.ok(panel.x >= 12 && Math.abs(panel.x + panel.width - avatar.x - avatar.width) < 1,
      'Align the dropdown with the right edge of the avatar')
    const gap = panel.y - avatar.y - avatar.height
    assert.ok(gap >= 6 && gap <= 16 && panel.y + panel.height <= height - 12,
      'The dropdown should float below the photo and stay on screen')
    assert.ok(await dropdown.locator('.open-account:focus').isVisible())
    assert.ok(await dropdown.locator('.open-notifications').isVisible())
    // Legacy tools are intentionally absent from the profile menu.
    assert.equal(await dropdown.locator('[data-destination]').count(), 0)
    assert.ok(await dropdown.locator('.layer-scroll').evaluate(el =>
      el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1))
    await page.touchscreen.tap(panel.x / 2, height / 2)
    await dropdown.waitFor({state:'detached'})
    await find('.home-menu-trigger:focus').waitFor()
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    await home.locator('.note-widget').focus()
    await page.keyboard.press('Tab')
    assert.ok(await prompt.evaluate(button => button === document.activeElement), 'Prompt follows the last card')
    await page.keyboard.press('Tab')
    assert.ok(await find('[data-tab=home]').evaluate(button => button === document.activeElement))
    await prompt.tap()
    await find('.composer textarea:focus').waitFor()
    assert.equal(await field.inputValue(), draft)
    assert.deepEqual(await field.evaluate(node => [node.selectionStart, node.selectionEnd]), [draft.length,draft.length])
    await page.keyboard.insertText(' فردا')
    assert.equal(await field.inputValue(), draft + ' فردا')
    await field.fill(draft)
    assert.equal(await find('.turn,.waiting-turn').count(), 0)
    const mic = await find('.composer .dictate').boundingBox()
    const form = await find('.composer').boundingBox()
    const tools = await find('.add-tools').boundingBox()
    const input = await field.boundingBox()
    const sendButton = await find('.send-message').boundingBox()
    // The iOS-style composer keeps every control inside one glass pill.
    assert.ok(mic.x >= form.x && mic.x + mic.width <= form.x + form.width)
    assert.ok(tools.x >= form.x && tools.x + tools.width <= form.x + form.width)
    assert.ok(tools.x + tools.width < sendButton.x && sendButton.x + sendButton.width <= width)
    assert.ok(tools.x + tools.width <= input.x && input.x + input.width <= mic.x)
    assert.ok(input.y >= form.y && input.y + input.height <= form.y + form.height)
    const controlCenter=(mic.y+mic.height/2)
    assert.ok(Math.abs(input.y + input.height/2 - controlCenter) < 5,
      'Writing field and composer controls share one row')
    await find('.open-history').tap()
    await menu.waitFor()
  }
  await find('.agent-orbit').press('Enter')
  await find('.composer textarea:focus').waitFor()
  assert.equal(await field.inputValue(), draft)
  console.log('V16 home cards, profile dropdown, prompt, draft focus and composer layout passed at five phone sizes')
}

module.exports = async function conversation(browser) {
  await checkDirectStart(browser)
  const page = await base(browser, 390, 844, { locale:'fa-IR', isMobile:true, hasTouch:true, reducedMotion:'reduce' })
  const find = selector => page.locator(selector)
  try {
    await convo(page, 16)
    await checkHomeComposer(page)
    // Freeze only the send timestamp. Browser animation and reply timers still run.
    await page.evaluate(() => {
      window.promptTime = Date.now()
      Date.now = () => window.promptTime
    })
    const turns = [['سلام', 0, true], ['Team status', 299999, false], ['پیگیری جلسه', 300000, true]]
    for (const [question, gap, showTime] of turns) {
      await page.evaluate(ms => { window.promptTime += ms }, gap)
      await send(page, question)
      const waiting = find('.waiting-turn')
      await waiting.waitFor()
      assert.equal(await waiting.locator('time').count(), Number(showTime), 'Timestamp while thinking')
      const timestamp = showTime ? await waiting.locator('time').getAttribute('datetime') : null
      await waiting.waitFor({state:'detached'})
      const row = find('.turn').last()
      assert.equal(await row.locator('time').count(), Number(showTime), 'Timestamp after reply')
      if (showTime) {
        assert.equal(await row.locator('time').getAttribute('datetime'), timestamp)
        assert.equal(Date.parse(timestamp), await page.evaluate(() => window.promptTime))
      }
      assert.equal(await row.locator('.message-avatar,.render-poster').count(), 0)
      const user = await row.locator('.question').boundingBox()
      const reply = await row.locator('.answer').boundingBox()
      const bounds = await row.boundingBox()
      assert.ok(Math.abs(user.x + user.width - bounds.x - bounds.width) < 1, 'User on the right')
      assert.ok(Math.abs(reply.x - bounds.x) < 1, 'Assistant on the left')
      assert.ok(await row.locator('.answer-text').evaluate(p => {
        const style = getComputedStyle(p)
        return parseFloat(style.fontSize) <= 15 && p.scrollWidth <= p.clientWidth + 1
      }))
    }
    await find('.open-profile').waitFor()
    await page.setViewportSize({width:320, height:568})
    await send(page, 'A'.repeat(160))
    await find('.waiting-turn').waitFor({state:'detached'})
    assert.ok(await find('.chat-log').evaluate(log => log.scrollWidth <= log.clientWidth + 1))
    console.log('V16 prompt timing, mixed-language message alignment and compact wrapping passed')
  } finally {
    await page.close()
  }
}
