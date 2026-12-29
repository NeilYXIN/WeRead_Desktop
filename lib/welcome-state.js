const path = require('node:path')

const { readJsonFile, writeJsonFileAtomically } = require('./state-file')

// Increase this only when the notice changes enough that users should see it again.
const NOTICE_VERSION = 1

function welcomeStatePath (userDataPath) {
  return path.join(userDataPath, 'welcome-state.json')
}

function hasSeenNotice (userDataPath) {
  const seen = readJsonFile(welcomeStatePath(userDataPath), null)?.seenNoticeVersion
  return Number.isInteger(seen) && seen >= NOTICE_VERSION
}

function markNoticeSeen (userDataPath) {
  try {
    writeJsonFileAtomically(welcomeStatePath(userDataPath), { seenNoticeVersion: NOTICE_VERSION })
  } catch (error) {
    console.error('Unable to save the welcome state:', error)
  }
}

module.exports = { NOTICE_VERSION, hasSeenNotice, markNoticeSeen, welcomeStatePath }
