export function isMusicPageRequested() {
  const params = new URLSearchParams(window.location.search)
  return params.get('music') === '1' || window.location.pathname === '/music'
}
