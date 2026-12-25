// Electron inserts "<app name>/<version>" before the Chrome token. Dropping it keeps
// the app from presenting itself as WeRead's own software; Electron stays declared.
function removeAppNameFromUserAgent (userAgent) {
  if (typeof userAgent !== 'string') return ''
  return userAgent.replace(/(\(KHTML, like Gecko\)) .*?(?=Chrome\/)/, '$1 ')
}

module.exports = { removeAppNameFromUserAgent }
