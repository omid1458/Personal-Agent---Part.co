const assert = require('node:assert/strict')
const {base, convo, send} = require('./journey.cjs')

module.exports = async function notifications(browser){
  const page = await base(browser, 320, 568, {
    hasTouch:true, reducedMotion:'reduce', timezoneId:'Asia/Tehran'
  })
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(9000)
  const find = selector=>page.locator(selector)
  const tap = selector=>find(selector).tap()
  const byName = name=>page.getByRole('button',{name,exact:true})
  const menu = find('.home-menu-trigger')
  const dropdown = find('.profile-dropdown')
  async function showNotifications(unread){
    await menu.tap()
    if(unread){
      assert.equal(await dropdown.locator('.menu-count').innerText(),unread)
      assert.ok((await dropdown.locator('.open-notifications').getAttribute('aria-label')).includes(unread))
      assert.ok((await menu.getAttribute('aria-label')).includes(unread))
    }
    await dropdown.locator('.open-notifications').tap()
  }
  const sheet = find('.notification-sheet')
  const notice = title=>find('.notice-row').filter({hasText:title})
  async function at(minute){
    await page.clock.setFixedTime(new Date('2026-12-22T05:'+minute+':00Z'))
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  }
  async function exitChat(){
    await tap('.open-history')
    await tap('[data-tab=home]')
  }
  try{
    await at(10)
    await convo(page,16)
    await exitChat()
    assert.equal(await find('.weather-chip,.bell-count').count(),0)
    const rect=await menu.boundingBox()
    const copy=await find('.welcome-copy').boundingBox()
    assert.ok(rect.width>=44&&rect.height>=44)
    assert.ok(rect.x+rect.width<=copy.x,'Profile control must stay to the left of the greeting copy')
    await menu.press('Enter')
    await dropdown.locator('.open-account:focus').waitFor()
    assert.equal(await dropdown.getAttribute('aria-modal'),'true')
    assert.equal(await dropdown.locator('[data-destination]').count(),0)
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await dropdown.locator('.open-account:focus').waitFor()
    await page.keyboard.press('Escape')
    await find('.home-menu-trigger:focus').waitFor()
    await page.keyboard.press('Space')
    await dropdown.locator('.open-account:focus').waitFor()
    await page.keyboard.press('ArrowDown')
    await dropdown.locator('.open-notifications:focus').press('Enter')
    await sheet.locator('h2:focus').waitFor()
    assert.match(await sheet.innerText(),/هنوز اعلانی نداری/)
    assert.equal(await sheet.getAttribute('aria-modal'),'true')
    for(const key of ['Tab','Tab','Shift+Tab']){
      await page.keyboard.press(key)
      assert.equal(await sheet.locator('.close-layer:focus').count(),1,key)
    }
    const scroll=sheet.locator('.layer-scroll')
    assert.ok(await scroll.evaluate(el=>el.scrollHeight<=el.clientHeight+1))
    await page.keyboard.press('Escape')
    await find('.home-menu-trigger:focus').waitFor()
    await tap('.day-widget')
    for(const title of ['بررسی قرارداد','گزارش Q4']){
      await tap('.cal-create')
      await tap('.cal-manual')
      await find('.cal-title-field').fill(title)
      await tap('.cal-form .cal-all-day')
      for(const [name,value] of [['ساعت شروع','9'],['دقیقهٔ شروع','0'],['یادآور','15']]){
        await find('.cal-edit').getByRole('combobox',{name,exact:true}).selectOption(value)
      }
      await tap('.task-save')
      await find('.cal-edit').waitFor({state:'detached'})
    }
    await tap('[data-tab=home]')
    await at(15)
    await find('.cal-reminder').waitFor()
    assert.equal(await find('.bell-count').innerText(),'۲')
    const first=await find('.cal-reminder bdi').innerText()
    const other=first==='گزارش Q4'?'بررسی قرارداد':'گزارش Q4'
    await showNotifications('۲')
    assert.equal(await find('.notice-row[data-unread=true]').count(),2)
    await notice(other).tap()
    assert.equal(await find('.cal-inspect h3').innerText(),other)
    await tap('.close-layer')
    assert.equal(await find('.cal-reminder bdi').innerText(),first)
    assert.equal(await find('.bell-count').innerText(),'۱')
    await showNotifications('۱')
    await byName('خوانده‌نشده').tap()
    assert.equal(await find('.notice-row').count(),1)
    await tap('.read-notices')
    await find('.notices-empty').waitFor()
    await find('.notice-tools [aria-pressed=true]:focus').waitFor()
    assert.equal(await find('.cal-reminder,.bell-count').count(),0)
    await byName('همه').tap()
    assert.equal(await find('.notice-row[data-unread=false]').count(),2)
    await page.reload()
    await menu.waitFor()
    assert.equal(await find('.cal-reminder,.bell-count').count(),0)
    await tap('[data-tab=agent]')
    await send(page,'سلام')
    await exitChat()
    await showNotifications()
    await find('.notice-row[data-kind=reply][data-unread=true]').waitFor()
    assert.equal(await find('.bell-count').innerText(),'۱')
    await find('.notice-row[data-kind=reply]').tap()
    await find('.turn[data-located=true] .response').waitFor()
    await send(page,'برنامه فردا')
    await find('.turn').nth(1).waitFor()
    await exitChat()
    assert.equal(await find('.bell-count,.hub-nav .unread-dot').count(),0)
    await showNotifications()
    await find('.notice-row[data-kind=reply]').tap()
    assert.equal(await find('.turn[data-located=true] .question').innerText(),'سلام')
    assert.ok(await find('.chat-log').evaluate(view=>{
      const selected=view.querySelector('.turn[data-located=true]')
      const clear=parseFloat(getComputedStyle(view).scrollPaddingTop)
      return selected.getBoundingClientRect().top>=view.getBoundingClientRect().top+clear-1
    }),'The linked reply must start below the conversation fade')
    await send(page,'گزارش تیم')
    await exitChat()
    await find('.bell-count').waitFor()
    await showNotifications()
    await tap('.read-notices')
    assert.equal(await find('.bell-count,.hub-nav .unread-dot').count(),0)
    assert.match(await sheet.getByRole('status').innerText(),/همهٔ اعلان‌ها را خواندی/)
    await page.keyboard.press('Escape')
    await find('.home-menu-trigger:focus').waitFor()
    // Even when the browser refuses only the read receipts, keep this view
    // usable and surface the problem where the user sees the opened item.
    await page.evaluate(()=>sessionStorage.removeItem('ava.calendar.1.16.امید.alerts'))
    await page.addInitScript(()=>{
      const store=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key.endsWith('.alerts'))throw new DOMException('Full','QuotaExceededError')
        return store.call(this,key,value)
      }
    })
    await page.reload()
    await showNotifications()
    await notice(first).tap()
    await find('.cal-inspect [role=alert] .warning-icon').waitFor()
    await tap('.close-layer')
    assert.equal(await find('.bell-count').innerText(),'۱')
    await showNotifications()
    await sheet.getByRole('alert').locator('.warning-icon').waitFor()
    await tap('.read-notices')
    assert.equal(await find('.bell-count,.cal-reminder').count(),0)
    assert.deepEqual(errors,[])
    console.log('V16 notifications passed: empty, focus, two live reminders, correct detail, read state, reload, chat targets and read all')
  }finally{await page.close()}
}
