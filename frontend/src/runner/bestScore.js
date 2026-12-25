import { RUNNER_CONFIG } from './runnerConfig.js'

export function getBestScore() {
  try {
    const raw = localStorage.getItem(RUNNER_CONFIG.bestScoreKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed.money !== 'number' || typeof parsed.knocked !== 'number') return null
    return parsed
  } catch {
    return null
  }
}

/** Better = more money left, then (tie) less time, then (tie) more sayes knocked. Saves and returns the new best. */
export function saveBestScore(money, knocked, timeMs) {
  const current = getBestScore()
  const isBetter =
    !current ||
    money > current.money ||
    (money === current.money && (current.timeMs == null || timeMs < current.timeMs)) ||
    (money === current.money && timeMs === current.timeMs && knocked > current.knocked)
  const best = isBetter ? { money, knocked, timeMs } : current
  try {
    localStorage.setItem(RUNNER_CONFIG.bestScoreKey, JSON.stringify(best))
  } catch {
    // storage unavailable, nothing more to do
  }
  return best
}
