const assert = require('node:assert/strict')
const {base, preview, convo, create, send, answer} = require('./journey.cjs')

async function checkHeader(page) {
  const overlaps = await page.evaluate(() => {
    const items = [...document.querySelectorAll('.cal-actions button, .cal-search h2, .cal-find, .cal-search .close-layer, .art-trigger h1, .history-back')].filter(item => !item.closest('[inert]'))
    return items.filter((item,index) => {
      if (getComputedStyle(item).visibility === 'hidden') return false
      const box = item.getBoundingClientRect()
      return items.slice(index+1).some(other=>{
        const rect = other.getBoundingClientRect()
        return rect.width && rect.height && box.left < rect.right && box.right > rect.left &&
               box.top < rect.bottom && box.bottom > rect.top
      })
    }).map(el => el.className || el.textContent)
  })
  assert.deepEqual(overlaps, [], 'Calendar controls and labels must stay clear of each other')
}

async function check(browser, version, width, height) {
  const page = await base(browser, width, height, {isMobile: true, hasTouch: true, reducedMotion: 'reduce'})
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const find = selector => page.locator(selector)
  const tap = selector => find(selector).tap()
  const tab = name => tap('[data-tab=' + name + ']')
  const row = name => find('.agent-row').filter({hasText: name})
  const main = find('[data-tab=agent]')
  const profile = find('.user-profile')
  const settings = find('.agent-settings')
  try {
    await page.clock.setFixedTime(new Date('2026-12-27T18:30:00Z'))
    await convo(page, version)
    await find('.art-trigger .to-talk').waitFor()
    assert.equal(await find('.art-trigger .more').count(),0)
    await tap('.open-history')
    if (browser.browserType().name() === 'chromium') {
      const client = await page.context().newCDPSession(page)
      const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', {type, touchPoints})
      const center = async selector => {
        const box = await find(selector).boundingBox()
        return {x: box.x + box.width / 2, y: box.y + box.height / 2}
      }
      try {
        // Releasing the finger must not send a compatibility click to the new sheet.
        await touch('touchStart', await center('.agent-chat'))
        await find('.agent-menu').waitFor()
        await touch('touchEnd')
        await tap('.agent-menu .close-layer')
        assert.equal(await find('.composer').count(), 0)

        // Moving capture from the icon to the dock must preserve the drag.
        const start = await center('[data-tab=inbox]')
        const end = await center('[data-tab=home]')
        await touch('touchStart', start)
        for (const fraction of [.2, .4, .6, .8, 1]) {
          await touch('touchMove', {x: start.x + (end.x - start.x) * fraction, y: start.y})
        }
        await touch('touchEnd')
        await find('.dashboard').waitFor()
        // Chromium suppresses the click of a second touch immediately after a drag.
        await page.waitForTimeout(650)
      } finally {
        await client.detach()
      }
    }
    await tab('calendar')
    await find('.cal-page').waitFor()
    assert.equal(await find('.sky-light, [data-body=moon], [data-body=sun]').count(),0)
    await checkHeader(page)
    await tap('.cal-actions button[aria-label="جست‌وجو در تقویم"]')
    await checkHeader(page)
    await tap('.close-layer')
    assert.equal(await find('.art-trigger .more,.cal-dock .cal-assist').count(), 0)
    const nav = find('.hub-nav')
    assert.equal(await nav.innerText(), '')
    assert.ok(await nav.locator('button').evaluateAll(items=>items.every(el=>!!el.getAttribute('aria-label'))))
    assert.deepEqual(await nav.locator('button').evaluateAll(nodes => nodes.map(n=>n.dataset.tab)),
      ['home','inbox','agent','calendar','apps'])
    const button = await find('.cal-create').boundingBox()
    const bar = await nav.boundingBox()
    const grid = await find('.cal-page').boundingBox()
    assert.ok(Math.abs(button.y - bar.y) < 1 && Math.abs(button.height - bar.height) < 1)
    assert.ok(Math.abs(grid.x - button.x) < 1 && Math.abs(bar.x + bar.width - grid.x - grid.width) < 1)
    assert.ok(button.x + button.width + 5 <= bar.x)
    assert.deepEqual(await nav.locator('button').evaluateAll(nodes=>nodes.filter(n=>n.offsetWidth < 44 || n.offsetHeight < 44).map(n=>n.dataset.tab)), [])
    await tap('.cal-create')
    await tap('.cal-manual')
    await find('.cal-title-field').fill('مرور قرارداد')
    await tap('.task-save')
    await find('.cal-line').filter({hasText:'مرور قرارداد'}).waitFor()
    await tab('home')
    await tap('.open-account')
    const nickname = profile.locator('[name=nickname]')
    const username = profile.locator('[name=username]')
    const role = profile.locator('[name=role]')
    assert.equal(await nickname.inputValue(), 'امید')
    await username.fill('نام نامعتبر')
    await tap('.user-profile .profile-save')
    await profile.locator('[aria-invalid=true]').first().waitFor()
    await username.fill('omid.work')
    await nickname.fill('آرش')
    await role.fill('مدیر محصول')
    assert.equal(await role.evaluate(field=>getComputedStyle(field).textAlign),'start')
    assert.equal(await role.getAttribute('dir'),'rtl')
    assert.equal(await username.getAttribute('dir'),'ltr')
    await profile.locator('input[type=file]').setInputFiles({
      name:'bad.png', mimeType:'image/png', buffer: Buffer.from('bad image')
    })
    await profile.getByRole('alert').first().waitFor()
    const picture = Buffer.from(await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = 'gold'
      ctx.fillRect(0,0,300,150)
      return canvas.toDataURL().split(',')[1]
    }), 'base64')
    await profile.locator('input[type=file]').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:picture})
    await profile.locator('img').waitFor()
    await tap('.user-profile .profile-save')
    await find('.open-account img').waitFor()
    assert.match(await find('.dashboard h1').innerText(), /آرش/)
    await tap('.open-account')
    await nickname.fill('تغییر موقت')
    await tap('.user-profile .profile-cancel')
    assert.match(await find('.dashboard h1').innerText(), /آرش/)
    await tab('inbox')
    assert.equal(await find('.section-title h1').innerText(), 'دستیار ها')
    assert.equal(await find('.art-trigger .open-profile, .more').count(), 0)
    await tap('.new-chat')
    await create(page, 'سپید', 1)
    await find('.composer textarea').fill('پیش‌نویس سپید')
    await tap('.open-history')
    assert.match(await main.getAttribute('aria-label'), /باربد/)
    await row('سپید').locator('.agent-chat').click({button:'right'})
    await tap('.make-main')
    assert.match(await main.getAttribute('aria-label'), /سپید/)
    await row('باربد').locator('.agent-chat').tap()
    await tap('.open-history')
    await main.tap()
    assert.equal(await find('.composer textarea').inputValue(),'پیش‌نویس سپید')
    await tap('.open-history')
    const first = row('باربد').locator('.agent-chat')
    await first.press('Shift+F10')
    await tap('.edit-agent')
    assert.equal(await settings.locator('[name=agent-name]').inputValue(),'باربد')
    await tap('.profile-cancel')
    const rect = await first.boundingBox()
    await page.mouse.move(rect.x+15,rect.y+20)
    await page.mouse.down()
    await find('.agent-menu').waitFor()
    await page.mouse.up()
    await tap('.delete-agent')
    await tap('.cancel-delete')
    assert.equal(await find('.agent-row').count(), 2)
    assert.equal(await first.evaluate(el=>el===document.activeElement),true)
    await first.click({button:'right'})
    await tap('.delete-agent')
    await tap('.confirm-delete')
    assert.match(await main.getAttribute('aria-label'), /سپید/)
    assert.equal(await find('.agent-row').count(),1)
    await find('.manage-agent:focus').waitFor()
    await page.reload()
    await find('.open-account img').waitFor()
    await tap('.open-account')
    assert.equal(await username.inputValue(), 'omid.work')
    assert.equal(await nickname.inputValue(), 'آرش')
    assert.equal(await role.inputValue(), 'مدیر محصول')
    await tap('.clear-photo')
    await find('.pick-photo:focus').waitFor()
    await tap('.user-profile .profile-save')
    await page.reload()
    await find('.open-account').waitFor()
    assert.equal(await find('.open-account img').count(),0)
    await tab('calendar')
    await find('.cal-line').filter({hasText:'مرور قرارداد'}).waitFor()
    await tab('inbox')
    await main.tap()
    await send(page,'گزارش تیم محصول')
    await tap('.open-history')
    await row('سپید').locator('.agent-chat').click({button:'right'})
    await tap('.delete-agent')
    await tap('.confirm-delete')
    await find('.blank-workspace').waitFor()
    assert.equal(await find('.agent-row').count(),0)
    await find('.new-chat:focus').waitFor()
    await page.reload()
    await find('.dashboard').waitFor()
    await tab('inbox')
    await find('.blank-workspace').waitFor()
    await main.tap()
    await find('.new-agent [name=agent-name]').fill('الوند')
    await tap('.save-pal')
    await main.tap()
    assert.equal(await find('.turn,.waiting-turn').count(),0)
    assert.equal(await find('.composer textarea').getAttribute('placeholder'), 'پیام به الوند')
    assert.deepEqual(errors,[])
    console.log('V' + version, 'profile, menu, main assistant, deletion, calendar, reload and header checks passed')
  } finally {
    await page.close()
  }
}
async function restoredWorkspace(browser) {
  const page = await base(browser, 390, 844, {reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', error=>errors.push(error.message))
  const find = selector=>page.locator(selector)
  const click = selector=>find(selector).click()
  const tab = key=>click('[data-tab='+key+']')
  const row = name=>find('.agent-row').filter({hasText:name})
  const manage = name=>row(name).locator('.manage-agent').click()
  const main = find('[data-tab=agent]')
  const notification = find('.alert-pref [role=switch]')
  try {
    // A pre-profile session with distinct active and first assistants and a stale preference.
    await page.addInitScript(()=>{
      const key='ava.preview.session.21'
      if(sessionStorage.getItem(key))return
      const agents=['نیلوفر','سروش','بردیا'].map((name,color)=>{
        const profile={name,color,role:'',shape:0,prop:0,mood:0,style:0}
        return {profile,original:profile}
      })
      const quiet={brief:false,followUp:true,notify:false}
      sessionStorage.setItem(key,JSON.stringify({
        nickname:'امید',agents,active:1,preferences:{2:quiet,3:quiet}
      }))
    })
    await page.goto(preview.href+'?v=21')
    await find('.dashboard').waitFor()
    assert.match(await main.getAttribute('aria-label'),/نیلوفر/)
    await find('[data-tab=home]').press('ArrowLeft')
    await find('[data-tab=inbox]:focus').press('Enter')
    await row('بردیا').locator('.agent-chat').hover()
    if(await page.evaluate(()=>matchMedia('(hover:hover)').matches)){
      await row('بردیا').locator('.manage-agent span').waitFor()
    }
    await manage('بردیا')
    await click('.make-main')
    await page.reload()
    await find('.dashboard').waitFor()
    assert.match(await main.getAttribute('aria-label'),/بردیا/)
    await tab('calendar')
    await click('.cal-create')
    await click('.cal-assist')
    assert.equal(await find('.cal-helper select').inputValue(),'2')
    await find('.cal-helper select').selectOption('1')
    await find('.cal-prompt textarea').fill('امروز ساعت ۱۲ هماهنگی شعبه')
    await click('.cal-prompt [type=submit]')
    await click('.task-save')
    await find('.cal-line').filter({hasText:'هماهنگی شعبه'}).waitFor()
    await tab('inbox')
    await tab('agent')
    // Trigger the queued reply and the confirmed deletion within the same event.
    await page.evaluate(()=>{
      const timeout=window.setTimeout
      window.setTimeout=(fn,delay,...args)=>{
        if(delay===1560){
          window.finishReply=()=>fn(...args)
          return 0
        }
        return timeout(fn,delay,...args)
      }
      window.resumeTimers=()=>{window.setTimeout=timeout}
    })
    await send(page,'گزارش امروز تیم محصول')
    await find('.waiting-turn').waitFor()
    await page.evaluate(()=>window.resumeTimers())
    await click('.open-history')
    await manage('سروش')
    await click('.delete-agent')
    await find('.confirm-delete').evaluate(button=>{
      button.addEventListener('click',()=>window.finishReply(),{once:true})
    })
    await click('.confirm-delete')
    assert.match(await main.getAttribute('aria-label'),/بردیا/)
    await tab('agent')
    await answer(page,'report')
    assert.equal(await find('.turn').count(),1)
    await send(page,'گزارش امروز تیم محصول')
    await find('.turn').nth(1).waitFor()
    await click('.open-history')
    await tab('calendar')
    await click('.cal-summary')
    assert.match(await find('.cal-inspect').innerText(), /سروش/)
    await click('.close-layer')
    await tab('inbox')
    await manage('بردیا')
    await click('.edit-agent')
    assert.equal(await notification.getAttribute('aria-checked'),'false')
    await find('[name=agent-name]').fill('کیان')
    await click('.profile-save')
    assert.match(await main.getAttribute('aria-label'),/کیان/)
    await click('.new-chat')
    await create(page,'هانا')
    await click('.open-history')
    await manage('هانا')
    await click('.edit-agent')
    assert.equal(await notification.getAttribute('aria-checked'),'true')
    await click('.profile-cancel')
    await manage('کیان')
    await click('.delete-agent')
    await page.keyboard.press('Escape')
    await row('کیان').locator('.manage-agent:focus').waitFor()
    await manage('کیان')
    await click('.delete-agent')
    await click('.confirm-delete')
    assert.match(await main.getAttribute('aria-label'),/نیلوفر/)
    await tab('apps')
    await click('.tools-profile button')
    await page.evaluate(()=>{
      const store=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(this===sessionStorage)throw new DOMException('Full','QuotaExceededError')
        store.call(this,key,value)
      }
    })
    await find('.user-profile [name=role]').fill('سرپرست محصول')
    await click('.user-profile .profile-save')
    await find('.account-saved').filter({hasText:'بارگذاری دوباره'}).waitFor()
    assert.match(await find('.tools-profile').innerText(),/سرپرست محصول/)
    assert.deepEqual(errors,[])
    console.log('Legacy restore, pin, in-flight reply, task ownership, preference isolation and storage failure passed')
  } finally {
    await page.close()
  }
}

module.exports = async function management(browser) {
  await check(browser,16,320,568)
  await check(browser,21,390,844)
  await restoredWorkspace(browser)
}
