import test from 'node:test'
import assert from 'node:assert/strict'
import {textDirection} from '../src/duo/direction.ts'

test('empty controls, numbers, emoji and Persian begin on the right',()=>{
  for(const entry of ['', '  ', '…', '۲۳۴', '123', '🙌', 'ا', 'امید', '۱۹ – پروژه A', '🙂 سلام Ava']){
    assert.equal(textDirection(entry),'rtl',entry)
  }
})

test('the first Latin letter after neutral characters switches to LTR and clearing resets it',()=>{
  for(const entry of ['demo', 'A', '۲۳ – Ali', '🗂️ Report ۱۴۰۵', 'x سلام']){
    assert.equal(textDirection(entry),'ltr',entry)
  }
  assert.deepEqual(['','ا','امید','Ali','','ت'].map(textDirection),['rtl','rtl','rtl','ltr','rtl','rtl'])
})
