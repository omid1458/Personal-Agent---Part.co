const assert = require('node:assert/strict')
const {declineCall,base, preview, convo} = require('./journey.cjs')

async function checkPrompt(page) {
  const prompt = page.locator('.agent-orbit')
  const label = await prompt.getAttribute('aria-label')
  const initial = await prompt.innerText()
  await page.waitForFunction(previous => {
    const surface = document.querySelector('.prompt-window')
    return surface.childElementCount === 1 && surface.textContent.trim() && surface.textContent !== previous
  }, initial)
  assert.equal(await prompt.getAttribute('aria-label'), label, 'Rotating copy must keep a stable accessible name')
  // Measure the real transition before testing the capture fallback below.
  await page.evaluate(() => {
    function opening(event) {
      if (!event.target.matches('.conversation[data-mode=chat] .conversation-pane')) return
      document.removeEventListener('animationstart', opening)
      window.chatStart = event.target.getBoundingClientRect().top
    }
    document.addEventListener('animationstart', opening)
  })
  await prompt.tap()
  await page.locator('.composer textarea:focus').waitFor()
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-launch'))
  const rise = await page.locator('.conversation-pane').evaluate(el => window.chatStart - el.getBoundingClientRect().top)
  assert.ok(rise > 0, 'Chat should rise from the writing surface')
  await page.locator('.open-history').tap()
  await page.locator('.dashboard').waitFor()
}

async function checkLaunch(page) {
  const find = selector => page.locator(selector)
  const waitForEnd = () => page.waitForFunction(() => {
    const root = document.documentElement
    return !root.hasAttribute('data-launch') && !root.style.getPropertyValue('--launch-from')
  })
  const note = find('.note-widget')
  await find('.open-history').click()
  await find('[data-tab=home]').click()
  await note.waitFor()
  await page.mouse.move(1,1)
  await checkPrompt(page)
  await page.waitForTimeout(500)
  const bounds = await note.boundingBox()
  await note.hover()
  await page.waitForTimeout(340)
  const hover = await note.boundingBox()
  assert.ok(Math.abs(hover.width - bounds.width) < 1 && Math.abs(hover.y - bounds.y) < 1)
  await page.mouse.down()
  await page.waitForTimeout(145)
  const pressed = await note.boundingBox()
  const ratio = pressed.width / bounds.width
  assert.ok(Math.abs(ratio - .957) < .008, 'Single glass compression, measured ' + ratio)
  await page.mouse.up()
  await find('.section-back').waitFor()
  await waitForEnd()
  await find('.section-back').click()
  await note.waitFor()

  // Hold the old screenshot until both taps have arrived. The last tap wins.
  await page.evaluate(() => {
    document.startViewTransition = callback => {
      const finished = new Promise(resolve => setTimeout(() => {callback(); resolve()}, 75))
      return {ready:Promise.resolve(),finished,skipTransition(){}}
    }
    document.querySelector('.note-widget').click()
    document.querySelector('.day-widget').click()
  })
  await waitForEnd()
  await find('[data-section=calendar]').waitFor({timeout:1800})
  assert.equal(await find('[data-section=library]').count(),0)
  await find('[data-tab=home]').click()
  await note.waitFor()
  await page.evaluate(() => {
    document.querySelector('.note-widget').click()
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
  })
  await page.waitForTimeout(140)
  await waitForEnd()
  assert.equal(await note.count(),1)

  // A resize should finish the active navigation and ignore its late callback.
  await page.evaluate(() => {
    document.querySelector('.note-widget').click()
    window.dispatchEvent(new Event('resize'))
  })
  await find('[data-section=library] .library-tabs [aria-pressed=true]').waitFor()
  await waitForEnd()
  await find('.section-back').click()
  await note.waitFor()
  await page.waitForTimeout(140)
  assert.equal(await note.count(),1)

  // A failed capture and a missing API both need a visible destination from the outset.
  for (const throws of [true,false]) {
    const visible = await page.evaluate(throws => {
      document.startViewTransition = throws ? () => { throw Error('Capture unavailable') } : undefined
      document.querySelector('.note-widget').click()
      const heading = document.querySelector('.section-title')
      if (!heading) return false
      for (let node = heading; node; node = node.parentElement) {
        if (Number(getComputedStyle(node).opacity) === 0) return false
      }
      return true
    },throws)
    assert.ok(visible,'Fallback must show the destination without waiting for a missing screenshot')
    await find('.section-back').click()
    await note.waitFor()
    await waitForEnd()
  }
  await find('.widget.attention').click()
  await find('.daily-sheet').waitFor()
  assert.equal(await find('.cal-title-field,.daily-sheet .add-task').count(),0)
  await page.keyboard.press('Escape')
  await waitForEnd()
  assert.equal(await find('.cal-title-field').count(),0)
  assert.equal(await find('[style*="view-transition-name: ava-"]').count(),0)
  await find('.agent-orbit').click()
  await find('.composer textarea:focus').waitFor()
  await page.emulateMedia({reducedMotion:'reduce'})
  await find('html[data-still]').waitFor()
  await waitForEnd()
  assert.equal(await find('[style*="view-transition-name: ava-"]').count(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await find('html:not([data-still])').waitFor()
}

async function checkTyping(page) {
  const field = page.locator('.composer textarea')
  const beam = page.locator('.typing-caret')
  await field.evaluate(input => {
    input.blur()
    input.focus()
    input.blur()
    input.focus()
  })
  await field.evaluate(input => {
    window.firstCaret = []
    function sample() {
      const beam = document.querySelector('.typing-caret')
      const box = input.getBoundingClientRect()
      if (!beam.hidden) window.firstCaret.push((beam.getBoundingClientRect().left-box.left)/box.width)
      if (!input.value || input.value === 'س') requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.locator('.composer textarea[data-soft-caret]').waitFor()
  await page.keyboard.insertText('س')
  await page.waitForTimeout(260)
  const positions = await page.evaluate(() => window.firstCaret)
  assert.ok(positions.length && positions.every(x => x > .55 && x <= 1.02), JSON.stringify(positions))
  await field.fill('test')
  await page.waitForFunction(() => {
    const input = document.activeElement
    const box = input.getBoundingClientRect()
    const caret = document.querySelector('.typing-caret').getBoundingClientRect()
    return input.dir === 'ltr' && caret.x > box.x && caret.x < box.x + box.width * .55
  })
  await field.selectText()
  await beam.waitFor({state:'hidden'})
  await field.fill('پیام')
  await field.dispatchEvent('compositionstart')
  await beam.waitFor({state:'hidden'})
  await page.keyboard.press('Enter')
  await field.dispatchEvent('compositionend')
  await field.evaluate(input => {
    const enter = new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})
    Object.defineProperty(enter,'keyCode',{value:229})
    input.dispatchEvent(enter)
  })
  assert.equal(await page.locator('.turn').count(),0)
  await page.keyboard.press('Shift+Enter')
  assert.ok((await field.inputValue()).includes('\n'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('html[data-still]').waitFor()
  await beam.waitFor({state:'hidden'})
  assert.equal(await field.getAttribute('data-soft-caret'),null)
  await page.keyboard.press('Enter')
  await page.locator('.turn .answer').waitFor()
  assert.equal(await page.locator('.turn').count(),1)
}

// Pending reminders stay onscreen until acknowledged. A folded stack must
// never intercept a tap on the first assistant, profile, or the call controls.
async function checkFoldedReminders(page) {
  const find = selector => page.locator(selector)
  async function reachable(selector) {
    await find(selector).first().waitFor()
    await page.waitForFunction(selector => {
      const node = document.querySelector(selector)
      const box = node.getBoundingClientRect()
      const hit = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2)
      return box.height > 0 && node.contains(hit)
    }, selector, {timeout:2500})
  }
  await reachable('.attention')
  await reachable('.home-menu-trigger')
  await reachable('.dashboard h1')
  await find('[data-tab=inbox]').tap()
  await find('.manage-agent').first().tap({timeout:2500})
  await find('.agent-menu').waitFor()
  await page.keyboard.press('Escape')
  await find('.agent-chat').first().tap()
  await reachable('.open-profile')
  await find('.name-tag').tap()
  await find('.layer-panel').waitFor()
  await page.keyboard.press('Escape')
  await find('.to-talk').tap()
  await declineCall(page)
  await reachable('.voice-stage')
  await page.setViewportSize({width:568,height:320})
  await reachable('.voice-stage')
  await reachable('.hangup')
  await find('.hangup').tap()
  await page.setViewportSize({width:320,height:568})
  await find('.open-history').tap()
  await find('[data-tab=home]').tap()
  await find('.stack-count').waitFor()
}

async function checkReminders(page) {
  const find = selector => page.locator(selector)
  await find('.open-history').click()
  await find('[data-tab=calendar]').click()
  const today = Number(await find('.cal-day[aria-current=date]').getAttribute('data-day'))
  await page.evaluate(date => {
    const rows = Array.from({length:7},(_,i) => ({
      id:i+100,title:'یادآور '+i,date,kind:'task',agent:-1,start:540,end:600,
      repeat:'once',done:false,reminder:15,color:'iris'
    }))
    localStorage.setItem('ava.calendar.1.16.امید',JSON.stringify(rows))
  },today)
  await page.mouse.move(0,0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.reload()
  await find('.home-menu-trigger').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const count = find('.stack-count')
  const stack = find('.toast-window')
  const first = find('.cal-reminder').first()
  await first.waitFor()
  await page.waitForTimeout(600)
  const title = await first.locator('bdi').innerText()
  const back = find('.toast-card[data-tucked=true]').first()
  assert.equal(await back.locator('button').count(), 0)
  const layer = await back.boundingBox()
  await page.touchscreen.tap(layer.x+60,layer.y+7)
  assert.equal(await count.getAttribute('aria-expanded'),'false')
  assert.equal(await first.locator('bdi').innerText(),title)
  const button = first.locator('.dismiss-toast')
  const initial = await button.boundingBox()
  await page.mouse.move(initial.x+22,initial.y+22)
  await find('.toast-stack[data-open=true]').waitFor()
  await page.waitForTimeout(610)
  assert.equal(await stack.evaluate(el => el.scrollTop),0)
  assert.ok(Math.abs((await button.boundingBox()).y-initial.y)<1)
  await page.mouse.click(initial.x+22,initial.y+22)
  assert.equal(await find('.cal-reminder').count(),6)
  assert.notEqual(await first.locator('bdi').innerText(),title)
  await stack.evaluate(el => {el.scrollTop=el.scrollHeight})
  assert.ok(await stack.evaluate(el => el.scrollTop>0))
  await find('.cal-reminder .dismiss-toast').last().focus()
  await page.keyboard.press('Escape')
  await find('.stack-count[aria-expanded=false]:focus').waitFor()
  await page.waitForTimeout(360)
  assert.equal(await count.getAttribute('aria-expanded'),'false')
  await page.mouse.move(0,0)
  await count.tap()
  await find('.stack-count[aria-expanded=true]').waitFor()
  await page.waitForTimeout(600)
  assert.equal(await stack.evaluate(el => el.scrollTop),0)
  const middle = find('.cal-reminder').nth(2)
  const target = await middle.locator('bdi').innerText()
  await middle.locator('.toast-body').tap()
  const located = find('.cal-line .cal-summary:focus strong')
  await located.waitFor()
  assert.equal(await located.innerText(),target)
  await find('.toast-stack[data-open=false]').waitFor()
  await page.waitForFunction(() => {
    const label = document.querySelector('.cal-line .cal-summary:focus strong')
    const row = label.getBoundingClientRect()
    const hit = document.elementFromPoint(row.x + row.width/2,row.y + row.height/2)
    return hit?.closest('.cal-line') === label.closest('.cal-line') &&
      row.bottom < document.querySelector('.hub-nav').getBoundingClientRect().top
  })
  await find('[data-tab=calendar]').tap()
  await page.waitForFunction(() => document.querySelector('.cal-page').scrollTop === 0)
  await find('.cal-title').tap({timeout:2200})
  await find('.cal-jump').waitFor()
  await page.keyboard.press('Escape')
  await find('[data-tab=home]').tap()
  await find('.home-menu-trigger').tap()
  await find('.open-notifications').tap()
  const selected = find('.notice-tools [aria-pressed=true]')
  await selected.press('ArrowLeft')
  await find('.notice-tools [aria-pressed=true]:focus').waitFor()
  await page.waitForTimeout(320)
  const marker = await find('.notice-tools .sliding-pill').boundingBox()
  const active = await selected.boundingBox()
  assert.ok(Math.abs(marker.x - active.x)<1.5 && Math.abs(marker.width - active.width)<1.5)
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:568,height:320})
  await count.tap()
  await find('.toast-stack[data-open=true]').waitFor()
  const rect = await stack.boundingBox()
  assert.ok(rect.y + rect.height <= 320)

  // Reopen in the same alert minute. Only the two acknowledged rows should be gone.
  await page.setViewportSize({width:320,height:568})
  await page.reload()
  await find('.home-menu-trigger').waitFor()
  await count.waitFor()
  await checkFoldedReminders(page)
  await find('.home-menu-trigger').focus()
  await count.press('Enter')
  await find('.toast-stack[data-open=true]').waitFor()
  const labels = await find('.cal-reminder bdi').allTextContents()
  assert.equal(labels.length,5)
  assert.ok(!labels.includes(title) && !labels.includes(target))
  const dismiss = find('.cal-reminder .dismiss-toast')
  await dismiss.nth(1).press('Enter')
  assert.equal(await dismiss.count(),4)
  assert.equal(await find('.cal-reminder:has(:focus) bdi').innerText(),labels[2])
  while (await dismiss.count() > 1) {
    await dismiss.last().press('Enter')
    assert.ok(await dismiss.last().evaluate(button => button === document.activeElement))
  }
  await dismiss.press('Enter')
  await find('.home-menu-trigger:focus').waitFor()
  assert.equal(await find('.cal-reminder,.stack-count,.bell-count').count(),0)
}

module.exports = async function interactions(browser) {
  const page = await base(browser,320,568,{hasTouch:true,timezoneId:'Asia/Tehran',reducedMotion:'no-preference'})
  page.setDefaultTimeout(10500)
  const errors = []
  page.on('pageerror',error => errors.push(error.message))
  await page.addInitScript(() => {
    const now = Date.now.bind(Date)
    // Each load starts at 08:45 Tehran, the due minute for the queued rows.
    // Keep the clock advancing normally for gestures and key event timing.
    const offset = Date.parse('2026-12-22T05:15:00Z') - now()
    Date.now = () => now()+offset
  })
  try {
    await page.goto(preview.href)
    const password = page.locator('[name=password]')
    await password.fill('ava123')
    await page.locator('.show-password').tap()
    await password.focus()
    await page.waitForTimeout(140)
    assert.equal(await password.getAttribute('type'),'text')
    assert.equal(await password.getAttribute('data-soft-caret'),null)
    await convo(page,16)
    await checkLaunch(page)
    await checkTyping(page)
    await checkReminders(page)
    assert.deepEqual(errors,[])
    console.log('V16 glass press, fallback, interruption, RTL caret, IME, reduced motion, tabs and stacked reminders passed')
  } finally {
    await page.close()
  }
}
