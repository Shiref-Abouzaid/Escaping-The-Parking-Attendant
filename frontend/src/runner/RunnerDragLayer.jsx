import { useRef } from 'react'
import './RunnerDragLayer.css'
import { EventBus } from './EventBus.js'

/**
 * Absolute steering: the finger's horizontal position in the lower half of
 * the game screen directly sets the car's target x (mapped onto the road in
 * RunnerScene via steering.edgeMargin). The car glides to that target with
 * no momentum and no overshoot. On release it simply stays where it is.
 *
 * A translucent circle appears above the touch point (never under it) as a
 * visual hint only; it carries no input logic of its own.
 */
export function RunnerDragLayer() {
  const layerRef = useRef(null)
  const indicatorRef = useRef(null)
  const draggingRef = useRef(false)

  function positionIndicator(clientX, clientY) {
    const layer = layerRef.current
    const indicator = indicatorRef.current
    if (!layer || !indicator) return
    const rect = layer.getBoundingClientRect()
    indicator.style.left = `${clientX - rect.left}px`
    indicator.style.top = `${clientY - rect.top - 56}px` // above the finger, clear of the touch point and the car
  }

  function reportPointer(clientX) {
    const layer = layerRef.current
    if (!layer) return
    const rect = layer.getBoundingClientRect()
    const pct = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5
    EventBus.emit('steer-pointer', Math.min(1, Math.max(0, pct)))
  }

  function handlePointerDown(e) {
    e.preventDefault()
    draggingRef.current = true
    layerRef.current?.setPointerCapture?.(e.pointerId)
    if (indicatorRef.current) indicatorRef.current.style.opacity = '1'
    positionIndicator(e.clientX, e.clientY)
    reportPointer(e.clientX)
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return
    e.preventDefault()
    positionIndicator(e.clientX, e.clientY)
    reportPointer(e.clientX)
  }

  function release() {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (indicatorRef.current) indicatorRef.current.style.opacity = '0'
    // No further 'steer-pointer' is emitted — the car stays exactly where it is.
  }

  return (
    <div
      ref={layerRef}
      className="runner-drag-layer"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={indicatorRef} className="runner-drag-layer__indicator" />
    </div>
  )
}
