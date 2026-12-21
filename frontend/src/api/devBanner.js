// Dev-only diagnostic: a small shared store so any API call that hits an
// unimplemented backend endpoint (404/405, not an expired session) can surface
// a banner naming it, without wiring that plumbing through every component.
const BANNER_MS = 4000

let message = null
let hideTimeoutId = null
const listeners = new Set()

function notify() {
  listeners.forEach((fn) => fn())
}

export function reportMissingEndpoint(method, path, status) {
  if (!import.meta.env.DEV) return
  message = `الإندبوينت ${method} ${path} لسه مش شغال (${status})`
  notify()
  clearTimeout(hideTimeoutId)
  hideTimeoutId = setTimeout(() => {
    message = null
    notify()
  }, BANNER_MS)
}

export function subscribeDevBanner(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getDevBannerMessage() {
  return message
}
