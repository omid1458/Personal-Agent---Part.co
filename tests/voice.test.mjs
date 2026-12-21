import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recognize,claimAudio} from '../src/conversation/media.ts'

class Recognizer {
  constructor(){ Recognizer.latest=this }
  start(){this.onstart()}
  stop(){this.stopped=true}
  abort(){this.aborted=true}
  say(text,isFinal=false){
    const result=Object.assign([{transcript:text}],{isFinal})
    this.onresult?.({results:[result]})
  }
}

function listen(){
  const partial=[],final=[],errors=[]
  const controller=recognize(Recognizer,{
    ready(){},partial:text=>partial.push(text),done:text=>final.push(text),fail:error=>errors.push(error)
  })
  return {partial,final,errors,controller,engine:Recognizer.latest}
}

test('Recognition is Persian, releases recording and completes one turn only',()=>{
  const {partial,final,controller,engine}=listen()
  assert.equal(engine.lang,'fa-IR')
  engine.say('وقت')
  controller.finish()
  assert.ok(engine.stopped)
  engine.say('وقت جلسه',true)
  engine.onend?.()
  assert.deepEqual(partial,['وقت'])
  assert.deepEqual(final,['وقت جلسه'])
})

test('Aborting ignores browser callbacks delivered after navigation',()=>{
  const {final,errors,controller,engine}=listen()
  const late=engine.onresult
  controller.cancel()
  assert.ok(engine.aborted)
  late({results:[Object.assign([{transcript:'متن قبلی'}],{isFinal:true})]})
  assert.deepEqual(final,[])
  assert.deepEqual(errors,[])
})

test('Denial and silence end with usable Persian feedback and no submission',()=>{
  const first=listen()
  first.engine.onerror({error:'not-allowed'})
  first.engine.onend?.()
  assert.equal(first.errors.length,1)
  assert.match(first.errors[0],/میکروفون/)
  assert.deepEqual(first.final,[])
  const second=listen()
  second.engine.onend()
  assert.match(second.errors[0],/صدا/)
  assert.deepEqual(second.final,[])
})

test('Old owner cannot interrupt new audio',()=>{
  const events=[]
  const a=claimAudio(()=>events.push(21))
  const b=claimAudio(()=>events.push(16))
  a.release()
  assert.ok(b.active())
  assert.deepEqual(events,[21])
  b.release()
  assert.equal(b.active(),false)
  assert.deepEqual(events,[21])
})

test('Repeated use of one cancel callback still creates distinct audio leases',()=>{
  const interrupt=()=>{}
  const previous=claimAudio(interrupt)
  const next=claimAudio(interrupt)
  assert.equal(previous.active(),false)
  previous.release()
  assert.equal(next.active(),true)
  next.release()
})
