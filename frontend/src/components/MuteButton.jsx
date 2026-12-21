import { useEffect, useState } from 'react'
import { PixelIconButton } from './PixelIconButton.jsx'
import {
  isSoundMuted,
  toggleSoundMuted,
  onSoundMuteChange,
  isVoiceMuted,
  toggleVoiceMuted,
  onVoiceMuteChange,
} from '../audio/audioManager.js'

export function SoundMuteButton({ className = '' }) {
  const [muted, setMuted] = useState(isSoundMuted())
  useEffect(() => onSoundMuteChange(setMuted), [])
  return (
    <PixelIconButton
      className={className}
      onClick={toggleSoundMuted}
      label={muted ? 'ØªØ´ØºÙŠÙ„ ØµÙˆØª Ø§Ù„Ø®Ù„ÙÙŠØ©' : 'ÙƒØªÙ… ØµÙˆØª Ø§Ù„Ø®Ù„ÙÙŠØ©'}
      icon={muted ? <IconSoundMuted /> : <IconSound />}
    />
  )
}

export function VoiceMuteButton({ className = '' }) {
  const [muted, setMuted] = useState(isVoiceMuted())
  useEffect(() => onVoiceMuteChange(setMuted), [])
  return (
    <PixelIconButton
      className={className}
      onClick={toggleVoiceMuted}
      label={muted ? 'ØªØ´ØºÙŠÙ„ ØµÙˆØª Ø§Ù„Ø³Ø§ÙŠØ³' : 'ÙƒØªÙ… ØµÙˆØª Ø§Ù„Ø³Ø§ÙŠØ³'}
      icon={muted ? <IconVoiceMuted /> : <IconVoice />}
    />
  )
}

function IconSound() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="6" width="3" height="4" fill="currentColor" />
      <rect x="4" y="4" width="2" height="8" fill="currentColor" />
      <rect x="6" y="2" width="2" height="12" fill="currentColor" />
      <rect x="10" y="5" width="2" height="2" fill="currentColor" />
      <rect x="12" y="3" width="2" height="2" fill="currentColor" />
      <rect x="12" y="11" width="2" height="2" fill="currentColor" />
      <rect x="10" y="9" width="2" height="2" fill="currentColor" />
    </svg>
  )
}

function IconSoundMuted() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="6" width="3" height="4" fill="currentColor" />
      <rect x="4" y="4" width="2" height="8" fill="currentColor" />
      <rect x="6" y="2" width="2" height="12" fill="currentColor" />
      <rect x="10" y="4" width="2" height="2" fill="currentColor" />
      <rect x="12" y="6" width="2" height="2" fill="currentColor" />
      <rect x="12" y="8" width="2" height="2" fill="currentColor" />
      <rect x="10" y="10" width="2" height="2" fill="currentColor" />
    </svg>
  )
}

// A little speech bubble with "..." talking dots punched out â€” represents sayes's own voice.
function IconVoice() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="3" width="14" height="8" fill="currentColor" />
      <rect x="3" y="11" width="2" height="2" fill="currentColor" />
      <rect x="4" y="6" width="2" height="2" fill="var(--pk-purple)" />
      <rect x="7" y="6" width="2" height="2" fill="var(--pk-purple)" />
      <rect x="10" y="6" width="2" height="2" fill="var(--pk-purple)" />
    </svg>
  )
}

// Same bubble shape, but blank (no talking dots) to read as silent.
function IconVoiceMuted() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="3" width="14" height="8" fill="currentColor" />
      <rect x="3" y="11" width="2" height="2" fill="currentColor" />
    </svg>
  )
}
