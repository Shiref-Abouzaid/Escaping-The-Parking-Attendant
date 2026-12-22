export function isMusicPageRequested() {
  if (!import.meta.env.DEV) return false
  const params = new URLSearchParams(window.location.search)
  return params.get('music') === '1' || window.location.pathname === '/music'
}
