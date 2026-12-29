const CHINESE_TEXT = {
  title: '欢迎使用微信读书桌面壳',
  intro: '让微信读书网页版拥有一个专注的独立桌面窗口。浏览书架和阅读书籍需要连接网络。',
  continue: '进入微信读书',
  openInBrowser: '在浏览器中打开',
  notice: '这是由读者制作的免费开源桌面壳，并非官方产品，与腾讯及微信读书没有隶属关系。',
  accountNotice: '微信读书的用户协议限制使用非官方软件，使用本应用可能会影响你的账号。如有顾虑，请使用官方 App 或浏览器。'
}

// The main process serves the page with the language used by the menus.
const isChinese = document.documentElement.lang === 'zh-CN'
const connectionText = isChinese
  ? { online: '网络已连接，点击“进入微信读书”开始阅读。', offline: '正在等待网络连接。可以保持此窗口打开，联网后再继续。' }
  : {
      online: 'Your device is online. Select Continue to open WeRead.',
      offline: 'Waiting for a network connection. You may leave this window open and continue when ready.'
    }

if (isChinese) {
  document.title = '微信读书桌面壳'
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = CHINESE_TEXT[element.dataset.text]
  }
}

const connectionStatus = document.querySelector('#connection-status')

function updateConnectionStatus () {
  connectionStatus.textContent = navigator.onLine ? connectionText.online : connectionText.offline
}

window.addEventListener('online', updateConnectionStatus)
window.addEventListener('offline', updateConnectionStatus)
updateConnectionStatus()
