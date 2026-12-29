const { app, BrowserWindow, dialog, Menu, net, protocol, screen, session, shell, systemPreferences } = require('electron')

const { buildMenuTemplate } = require('./lib/app-menu')
const { HOME_URL, RECOVERY_SCHEME, RECOVERY_URL, RELEASES_URL, SESSION_PARTITION } = require('./lib/constants')
const { readLanguagePreference, writeLanguagePreference } = require('./lib/language-preference')
const { DEFAULT_LAST_PAGE, readLastPage, writeLastPage } = require('./lib/last-page')
const {
  DEFAULT_MENU_PREFERENCES,
  applyMenuBarPreferences,
  readMenuPreferences,
  supportsMenuBar,
  writeMenuPreferences
} = require('./lib/menu-bar')
const { classifyNavigation, isRecoveryUrl, isTrustedWeReadUrl } = require('./lib/navigation')
const { isPermissionAllowed } = require('./lib/permissions')
const { createRecoveryProtocolHandler } = require('./lib/recovery-protocol')
const { createSingleFlight } = require('./lib/single-flight')
const { getStrings } = require('./lib/strings')
const { checkForUpdates } = require('./lib/update-check')
const {
  DEFAULT_UPDATE_PREFERENCES,
  UPDATE_INTERVALS,
  readUpdatePreferences,
  writeUpdatePreferences
} = require('./lib/update-preferences')
const { toChromeUserAgent } = require('./lib/user-agent')
const { isRecentUserGesture } = require('./lib/user-gesture')
const { hasSeenNotice, markNoticeSeen } = require('./lib/welcome-state')
const { readWindowState, writeWindowState } = require('./lib/window-state')

app.enableSandbox()
protocol.registerSchemesAsPrivileged([
  { scheme: RECOVERY_SCHEME, privileges: { secure: true, standard: true } }
])

// Set this before any session exists: service and shared workers ignore the session's user agent.
app.userAgentFallback = toChromeUserAgent(app.userAgentFallback)

if (process.platform === 'darwin') {
  // Stop macOS from adding its own "Enter Full Screen" item next to ours in the View menu.
  systemPreferences.setUserDefault('NSFullScreenMenuItemEverywhere', 'boolean', false)
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()
let mainWindow = null
let isQuitting = false
let updatePreferences = { ...DEFAULT_UPDATE_PREFERENCES }
let menuPreferences = { ...DEFAULT_MENU_PREFERENCES }
let languagePreference = 'system'
let lastPage = { ...DEFAULT_LAST_PAGE }
let strings = getStrings()

function recoveryFileUrl () {
  return RECOVERY_URL
}

function openExternalHttps (url) {
  if (classifyNavigation(url, recoveryFileUrl()) !== 'externalHttps') return
  void shell.openExternal(url)
}

const loadRecoveryPage = createSingleFlight(async () => {
  const window = mainWindow
  if (!window || window.isDestroyed() || isRecoveryUrl(window.webContents.getURL(), RECOVERY_URL)) return

  rememberLastPage()
  try {
    await window.loadURL(RECOVERY_URL)
  } catch (error) {
    if (isQuitting || window.isDestroyed()) return
    console.error('Unable to load the recovery page:', error)
  }
})

// Leaving the local welcome page for WeRead, by link or menu, is how the notice is dismissed.
function dismissNotice () {
  if (isShowingRecoveryPage()) markNoticeSeen(app.getPath('userData'))
}

function isShowingRecoveryPage () {
  return isRecoveryUrl(mainWindow?.webContents.getURL(), RECOVERY_URL)
}

async function loadWeRead (url = HOME_URL) {
  if (!mainWindow || mainWindow.isDestroyed() || !isTrustedWeReadUrl(url)) return

  dismissNotice()
  try {
    await mainWindow.loadURL(url)
  } catch (error) {
    if (isQuitting || !mainWindow || mainWindow.isDestroyed()) return
    const replacedByRecovery = error?.code === 'ERR_ABORTED' && isRecoveryUrl(error?.url, RECOVERY_URL)
    if (!replacedByRecovery) console.error('Unable to load WeRead:', error)
    await loadRecoveryPage()
  }
}

function configureSession (persistentSession) {
  persistentSession.protocol.handle(
    RECOVERY_SCHEME,
    createRecoveryProtocolHandler(
      __dirname,
      (error) => console.error('Unable to read a recovery resource:', error),
      () => strings.locale
    )
  )

  persistentSession.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
    if (!webContents || webContents !== mainWindow?.webContents) return false
    return isPermissionAllowed(permission, requestingOrigin, details)
  })

  persistentSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const requestingUrl = details?.requestingUrl || webContents?.getURL()
    const allowed = Boolean(
      webContents &&
      webContents === mainWindow?.webContents &&
      isPermissionAllowed(permission, requestingUrl, details)
    )
    callback(allowed)
  })

  persistentSession.setDevicePermissionHandler(() => false)
}

function configureNavigation (window) {
  const { webContents } = window
  let lastUserGestureAt = 0

  webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && !input.isAutoRepeat) lastUserGestureAt = Date.now()
  })

  webContents.on('before-mouse-event', (_event, mouse) => {
    if (mouse.type === 'mouseDown') lastUserGestureAt = Date.now()
  })

  webContents.on('will-attach-webview', (event) => event.preventDefault())

  webContents.on('will-navigate', (event, legacyUrl) => {
    const targetUrl = event.url || legacyUrl
    const classification = classifyNavigation(targetUrl, recoveryFileUrl())

    if (classification === 'internal' || classification === 'localRecovery') {
      if (classification === 'internal' && isShowingRecoveryPage()) {
        // Continue on the local page returns to the saved page, if there is one.
        event.preventDefault()
        void loadStartPage()
      }
      return
    }

    event.preventDefault()
    if (classification === 'externalHttps' && isRecentUserGesture(lastUserGestureAt)) {
      openExternalHttps(targetUrl)
    }
  })

  webContents.on('will-redirect', (event, legacyUrl) => {
    const targetUrl = event.url || legacyUrl
    if (classifyNavigation(targetUrl, recoveryFileUrl()) !== 'internal') event.preventDefault()
  })

  webContents.setWindowOpenHandler(({ url }) => {
    const classification = classifyNavigation(url, recoveryFileUrl())
    const openedFromRecoveryPage = isRecoveryUrl(webContents.getURL(), recoveryFileUrl())

    if (openedFromRecoveryPage && url === HOME_URL && isRecentUserGesture(lastUserGestureAt)) {
      void shell.openExternal(HOME_URL)
    } else if (classification === 'internal') {
      void loadWeRead(url)
    } else if (classification === 'externalHttps' && isRecentUserGesture(lastUserGestureAt)) {
      openExternalHttps(url)
    }

    return { action: 'deny' }
  })
}

function configureFailureHandling (window) {
  window.webContents.on('did-fail-load', (_event, errorCode, _description, validatedUrl, isMainFrame) => {
    if (!isMainFrame || errorCode === -3 || isRecoveryUrl(validatedUrl, recoveryFileUrl())) return
    void loadRecoveryPage()
  })

  window.webContents.on('render-process-gone', (_event, details) => {
    if (isQuitting || details.reason === 'clean-exit') return
    void loadRecoveryPage()
  })
}

function createWindow () {
  const savedState = readWindowState(app.getPath('userData'), screen.getAllDisplays())

  mainWindow = new BrowserWindow({
    ...savedState.bounds,
    minWidth: 800,
    minHeight: 600,
    show: false,
    ...(supportsMenuBar() ? { autoHideMenuBar: menuPreferences.autoHideMenuBar } : {}),
    navigateOnDragDrop: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      partition: SESSION_PARTITION
    }
  })

  applyMenuBarPreferences(mainWindow, menuPreferences)
  if (savedState.isMaximized) mainWindow.maximize()

  configureNavigation(mainWindow)
  configureFailureHandling(mainWindow)

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('close', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    writeWindowState(app.getPath('userData'), {
      ...mainWindow.getNormalBounds(),
      isMaximized: mainWindow.isMaximized()
    })
    rememberLastPage()
  })
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // The welcome page carries the unofficial-app notice, so show it once before WeRead.
  void (hasSeenNotice(app.getPath('userData')) ? loadStartPage() : loadRecoveryPage())
}

async function loadStartPage () {
  if (!lastPage.url) return loadWeRead()

  let httpResponseCode = 0
  mainWindow.webContents.once('did-navigate', (_event, _url, code) => { httpResponseCode = code })
  await loadWeRead(lastPage.url)
  // The saved page may no longer exist. Wait for it to finish so the loads do not abort each other.
  // Other errors can be temporary, and going home would replace the saved page.
  if ([404, 410].includes(httpResponseCode)) await loadWeRead()
}

function rememberLastPage () {
  // Keep the earlier page if WeRead never loaded, for example when starting offline.
  if (!lastPage.reopen || !isTrustedWeReadUrl(mainWindow.webContents.getURL())) return
  try {
    lastPage = writeLastPage(app.getPath('userData'), { reopen: true, url: mainWindow.webContents.getURL() })
  } catch (error) {
    console.error('Unable to save the last page:', error)
  }
}

function navigateBack () {
  if (mainWindow?.webContents.navigationHistory.canGoBack()) {
    mainWindow.webContents.navigationHistory.goBack()
  }
}

function navigateForward () {
  if (mainWindow?.webContents.navigationHistory.canGoForward()) {
    mainWindow.webContents.navigationHistory.goForward()
  }
}

function runUpdateCheck (manual) {
  if (!manual && !updatePreferences.automaticChecksEnabled) {
    return Promise.resolve({ status: 'disabled' })
  }

  return checkForUpdates({
    checkIntervalMs: UPDATE_INTERVALS[updatePreferences.interval],
    currentVersion: app.getVersion(),
    dialog,
    manual,
    net,
    shell,
    strings,
    userDataPath: app.getPath('userData')
  })
}

function saveUpdatePreferences (changes) {
  try {
    updatePreferences = writeUpdatePreferences(app.getPath('userData'), {
      ...updatePreferences,
      ...changes
    })
    installApplicationMenu()
  } catch (error) {
    console.error('Unable to save update preferences:', error)
  }
}

function showAboutDialog () {
  return dialog.showMessageBox({
    type: 'info',
    title: strings.about(app.name),
    message: `${app.name} ${app.getVersion()}`,
    detail: strings.aboutDetail
  })
}

function saveMenuPreferences (menuItem) {
  try {
    menuPreferences = writeMenuPreferences(app.getPath('userData'), {
      autoHideMenuBar: menuItem.checked
    })
    applyMenuBarPreferences(mainWindow, menuPreferences)
  } catch (error) {
    // Native checkbox items toggle before their click handler runs.
    menuItem.checked = menuPreferences.autoHideMenuBar
    console.error('Unable to save menu preferences:', error)
    dialog.showErrorBox(strings.settingSaveErrorTitle, strings.settingSaveErrorMessage)
  }
}

function saveReopenLastPage (menuItem) {
  try {
    lastPage = writeLastPage(app.getPath('userData'), {
      reopen: menuItem.checked,
      url: mainWindow?.webContents.getURL()
    })
  } catch (error) {
    // Native checkbox items toggle before their click handler runs.
    menuItem.checked = lastPage.reopen
    console.error('Unable to save the last-page setting:', error)
    dialog.showErrorBox(strings.settingSaveErrorTitle, strings.settingSaveErrorMessage)
  }
}

function saveLanguagePreference (language) {
  try {
    languagePreference = writeLanguagePreference(app.getPath('userData'), language)
    strings = getStrings(app.getPreferredSystemLanguages(), languagePreference)
  } catch (error) {
    console.error('Unable to save the language preference:', error)
    dialog.showErrorBox(strings.settingSaveErrorTitle, strings.settingSaveErrorMessage)
  }
  // Rebuilding also restores the selected item if the change could not be saved.
  installApplicationMenu()
  if (mainWindow && isRecoveryUrl(mainWindow.webContents.getURL(), recoveryFileUrl())) {
    mainWindow.webContents.reload()
  }
}

function installApplicationMenu () {
  const template = buildMenuTemplate({
    appName: app.name,
    languagePreference,
    menuPreferences,
    reopenLastPage: lastPage.reopen,
    strings,
    updatePreferences,
    actions: {
      about: () => void showAboutDialog(),
      back: navigateBack,
      checkForUpdates: () => void runUpdateCheck(true),
      forward: navigateForward,
      home: () => void loadWeRead(),
      reload: () => mainWindow?.webContents.reload(),
      retry: () => void (isShowingRecoveryPage() ? loadStartPage() : loadWeRead()),
      setLanguage: saveLanguagePreference,
      setUpdateInterval: (interval) => {
        saveUpdatePreferences({ interval })
        if (updatePreferences.automaticChecksEnabled) void runUpdateCheck(false)
      },
      toggleAutoHideMenuBar: saveMenuPreferences,
      toggleAutomaticChecks: (menuItem) => {
        saveUpdatePreferences({ automaticChecksEnabled: menuItem.checked })
        if (menuItem.checked) void runUpdateCheck(false)
      },
      toggleReopenLastPage: saveReopenLastPage,
      toggleFullScreen: () => mainWindow?.setFullScreen(!mainWindow.isFullScreen()),
      viewReleases: () => openExternalHttps(RELEASES_URL)
    }
  })

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
  applyMenuBarPreferences(mainWindow, menuPreferences)
}

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    languagePreference = readLanguagePreference(app.getPath('userData'))
    strings = getStrings(app.getPreferredSystemLanguages(), languagePreference)
    lastPage = readLastPage(app.getPath('userData'))
    configureSession(session.fromPartition(SESSION_PARTITION))
    updatePreferences = readUpdatePreferences(app.getPath('userData'))
    menuPreferences = readMenuPreferences(app.getPath('userData'))
    createWindow()
    installApplicationMenu()
    void runUpdateCheck(false)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('before-quit', () => {
  isQuitting = true
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
