export function isKitRequested() {
  const params = new URLSearchParams(window.location.search)
  return params.get('kit') === '1' || window.location.pathname === '/kit'
}
