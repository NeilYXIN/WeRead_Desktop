const assert = require('node:assert/strict')
const { test } = require('node:test')

const { buildMenuTemplate } = require('../lib/app-menu')
const { CHINESE, ENGLISH } = require('../lib/strings')

function build (platform, strings, overrides = {}) {
  return buildMenuTemplate({
    actions: {},
    appName: 'WeRead',
    languagePreference: 'system',
    menuPreferences: { autoHideMenuBar: false },
    platform,
    reopenLastPage: false,
    strings,
    updatePreferences: { automaticChecksEnabled: true, interval: 'monthly' },
    ...overrides
  })
}

function flatten (items) {
  return items.flatMap((item) => [item, ...flatten(item.submenu || [])])
}

const topLevelLabels = (template) => template.map((item) => item.label)
const viewItems = (template) => template.find((item) => item.id === 'view').submenu
  .filter((item) => item.visible !== false)

test('offers zoom and full screen on every platform', () => {
  for (const platform of ['darwin', 'win32', 'linux']) {
    const items = viewItems(build(platform, ENGLISH))
    for (const role of ['resetZoom', 'zoomIn', 'zoomOut']) {
      assert.ok(items.some((item) => item.role === role), `${platform} ${role}`)
    }
    assert.equal(items.filter((item) => item.label === ENGLISH.toggleFullScreen).length, 1, platform)
  }
})

test('avoids the built-in full-screen role on macOS, which shows the item twice', () => {
  let toggled = 0
  const items = flatten(build('darwin', ENGLISH, { actions: { toggleFullScreen: () => toggled++ } }))
  assert.equal(items.some((item) => item.role === 'togglefullscreen'), false)
  const fullScreen = items.find((item) => item.id === 'toggle-full-screen')
  assert.equal(fullScreen.accelerator, 'Ctrl+Cmd+F')
  fullScreen.click()
  assert.equal(toggled, 1)
})

test('keeps developer tools and menu bar hiding off macOS', () => {
  const macItems = flatten(build('darwin', ENGLISH))
  assert.equal(macItems.some((item) => item.role === 'toggleDevTools'), false)
  assert.equal(macItems.some((item) => item.id === 'auto-hide-menu-bar'), false)
  for (const platform of ['win32', 'linux']) {
    const items = flatten(build(platform, ENGLISH, { menuPreferences: { autoHideMenuBar: true } }))
    assert.equal(items.find((item) => item.id === 'auto-hide-menu-bar').checked, true)
  }
})

test('labels every item in the selected language', () => {
  assert.deepEqual(topLevelLabels(build('darwin', ENGLISH)),
    ['WeRead', 'Edit', 'Navigation', 'View', 'Window', 'Help'])
  assert.deepEqual(topLevelLabels(build('darwin', CHINESE)),
    ['WeRead', '编辑', '导航', '显示', '窗口', '帮助'])
  assert.deepEqual(topLevelLabels(build('linux', CHINESE)), ['文件', '编辑', '导航', '显示', '帮助'])

  for (const platform of ['darwin', 'win32', 'linux']) {
    for (const item of flatten(build(platform, CHINESE))) {
      if (item.type === 'separator') continue
      assert.ok(item.label, `${platform} ${item.role || item.id}`)
      assert.ok(['WeRead', 'English'].includes(item.label) || /[\u4e00-\u9fff]/.test(item.label), item.label)
    }
  }
})

test('offers every language on every platform and marks the current choice', () => {
  for (const platform of ['darwin', 'win32', 'linux']) {
    const chosen = []
    const languages = flatten(build(platform, ENGLISH, {
      actions: { setLanguage: (language) => chosen.push(language) },
      languagePreference: 'zh'
    })).filter((item) => item.id?.startsWith('language-'))
    assert.deepEqual(languages.map((item) => item.label), ['Follow System', '中文', 'English'])
    assert.deepEqual(languages.filter((item) => item.checked).map((item) => item.id), ['language-zh'])
    for (const item of languages) item.click()
    assert.deepEqual(chosen, ['system', 'zh', 'en'])
  }
})

test('offers reopening the last page on every platform and shows whether it is on', () => {
  for (const platform of ['darwin', 'win32', 'linux']) {
    for (const reopenLastPage of [false, true]) {
      const item = flatten(build(platform, ENGLISH, { reopenLastPage })).find(({ id }) => id === 'reopen-last-page')
      assert.equal(item.type, 'checkbox')
      assert.equal(item.checked, reopenLastPage)
    }
  }
})

test('keeps Home and Retry separate, because Retry may return to the saved page', () => {
  const used = []
  const items = flatten(build('linux', ENGLISH, {
    actions: { home: () => used.push('home'), retry: () => used.push('retry') }
  }))
  for (const label of [ENGLISH.home, ENGLISH.retry]) items.find((item) => item.label === label).click()
  assert.deepEqual(used, ['home', 'retry'])
})

test('reflects and changes the update-check interval', () => {
  const chosen = []
  const items = flatten(build('darwin', ENGLISH, {
    actions: { setUpdateInterval: (interval) => chosen.push(interval) },
    updatePreferences: { automaticChecksEnabled: false, interval: 'weekly' }
  }))
  const frequencies = items.filter((item) => item.id?.startsWith('update-frequency-'))
  assert.deepEqual(frequencies.filter((item) => item.checked).map((item) => item.id), ['update-frequency-weekly'])
  for (const item of frequencies) item.click()
  assert.deepEqual(chosen, ['daily', 'weekly', 'monthly'])
})
