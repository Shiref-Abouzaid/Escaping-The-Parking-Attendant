/**
 * @typedef {'playing'|'won_level'|'lost'|'won_game'} GameStatus
 *
 * @typedef {Object} ChatMessage
 * @property {'player'|'sayes'} role
 * @property {string} text
 *
 * @typedef {Object} StartResponse
 * @property {string} session_id
 * @property {number} level
 * @property {string} reply
 *
 * @typedef {Object} ChatResponse
 * @property {string} reply
 * @property {number} level
 * @property {GameStatus} status
 * @property {number} messages_left
 *
 * @typedef {Object} RetryResponse
 * @property {number} level
 * @property {string} reply
 *
 * @typedef {Object} StateResponse
 * @property {number} level
 * @property {GameStatus} status
 * @property {ChatMessage[]} history
 *
 * @typedef {Object} StatsResponse
 * @property {number} players
 * @property {number} level1_winners
 * @property {number} level2_winners
 * @property {number} level3_winners
 */

export class ApiError extends Error {
  constructor(status, detail, message) {
    super(message || detail || `API error ${status}`)
    this.status = status
    this.detail = detail
  }
}

/** A 404 with {"detail": "session_not_found"} — the one shape that means "expired session". */
export function isExpiredSession(err) {
  return err instanceof ApiError && err.status === 404 && err.detail === 'session_not_found'
}

/** Any other 404/405 — the endpoint just isn't built on the backend yet. */
export function isEndpointMissing(err) {
  return err instanceof ApiError && (err.status === 404 || err.status === 405) && !isExpiredSession(err)
}
