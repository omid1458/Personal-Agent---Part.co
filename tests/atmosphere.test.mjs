import test from 'node:test'
import assert from 'node:assert/strict'
import {periodAt, skyFor, decodeWeather, readPreferences} from '../src/atmosphere/conditions.ts'

test('the device clock crosses all six appearance boundaries including midnight',()=>{
  const hours=[0,4,5,6,7,10,11,13,14,16,17,18,19,23]
  assert.deepEqual(hours.map(periodAt),[
    'night','night','dawn','dawn','morning','morning','noon','noon',
    'afternoon','afternoon','dusk','dusk','night','night'
  ])
})

test('current WMO conditions select distinct sky effects',()=>{
  assert.deepEqual([0,1,2,3,45,48,53,56,66,80,82,73,77,85,96,97,99,15].map(skyFor),
    ['clear','clear','partly','cloud','fog','fog','rain','rain','rain','rain','rain','snow','snow','snow','storm','storm','storm',undefined])
  assert.deepEqual(decodeWeather({current:{weather_code:61,temperature_2m:6.8}}),{weather:'rain',temperature:7})
  for(const payload of [null,{}, {current:{}}, {current:{weather_code:3,temperature_2m:null}},
    {current:{weather_code:999,temperature_2m:10}}, {current:{weather_code:false,temperature_2m:30}}]){
    assert.equal(decodeWeather(payload),undefined)
  }
})

test('restore only valid user preferences and default to the live clock',()=>{
  const defaults={city:'tehran',period:'auto',weather:'auto'}
  for(const raw of [null,'','{','null','"tehran"','{"period":["night"],"city":["tehran"],"weather":["clear"]}','{"period":"constructor","city":"__proto__","weather":"snowstorm"}']){
    assert.deepEqual(readPreferences(raw),defaults)
  }
  const custom={city:'mashhad',period:'dusk',weather:'rain'}
  assert.deepEqual(readPreferences(JSON.stringify(custom)),custom)
})
