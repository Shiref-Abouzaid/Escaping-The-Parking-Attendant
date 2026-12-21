import { useSyncExternalStore } from 'react'
import './DevBanner.css'
import { subscribeDevBanner, getDevBannerMessage } from '../api/devBanner.js'

export function DevBanner() {
  const message = useSyncExternalStore(subscribeDevBanner, getDevBannerMessage)
  if (!message) return null
  return (
    <div className="dev-banner">
      <span className="dev-banner__text">{message}</span>
    </div>
  )
}
