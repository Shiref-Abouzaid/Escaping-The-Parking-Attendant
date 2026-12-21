import { allSceneImages } from './characters.js'

const loaded = new Set()
const failed = new Set()
const listeners = new Set()

function notify() {
  listeners.forEach((fn) => fn())
}

function preload(url) {
  if (loaded.has(url) || failed.has(url)) return
  const img = new Image()
  img.onload = () => {
    loaded.add(url)
    notify()
  }
  img.onerror = () => {
    failed.add(url)
    notify()
  }
  img.src = url
}

// Starts as soon as this module is first imported (on app mount), well before
// any scene needs the images, so switching between them never flickers.
allSceneImages().forEach(preload)

export function subscribeImageStore(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}

export function getImageStoreSnapshot() {
  return `${loaded.size}:${failed.size}`
}

export function isImageFailed(url) {
  return failed.has(url)
}
