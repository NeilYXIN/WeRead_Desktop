const assert = require('node:assert/strict')
const { test } = require('node:test')

const { CHINESE, ENGLISH, getStrings } = require('../lib/strings')

test('uses Chinese only when it is the first preferred language', () => {
  for (const language of ['zh', 'zh-CN', 'zh-Hans-US', 'zh_TW', 'ZH-hk']) {
    assert.equal(getStrings([language, 'en-US']), CHINESE)
  }
  for (const languages of [['en-US', 'zh-Hans-US'], ['fr-FR'], ['zha'], [], undefined, null]) {
    assert.equal(getStrings(languages), ENGLISH)
  }
})

test('uses the chosen language instead of the system language', () => {
  assert.equal(getStrings(['en-US'], 'zh'), CHINESE)
  assert.equal(getStrings(['zh-Hans-CN'], 'en'), ENGLISH)
  assert.equal(getStrings(['zh-Hans-CN'], 'system'), CHINESE)
  assert.equal(getStrings(['en-US'], 'system'), ENGLISH)
})

test('defines the same non-empty strings in both languages', () => {
  assert.deepEqual(Object.keys(CHINESE).sort(), Object.keys(ENGLISH).sort())
  for (const key of Object.keys(ENGLISH)) {
    assert.equal(typeof CHINESE[key], typeof ENGLISH[key], key)
    for (const strings of [CHINESE, ENGLISH]) {
      const text = typeof strings[key] === 'function' ? strings[key]('1.2.3') : strings[key]
      assert.ok(text.trim(), key)
      if (typeof strings[key] === 'function') assert.ok(text.includes('1.2.3'), key)
    }
  }
})

test('states in both languages that the app is unofficial and may affect accounts', () => {
  assert.match(ENGLISH.aboutDetail, /unofficial and not affiliated with Tencent/)
  assert.match(ENGLISH.aboutDetail, /may affect your account/)
  assert.match(CHINESE.aboutDetail, /并非官方产品/)
  assert.match(CHINESE.aboutDetail, /可能会影响你的账号/)
})
