import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canReplace,decodeSchedule,encodeSchedule,mergeSchedule,replaceTask,removeTask,reschedule
} from '../src/calendar/store.ts'
import {pendingAlerts,recentReminders,reminderKey,alertMinute} from '../src/calendar/reminders.ts'
import {
  occursOn, onDay, taskForList, complete, omitOccurrence, firstConflict, validate,
  dueReminders, nextAvailable, buildTask, occurrenceFor, filterItems, emptyFilters, isOverdue
} from '../src/calendar/schedule.ts'

const today = 20700
const base = {id: 12, title: 'مرور قرارداد', date: today, agent: -1, repeat:'once', done:false}
const daily = {...base, repeat:'daily', start: 540, end: 600, reminder:15}

test('the notification center includes seven Tehran dates, sorted by alert time, including pre-alerts',()=>{
  const day=today+8
  const early={...base,id:21,date:day+1,start:10,end:40,reminder:20}
  const later={...early,id:22,start:30}
  const rows=recentReminders([daily,early,later,{...early,id:23,sample:true}],day*1440+1435)
  assert.equal(rows.length,8)
  assert.equal(rows[0].id,early.id)
  assert.equal(alertMinute(rows[0]),day*1440+1430)
  assert.deepEqual(rows.slice(1).map(row=>row.date),Array.from({length:7},(_,i)=>day-i))
  assert.equal(new Set(rows.map(reminderKey)).size,rows.length)
  const skipped=omitOccurrence(complete(daily,day-1),day-2)
  assert.deepEqual(recentReminders([skipped],day*1440+525).map(row=>row.date),
    [day,day-3,day-4,day-5,day-6])
  assert.deepEqual(recentReminders([{...base,start:0,reminder:0}],today*1440).map(row=>row.id),[base.id])
})

test('only unfinished tasks from past days belong to the overdue group',()=>{
  assert.equal(isOverdue(base,today),false)
  assert.equal(isOverdue(base,today+1),true)
  assert.equal(isOverdue({...base,done:true},today+1),false)
  assert.equal(isOverdue({...base,kind:'event'},today+1),false)
  assert.equal(isOverdue(taskForList(daily,today+1),today+1),false)
})

test('a multi-day trip is projected on each day and triggers one reminder at the start',()=>{
  const trip={...base,kind:'event',endDate:today+2,start:1125,end:600,reminder:10}
  assert.equal(validate(trip),'')
  const range=[today-1,today,today+1,today+2,today+3]
  assert.deepEqual(range.map(day=>occursOn(trip,day)),[false,true,true,true,false])
  const hours=range.slice(1,4).map(day=>onDay([trip],day)[0]).map(item=>[item.start,item.end])
  assert.deepEqual(hours,[[1125,1440],[0,1440],[0,600]])
  assert.equal(taskForList(trip,today+1).date,today+1)
  assert.equal(dueReminders([trip],today*1440,today*1440+1115).length,1)
  assert.equal(dueReminders([trip],today*1440+1115,(today+1)*1440+1115).length,0)
  assert.equal(decodeSchedule(encodeSchedule([trip]))[0].endDate,today+2)
  assert.equal(occursOn({...trip,end:0},today+2),false)
  assert.equal(occursOn({...trip,start:undefined,end:undefined},today+2),true)
  assert.equal(validate({...trip,endDate:today-1}).length>0,true)
  const meeting={...base,id:70,date:today+1,start:700,end:745}
  assert.equal(firstConflict([meeting],trip)?.id,70)
  assert.equal(firstConflict([trip],meeting)?.id,base.id)
  assert.equal(nextAvailable([trip],meeting),undefined)
  assert.equal(nextAvailable([meeting],trip),undefined)
})

test('changing the series start preserves exceptions on dates that still occur',()=>{
  const source={...daily,doneOn:[today,today+1],skipped:[today+2,today+3]}
  const edited=reschedule({...daily,date:today+1},source)
  assert.deepEqual(edited.skipped,[today+2,today+3])
  assert.deepEqual(edited.doneOn,[today+1])
  assert.equal(occursOn(edited,today+2),false)
  assert.equal(canReplace([edited],{id:edited.id,date:today+2}),false)
  assert.equal(canReplace([],{id:edited.id}),false)
  assert.equal(canReplace([edited],{id:edited.id,date:today+4}),true)
  const detaching=reschedule({...daily,repeat:'once',date:today+5},source,today+1)
  assert.equal(detaching.done,true)
  assert.equal(detaching.skipped,undefined)
  assert.deepEqual(removeTask([{...daily,until:today}],daily.id,today),[])
})

test('retry after a failed write preserves external additions, edits and deletions',()=>{
  const first={...base,id:1}
  const second={...base,id:2}
  const third={...base,id:3}
  const updated={...third,title:'تغییر در تب دوم'}
  const remote={...base,id:4}
  const mine={...base,id:5}
  const sample={...base,id:6,sample:true}
  const before=[first,second,third]
  const pending=[mine,third,first,sample]
  const incoming=[remote,updated,second]
  const saved=mergeSchedule(before,pending,incoming)
  assert.deepEqual(saved.map(item=>item.id).sort(),[3,4,5,6])
  assert.equal(saved.find(item=>item.id===3).title,updated.title)
  assert.equal(decodeSchedule(encodeSchedule(saved)).length,3)
})

test('reminders added this minute appear once and queued alerts follow external changes',()=>{
  const now=today*1440+525
  const second={...daily,id:2}
  const queue=pendingAlerts([], [daily,second],now,now, new Set())
  assert.equal(queue.length,2)
  assert.equal(pendingAlerts(queue,[daily,second],now,now,new Set()).length,2)
  const dismissed=new Set([reminderKey(queue[0])])
  assert.deepEqual(pendingAlerts([], [daily],now-1,now,dismissed),[])
  for(const changed of [complete(second,today),omitOccurrence(second,today),{...second,start:640}]){
    assert.deepEqual(pendingAlerts(queue, [daily,changed],now,now+1,dismissed),[])
  }
  assert.equal(pendingAlerts([], [daily],now,now+1440,dismissed)[0].date,today+1)
})

test('queued banners expire with notification history and never precede their alert',()=>{
  const now=today*1440+525
  const item={...daily,repeat:'once'}
  const queue=pendingAlerts([], [item],now-1,now,new Set())
  const expiry=(today+7)*1440
  assert.equal(queue.length,1)
  assert.deepEqual(pendingAlerts(queue,[item],now,expiry-1,new Set()),queue)
  assert.deepEqual(pendingAlerts(queue,[item],now,expiry,new Set()),[])
  assert.deepEqual(pendingAlerts(queue,[item],now,now-1,new Set()),[])
  assert.deepEqual(pendingAlerts(queue,[item],now-2,now,new Set()),queue)
})

test('tasks and events share one schedule and sort all-day first', () => {
  const meeting = {...base,id:8,kind:'event',start:540,end:600}
  assert.deepEqual(onDay([meeting, {...base, id:9, start:610},base],today).map(item=>item.id),[12,8,9])
  assert.equal(occursOn(base,today-1),false)
  assert.equal(occursOn(base,today+1),false)
  assert.equal(occursOn({...daily,repeat:'weekly'},today+7),true)
  assert.equal(occursOn({...daily,repeat:'weekly'},today+8),false)
  assert.equal(occursOn({...daily,until:today+4},today+5),false)
  assert.equal(occursOn({...daily,until:today+4},today+4),true)
  assert.equal(buildTask({title:'  از خوراک ',agent:0,repeat:'once'},34,today).date,today)
})

test('recurring completion is per date, reversible, and a single cancellation does not erase the series', () => {
  const done=complete(daily,today)
  assert.equal(occurrenceFor(done,today).done,true)
  assert.equal(occurrenceFor(done,today+1).done,false)
  assert.equal(taskForList(done,today).done,true)
  assert.equal(taskForList(done,today+1).done,false)
  assert.equal(occurrenceFor(complete(done,today),today).done,false)
  const skipped=omitOccurrence(done,today+1)
  assert.equal(occursOn(skipped,today+1),false)
  assert.equal(occursOn(skipped,today+2),true)
  assert.equal(taskForList(skipped,today+1).date,today+2)
  assert.equal(taskForList({...skipped,until:today+1},today+4).date,today)
  assert.equal(complete(base,today).done,true)
})

test('monthly repeat clamps in Esfand and recovers the original day in Farvardin', () => {
  const day = value => Date.parse(value+'T00:00:00Z') / 86400000
  const monthly={...base, date:day('2026-02-19'), repeat:'monthly'} // Bahman 30
  assert.equal(occursOn(monthly,day('2026-03-20')), true)
  assert.equal(occursOn(monthly,day('2026-04-19')),true)
  assert.equal(occursOn(monthly,day('2026-04-18')),false)
  assert.equal(taskForList(monthly,day('2026-03-21')).date,day('2026-04-19'))
})

test('conflicts compare minute intervals and suggest the next full free slot', () => {
  const event={...base,id:7,start:560,end:605}
  const chain=[daily, {...daily,id:8,start:600,end:640}]
  assert.equal(firstConflict(chain,event)?.id,12)
  assert.equal(nextAvailable(chain,event),640)
  assert.equal(firstConflict([daily],{...event,start:600}),undefined)
  assert.equal(firstConflict([daily],daily),undefined)
  assert.equal(firstConflict([daily],{...event,start:undefined,end:undefined}),undefined)
  assert.equal(firstConflict([daily],{...event,date:today+2})?.id,12)
  assert.equal(nextAvailable([{...daily,end:1439}],event),undefined)
  assert.match(validate({...event,start:660}),/پایان/)
  assert.match(validate({...daily,until:today-1}),/پایان/)
  assert.match(validate({...daily,title:'   '}),/عنوان/)
  assert.equal(validate(event),'')
})

test('reminders across midnight respect skips and individual completion', () => {
  const day=today+1
  const shortly={...daily,start:5,end:60,reminder:10}
  assert.equal(dueReminders([shortly],day*1440-6,day*1440-5)[0].date,day)
  assert.deepEqual(dueReminders([shortly],day*1440-5,day*1440),[])
  assert.deepEqual(dueReminders([complete(shortly,day)],day*1440-6,day*1440),[])
  assert.deepEqual(dueReminders([omitOccurrence(shortly,day)],day*1440-6,day*1440),[])
  assert.equal(dueReminders([{...base,reminder:0}],today*1440+539,today*1440+540)[0].id,base.id)
})

test('search normalizes Persian/Arabic variants and combines priority, assigned agent, and category',()=>{
  const row={...daily,title:'بررسی قرارداد ۲',priority:'high',project:'فروش',agent:0}
  const options={...emptyFilters,query:'بررسي قرارداد 2',agent:0,priority:'high',project:'فروش'}
  assert.equal(filterItems([row,base],options).length,1)
  assert.equal(filterItems([row],{...options,kind:'event'}).length,0)
  assert.equal(filterItems([row],{...options,project:'محصول'}).length,0)
})

test('one-off edit of a weekly item detaches exactly one date, preserving previous checkmarks',()=>{
  const series={...daily,repeat:'weekly',doneOn:[today]}
  const single={...series,id:15,date:today+8,start:610,end:640,repeat:'once'}
  const items=replaceTask([series],single,{id:series.id,date:today+7})
  assert.equal(onDay(items,today)[0].done,true)
  assert.equal(onDay(items,today+7).length,0)
  assert.equal(onDay(items,today+8)[0].start,610)
  assert.equal(onDay(items,today+14)[0].start,540)
  const after=removeTask(items,series.id,today+14)
  assert.equal(onDay(after,today+14).length,0)
  assert.equal(removeTask(after,series.id).length,1)
  assert.deepEqual(replaceTask([],single,{id:series.id,date:today+7}),[])
})

test('stored tasks use safe ownership after a fresh login and corrupt data cannot break the calendar',()=>{
  const saved=encodeSchedule([{...daily,agent:1,author:'مانی',origin:'chat8',doneOn:[today]}, {...base,id:21,sample:true}])
  const [restored]=decodeSchedule(saved)
  assert.equal(decodeSchedule(saved).length,1)
  assert.equal(restored.agent,-1)
  assert.equal(restored.author,'مانی')
  assert.equal(restored.origin,undefined)
  assert.deepEqual(restored.doneOn,[today])
  assert.deepEqual(decodeSchedule('not a json document'),[])
  assert.deepEqual(decodeSchedule(JSON.stringify([null,{},'bad',{...daily,repeat:'unknown'}, {...daily,title:9}, {...daily,doneOn:'bad'}])),[])
})
