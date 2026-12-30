const assert=require('node:assert/strict')
const { phones,base,preview,welcome,create,send,answer}=require('./journey.cjs')
const {version}=require('../package.json')

async function checkUpdate(page){
  const find=selector=>page.locator(selector)
  const check=async result=>{
    await find('.check-update').tap()
    await find('.release-check[data-result='+result+']').waitFor()
  }
  let response,requests=0,unblock
  const wait=new Promise(resolve=>{unblock=resolve})
  await page.route('https://api.github.com/repos/omid1458/Personal-Agent---Part.co/releases/latest',async route=>{
    requests++
    if(requests===1)await wait
    if(!response)return route.abort('internetdisconnected')
    await route.fulfill(response)
  })
  await find('.open-release').tap()
  assert.equal(await find('.release-header bdi').innerText(),version)
  const date=await find('.release-header time').getAttribute('datetime')
  assert.ok(Number.isFinite(Date.parse(date)))
  assert.equal(await find('.change-row').count(),4)
  assert.equal(requests,0)
  response={json:{tag_name:'v1.10.0',published_at:'2026-12-27T12:00:00Z',html_url:'https://invalid.test/'}}
  await find('.check-update').tap()
  await find('.check-update[aria-busy=true]').waitFor()
  // A regular click waits until aria-disabled clears, simulating a retry.
  await find('.check-update').dispatchEvent('click')
  assert.equal(await find('.check-update').getAttribute('aria-busy'),'true')
  unblock()
  await find('.release-check[data-result=available]').waitFor()
  assert.equal(requests,1)
  assert.equal(await find('.release-check a').getAttribute('href'),
    'https://github.com/omid1458/Personal-Agent---Part.co/releases/tag/v1.10.0')
  assert.match(await find('.release-check [role=status]').innerText(),/v1\.10\.0/)
  response={json:{tag_name:'v1.10.0',published_at:['2026-12-27T12:00:00Z']}}
  await check('available')
  assert.equal(await find('.release-check [role=status] p').innerText(),'آخرین انتشار v1.10.0')
  response={json:{tag_name:version}}
  await check('current')
  assert.equal(await find('.release-check a').count(),0)
  response={json:{tag_name:'v1.3.0'}}
  await check('preview')
  for(const [payload,expected] of [
    [{status:404,json:{}},/عمومی/],
    [{status:429,json:{}},/کمی بعد/],
    [{status:500,json:{}},/گیت‌هاب نتوانست/],
    [{body:'broken json'},/خوانا نیست/],
    [{json:{tag_name:'v2.1.0-beta'}},/قابل مقایسه/],
    [null,/اتصال اینترنت/]
  ]){
    response=payload
    await check('error')
    await find('.release-check [role=status]').filter({hasText:expected}).waitFor()
  }
  await find('.close-layer').tap()
  await find('.open-release:focus').waitFor()
}

async function settings(browser,size){
  const id=16
  const compact=size[0]===320
  const page=await base(browser,...size,{hasTouch:true,reducedMotion:'reduce',colorScheme:'light'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  const find=selector=>page.locator(selector)
  const tap=selector=>find(selector).tap()
  const choose=theme=>tap('[data-choice='+theme+'] input')
  const theme=async (mode,dark)=>{
    await find('html[data-theme='+mode+'][data-night="'+dark+'"]').waitFor()
  }
  try{
    await page.addInitScript(()=>{
      if(!localStorage.getItem('ava.atmosphere.1')){
        localStorage.setItem('ava.atmosphere.1',JSON.stringify({period:'night',weather:'clear',city:'tehran'}))
      }
      const RealAudio=window.Audio
      window.Audio=class extends RealAudio{
        play(){
          window.previewPlayer=this
          this.loop=this.playbackRate===.9
          return super.play()
        }
      }
    })
    await welcome(page,id)
    assert.equal((await find('.start-direct').innerText()).trim(),'رد کردن تور آموزشی')
    await tap('.start-direct')
    await find('[data-home=true][data-empty=true] .dashboard').waitFor()
    assert.equal(await find('.new-agent,.open-settings').count(),0)
    assert.equal(await find('[data-tab=apps]').getAttribute('aria-haspopup'),'dialog')
    assert.equal(await find('.app-grid').count(),0)
    await tap('.home-menu-trigger')
    await tap('.open-account')
    assert.equal(await find('.user-profile [data-destination]').count(),0)
    await tap('.close-layer')
    if (await find('.tools-info').count() === 0) {
      await tap('[data-tab=apps]')
      const icon=await find('.app-grid [data-destination=library] .library-glyph').evaluate(node=>{
        const css=getComputedStyle(node)
        const box=node.getBoundingClientRect()
        return [box.width,box.height,css.maskImage||css.webkitMaskImage,node.dataset.icon]
      })
      assert.deepEqual(icon.slice(0,2),[24,24])
      assert.match(icon[2],/data:image\/webp/)
      assert.equal(icon[3],'library')
    }
    await tap('[data-tab=home]')
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.edit-account')
    await find('[name=nickname]').fill('پرهام')
    await tap('.user-profile .profile-save')
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.open-settings')
    await theme('adaptive',true)
    assert.equal(await find('.motion-switch').getAttribute('aria-disabled'),'true')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await find('html:not([data-still])').waitFor()
    const stars=find('.sky-stars i')
    assert.equal(await stars.count(),76)
    const animated=()=>find('.sky-scene').evaluate(node=>
      [...node.querySelectorAll('*')].filter(el=>getComputedStyle(el).animationName!=='none').length)
    assert.ok(await animated()>=78)
    await tap('.motion-switch')
    await find('html[data-still]').waitFor()
    assert.equal(await animated(),0)
    assert.equal(await find('.sky-light,.sky-scene .glass-icon').count(),0)
    await choose('light')
    await theme('light',false)
    assert.equal(await find('html').getAttribute('data-period'),'night')
    assert.equal(await stars.count(),0)
    await choose('dark')
    await theme('dark',true)
    await choose('system')
    await theme('system',false)
    await page.emulateMedia({colorScheme:'dark'})
    await theme('system',true)
    await choose('adaptive')
    await find('.change-sky').press('Enter')
    await find('.weather-sheet[open]').waitFor()
    if(compact){
      await page.evaluate(()=>{
        const store=Storage.prototype.setItem
        Storage.prototype.setItem=function(key,value){
          if(key!=='ava.atmosphere.1')return store.call(this,key,value)
          Storage.prototype.setItem=store
          throw new DOMException('Storage blocked','SecurityError')
        }
      })
      await find('.weather-sheet').getByRole('button',{name:'صبح',exact:true}).tap()
      await find('.weather-temporary').waitFor()
    }
    await find('.weather-sheet').getByRole('button',{name:'ظهر',exact:true}).tap()
    assert.equal(await find('.weather-temporary').count(),0)
    await theme('adaptive',false)
    await page.keyboard.press('Escape')
    await find('.change-sky:focus').waitFor()
    await choose('dark')
    await theme('dark',true)
    await tap('.open-sound')
    assert.equal(await find('.sound-target').count(),0)
    await tap('.voice-choice input[value=calm]')
    await tap('.preview-voice')
    await page.waitForFunction(()=>window.previewPlayer?.currentTime>0)
    assert.equal(await page.evaluate(()=>window.previewPlayer.playbackRate),.9)
    await page.evaluate(()=>{
      const audio=window.previewPlayer
      audio.addEventListener('pause',()=>{window.stoppedEarly=audio.paused&&!audio.ended},{once:true})
    })
    await tap('.voice-choice input[value=bright]')
    await page.waitForFunction(()=>window.stoppedEarly)
    await tap('.preview-voice')
    await page.waitForFunction(()=>window.previewPlayer?.currentTime>0&&!window.previewPlayer.paused)
    assert.equal(await page.evaluate(()=>window.previewPlayer.playbackRate),1.09)
    assert.equal(await find('.preview-voice:focus').count(),1)
    await page.keyboard.press('Escape')
    await find('.open-sound:focus').waitFor()
    assert.ok(await page.evaluate(()=>window.previewPlayer.paused))
    await checkUpdate(page)
    await tap('.open-about')
    assert.match(await find('.about-ava').innerText(),/حریم خصوصی/)
    await tap('.close-layer')
    await tap('.leave-account')
    await find('.confirm-account [data-initial-focus]:focus').waitFor()
    await page.keyboard.press('Escape')
    await find('.leave-account:focus').waitFor()
    await tap('.close-layer')
    await find('.open-settings:focus').waitFor()
    assert.equal(await find('.profile-identity h3').innerText(),'پرهام')
    await tap('.profile-overview .close-layer')
    await tap('[data-tab=home]')
    assert.match(await find('.dashboard h1').innerText(),/پرهام/)
    await page.reload()
    await find('.dashboard').waitFor()
    await theme('dark',true)
    assert.equal(await animated(),0)
    await tap('[data-tab=inbox]')
    await tap('.new-chat')
    await create(page,'آوا')
    await send(page,'سلام')
    await answer(page,'hello')
    await tap('.play-reply')
    await page.waitForFunction(()=>window.previewPlayer?.currentTime>0)
    assert.equal(await page.evaluate(()=>window.previewPlayer.playbackRate),1.09)
    await tap('.open-history')
    await tap('[data-tab=home]')
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.open-settings')
    await tap('.leave-account')
    if(compact){
      await page.evaluate(()=>{
        const remove=Storage.prototype.removeItem
        const read=Storage.prototype.getItem
        Storage.prototype.removeItem=function(key){
          if(key!=='ava.preview.session.16')return remove.call(this,key)
          Storage.prototype.removeItem=remove
          Storage.prototype.getItem=function(name){
            if(name!==key)return read.call(this,name)
            Storage.prototype.getItem=read
            throw new DOMException('Storage unavailable','SecurityError')
          }
          throw new DOMException('Storage blocked','SecurityError')
        }
      })
      await tap('.sign-out')
      await find('.confirm-account [role=alert]').waitFor()
      assert.match(await find('.sign-out').innerText(),/تلاش دوباره/)
    }
    await tap('.sign-out')
    await find('.sign-in').waitFor()
    assert.equal(await find('[name=password]').inputValue(),'')
    await theme('dark',true)
    assert.equal(await page.evaluate(v=>sessionStorage.getItem('ava.preview.session.'+v),id),null)
    await page.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'})
    await page.reload()
    await find('html[data-theme=dark][data-night=true][data-still] .sign-in').waitFor()
    assert.equal(await page.evaluate(v=>sessionStorage.getItem('ava.preview.session.'+v),id),null)
    if(!compact){
      await welcome(page,id)
      await tap('.start-tour')
      await find('.tour-tip button').press('Enter')
      await find('[data-home=true][data-empty=true] .dashboard h1:focus').waitFor()
      assert.equal(await find('.new-agent').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log('V'+id+' settings, weather, four themes, motion, MP3, release states, account return and logout passed')
  }finally{await page.close()}
}

// Replace only OS speech services to exercise multiple voices on hosts without Persian TTS.
function installSpeech(){
  const store='ava.preview.session.16'
  if(!sessionStorage.getItem(store)){
    const agents=['باربد','نیلا'].map((name,color)=>{
      const profile={name,color,role:'',shape:0,prop:0,mood:0,style:0}
      return {profile,original:profile}
    })
    sessionStorage.setItem(store,JSON.stringify({nickname:'امید',agents,active:1,defaultVoice:'invalid',
      preferences:{0:{brief:true,followUp:false,notify:true,voiceId:'bad'}}}))
  }
  const engine=new EventTarget()
  window.spoken=[]
  window.players=[]
  window.cancels=0
  window.mics=[]
  window.SpeechRecognition=class{
    start(){window.mics.push(this);this.onstart()}
    abort(){this.closed=true}
    stop(){this.onend?.()}
  }
  window.Audio=class{
    play(){
      window.currentPlayer=this
      window.players.push({stop:this.onended,rate:this.playbackRate})
      return Promise.resolve()
    }
    pause(){}
    removeAttribute(){}
  }
  window.testVoices=[]
  engine.getVoices=()=>window.testVoices
  engine.cancel=()=>window.cancels++
  engine.speak=msg=>window.spoken.push({name:msg.voice.name,lang:msg.lang,fail:msg.onerror,end:msg.onend})
  Object.defineProperty(window,'speechSynthesis',{value:engine})
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}}})
}

async function voices(browser){
  const page=await base(browser,375,712,{hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const find=selector=>page.locator(selector)
  const tap=selector=>find(selector).tap()
  const picker=find('.sound-target select')
  const choice=id=>tap('.voice-choice input[value="'+id+'"]')
  const session=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('ava.preview.session.16')))
  const addVoices=()=>page.evaluate(()=>{
    window.testVoices=['مینا','کاوه','راه دور','David'].map((name,index)=>({
      name,voiceURI:'voice'+index,lang:index===3?'en-US':'fa-IR',localService:index!==2
    }))
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  page.setDefaultTimeout(9000)
  try{
    await page.addInitScript(installSpeech)
    await page.goto(preview.href)
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.open-settings')
    await tap('.open-sound')
    assert.equal(await find('.voice-choice input:checked').inputValue(),'ava')
    assert.equal(await find('.voice-choice').count(),3)
    await addVoices()
    await find('.voice-choice input[value="local:voice1"]').waitFor()
    assert.equal(await find('.voice-choice').count(),5)
    await choice('local:voice1')
    await tap('.preview-voice')
    assert.equal(await page.evaluate(()=>window.spoken[0].name),'کاوه')
    await picker.selectOption('1')
    assert.equal(await page.evaluate(()=>window.cancels),1)
    await choice('calm')
    await tap('.preview-voice')
    await page.evaluate(()=>window.spoken[0].end())
    await find('.voice-sampler[data-playing=true]').waitFor()
    await picker.selectOption('0')
    await tap('.preview-voice')
    await page.evaluate(()=>{
      const previous=window.spoken.at(-1)
      previous.fail()
      previous.end()
    })
    assert.equal(await page.evaluate(()=>window.players.at(-1).rate),1)
    await page.evaluate(()=>window.currentPlayer.onerror())
    await find('.voice-sampler[data-playing=true]').waitFor()
    await page.evaluate(()=>window.players.at(-1).stop())
    await find('.voice-sampler[data-playing=false]').waitFor()
    const saved=await session()
    assert.equal(saved.defaultVoice,'ava')
    assert.deepEqual(saved.preferences[0],{brief:true,followUp:false,notify:true,voiceId:'local:voice1'})
    assert.equal(saved.preferences[1].voiceId,'calm')
    await page.reload()
    await find('.dashboard').waitFor()
    await addVoices()
    await tap('[data-tab=agent]')
    await send(page,'سلام')
    await tap('.add-tools')
    await tap('.quick-actions .layer-scroll button:first-child')
    await tap('.permission-allow')
    await find('.conversation[data-activity=listening]').waitFor()
    assert.equal(await page.evaluate(()=>window.mics.length),1)
    await page.evaluate(()=>window.mics[0].onresult({results:[Object.assign([{transcript:'سلام'}],{isFinal:true})]}))
    await find('.conversation[data-activity=speaking]').waitFor()
    assert.equal(await page.evaluate(()=>window.spoken[0].name),'کاوه')
    assert.equal(await find('.talk-answer').count(),2)
    await tap('.hangup')
    await tap('.open-history')
    await tap('[data-tab=home]')
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.open-settings')
    await tap('.open-sound')
    await find('.voice-choice input[value="local:voice1"]').focus()
    await page.evaluate(()=>{window.testVoices=[];speechSynthesis.dispatchEvent(new Event('voiceschanged'))})
    await find('.settings-note').filter({hasText:'صدای انتخابی'}).waitFor()
    await find('.voice-choice input[value=ava]:focus').waitFor()
    assert.equal(await find('.voice-choice input:checked').count(),0)
    await page.keyboard.press('Space')
    await addVoices()
    assert.equal((await session()).preferences[0].voiceId,'ava')
    await picker.selectOption('default')
    await choice('local:voice0')
    await page.evaluate(()=>{window.testVoices=[];speechSynthesis.dispatchEvent(new Event('voiceschanged'))})
    await find('.settings-note').filter({hasText:'صدای انتخابی'}).waitFor()
    await choice('ava')
    await page.reload()
    await addVoices()
    await tap('.home-menu-trigger')
    await tap('.open-account')
    await tap('.open-settings')
    await tap('.open-sound')
    assert.equal((await session()).defaultVoice,'ava')
    assert.equal(await find('.voice-choice input:checked').inputValue(),'ava')
    await page.evaluate(()=>{
      window.testVoices[1].name=window.testVoices[0].name
      speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    })
    await find('.voice-choice bdi').filter({hasText:'مینا · ۲'}).waitFor()
    await find('.use-default').press('Enter')
    await find('.voice-choice input:checked:focus').waitFor()
    assert.equal((await session()).preferences[0].voiceId,undefined)
    assert.equal((await session()).preferences[1].voiceId,'calm')
    assert.deepEqual(errors,[])
    console.log('Device voice list, inheritance, isolation, stale audio events and call after pending text passed')
  }finally{await page.close()}
}

module.exports=async browser=>{
  for(const size of phones)await settings(browser,size)
  await voices(browser)
}
