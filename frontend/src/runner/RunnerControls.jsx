import { useRef } from 'react'
import './RunnerControls.css'
import { EventBus } from './EventBus.js'

/**
 * Big hold-to-steer buttons. Each button tracks its own pointer independently
 * (via pointer capture) so both can be held at once by different fingers, and
 * a finger sliding off, or the pointer being cancelled by the browser, always
 * releases steering instead of leaving it stuck on.
 */
export function RunnerControls() {
  const leftDown = useRef(false)
  const rightDown = useRef(false)

  function setDir(dir, held, ref) {
    if (ref.current === held) return
    ref.current = held
    EventBus.emit('steer', { dir, held })
  }

  function handlers(dir, ref) {
    return {
      onPointerDown: (e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        setDir(dir, true, ref)
      },
      onPointerUp: (e) => {
        e.preventDefault()
        setDir(dir, false, ref)
      },
      onPointerLeave: () => setDir(dir, false, ref),
      onPointerCancel: () => setDir(dir, false, ref),
      onContextMenu: (e) => e.preventDefault(),
    }
  }

  return (
    <div className="runner-controls">
      <button type="button" className="runner-controls__btn runner-controls__btn--left" {...handlers('left', leftDown)}>
        ◀
      </button>
      <button type="button" className="runner-controls__btn runner-controls__btn--right" {...handlers('right', rightDown)}>
        ▶
      </button>
    </div>
  )
}
