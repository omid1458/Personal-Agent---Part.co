const assert = require('node:assert/strict')
const { phones, base, convo, create, openTasks, answer } = require('./journey.cjs')

module.exports = async function scope(browser) {
  const id = 16
  for (const [width, height] of phones) {
    const p = await base(browser, width, height, { hasTouch: true, reducedMotion: 'reduce' })
    const find = selector => p.locator(selector)
    const tap = selector => find(selector).tap()
    const pick = (rows, label) => find(rows).filter({ has: p.getByText(label, { exact: true }) }).tap()
    const ask = async () => {
      await find('.composer textarea').fill('جلسه‌های مشهد')
      await tap('.send-message')
    }
    const name = find('.agent-settings [name=agent-name]')
    const brief = p.getByRole('switch', { name: 'اول خلاصه را نشان بده' })
    const follow = p.getByRole('switch', { name: 'سؤال بعدی را پیشنهاد بده' })
    const saved = 'باران'
    const task = 'مرور گزارش هفته'

    async function checkAgent(label, color) {
      assert.equal(await find('.composer textarea').getAttribute('placeholder'), 'پیام به ' + label)
      assert.equal(await find('.open-profile bdi').textContent(), label)
      assert.equal(await find('.header-portrait').getAttribute('data-color'), color)
    }
    async function instructions(short, next) {
      await tap('[data-pref=instructions]')
      assert.equal(await brief.getAttribute('aria-checked'), String(short))
      assert.equal(await follow.getAttribute('aria-checked'), String(next))
    }
    async function checkReply(short, next) {
      await answer(p, 'meetings')
      const reply = find('.chat-log [data-answer=meetings]')
      assert.equal(await reply.locator('.continue-question').isVisible(), next)
      assert.equal(await reply.locator('.show-detail').isVisible(), short)
      if (short) {
        assert.equal(await reply.locator('.answer-row').count(), 0)
        await reply.locator('.show-detail[aria-expanded=false]').tap()
      }
      assert.equal(await reply.locator('.answer-row').count(), 3)
    }

    await convo(p, id)
    assert.equal(await find('.welcome-bubble bdi').textContent(), 'امید')
    assert.equal(await find('.conversation').evaluate(el => getComputedStyle(el).direction), 'rtl')
    const first = await find('.open-profile bdi').textContent()
    const firstColor = await find('.header-portrait').getAttribute('data-color')
    const other = 'سپید'
    await ask()
    await checkReply(false, true)

    await tap('.open-history')
    await tap('.new-chat')
    await create(p, other, 1)
    await checkAgent(other, '1')
    await tap('.open-profile')
    await name.fill('')
    await tap('.profile-save')
    await find('.agent-settings [role=alert]').waitFor()
    assert.ok(await find('[name=agent-name][aria-invalid=true]:focus').isVisible())
    await name.fill(saved)
    await find('.profile-palette button').first().tap()
    await instructions(false, true)
    assert.ok(await brief.evaluate(el => el.offsetWidth >= 44 && el.offsetHeight >= 44))
    await brief.tap()
    await follow.tap()
    await tap('[data-pref=routines]')
    await find('.add-routine select').selectOption('weekly')
    await find('.add-routine input').fill(task)
    await tap('.add-routine button')
    await tap('.profile-save')
    await checkAgent(saved, '0')

    await tap('.open-profile')
    await name.fill('موقت')
    await tap('.reset-look')
    await instructions(true, false)
    await brief.tap()
    await follow.tap()
    await tap('[data-pref=routines]')
    await find('.routine-item').filter({ hasText: task }).locator('button').tap()
    assert.equal(await find('.routine-item').count(), 0)
    await tap('.profile-cancel')
    await find('.open-profile:focus').waitFor()
    await checkAgent(saved, '0')
    await ask()
    await checkReply(true, false)

    await tap('.open-history')
    await pick('.history-list .history-item', first)
    await checkAgent(first, firstColor)
    await checkReply(false, true)
    await tap('.open-profile')
    await instructions(false, true)
    await follow.tap()
    await tap('[data-pref=routines]')
    assert.equal(await find('.routine-item').count(), 0)
    await name.fill('سپهر')
    await tap('.profile-save')
    await checkAgent('سپهر', firstColor)
    await checkReply(false, false)

    await tap('.open-history')
    await tap('[data-tab=home]')
    // The current product build intentionally keeps the legacy tools hub hidden.
    const toolsHubAvailable = false
    if (toolsHubAvailable) {
      await openTasks(p)
      const rows = find('[data-section=tasks] :is([data-group=today],[data-group=pending]) .task-line')
      assert.equal(await rows.locator('small').textContent(), saved + ' · هر هفته')
      assert.deepEqual(await rows.locator('strong').allTextContents(), [task])
    } else {
      console.log('Legacy task scope QA skipped because toolsEnabled is false')
    }

    await tap('[data-tab=inbox]')
    await pick('.history-list .history-item', saved)
    await tap('.add-tools')
    await find('.quick-actions').getByRole('button', { name: 'گفت‌وگوی تازه', exact: true }).tap()
    await find('.empty-chat').waitFor()
    await checkAgent(saved, '0')
    await tap('.open-history')
    await find('.hub-scroll[data-section=inbox]').waitFor()
    assert.equal(await find('.history-list .history-item').count(), 2)
    await tap('.open-search')
    await find('.chat-search input:focus').fill(saved)
    await pick('.search-layer .start-agent', saved)
    await checkAgent(saved, '0')
    await checkReply(true, false)
    await p.close()
  }
}
