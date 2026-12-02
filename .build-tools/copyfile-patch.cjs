// Local build helper: some sandboxed environments reject copy_file_range on
// fs.copyFile. Replace it with read/write based copying so electron-builder can
// package the app. This is only preloaded during the local packaging step.
'use strict'

const fs = require('fs')

function parseArgs(flags, callback) {
  if (typeof flags === 'function') return { flag: undefined, callback: flags }
  return { flag: flags, callback }
}

function copyFileSync(src, dest, flags) {
  const data = fs.readFileSync(src)
  const mode = fs.statSync(src).mode & 0o7777
  fs.writeFileSync(dest, data, typeof flags === 'number' ? { flag: flags, mode } : { mode })
  try { fs.chmodSync(dest, mode) } catch { /* best effort */ }
}

function copyFile(src, dest, flags, callback) {
  const { flag, callback: cb } = parseArgs(flags, callback)
  const done = (err) => { if (typeof cb === 'function') process.nextTick(() => cb(err || undefined)) }
  try {
    const data = fs.readFileSync(src)
    const mode = fs.statSync(src).mode & 0o7777
    fs.writeFile(dest, data, typeof flag === 'number' ? { flag, mode } : { mode }, (err) => {
      if (err) return done(err)
      fs.chmod(dest, mode, (chmodErr) => done(chmodErr))
    })
  } catch (err) {
    done(err)
  }
}

async function copyFileAsync(src, dest, flags) {
  const data = await fs.promises.readFile(src)
  const mode = (await fs.promises.stat(src)).mode & 0o7777
  await fs.promises.writeFile(dest, data, typeof flags === 'number' ? { flag: flags, mode } : { mode })
  try { await fs.promises.chmod(dest, mode) } catch { /* best effort */ }
}

fs.copyFileSync = copyFileSync
fs.copyFile = copyFile
if (fs.promises) fs.promises.copyFile = copyFileAsync
