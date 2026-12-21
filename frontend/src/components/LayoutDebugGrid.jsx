import './LayoutDebugGrid.css'
import { getLayoutForLevel } from '../game/layout.js'

const TICKS = Array.from({ length: 9 }, (_, i) => (i + 1) * 10)

export function LayoutDebugGrid({ level }) {
  const layout = getLayoutForLevel(level)

  return (
    <div className="layout-debug">
      {TICKS.map((pct) => (
        <div key={`v${pct}`} className="layout-debug__line layout-debug__line--v" style={{ left: `${pct}%` }}>
          <span>{pct}%</span>
        </div>
      ))}
      {TICKS.map((pct) => (
        <div key={`h${pct}`} className="layout-debug__line layout-debug__line--h" style={{ top: `${pct}%` }}>
          <span>{pct}%</span>
        </div>
      ))}
      <div
        className="layout-debug__box"
        style={{
          top: layout.dialogueBox.top,
          bottom: layout.dialogueBox.bottom,
          left: layout.dialogueBox.left,
          right: layout.dialogueBox.right,
        }}
      >
        dialogueBox
      </div>
      <div
        className="layout-debug__box layout-debug__box--input"
        style={{
          bottom: layout.inputRow.bottom,
          left: layout.inputRow.left,
          right: layout.inputRow.right,
          height: layout.inputRow.height,
        }}
      >
        inputRow
      </div>
    </div>
  )
}
