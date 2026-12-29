const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

const { DEFAULT_LAST_PAGE, lastPagePath, readLastPage, writeLastPage } = require('../lib/last-page')

const BOOK_URL = 'https://weread.qq.com/web/reader/abc123kdef456'

function temporaryDirectory (context) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'weread-last-page-test-'))
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('is off by default and after a corrupt or invalid file', (context) => {
  const directory = temporaryDirectory(context)
  assert.deepEqual(readLastPage(directory), DEFAULT_LAST_PAGE)
  assert.equal(DEFAULT_LAST_PAGE.reopen, false)
  for (const contents of ['{broken', 'null', '[]', `{"reopen":"true","url":"${BOOK_URL}"}`]) {
    fs.writeFileSync(lastPagePath(directory), contents)
    assert.deepEqual(readLastPage(directory), DEFAULT_LAST_PAGE, contents)
  }
})

test('remembers the page only while turned on, without its query or fragment', (context) => {
  const directory = temporaryDirectory(context)
  writeLastPage(directory, { reopen: true, url: `${BOOK_URL}?token=secret#note` })
  assert.deepEqual(readLastPage(directory), { reopen: true, url: BOOK_URL })
  assert.doesNotMatch(fs.readFileSync(lastPagePath(directory), 'utf8'), /secret|note/)

  writeLastPage(directory, { reopen: false, url: BOOK_URL })
  assert.deepEqual(readLastPage(directory), DEFAULT_LAST_PAGE)
  assert.doesNotMatch(fs.readFileSync(lastPagePath(directory), 'utf8'), /weread\.qq\.com/)
})

test('never returns an address outside WeRead, even from an edited file', (context) => {
  const directory = temporaryDirectory(context)
  for (const url of [
    'https://example.com/',
    'http://weread.qq.com/web/shelf',
    'https://weread.qq.com.example.com/',
    'https://user:password@weread.qq.com/',
    'file:///etc/hosts',
    'weread-app://recovery/index.html',
    'not a url',
    42,
    null
  ]) {
    fs.writeFileSync(lastPagePath(directory), JSON.stringify({ reopen: true, url }))
    assert.deepEqual(readLastPage(directory), { reopen: true, url: null }, String(url))
  }
})

test('reports write failures rather than claiming the setting was saved', (context) => {
  const directory = temporaryDirectory(context)
  fs.mkdirSync(lastPagePath(directory))
  assert.throws(() => writeLastPage(directory, { reopen: true, url: BOOK_URL }))
})
