import { ApiError, isEndpointMissing } from './types.js'
import { reportMissingEndpoint } from './devBanner.js'

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

async function request(path, options) {
  const method = options?.body ? 'POST' : 'GET'
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options?.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, undefined, 'network error')
  }

  if (!res.ok) {
    let detail
    try {
      const data = await res.json()
      detail = data?.detail
    } catch {
      // body wasn't json, ignore
    }
    const err = new ApiError(res.status, detail)
    if (isEndpointMissing(err)) {
      reportMissingEndpoint(method, path, res.status)
    }
    throw err
  }

  return res.json()
}

/** @returns {Promise<import('./types.js').StartResponse>} */
export function start() {
  return request('/start', { body: {} })
}

/** @returns {Promise<import('./types.js').ChatResponse>} */
export function chat(sessionId, message) {
  return request('/chat', { body: { session_id: sessionId, message } })
}

/** @returns {Promise<import('./types.js').RetryResponse>} */
export function retry(sessionId) {
  return request('/retry', { body: { session_id: sessionId } })
}

/** @returns {Promise<import('./types.js').StateResponse>} */
export function getState(sessionId) {
  return request(`/state/${encodeURIComponent(sessionId)}`)
}

/** @returns {Promise<import('./types.js').StatsResponse>} */
export function getStats() {
  return request('/stats')
}
