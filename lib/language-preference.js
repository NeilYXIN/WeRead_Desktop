const path = require('node:path')

const { readJsonFile, writeJsonFileAtomically } = require('./state-file')

const LANGUAGES = Object.freeze(['system', 'zh', 'en'])

function normalizeLanguage (language) {
  return LANGUAGES.includes(language) ? language : 'system'
}

function languagePreferencePath (userDataPath) {
  return path.join(userDataPath, 'language-preference.json')
}

function readLanguagePreference (userDataPath) {
  return normalizeLanguage(readJsonFile(languagePreferencePath(userDataPath), null)?.language)
}

function writeLanguagePreference (userDataPath, language) {
  const normalized = normalizeLanguage(language)
  writeJsonFileAtomically(languagePreferencePath(userDataPath), { language: normalized })
  return normalized
}

module.exports = { LANGUAGES, languagePreferencePath, readLanguagePreference, writeLanguagePreference }
