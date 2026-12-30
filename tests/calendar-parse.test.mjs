import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePlan } from '../src/calendar/parse.ts'

// Tuesday, 1 Dey 1405. The caller has already selected the Tehran day.
const base = Date.UTC(2026, 11, 22) / 86_400_000

test('calendar quick-add only falls back to the selected date for undated plans',()=>{
  assert.equal(parsePlan('پیش‌نویس بودجه ساعت ۹',base,true,base+8).date,base+8)
  assert.equal(parsePlan('امروز جلسه کاری',base,true,base+8).date,base)
  assert.equal(parsePlan('جلسه فردا ساعت ۹',base,true,base+8).date,base+1)
  for(const phrase of ['۹۹۹۹۹۹۹۹۹ ماه بعد','۹۹۹۹۹۹۹۹ هفته بعد','۹۹۹۹۹۹۹۹ روز بعد']){
    const plan=parsePlan('کار خرید را برای '+phrase+' ثبت کن',base)
    assert.ok(plan.problem)
    assert.equal(plan.date,base)
  }
})

function expectPlan(raw, title, fields, freeform = false) {
  assert.deepEqual(parsePlan(raw, base, freeform), {
    title, date: base, kind: 'task', repeat: 'once', priority: 'normal', ...fields,
  }, raw)
}

test('reminders and appointments preserve the title and use minutes from midnight', () => {
  expectPlan('برای سفر به مشهد از امروز تا پس‌فردا یک رویداد ثبت کن',
    'سفر به مشهد', {kind:'event',date:base,endDate:base+2})
  expectPlan('از ۲ تا ۵ دی رویداد کارگاه محصول رو بذار',
    'کارگاه محصول', {kind:'event',date:base+1,endDate:base+4})
  expectPlan('برای فردا ساعت ۱۱ جلسه با سارا در مشهد بذار و ۱۵ دقیقه قبل یادم بنداز',
    'جلسه با سارا', {kind:'event',date:base+1,start:660,location:'مشهد',reminder:15})
  expectPlan('تسک بررسی قرارداد رو ساعت ۸ در تقویم ثبت کن و نیم ساعت قبل بهم یادآوری کن',
    'بررسی قرارداد', {start:480,reminder:30})
  expectPlan('یک رویداد فردا ساعت ۱۶ با عنوان رونمایی در اتاق سرو بساز',
    'رونمایی', {kind:'event',date:base+1,start:960,location:'اتاق سرو'})
  expectPlan('یادم بنداز فردا ساعت ۹ گزارش فروش را مرور کنم.', 'گزارش فروش را مرور کنم', {
    date: base + 1, start: 540,
  })
  expectPlan('برای امروز ساعت ۱۰ یک جلسه با خانم حبیبی کیا تنظیم کن.', 'جلسه با خانم حبیبی کیا', {
    kind: 'event', start: 600,
  })
  expectPlan('فردا ساعت ۱۰ تا ۱۱ جلسه با سارا بذار', 'جلسه با سارا', {
    kind: 'event', date: base + 1, start: 600, end: 660,
  })
  expectPlan('یه تسک برای پس فردا ساعت ۲ بعدازظهر با عنوان بررسی قرارداد بساز', 'بررسی قرارداد', {
    date: base + 2, start: 840,
  })
  expectPlan('هر شنبه ساعت ۹ گزارش هفتگی رو یادم بنداز', 'گزارش هفتگی', {
    repeat: 'weekly', date: base + 4, start: 540,
  })
  expectPlan('کار مهم پیگیری سفارش برای ۱۵ دی ساعت ۱۱ ثبت کن', 'پیگیری سفارش', {
    priority: 'high', date: base + 14, start: 660,
  })
})

test('the assistant accepts short drafts while chat requires a calendar request', () => {
  assert.equal(parsePlan('خرید نان', base), undefined)
  expectPlan('خرید نان', 'خرید نان', {}, true)
  expectPlan('پس‌فردا ١٤:٠٥ تا ۱۵:۳۰ جلسه‌ی تیم ۲', 'جلسه‌ی تیم ۲', {
    kind: 'event', date: base + 2, start: 845, end: 930,
  }, true)
  expectPlan('هر روز ساعت هشت و نیم صبح آب خوردن رو یادم بنداز', 'آب خوردن', {
    repeat: 'daily', start: 510,
  })
})

test('lookups, questions, notes and unsupported operations do not create drafts', () => {
  for (const raw of [
    '', '  ', 'قرار بعدی من کیه؟', 'جلسه با خانم حبیبی کیا چه ساعتیه',
    'فردا ساعت ۱۰ جلسه دارم؟', 'کارهای امروز رو نمایش بده', 'برنامه فردا رو بگو',
    'جلسه فردا رو لغو کن', 'قرار فردا را به شنبه منتقل کن', 'تسک خرید رو حذف کن',
    'یادداشت کن فردا ساعت ۹ جلسه با سارا', 'یک یادداشت برای فردا ثبت کن',
    'قرار فردا رو کنسل کن', 'تسک خرید رو ویرایش کن', 'تقویم را باز کن',
    'جلسه فردا رو دو روز عقب بنداز', 'موعد قرار ملاقات با خانم حبیبی کیا',
    'برنامه امروز من', 'یادم بنداز جلسه بعدی با خانم حبیبی کیا کیه',
    'ایمیل رو فردا ساعت ۹ بفرست', 'این متن رو ذخیره کن', 'برای فردا وقت پزشک بگیر',
    'فردا ساعت ۸ رو یادم ننداز', 'برای فردا جلسه تنظیم نکن',
  ]) {
    for (const freeform of [false, true]) assert.equal(parsePlan(raw, base, freeform), undefined, raw)
  }
  for (const raw of ['فردا ساعت ۱۰ جلسه با سارا', 'جلسه با خانم حبیبی کیا', 'یک عکس بساز', 'فردا هوا چطوره؟']) {
    assert.equal(parsePlan(raw, base), undefined, raw)
  }
})

test('spoken task titles, Gregorian dates, locations and relative date intervals', () => {
  expectPlan('برای فردا یک تسک جدید با عنوان مرور گزارش تعریف کن', 'مرور گزارش', {date:base+1})
  expectPlan('فردا یه کار بساز که با علی تماس بگیرم', 'با علی تماس بگیرم', {date:base+1})
  expectPlan('یه جلسه برای ۲۰۲۶-۱۲-۲۳ ساعت ۱۰ در سالن   سرو تنظیم کن', 'جلسه', {
    kind:'event',date:base+1,start:600,location:'سالن سرو'
  })
  expectPlan('از فردا تا پس‌فردا سفر به مشهد رو ثبت کن', 'سفر به مشهد', {
    kind:'event',date:base+1,endDate:base+2
  })
  expectPlan('فردا ساعت ۹ در اتاق سرو یه جلسه با علی بذار', 'جلسه با علی', {
    kind:'event',date:base+1,start:540,location:'اتاق سرو'
  })
})

test('invalid input produces a problem and keeps the title editable', () => {
  for (const raw of [
    'فردا ساعت ۲۵ بررسی سفارش رو یادم بنداز',
    'ساعت ۱۰:۶۰ بررسی سفارش رو یادم بنداز',
    'ساعت ۱۰ تا ۹ بررسی سفارش رو یادم بنداز',
    '۳۱ دی بررسی سفارش رو یادم بنداز',
    '۱۴۰۵/۱۳/۰۱ بررسی سفارش رو یادم بنداز',
  ]) {
    const plan = parsePlan(raw, base)
    assert.equal(plan?.title, 'بررسی سفارش', raw)
    assert.match(plan?.problem, /[آ-ی]/, raw)
  }
})

test('weekday offsets, recurrence and Persian years use the supplied local day', () => {
  expectPlan('هر دوشنبه از ساعت دو تا سه و نیم بعد از ظهر جلسه تیم بذار', 'جلسه تیم', {
    kind: 'event', date: base + 6, repeat: 'weekly', start: 840, end: 930,
  })
  expectPlan('هر ماه روز پانزدهم دی ساعت ۱۲ ظهر پرداخت اجاره رو یادآوری کن', 'پرداخت اجاره', {
    date: base + 14, repeat: 'monthly', start: 720,
  })
  expectPlan('برای ١٤٠٥/١٠/١٥ ساعت ٠٩:٠٥ کار با اولویت پایین پيگيري پرونده ۱۲ ثبت کن', 'پيگيري پرونده ۱۲', {
    date: base + 14, start: 545, priority: 'low',
  })
  expectPlan('یک رویداد برای اول فروردین با عنوان نوروز ایجاد کن', 'نوروز', {
    kind: 'event', date: base + 89,
  })
  expectPlan('سه‌شنبه ساعت صفر یادم بنداز گزارش بدم', 'گزارش بدم', { start: 0 })
  expectPlan('پسفردا ساعت نه و ربع صبح، بازبینی پیش‌نویس رو یادم بنداز.', 'بازبینی پیش‌نویس', {
    date: base + 2, start: 555,
  })
  const saturday = base + 4
  assert.equal(parsePlan('هر شنبه گزارش', saturday, true).date, saturday)
})

test('incomplete or conflicting schedules ask for an edit', () => {
  for (const raw of [
    'فردا ساعت ۹ تا ۹ جلسه بذار', 'وقت پزشک رو فردا ساعت ۲۴:۳۰ ثبت کن',
    'تسک خرید را برای ۳۰ اسفند ۱۴۰۵ ثبت کن', 'امروز فردا تماس رو یادم بنداز',
    'فردا ساعت ۲۶:۰۰ جلسه با سارا تنظیم کن', 'ساعت ۱۲:۶۱ آب خوردن رو یادم بنداز',
    'فردا ساعت ۹ تا ساعت ۲۸ جلسه بذار', 'ساعت ۹ تا جلسه بذار',
  ]) {
    const plan = parsePlan(raw, base)
    assert.match(plan?.problem, /[آ-ی]/, raw)
    for (const minute of [plan?.start, plan?.end]) {
      assert.ok(minute === undefined || (Number.isInteger(minute) && minute >= 0 && minute < 1440), raw)
    }
  }
})

test('classifies explicit tasks before event words in the title and reads shared periods', () => {
  expectPlan('برای فردا در ساعت ۱۰ یه تسک با عنوان پیگیری جلسه ثبت کن', 'پیگیری جلسه', {
    date: base + 1, start: 600,
  })
  expectPlan('امشب ساعت ۲۰:۳۰ خرید شیر رو یادم بنداز', 'خرید شیر', {start: 1230})
  expectPlan('شنبه بعد از ظهر ساعت چهار تا پنج قرار با دوستان بذار', 'قرار با دوستان', {
    date: base + 4, start: 960, end: 1020, kind: 'event',
  })
  expectPlan('برای بیست و سوم دی‌ماه سال ۱۴۰۵ یادم بنداز اجاره بدم', 'اجاره بدم', {
    date: base + 22,
  })
  expectPlan('برای فردا ساعت ۱۱ تا ۱ ظهر جلسه تیم تنظیم کن', 'جلسه تیم', {
    kind: 'event', date: base + 1, start: 660, end: 780,
  })
  expectPlan('هفته بعد سه شنبه ساعت ۹ قرار با مریم بگذار', 'قرار با مریم', {
    kind: 'event', date: base + 7, start: 540,
  })
  expectPlan('دو روز دیگر ساعت هفت و چهل و پنج دقیقه عصر بلیت رو یادم بنداز', 'بلیت', {
    date: base + 2, start: 1185,
  })
})

test('relative times require a wall clock and malformed dates need review', () => {
  for (const raw of [
    '۳۰ دقیقه دیگه به من یادآوری کن که درس بخونم', 'برای ۱۰/۱۵ خرید رو یادم بنداز',
    'تسک خرید رو برای ۱۵ دی ۱۴۰۵/۰۱/۰۱ ثبت کن', 'کاری رو برای ۱۵ دی ۱۴۰۵۵ یادم بنداز',
    'تسک خرید رو برای ۱۴۰۵/۱۰/۲/۵ ثبت کن', 'امروز ساعت ۸:۳۰ تا ۲۵:۰۰ جلسه بذار',
  ]) assert.match(parsePlan(raw, base)?.problem, /[آ-ی]/, raw)
})

test('short titles keep spelling and repeated dates do not silently become today', () => {
  expectPlan('یه تسک برای چهارشنبه با عنوان: تماس با آقای كاظمي ۱۲۳ بساز', 'تماس با آقای كاظمي ۱۲۳', {
    date: base + 1,
  })
  expectPlan('یادم بنداز: فردا ساعت ۹ گزارش بدم', 'گزارش بدم', {date: base + 1, start: 540})
  expectPlan('سه‌شنبه‌ی بعد ساعت ۱ جلسه بذار', 'جلسه', {date: base + 7, start: 60, kind: 'event'})
  expectPlan('هر ماه روز پنجم ساعت ۹ خرید رو یادم بنداز', 'خرید', {date: base + 4, start: 540, repeat: 'monthly'})
  expectPlan('کار روزانه آب خوردن ساعت هشت ثبت کن', 'آب خوردن', {repeat: 'daily', start: 480})
  expectPlan('روزهای پنج‌شنبه ساعت ۱۱ تماس با علی رو یادم بنداز', 'تماس با علی', {
    date: base + 2, repeat: 'weekly', start: 660,
  })
  assert.match(parsePlan('هر دو روز ساعت ۹ گزارش رو یادم بنداز', base)?.problem, /[آ-ی]/)
})
