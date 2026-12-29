const assert = require('node:assert/strict')
const { test } = require('node:test')

const { toChromeUserAgent } = require('../lib/user-agent')

const PREFIX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)'
const ELECTRON_SUFFIX = 'Chrome/156.0.0.0 Electron/45.8.2 Safari/537.36'
const CHROME_USER_AGENT = `${PREFIX} Chrome/156.0.0.0 Safari/537.36`

test('removes the app name and the Electron token that breaks shelf groups', () => {
  assert.equal(toChromeUserAgent(`${PREFIX} WeRead/1.2.0 ${ELECTRON_SUFFIX}`), CHROME_USER_AGENT)
})

test('does not depend on what the app is called', () => {
  assert.equal(toChromeUserAgent(`${PREFIX} Some Other-Name/2.0.0-beta.1 ${ELECTRON_SUFFIX}`), CHROME_USER_AGENT)
})

test('handles missing and already-clean user agents', () => {
  assert.equal(toChromeUserAgent(CHROME_USER_AGENT), CHROME_USER_AGENT)
  assert.equal(toChromeUserAgent(null), '')
})
