// Electron adds "<app name>/<version>" and "Electron/<version>" to Chrome's user agent.
// The app name would present this app as WeRead's own software. With the Electron token,
// WeRead serves a reduced shelf page whose groups cannot be opened (issue #2).
function toChromeUserAgent (userAgent) {
  if (typeof userAgent !== 'string') return ''
  return userAgent
    .replace(/(\(KHTML, like Gecko\)) .*?(?=Chrome\/)/, '$1 ')
    .replace(/\sElectron\/\S+/g, '')
}

module.exports = { toChromeUserAgent }
