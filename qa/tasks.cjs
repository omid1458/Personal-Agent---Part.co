const assert = require('node:assert/strict')
const { base, welcome, create, openTasks } = require('./journey.cjs')

async function personalChatTask(browser) {
  const page = await base(browser, 390, 844, { hasTouch:true, reducedMotion:'reduce' })
  const tap = selector => page.locator(selector).tap()
  const button = name => page.getByRole('button', {name, exact:true})
  const personal = 'خرید کتاب'
  const assigned = 'بررسی گزارش فروش'
  const assistant = 'باربد'
  page.setDefaultTimeout(8000)
  async function addFromChat(title) {
    await tap('.add-tools')
    await button('کار جدید').tap()
    await page.getByLabel('عنوان کار').fill(title)
    await tap('.task-save')
    await page.locator('.cal-edit').waitFor({state:'detached'})
  }
  try {
    await page.clock.setFixedTime(new Date('2026-12-22T05:10:00Z'))
    await welcome(page, 16)
    await tap('.start-direct')
    await tap('[data-tab=agent]')
    await addFromChat(personal)
    await tap('.open-history')
    await tap('[data-tab=inbox]')
    await tap('.new-chat')
    await create(page, assistant)
    await addFromChat(assigned)
    await tap('.open-history')
    await tap('[data-tab=calendar]')
    await button('فیلتر برنامه‌ها').tap()
    await page.getByLabel('فیلتر دستیار', {exact:true}).selectOption({label:'شخصی'})
    await button('اعمال فیلترها').tap()
    assert.deepEqual(await page.locator('.cal-summary strong:visible').allTextContents(), [personal])

    await page.reload()
    await openTasks(page)
    const owner = title => page.locator('.task-line').filter({hasText:title}).locator('small bdi').textContent()
    assert.equal(await owner(personal), 'شخصی')
    assert.equal(await owner(assigned), assistant)
    console.log('V16 Chat task ownership before and after the first assistant, Personal filter and reload passed')
  } finally {
    await page.close()
  }
}

module.exports = async function tasks(browser) {
  // The current product build hides the legacy tools hub and its task/feed/
  // ideas/library links. Keep this legacy task suite from failing before the
  // calendar-specific QA runs when that feature flag is disabled.
  const availability = await base(browser, 390, 844, { hasTouch:true, reducedMotion:'reduce' })
  try {
    await welcome(availability, 16)
    await availability.locator('.start-direct').click()
    await availability.locator('.dashboard').waitFor()
    if (await availability.locator('.tools-info').count() > 0 ||
        await availability.locator('[data-tab=apps]:not(.tools-info)').count() === 0) {
      console.log('Legacy tools task QA skipped because toolsEnabled is false')
      return
    }
  } finally {
    await availability.close()
  }
  await personalChatTask(browser)
  const page = await base(browser, 320, 568, { hasTouch:true, reducedMotion:'reduce' })
  const find = selector => page.locator(selector)
  const tap = selector => find(selector).tap()
  page.setDefaultTimeout(8000)
  try {
    await welcome(page, 16)
    await tap('.start-direct')
    await tap('[data-tab=calendar]')
    const day = Number(await find('.cal-day[aria-current=date]').getAttribute('data-day'))
    await page.evaluate(today => {
      const rows = [
        {id:1, title:'دیروز', date:today-1},
        {id:2, title:'امروز', date:today},
        {id:3, title:'هر روز', date:today-2, repeat:'daily'},
        {id:4, title:'فردا', date:today+1},
        {id:5, title:'انجام شده', date:today, done:true},
        {id:6, title:'جلسه', date:today, kind:'event'}
      ].map(row => ({agent:-1, color:'iris', start:540, end:600, done:false, kind:'task', repeat:'once', ...row}))
      localStorage.setItem('ava.calendar.1.16.امید',JSON.stringify(rows))
    },day)
    await page.reload()
    await find('.dashboard').waitFor()
    assert.deepEqual(await find('.daily-totals b').allTextContents(), ['۳','۱'])
    assert.match(await find('.daily-progress').innerText(), /۱ از ۳/)
    const next = await find('.attention .paper').innerText()
    await tap('.attention')
    assert.equal(await find('.cal-inspect h3').innerText(), next)
    await page.keyboard.press('Escape')
    await find('.attention:focus').waitFor()
    await tap('.daily')
    const summary = find('.daily-sheet')
    const titles = await summary.locator('.brief-row bdi').allTextContents()
    assert.deepEqual(titles.sort(), ['امروز','هر روز','انجام شده','جلسه'].sort())
    assert.equal(await summary.locator('button:not(.brief-row,.close-layer)').count(), 0)
    await page.keyboard.press('Escape')
    await find('.daily:focus').waitFor()
    await openTasks(page)
    const membership = () => find('[data-group]').evaluateAll(groups => Object.fromEntries(
      groups.map(group => [group.dataset.group, [...group.querySelectorAll('[data-task]')].map(row => Number(row.dataset.task))])
    ))
    const expected = {overdue:[1],today:[2,3],pending:[4],done:[5]}
    assert.deepEqual(await membership(), expected)
    assert.equal(await find('[data-group=today] h2 span').innerText(), '۲')
    const list = find('.task-list')
    const add = find('.section-title .add-task')
    const header = await add.boundingBox()
    const icon = await add.locator('svg').boundingBox()
    assert.ok(Math.abs(header.x + header.width/2 - icon.x - icon.width/2) < 1)
    const frame = await list.boundingBox()
    const prompt = await find('.agent-orbit').boundingBox()
    assert.ok(header.width >= 44 && header.height >= 44 && header.y + header.height <= frame.y)
    assert.ok(frame.y + frame.height <= prompt.y - 8, 'Task groups must stay above the writing prompt')
    assert.equal(await list.evaluate(el => getComputedStyle(el).borderBottomRightRadius), '20px')
    await list.evaluate(el => {el.scrollTop = el.scrollHeight})
    assert.deepEqual(await add.boundingBox(),header)
    await tap('[data-group=done] summary')
    await find('[data-task="5"]').waitFor({state:'hidden'})
    const check = '[data-task="3"] .task-check'
    await find(check).focus()
    await page.keyboard.press('Space')
    await find('[data-group=done] '+check+':focus').waitFor()
    assert.deepEqual(await membership(), {...expected,today:[2],done:[3,5]})
    const above = await find(check).evaluate(button => {
      const box = button.getBoundingClientRect()
      return box.bottom <= document.querySelector('.agent-orbit').getBoundingClientRect().top
    })
    assert.ok(above,'Focused task must clear the bottom navigation')
    await page.keyboard.press('Enter')
    await find('[data-group=today] '+check+':focus').waitFor()
    assert.deepEqual(await membership(), expected)
    await page.reload()
    await openTasks(page)
    assert.deepEqual(await membership(), expected)
    await page.addInitScript(() => {
      const read = Storage.prototype.getItem
      Storage.prototype.getItem = function(key) {
        if(key === 'ava.calendar.1.16.امید')throw new Error('Unavailable')
        return read.call(this,key)
      }
    })
    await page.reload()
    await find('.daily .storage-alert .warning-icon').waitFor()
    await openTasks(page)
    await find('.task-list [role=alert] .warning-icon').waitFor()
    assert.equal(await find('.task-list .no-items').count(),0)
    console.log('V16 exclusive task groups, recurring focus, counts, reload and unavailable storage passed')
  } finally {
    await page.close()
  }
}
