import { useEffect, useState } from 'react'
import './StatsBar.css'
import { getStats } from '../api/index.js'
import { PixelPanel } from './PixelPanel.jsx'

const DASH = '—'
const REFRESH_MS = 30000

export function StatsBar() {
  const [stats, setStats] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getStats()
        if (!cancelled) {
          setStats(data)
          setFailed(false)
        }
      } catch {
        if (!cancelled) setFailed(true)
      }
    }

    load()
    const id = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  const field = (key) => (stats && !failed ? stats[key] : DASH)

  return (
    <PixelPanel className="stats-bar" padded={false}>
      <div className="stats-bar__records">
        <div className="stats-bar__record">
          <span className="stats-bar__record-level">لعبوا</span>
          <span className="stats-bar__record-count">{field('players')}</span>
        </div>
        <div className="stats-bar__record">
          <span className="stats-bar__record-level">1</span>
          <span className="stats-bar__record-count">{field('level1_winners')}</span>
        </div>
        <div className="stats-bar__record">
          <span className="stats-bar__record-level">2</span>
          <span className="stats-bar__record-count">{field('level2_winners')}</span>
        </div>
        <div className="stats-bar__record">
          <span className="stats-bar__record-level">3</span>
          <span className="stats-bar__record-count">{field('level3_winners')}</span>
        </div>
      </div>
      <div className="stats-bar__line stats-bar__line--prize">
        <TrophyIcon />
        أول واحد يعدّي المستوى 3 ليه جايزة مالية (أكتر من 200 جنيه)
      </div>
    </PixelPanel>
  )
}

function TrophyIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="stats-bar__trophy"
    >
      <rect x="5" y="2" width="6" height="1" fill="currentColor" />
      <rect x="4" y="3" width="8" height="3" fill="currentColor" />
      <rect x="2" y="3" width="2" height="2" fill="currentColor" />
      <rect x="12" y="3" width="2" height="2" fill="currentColor" />
      <rect x="7" y="6" width="2" height="2" fill="currentColor" />
      <rect x="5" y="8" width="6" height="1" fill="currentColor" />
      <rect x="4" y="9" width="8" height="2" fill="currentColor" />
    </svg>
  )
}
