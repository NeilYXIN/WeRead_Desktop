const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')

const {
  LANGUAGES,
  languagePreferencePath,
  readLanguagePreference,
  writeLanguagePreference
} = require('../lib/language-preference')

function temporaryDirectory (context) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'weread-language-test-'))
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('follows the system by default and remembers each choice', (context) => {
  const directory = temporaryDirectory(context)
  assert.equal(readLanguagePreference(directory), 'system')
  for (const language of LANGUAGES) {
    assert.equal(writeLanguagePreference(directory, language), language)
    assert.equal(readLanguagePreference(directory), language)
  }
})

test('follows the system when the saved choice is corrupt or unknown', (context) => {
  const directory = temporaryDirectory(context)
  for (const contents of ['{broken', 'null', '{}', '{"language":"fr"}', '{"language":1}']) {
    fs.writeFileSync(languagePreferencePath(directory), contents)
    assert.equal(readLanguagePreference(directory), 'system', contents)
  }
})

test('reports write failures rather than claiming the choice was saved', (context) => {
  const directory = temporaryDirectory(context)
  fs.mkdirSync(languagePreferencePath(directory))
  assert.throws(() => writeLanguagePreference(directory, 'zh'))
})
