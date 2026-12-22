export function isKitRequested() {
  if (!import.meta.env.DEV) return false
  const params = new URLSearchParams(window.location.search)
  return params.get('kit') === '1' || window.location.pathname === '/kit'
}
