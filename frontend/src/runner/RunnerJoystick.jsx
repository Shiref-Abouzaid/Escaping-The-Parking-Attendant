import { useRef } from 'react'
import './RunnerJoystick.css'
import { EventBus } from './EventBus.js'
import { RUNNER_CONFIG } from './runnerConfig.js'

const cfg = RUNNER_CONFIG.joystick

/**
 * One floating joystick: it appears wherever the thumb first touches in the
 * lower half of the screen and disappears on release. Horizontal knob offset
 * drives steering (lateral speed), vertical drives throttle/brake — both
 * normalized -1..1 and sent to RunnerScene as 'joystick-move'/'joystick-end'.
 *
 * Pointer capture means it keeps tracking even once the thumb slides past
 * the base's visual radius. The whole thing is drawn visualOffsetPx above
 * the raw touch point so it never sits on top of the car.
 */
export function RunnerJoystick() {
  const layerRef = useRef(null)
  const baseRef = useRef(null)
  const knobRef = useRef(null)
  const draggingRef = useRef(false)
  const originRef = useRef({ x: 0, y: 0 })

  function showAt(clientX, clientY) {
    const layer = layerRef.current
    const base = baseRef.current
    if (!layer || !base) return
    const rect = layer.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top - cfg.visualOffsetPx // above the finger, clear of the car
    originRef.current = { x, y }
    base.style.left = `${x}px`
    base.style.top = `${y}px`
    base.style.opacity = '1'
    if (knobRef.current) {
      knobRef.current.style.left = `${x}px`
      knobRef.current.style.top = `${y}px`
      knobRef.current.style.opacity = '1'
    }
  }

  function reportPointer(clientX, clientY) {
    const layer = layerRef.current
    const knob = knobRef.current
    if (!layer) return
    const rect = layer.getBoundingClientRect()
    const { x: ox, y: oy } = originRef.current
    let dx = clientX - rect.left - ox
    let dy = clientY - rect.top - cfg.visualOffsetPx - oy
    const dist = Math.hypot(dx, dy)
    if (dist > cfg.maxRadiusPx) {
      const scale = cfg.maxRadiusPx / dist
      dx *= scale
      dy *= scale
    }
    if (knob) {
      knob.style.left = `${ox + dx}px`
      knob.style.top = `${oy + dy}px`
    }
    EventBus.emit('joystick-move', { x: dx / cfg.maxRadiusPx, y: dy / cfg.maxRadiusPx })
  }

  function handlePointerDown(e) {
    e.preventDefault()
    draggingRef.current = true
    layerRef.current?.setPointerCapture?.(e.pointerId)
    showAt(e.clientX, e.clientY)
    EventBus.emit('joystick-move', { x: 0, y: 0 })
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return
    e.preventDefault()
    reportPointer(e.clientX, e.clientY)
  }

  function release() {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (baseRef.current) baseRef.current.style.opacity = '0'
    if (knobRef.current) knobRef.current.style.opacity = '0'
    EventBus.emit('joystick-end')
  }

  return (
    <div
      ref={layerRef}
      className="runner-joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={baseRef} className="runner-joystick__base" />
      <div ref={knobRef} className="runner-joystick__knob" />
    </div>
  )
}
