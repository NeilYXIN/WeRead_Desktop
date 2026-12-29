const { LANGUAGES } = require('./language-preference')
const { supportsMenuBar } = require('./menu-bar')

const SEPARATOR = Object.freeze({ type: 'separator' })

function editMenu (isMac, strings) {
  return {
    label: strings.edit,
    submenu: [
      { role: 'undo', label: strings.undo },
      { role: 'redo', label: strings.redo },
      SEPARATOR,
      { role: 'cut', label: strings.cut },
      { role: 'copy', label: strings.copy },
      { role: 'paste', label: strings.paste },
      ...(isMac
        ? [
            { role: 'pasteAndMatchStyle', label: strings.pasteAndMatchStyle },
            { role: 'delete', label: strings.delete },
            { role: 'selectAll', label: strings.selectAll },
            SEPARATOR,
            {
              label: strings.speech,
              submenu: [
                { role: 'startSpeaking', label: strings.startSpeaking },
                { role: 'stopSpeaking', label: strings.stopSpeaking }
              ]
            }
          ]
        : [
            { role: 'delete', label: strings.delete },
            SEPARATOR,
            { role: 'selectAll', label: strings.selectAll }
          ])
    ]
  }
}

function navigationMenu (isMac, strings, actions, reopenLastPage) {
  return {
    label: strings.navigation,
    submenu: [
      { label: strings.home, accelerator: 'CmdOrCtrl+Shift+H', click: actions.home },
      { label: strings.back, accelerator: isMac ? 'Cmd+[' : 'Alt+Left', click: actions.back },
      { label: strings.forward, accelerator: isMac ? 'Cmd+]' : 'Alt+Right', click: actions.forward },
      { label: strings.reload, accelerator: 'CmdOrCtrl+R', click: actions.reload },
      { label: strings.retry, click: actions.retry },
      SEPARATOR,
      {
        id: 'reopen-last-page',
        label: strings.reopenLastPage,
        type: 'checkbox',
        checked: reopenLastPage,
        click: actions.toggleReopenLastPage
      }
    ]
  }
}

function languageMenu (strings, actions, languagePreference) {
  // Each language is named in itself, whichever language the menu is in.
  const labels = { system: strings.followSystem, zh: '中文', en: 'English' }
  return {
    id: 'language',
    label: strings.language,
    submenu: LANGUAGES.map((language) => ({
      id: `language-${language}`,
      label: labels[language],
      type: 'radio',
      checked: languagePreference === language,
      click: () => actions.setLanguage(language)
    }))
  }
}

function viewMenu (platform, strings, actions, menuPreferences, languagePreference) {
  return {
    id: 'view',
    label: strings.view,
    submenu: [
      ...(platform === 'darwin'
        ? []
        : [
            { role: 'reload', label: strings.reload },
            { role: 'forceReload', label: strings.forceReload },
            { role: 'toggleDevTools', label: strings.toggleDevTools },
            SEPARATOR
          ]),
      { role: 'resetZoom', label: strings.resetZoom },
      { role: 'zoomIn', label: strings.zoomIn },
      // The visible item needs Shift for "+"; also accept the unshifted "=" key.
      {
        role: 'zoomIn',
        label: strings.zoomIn,
        accelerator: 'CmdOrCtrl+=',
        visible: false,
        acceleratorWorksWhenHidden: true
      },
      { role: 'zoomOut', label: strings.zoomOut },
      SEPARATOR,
      // macOS adds a visible copy of the built-in role with a second shortcut, so use a plain item there.
      platform === 'darwin'
        ? { id: 'toggle-full-screen', label: strings.toggleFullScreen, accelerator: 'Ctrl+Cmd+F', click: actions.toggleFullScreen }
        : { id: 'toggle-full-screen', role: 'togglefullscreen', label: strings.toggleFullScreen },
      SEPARATOR,
      languageMenu(strings, actions, languagePreference),
      ...(supportsMenuBar(platform)
        ? [
            {
              id: 'auto-hide-menu-bar',
              label: strings.autoHideMenuBar,
              type: 'checkbox',
              checked: menuPreferences.autoHideMenuBar,
              accelerator: 'Ctrl+Shift+M',
              click: actions.toggleAutoHideMenuBar
            }
          ]
        : [])
    ]
  }
}

function helpMenu (isMac, strings, actions, appName, updatePreferences) {
  return {
    role: 'help',
    label: strings.help,
    submenu: [
      { label: strings.checkForUpdates, click: actions.checkForUpdates },
      {
        label: strings.automaticChecks,
        type: 'checkbox',
        checked: updatePreferences.automaticChecksEnabled,
        click: actions.toggleAutomaticChecks
      },
      {
        label: strings.checkFrequency,
        submenu: ['daily', 'weekly', 'monthly'].map((interval) => ({
          id: `update-frequency-${interval}`,
          label: strings[interval],
          type: 'radio',
          checked: updatePreferences.interval === interval,
          click: () => actions.setUpdateInterval(interval)
        }))
      },
      { label: strings.viewReleases, click: actions.viewReleases },
      ...(isMac ? [] : [SEPARATOR, { label: strings.about(appName), click: actions.about }])
    ]
  }
}

function buildMenuTemplate ({ actions, appName, languagePreference, menuPreferences, platform = process.platform, reopenLastPage, strings, updatePreferences }) {
  const isMac = platform === 'darwin'
  const edit = editMenu(isMac, strings)
  const navigation = navigationMenu(isMac, strings, actions, reopenLastPage)
  const view = viewMenu(platform, strings, actions, menuPreferences, languagePreference)
  const help = helpMenu(isMac, strings, actions, appName, updatePreferences)

  if (!isMac) {
    return [
      { label: strings.file, submenu: [{ role: 'quit', label: strings.quit(appName) }] },
      edit,
      navigation,
      view,
      help
    ]
  }

  return [
    {
      label: appName,
      submenu: [
        { label: strings.about(appName), click: actions.about },
        SEPARATOR,
        { role: 'services', label: strings.services },
        SEPARATOR,
        { role: 'hide', label: strings.hide(appName) },
        { role: 'hideOthers', label: strings.hideOthers },
        { role: 'unhide', label: strings.unhide },
        SEPARATOR,
        { role: 'quit', label: strings.quit(appName) }
      ]
    },
    edit,
    navigation,
    view,
    {
      role: 'window',
      label: strings.window,
      submenu: [
        { role: 'minimize', label: strings.minimize },
        { role: 'zoom', label: strings.zoom },
        SEPARATOR,
        { role: 'front', label: strings.bringAllToFront }
      ]
    },
    help
  ]
}

module.exports = { buildMenuTemplate }
