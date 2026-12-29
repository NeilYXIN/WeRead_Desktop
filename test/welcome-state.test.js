const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

const { NOTICE_VERSION, hasSeenNotice, markNoticeSeen, welcomeStatePath } = require('../lib/welcome-state')

test('shows the notice until it is seen, and again after corruption or a newer notice', (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'weread-welcome-test-'))
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }))

  assert.equal(hasSeenNotice(directory), false)
  markNoticeSeen(directory)
  assert.equal(hasSeenNotice(directory), true)

  for (const contents of ['{broken', '{}', '{"seenNoticeVersion":"1"}', `{"seenNoticeVersion":${NOTICE_VERSION - 1}}`]) {
    fs.writeFileSync(welcomeStatePath(directory), contents)
    assert.equal(hasSeenNotice(directory), false, contents)
  }
})
