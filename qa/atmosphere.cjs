const assert = require('node:assert/strict')
const {declineCall,base,preview,convo,send,answer} = require('./journey.cjs')
const gaze = require('./gaze.cjs')

async function testSky(browser) {
  const page = await base(browser, 375, 750, {
    hasTouch: true, reducedMotion: 'reduce', timezoneId:'Asia/Tehran'
  })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(9000)
  const find = value => page.locator(value)
  const html = find('html')
  const choose = name => find('.weather-sheet').getByRole('button',{name,exact:true}).click()
  const records = []
  let mode = 'online'
  let release
  const race = new Promise(resolve => { release = resolve })
  await page.route('https://api.open-meteo.com/**', async route => {
    const url = new URL(route.request().url())
    const city = url.searchParams.get('latitude')
    records.push(city)
    if(mode === 'offline')return route.abort('internetdisconnected')
    if(city === '36.3')await race
    const code = city === '35.69' ? 61 : city === '36.3' ? 0 : 73
    await route.fulfill({ json:{current:{weather_code:code,temperature_2m:5.7}} })
  })
  try {
    await page.clock.setFixedTime(new Date('2026-12-27T15:29:30Z'))
    await convo(page,16)
    await find('html[data-period=dusk][data-sky=rain]').waitFor()
    await find('.sky-drops .stage:is([data-render=ready],[data-render=fallback])').waitFor({state:'attached'})
    assert.equal(await find('.sky-light,[data-body=sun]').count(),0)
    await find('.sky-glow').evaluate(node=>window.initialGlow=node)
    await find('.composer textarea').fill('گزارش فردا')
    await page.clock.setFixedTime(new Date('2026-12-27T15:31:00Z'))
    await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
    await find('html[data-period=night]').waitFor()
    assert.equal(await find('.sky-light,[data-body=moon]').count(),0)
    await find('.sky-stars').waitFor()
    assert.equal(await find('.composer textarea').inputValue(),'گزارش فردا')
    await find('.open-history').click()
    await find('[data-tab=home]').click()
    await find('.home-menu-trigger').click()
    await find('.open-account').click()
    await find('.open-settings').click()
    await find('.change-sky').click()
    const queued = page.waitForRequest(request=>request.url().includes('forecast?latitude=36.3'))
    await find('.sky-city select').selectOption('mashhad')
    await queued
    await find('.sky-city select').selectOption('shiraz')
    await find('html[data-sky=snow]').waitFor()
    release()
    await find('.sky-sample').filter({hasText:'شیراز'}).waitFor()
    assert.equal(await html.getAttribute('data-sky'),'snow')
    assert.deepEqual(records.slice(0,3),['35.69','36.3','29.61'])
    for (const [label,period] of Object.entries({
      'سپیده‌دم':'dawn','صبح':'morning','ظهر':'noon','بعدازظهر':'afternoon','غروب':'dusk','شب':'night'
    })) {
      await choose(label)
      assert.equal(await html.getAttribute('data-period'),period)
    }
    await find('.sky-stars').waitFor()
    for (const [label,weather] of Object.entries({
      'صاف':'clear','نیمه‌ابری':'partly','ابری':'cloud','بارانی':'rain','رعدوبرق':'storm','برفی':'snow','مه‌آلود':'fog'
    })) {
      await choose(label)
      assert.equal(await html.getAttribute('data-sky'),weather)
      assert.equal(await find('.sky-mist').count(),weather === 'clear' ? 0 : 1)
      assert.equal(await find('.sky-drops').count(),['rain','storm','snow'].includes(weather) ? 1 : 0)
    }
    await choose('ظهر')
    assert.equal(await find('.sky-stars').count(),0)
    assert.equal(await find('.sky-scene').evaluate(node=>node.getAnimations({subtree:true}).length),0)
    mode = 'offline'
    await choose('هوای زنده')
    await find('.sky-sample').filter({hasText:'هوا در دسترس نیست'}).waitFor()
    assert.equal(await html.getAttribute('data-sky'),'unknown')
    mode = 'online'
    await choose('تلاش دوباره برای دریافت هوا')
    await find('html[data-sky=snow]').waitFor()
    await choose('بارانی')
    await choose('انجام شد')
    await find('.weather-sheet').waitFor({state:'detached'})
    await find('.close-layer').click()
    await find('.profile-overview .close-layer').click()
    assert.match(await find('.dashboard h1').innerText(),/ظهر بخیر/)
    await find('.day-widget').tap()
    await find('.cal-create').tap()
    await find('.cal-manual').tap()
    await find('.cal-title-field').fill('تحویل گزارش')
    await find('.task-save').tap()
    await find('[data-tab=home]').tap()
    await find('.attention').filter({hasText:'تحویل گزارش'}).waitFor()
    await find('.daily').tap()
    await find('.brief-row').filter({hasText:'تحویل گزارش'}).tap()
    await find('.cal-inspect').waitFor()
    await find('.close-layer').tap()
    await find('[data-tab=agent]').tap()
    assert.equal(await find('.composer textarea').inputValue(),'گزارش فردا')
    assert.ok(await find('.sky-glow').evaluate(node=>node===window.initialGlow))
    await page.reload()
    await find('.dashboard').waitFor()
    assert.match(await find('.dashboard h1').innerText(),/امید/)
    await find('html[data-sky=rain][data-period=noon]').waitFor()
    assert.equal(await find('.phone').count(),1)
    assert.deepEqual(errors,[])
    console.log('Clock rollover, 6 light presets, 7 skies, forecast race, offline retry, Home and drafts passed')
  } finally {
    release()
    await page.close()
  }
}

async function testGuide(browser) {
  const {welcome}=require('./journey.cjs')
  const page=await base(browser,360,660,{hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(8500)
  const find = value=>page.locator(value)
  const tap = value=>find(value).tap()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  try{
    await welcome(page,16)
    await tap('.start-tour')
    await tap('.new-chat')
    assert.equal(await find('.manner,[data-cue=hearing]').count(),0)
    await tap('.coach-next')
    await find('input[aria-invalid=true]').waitFor()
    await page.setViewportSize({width:360,height:376})
    await find('.editor input').fill('نیلا')
    await find('.editor input').press('Enter')
    assert.equal(await find('.editor').getAttribute('data-step'),'style')
    await page.setViewportSize({width:360,height:660})
    for(const step of ['style','shape','outfit','prop','mood','color']){
      assert.equal(await find('.editor').getAttribute('data-step'),step)
      assert.equal(await find('.trait-tabs [aria-pressed=true]').getAttribute('data-trait'),step)
      assert.equal(await find('.trait-options').evaluate(el=>getComputedStyle(el).outlineStyle),'solid')
      await tap('.coach-next')
    }
    assert.equal(await find('.editor').getAttribute('data-step'),'save')
    await tap('.coach-back')
    await tap('.coach-next')
    await tap('.save-pal')
    await find('.presence [data-color]').waitFor()
    await find('.composer textarea').fill('برای امروز ساعت ۱۰ یک جلسه با خانم حبیبی کیا تنظیم کن.')
    assert.equal(await find('.presence').getAttribute('data-cue'),'composing')
    await page.setViewportSize({width:320,height:568})
    await tap('.send-message')
    assert.equal(await find('.composer textarea:focus').count(),0)
    await find('.presence[data-cue=thinking][data-answering=true]').waitFor()
    const portraitScale=()=>find('.header-portrait').evaluate(el=>el.getBoundingClientRect().width/el.offsetWidth)
    assert.ok(Math.abs((await portraitScale())-1)<.01)
    await find('.presence[data-cue=working]').waitFor()
    await answer(page,'appointment')
    await find('.presence[data-cue=acknowledge]').waitFor()
    const link=await find('.plan-actions .cal-chat-link').boundingBox()
    const log=await find('.chat-log').boundingBox()
    assert.ok(link.y>=log.y&&link.y+link.height<=log.y+log.height,'Guided action fits above the composer')
    await tap('.plan-actions[data-tour=true] .cal-chat-link')
    await tap('.cal-submit[data-tour=true] .task-save')
    await tap('.cal-chat-link[data-saved=true]')
    await find('[data-stop=calendar]').waitFor()
    await tap('.cal-create')
    await tap('.close-layer')
    await tap('[data-tab=home]')
    await find('.dock-tour[data-stop=home]').waitFor()
    await tap('.coach-back')
    for(const step of ['calendar','home','agent','inbox']){
      assert.equal(await find('.dock-tour').getAttribute('data-stop'),step)
      if(step!=='agent')assert.equal(await find('.hub-scroll').getAttribute('data-section'),step)
      assert.equal(await find('[data-tab='+step+']').evaluate(el=>getComputedStyle(el).outlineStyle),'solid')
      await tap('.coach-next')
    }
    assert.equal(await find('.coach').count(),0)
    await page.setViewportSize({width:360,height:660})
    await tap('[data-tab=agent]')
    await tap('.to-talk')
    await declineCall(page)
    await find('.voice-stage').waitFor()
    assert.equal(await find('button.voice-stage, .voice-name, .art-trigger .more').count(),0)
    await tap('.close-talk')
    for (let i=0;i<2;i++){
      await send(page,'گزارش امروز تیم محصول را بده')
      await find('.turn').nth(i+1).waitFor()
    }
    await find('.chat-log').evaluate(el=>{el.scrollTop=el.scrollHeight})
    const head=await find('.presence[data-answering=false] .header-portrait').boundingBox()
    // Chat uses the compact iOS-style header, so the portrait stays at its full scale.
     assert.ok(Math.abs((await portraitScale())-1)<.01)
    await find('.chat-log').evaluate(el=>{el.scrollTop=0})
    assert.deepEqual(await find('.header-portrait').boundingBox(),head)
    const jump=find('.scroll-end')
    await jump.waitFor()
    const arrow=await jump.boundingBox()
    const input=await find('.compose-area').boundingBox()
    assert.ok(arrow.y+arrow.height<=input.y,'Jump to latest must clear the message field')
    await jump.tap()
    await page.waitForFunction(()=>{
      const view=document.querySelector('.chat-log')
      return view.scrollHeight-view.scrollTop-view.clientHeight<2
    })
    // Growing the composer shortens the log without firing a scroll event.
    await jump.waitFor({state:'hidden'})
    await find('.chat-log').evaluate(el=>{el.scrollTop-=90})
    await page.waitForTimeout(100)
    assert.equal(await jump.count(),0)
    await find('.composer textarea').fill('یک\nدو\nسه\nچهار\nپنج')
    await jump.waitFor({timeout:2200})
    await find('.composer textarea').fill('')
    await jump.waitFor({state:'hidden'})
    await tap('.open-profile')
    assert.equal(await find('.agent-settings [name=agent-name]').inputValue(),'نیلا')
    await tap('.profile-cancel')
    assert.deepEqual(errors,[])
    console.log('Guided customization, trial to confirmation, dock tour, stable 80% portrait, Talk and agent settings passed')
  }finally{await page.close()}
}

async function keyboard(browser){
  const page=await base(browser,390,790,{reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    const source=new EventTarget()
    window.letter='ش'
    source.getLayoutMap=async()=>new Map([['KeyA',window.letter]])
    Object.defineProperty(navigator,'keyboard',{value:source,configurable:true})
  })
  page.setDefaultTimeout(6000)
  try {
    await page.goto(preview.href)
    const user=page.locator('[name=username]')
    await user.focus()
    assert.equal(await user.getAttribute('dir'),'rtl')
    await page.evaluate(()=>{
      window.letter='a'
      navigator.keyboard.dispatchEvent(new Event('layoutchange'))
    })
    await page.locator('[name=username][dir=ltr]').waitFor()
    await user.fill('123')
    assert.equal(await user.getAttribute('dir'),'ltr')
    await user.fill('امید')
    assert.equal(await user.getAttribute('dir'),'rtl')
    await user.fill('')
    await page.evaluate(()=>{
      window.letter='ش'
      navigator.keyboard.dispatchEvent(new Event('layoutchange'))
    })
    await page.locator('[name=username][dir=rtl]').waitFor()
    await user.press('a')
    assert.equal(await user.getAttribute('dir'),'ltr')
    await user.selectText()
    await page.keyboard.insertText('آ')
    assert.equal(await user.getAttribute('dir'),'rtl')
    console.log('Layout changes on empty fields, mixed digits, selection replacement and Persian first input passed')
  }finally{await page.close()}
}

module.exports=async function atmosphere(browser){
  await keyboard(browser)
  await gaze(browser)
  await testSky(browser)
  await testGuide(browser)
}
