const path = require('node:path')

const { isTrustedWeReadUrl } = require('./navigation')
const { readJsonFile, writeJsonFileAtomically } = require('./state-file')

const DEFAULT_LAST_PAGE = Object.freeze({ reopen: false, url: null })

// Keep only the page address. Query strings and fragments can carry searches or tokens.
function pageAddress (url) {
  if (!isTrustedWeReadUrl(url)) return null
  const { origin, pathname } = new URL(url)
  return `${origin}${pathname}`
}

// Nothing about the page is kept while the setting is off.
function normalizeLastPage (lastPage) {
  if (lastPage?.reopen !== true) return { ...DEFAULT_LAST_PAGE }
  return { reopen: true, url: pageAddress(lastPage.url) }
}

function lastPagePath (userDataPath) {
  return path.join(userDataPath, 'last-page.json')
}

function readLastPage (userDataPath) {
  return normalizeLastPage(readJsonFile(lastPagePath(userDataPath), null))
}

function writeLastPage (userDataPath, lastPage) {
  const normalized = normalizeLastPage(lastPage)
  writeJsonFileAtomically(lastPagePath(userDataPath), normalized)
  return normalized
}

module.exports = { DEFAULT_LAST_PAGE, lastPagePath, readLastPage, writeLastPage }
