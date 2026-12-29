const ENGLISH = Object.freeze({
  locale: 'en',

  about: (name) => `About ${name}`,
  aboutDetail: 'A free, open-source desktop shell for the WeRead website, made by readers. It is unofficial and not affiliated with Tencent or WeRead.\n\nWeRead\'s terms restrict unofficial software, so using it may affect your account. If that concerns you, please use the official app or your browser.',

  file: 'File',
  quit: (name) => `Quit ${name}`,
  services: 'Services',
  hide: (name) => `Hide ${name}`,
  hideOthers: 'Hide Others',
  unhide: 'Show All',

  edit: 'Edit',
  undo: 'Undo',
  redo: 'Redo',
  cut: 'Cut',
  copy: 'Copy',
  paste: 'Paste',
  pasteAndMatchStyle: 'Paste and Match Style',
  delete: 'Delete',
  selectAll: 'Select All',
  speech: 'Speech',
  startSpeaking: 'Start Speaking',
  stopSpeaking: 'Stop Speaking',

  navigation: 'Navigation',
  home: 'Home',
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  retry: 'Retry WeRead',
  reopenLastPage: 'Reopen Last Page at Startup',

  view: 'View',
  forceReload: 'Force Reload',
  toggleDevTools: 'Toggle Developer Tools',
  resetZoom: 'Actual Size',
  zoomIn: 'Zoom In',
  zoomOut: 'Zoom Out',
  toggleFullScreen: 'Toggle Full Screen',
  autoHideMenuBar: 'Auto-hide Menu Bar (Alt to Show)',
  // Both names appear so the setting can be found from either language.
  language: 'Language / 语言',
  followSystem: 'Follow System',

  window: 'Window',
  minimize: 'Minimize',
  zoom: 'Zoom',
  bringAllToFront: 'Bring All to Front',

  help: 'Help',
  checkForUpdates: 'Check for Updates…',
  automaticChecks: 'Automatically Check for Updates',
  checkFrequency: 'Automatic Check Frequency',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  viewReleases: 'View Releases',

  settingSaveErrorTitle: 'Unable to Save Setting',
  settingSaveErrorMessage: 'Your change could not be saved. Please try again.',

  upToDateTitle: 'WeRead Is Up to Date',
  upToDateMessage: (version) => `You are using the latest version (${version}).`,
  updateTitle: 'WeRead Update Available',
  updateMessage: (version) => `WeRead ${version} is available.`,
  updateDetail: (version) => `You are currently using ${version}. Downloads are handled by GitHub.`,
  viewRelease: 'View Release',
  later: 'Later',
  updateErrorTitle: 'Unable to Check for Updates',
  updateErrorMessage: 'WeRead could not check GitHub for a new release.'
})

const CHINESE = Object.freeze({
  locale: 'zh-CN',

  about: (name) => `关于 ${name}`,
  aboutDetail: '由读者制作的免费开源桌面壳，让微信读书网页版拥有独立的桌面窗口。本应用并非官方产品，与腾讯及微信读书没有隶属关系。\n\n微信读书的用户协议限制使用非官方软件，使用本应用可能会影响你的账号。如有顾虑，请使用官方 App 或浏览器。',

  file: '文件',
  quit: (name) => `退出 ${name}`,
  services: '服务',
  hide: (name) => `隐藏 ${name}`,
  hideOthers: '隐藏其他',
  unhide: '全部显示',

  edit: '编辑',
  undo: '撤销',
  redo: '重做',
  cut: '剪切',
  copy: '复制',
  paste: '粘贴',
  pasteAndMatchStyle: '粘贴并匹配样式',
  delete: '删除',
  selectAll: '全选',
  speech: '语音',
  startSpeaking: '开始朗读',
  stopSpeaking: '停止朗读',

  navigation: '导航',
  home: '主页',
  back: '后退',
  forward: '前进',
  reload: '刷新',
  retry: '重新连接微信读书',
  reopenLastPage: '启动时打开上次的页面',

  view: '显示',
  forceReload: '强制刷新',
  toggleDevTools: '切换开发者工具',
  resetZoom: '实际大小',
  zoomIn: '放大',
  zoomOut: '缩小',
  toggleFullScreen: '切换全屏',
  autoHideMenuBar: '自动隐藏菜单栏（按 Alt 显示）',
  language: '语言 / Language',
  followSystem: '跟随系统',

  window: '窗口',
  minimize: '最小化',
  zoom: '缩放',
  bringAllToFront: '前置全部窗口',

  help: '帮助',
  checkForUpdates: '检查更新…',
  automaticChecks: '自动检查更新',
  checkFrequency: '自动检查频率',
  daily: '每天',
  weekly: '每周',
  monthly: '每月',
  viewReleases: '查看所有版本',

  settingSaveErrorTitle: '无法保存设置',
  settingSaveErrorMessage: '更改未能保存，请重试。',

  upToDateTitle: '已是最新版本',
  upToDateMessage: (version) => `你正在使用最新版本（${version}）。`,
  updateTitle: '发现新版本',
  updateMessage: (version) => `WeRead ${version} 已发布。`,
  updateDetail: (version) => `当前版本为 ${version}。新版本将通过 GitHub 下载。`,
  viewRelease: '查看新版本',
  later: '以后再说',
  updateErrorTitle: '无法检查更新',
  updateErrorMessage: '未能从 GitHub 获取新版本信息。'
})

// Unless the user chose a language, follow the first system language. Every Chinese
// variant uses the Simplified Chinese strings; everything else falls back to English.
function getStrings (preferredLanguages, languagePreference = 'system') {
  if (languagePreference === 'zh') return CHINESE
  if (languagePreference === 'en') return ENGLISH
  const [language] = Array.isArray(preferredLanguages) ? preferredLanguages : []
  return /^zh(?:[-_]|$)/i.test(language || '') ? CHINESE : ENGLISH
}

module.exports = { CHINESE, ENGLISH, getStrings }
