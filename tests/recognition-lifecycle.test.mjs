import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recognize } from '../src/conversation/media.ts'

function listen(t, startError) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const events = []
  const calls = { stops: 0, aborts: 0 }
  let queued

  class Recognizer {
    start() {
      // Preserve callbacks already queued before the browser detaches them.
      const { onstart, onresult, onerror, onend } = this
      queued = { onstart, onresult, onerror, onend }
      if (startError) throw startError
    }

    stop() { calls.stops++ }
    abort() { calls.aborts++ }
  }

  const mic = recognize(Recognizer, {
    ready: () => events.push(['ready']),
    partial: text => events.push(['partial', text]),
    done: text => events.push(['done', text]),
    fail: message => events.push(['fail', message])
  })

  return { mic, queued, events, calls }
}

function speech(transcript, isFinal = false) {
  const result = Object.assign([{ transcript }], { isFinal })
  return { results: [result] }
}

test('A synchronous start failure gives one actionable Persian error', t => {
  const { queued, events, calls } = listen(t, new Error('Microphone unavailable'))
  queued.onend()
  queued.onerror({ error: 'aborted' })
  t.mock.timers.tick(60_000)

  assert.deepEqual(events, [
    ['fail', 'میکروفون در دسترس نیست. دوباره امتحان کن یا بنویس.']
  ])
  assert.equal(calls.aborts, 1)
})

test('Cancellation during connection suppresses all late recognizer events', t => {
  const { mic, queued, events, calls } = listen(t)
  mic.cancel()
  mic.cancel()
  queued.onstart()
  queued.onresult(speech('جلسه'))
  queued.onresult(speech('جلسه فردا', true))
  queued.onerror({ error: 'aborted' })
  queued.onend()
  t.mock.timers.tick(60_000)

  assert.deepEqual(events, [])
  assert.equal(calls.aborts, 1)
})

test('Natural end submits the latest interim transcript exactly once', t => {
  const { queued, events } = listen(t)
  queued.onstart()
  queued.onresult(speech('وقت'))
  queued.onresult(speech('  وقت جلسه  '))
  queued.onend()
  queued.onresult(speech('متن دیررس', true))
  t.mock.timers.tick(60_000)

  assert.deepEqual(events, [
    ['ready'],
    ['partial', 'وقت'],
    ['partial', 'وقت جلسه'],
    ['done', 'وقت جلسه']
  ])
})

test('Repeated finish and competing terminal events submit one corrected answer', t => {
  const { mic, queued, events, calls } = listen(t)
  queued.onstart()
  queued.onresult(speech('جلسه'))
  mic.finish()
  mic.finish()
  queued.onstart()
  queued.onresult(speech('جلسه فردا', true))
  queued.onend()
  queued.onerror({ error: 'network' })
  t.mock.timers.tick(60_000)

  assert.equal(calls.stops, 1)
  assert.equal(calls.aborts, 1)
  assert.deepEqual(events, [
    ['ready'],
    ['partial', 'جلسه'],
    ['done', 'جلسه فردا']
  ])
})
