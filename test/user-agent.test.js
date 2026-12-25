const assert = require('node:assert/strict')
const { test } = require('node:test')

const { removeAppNameFromUserAgent } = require('../lib/user-agent')

const PREFIX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)'
const SUFFIX = 'Chrome/152.0.0.0 Electron/44.2.0 Safari/537.36'

test('removes the app name and keeps the Electron and Chrome tokens', () => {
  assert.equal(removeAppNameFromUserAgent(`${PREFIX} WeRead/1.1.3 ${SUFFIX}`), `${PREFIX} ${SUFFIX}`)
})

test('does not depend on what the app is called', () => {
  assert.equal(removeAppNameFromUserAgent(`${PREFIX} Some Other-Name/2.0.0-beta.1 ${SUFFIX}`), `${PREFIX} ${SUFFIX}`)
})

test('handles missing and already-clean user agents', () => {
  assert.equal(removeAppNameFromUserAgent(`${PREFIX} ${SUFFIX}`), `${PREFIX} ${SUFFIX}`)
  assert.equal(removeAppNameFromUserAgent(null), '')
})
