const assert = require('node:assert/strict')
const { phones, base, convo, answer, send } = require('./journey.cjs')
const legacyToolsEnabled = false

async function checkDockGestures(page, tab, panel) {
  const center = async key => {
    const box = await tab(key).boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  // Wait for the entering pane to settle before recording screen coordinates.
  await tab('inbox').tap()
  const inbox = await center('inbox')
  const home = await center('home')
  const calendar = await center('calendar')
  const prompt = await center('agent')
  const current = () => panel.getAttribute('data-section')
  const drag = async () => {
    await page.mouse.move(inbox.x, inbox.y)
    await page.mouse.down()
    await page.mouse.move(home.x, home.y, { steps: 4 })
  }
  await drag()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await current(), 'inbox', 'Escape cancels the pending tab change')

  await page.mouse.move(prompt.x, prompt.y)
  await page.mouse.down()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(550) // Hold beyond the assistant menu's long-press delay.
  await page.mouse.up()
  assert.equal(await page.locator('.agent-menu,.composer').count(), 0, 'Escape cancels a held prompt')

  if (page.context().browser().browserType().name() === 'chromium') {
    const client = await page.context().newCDPSession(page)
    const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    try {
      await touch('touchStart', prompt)
      await page.locator('.agent-menu').waitFor()
      await touch('touchEnd')
      await page.locator('.agent-menu .close-layer').tap()
      assert.equal(await page.locator('.composer').count(), 0, 'Releasing a long press must keep chat closed')

      await touch('touchStart', inbox)
      await touch('touchMove', { x: inbox.x + 14, y: inbox.y - 22 })
      await touch('touchMove', home)
      await touch('touchEnd')
      assert.equal(await current(), 'inbox', 'Vertical panning must not select a tab')

      await touch('touchStart', inbox)
      await touch('touchMove', home)
      await touch('touchCancel')
      assert.equal(await current(), 'inbox', 'An interrupted swipe keeps the current tab')

      await touch('touchStart', { ...inbox, id: 1 })
      await touch('touchMove', { ...home, id: 1 })
      await touch('touchStart', { ...home, id: 1 }, { ...calendar, id: 2 })
      await touch('touchEnd')
      assert.equal(await current(), 'inbox', 'A second finger cancels the swipe')

      await touch('touchStart', inbox)
      for (const step of [.25, .5, .75, 1]) {
        await touch('touchMove', { x: inbox.x + (home.x - inbox.x) * step, y: inbox.y })
      }
      await touch('touchEnd')
    } finally {
      await client.detach()
    }
  } else {
    await drag()
    await page.mouse.up()
  }
  assert.equal(await current(), 'home', 'Dragging the selected tab must switch panels')
  // Bypass Playwright's stability wait so a native fling cannot mask a dropped tap.
  await page.touchscreen.tap(calendar.x, calendar.y)
  assert.equal(await current(), 'calendar', 'The very first tap after a swipe must work')
  await tab('inbox').tap()
}

module.exports = async function navigation(b) {
  const id = 16
  for (const [width, height] of phones) {
    const p = await base(b, width, height, {
      isMobile: true, hasTouch: true, reducedMotion: width === 320 ? 'reduce' : 'no-preference'
    })
    await convo(p, id)
    const field = p.locator('.composer textarea')
    const hub = p.locator('.open-history')
    const panel = p.locator('.hub-scroll[role="region"]')
    const nav = p.getByRole('navigation', { name: 'بخش‌های آوا' })
    const tab = key => nav.locator(`[data-tab="${key}"]`)
    const button = (root, name) => root.getByRole('button', { name, exact: true })
    async function checkTab(key) {
      await p.locator(`.hub-scroll[data-section="${key}"]`).waitFor()
      const slot = ['calendar', 'inbox'].includes(key) ? key : 'home'
      assert.equal(await tab(slot).getAttribute('aria-current'), key===slot ? 'page' : 'location')
      assert.equal(await nav.locator('[aria-current]').count(), 1)
      assert.ok(await panel.getAttribute('aria-label'))
    }
    async function visit(key) {
      if (await tab(key).count()) await tab(key).click()
      else {
        await tab('home').click()
        await p.locator('.home-menu-trigger').click()
        await p.locator('[data-destination="' + key + '"]').click()
      }
      await checkTab(key)
    }

    const report = 'گزارش امروز تیم محصول'
    await field.fill(report)
    await hub.click()
    await checkTab('inbox')
    assert.equal(await nav.evaluate(el => getComputedStyle(el).direction), 'rtl')
    const tabs = nav.locator('button:has(.tab-symbol)')
    assert.deepEqual(await tabs.evaluateAll(items => items.map(el => el.dataset.tab)), ['home','inbox','calendar','apps'])
    const controls = nav.getByRole('button')
    assert.equal(await controls.count(), 5)
    const undersized = await controls.evaluateAll(items => items
      .filter(el => el.offsetWidth < 44 || el.offsetHeight < 44)
      .map(el => [el.dataset.tab, el.offsetWidth, el.offsetHeight]))
    assert.deepEqual(undersized, [], `V${id} tab targets must be at least 44px`)
    await checkDockGestures(p, tab, panel)
    await checkTab('inbox')
    await tab('inbox').press('ArrowLeft')
    await nav.locator('[data-tab="calendar"]:focus').press('ArrowLeft')
    await nav.locator('[data-tab="apps"]:focus').press('ArrowLeft')
    await nav.locator('[data-tab="home"]:focus').press('Enter')
    await checkTab('home')
    assert.equal(await tab('apps').getAttribute('aria-haspopup'),'dialog')
    await tab('apps').click()
    await p.locator('.construction-sheet').waitFor()
    assert.equal(await p.locator('.app-grid').count(),0)
    await p.keyboard.press('Escape')
    await nav.locator('[data-tab="apps"]:focus').waitFor()
    await checkTab('home')
    await tab('home').press('End')
    await nav.locator('[data-tab="apps"]:focus').press('Enter')
    await p.locator('.construction-sheet').waitFor()
    await p.keyboard.press('Escape')
    await nav.locator('[data-tab="apps"]:focus').press('Home')
    await nav.locator('[data-tab="home"]:focus').waitFor()
    await panel.locator('.attention').waitFor()
    assert.equal(await panel.locator('.attention .free-day-icon').count(), 1)
    const widgets = panel.locator('.widget')
    assert.deepEqual(await widgets.locator('strong').allTextContents(),
      ['برنامهٔ امروز','مرور روز','تقویم','یادداشت‌ها'])
    assert.equal(await widgets.locator('button, .shortcuts, .add-task').count(), 0)
    await panel.locator('.daily').click()
    await p.locator('.daily-sheet').waitFor()
    assert.equal(await p.locator('.daily-sheet button:not(.close-layer)').count(), 0)
    await p.keyboard.press('Escape')
    await panel.locator('.daily:focus').waitFor()
    await p.evaluate(() => document.fonts.ready)
    const [menu, heading, grid] = await panel.evaluate(root =>
      ['.home-menu-trigger', '.welcome-copy h1', '.widgets'].map(selector =>
        root.querySelector(selector).getBoundingClientRect().toJSON()))
    assert.ok(Math.abs(grid.right - heading.right) < 1 && menu.right <= heading.x)
    assert.ok(Math.abs(menu.y + menu.height/2 - heading.y - heading.height/2) < 1)
    assert.ok(Math.abs(grid.right - heading.right) < 1)
    assert.equal(await panel.locator('.open-account, .open-notifications').count(), 0)
    const launcher = tab('agent')
    const strip = await nav.boundingBox()
    const prompt = await launcher.boundingBox()
    assert.ok(prompt.width >= strip.width * .9 && prompt.y + prompt.height <= strip.y)
    assert.equal(await launcher.locator('svg, img, canvas, button').count(), 0)
    await launcher.locator('.prompt-window').waitFor()
    assert.match(await launcher.getAttribute('aria-label'), /باربد/)
    if (width === 320) assert.equal(await launcher.innerText(), 'آیا سؤالی داری؟')
    await launcher.press('Shift+F10')
    await p.locator('.agent-menu').waitFor()
    await p.keyboard.press('Escape')
    await nav.locator('[data-tab="agent"]:focus').waitFor()
    await launcher.tap()
    await p.locator('.composer textarea:focus').waitFor()
    assert.equal(await field.inputValue(), report)
    assert.equal(await p.locator('.turn, .waiting-turn').count(), 0)
    await hub.click()
    await checkTab('home')
    assert.equal(await panel.locator('.welcome-copy p').evaluate(node => getComputedStyle(node).textAlign), 'right')
    assert.equal(await panel.locator('.week-strip').count(), 0)
    assert.equal(await panel.locator('.day-widget .date-display b').count(), 1)
    assert.equal(await panel.locator('.day-widget img,.day-widget canvas,.day-widget .day-image').count(), 0)
    const layout = await widgets.evaluateAll(cards => cards.map(card => {
      const style = getComputedStyle(card)
      return [card.offsetWidth, card.offsetHeight, parseFloat(style.borderRadius), style.fontFamily]
    }))
    for (const [w,h,radius,font] of layout) {
      assert.ok(Math.abs(w-layout[0][0]) <= 1 && Math.abs(h-layout[0][1]) <= 1)
      assert.equal(radius % 4, 0)
      assert.match(font, /^IRANYekanXVF/)
    }
    const surfaces = await widgets.evaluateAll(cards => cards.map(card => {
      const style = getComputedStyle(card)
      const before = getComputedStyle(card, '::before')
      return {
        className: card.className,
        backgroundColor: style.backgroundColor,
        boxShadow: style.boxShadow,
        beforeContent: before.content,
        beforeDisplay: before.display,
        beforeImage: before.backgroundImage,
        beforeShadow: before.boxShadow,
      }
    }))
    assert.ok(surfaces.every(surface => surface.backgroundColor !== 'rgba(0, 0, 0, 0)'),
      'Home widgets should keep a visible glass surface')
    assert.ok(surfaces.every(surface => surface.boxShadow !== 'none'),
      'Home widgets should keep the shared glass depth')
    assert.ok(surfaces.every(surface =>
      surface.beforeDisplay === 'none' ||
      surface.beforeContent === 'none' ||
      (surface.beforeImage === 'none' && surface.beforeShadow === 'none')),
    'Home widgets should not add an extra decorative pseudo-layer')
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Home must fit horizontally')
    // The current product build intentionally keeps the legacy tools hub hidden.
    if (legacyToolsEnabled) {
    await visit('tasks')
    await panel.locator('.no-items .empty-symbol').waitFor()
    await panel.locator('.section-back').click()
    await checkTab('home')
    assert.equal(await p.locator('.app-grid').count(), 0)
    await visit('feed')
    await checkTab('feed')

    const stories = panel.locator('.story')
    assert.equal(await stories.count(), 3)
    const product = button(panel, 'محصول')
    await product.click()
    assert.equal(await product.getAttribute('aria-pressed'), 'true')
    assert.equal(await stories.count(), 1)
    const headline = stories.locator('.story-title')
    assert.equal(await headline.locator('strong').textContent(), 'سه کار تمام شد، یک تصمیم مانده')
    await headline.click()
    await stories.locator('.story-data').waitFor({ state: 'attached' })
    assert.equal(await headline.getAttribute('aria-expanded'), 'true')
    await button(stories, 'افزودن به کارها').click()
    await button(stories, 'دیدن در کارها').click()
    await checkTab('tasks')
    const tracked = panel.locator('.task-line[data-located="true"]')
    assert.equal(await tracked.locator('strong').textContent(), 'مرور گزارش امروز تیم محصول')
    await tracked.locator('.task-check:focus').waitFor()
    await visit('feed')
    assert.equal(await product.getAttribute('aria-pressed'), 'true')
    await button(panel, 'همه').click()
    assert.equal(await stories.count(), 3)

    await visit('tasks')
    const rows = panel.locator('.task-line')
    const before = await rows.count()
    assert.equal(before, 1)
    await panel.locator('.add-task').click()
    const form = p.locator('.new-task-form')
    const title = form.getByRole('textbox', { name: 'عنوان کار' })
    await title.fill('   ')
    await form.getByRole('alert').waitFor()
    assert.ok(await form.locator('.task-save').isDisabled())
    const manual = 'پیگیری بازخورد تیم'
    await title.fill(manual)
    await form.locator('.task-save').click()
    await form.waitFor({ state: 'detached' })
    assert.equal(await rows.count(), before + 1)
    const key = await rows.filter({ hasText: manual }).getAttribute('data-task')
    const row = panel.locator(`[data-task="${key}"]`)
    await row.locator('.remove-task').click()
    await row.locator('.cancel-remove:focus').press('Enter')
    await row.locator('.remove-task:focus').waitFor()
    assert.equal(await row.locator('strong').textContent(), manual)
    await row.locator('.remove-task').click()
    await button(row, 'حذف').click()
    await row.waitFor({ state: 'detached' })
    await panel.locator('.add-task:focus').waitFor()
    assert.equal(await rows.count(), before)

    await visit('ideas')
    const idea = 'یادم بنداز فردا ساعت ۹ گزارش فروش را مرور کنم.'
    await panel.locator('.idea-item').filter({ hasText: 'یادآوری جلسه' }).click()
    assert.equal(await field.inputValue(), idea)
    assert.equal(await p.locator('.turn, .waiting-turn').count(), 0)
    await hub.click()
    await visit('inbox')
    const draft = text => panel.locator('.history-item, .past-chat').filter({ hasText: `پیش‌نویس · ${text}` })
    await draft(idea).waitFor()
    await panel.locator('.earlier').click()
    await draft(report).click()
    assert.equal(await field.inputValue(), report)
    await p.locator('.send-message').click()
    await answer(p, 'report')
    const save = p.locator('.turn .save-reply').first()
    await save.click()
    assert.equal(await save.getAttribute('aria-pressed'), 'true')
    await send(p, 'قدم بعدی چیه؟')
    await p.locator('.turn').nth(1).waitFor()

    await hub.click()
    await visit('library')
    const entries = panel.locator('.library-item')
    const original = entries.filter({ hasText: report })
    await original.locator('.unsave').waitFor()
    await button(panel, 'یادداشت‌ها').click()
    await panel.locator('.collection .no-items').waitFor()
    await button(panel, 'یادداشت تازه').click()
    const prefix = await field.inputValue()
    assert.equal(prefix, 'یادداشت کن ')
    const note = prefix + 'ارسال طرح برای تیم'
    await send(p, note)
    await answer(p, 'note')
    assert.equal(await field.inputValue(), '')
    await hub.click()
    await checkTab('library')
    assert.equal(await button(panel, 'یادداشت‌ها').getAttribute('aria-pressed'), 'true')
    await entries.locator('.locate-message').click()
    const target = p.locator('.turn[data-located="true"]')
    assert.equal(await target.locator('.question').textContent(), note)

    await hub.click()
    await button(panel, 'ذخیره‌ها').click()
    await original.locator('.locate-message').click()
    assert.equal(await target.locator('.question').textContent(), report)
    assert.equal(await target.locator('.save-reply').getAttribute('aria-pressed'), 'true')
    assert.equal(await p.locator('.turn').count(), 2)
    await hub.click()
    await original.locator('.unsave').click()
    await panel.locator('.collection .no-items').waitFor()
    assert.equal(await entries.count(), 0)
    await visit('inbox')
    await panel.locator('.earlier').click()
    await draft(idea).click()
    assert.equal(await field.inputValue(), idea)
    assert.equal(await p.locator('.turn, .waiting-turn').count(), 0)
    }
    await p.close()
    console.log(`V${id} ${width}×${height} dock and workspace journey passed`)
  }
}
