import './RunnerHud.css'
import { PixelBadge } from '../components/PixelBadge.jsx'
import { PixelIconButton } from '../components/PixelIconButton.jsx'

export function RunnerHud({ wallet, knocked, progress, kmh, banner, popupText, floatingPopups, onHome }) {
  return (
    <>
      <div className="runner-hud__top">
        <PixelIconButton label="الرئيسية" icon="🏠" variant="peach" onClick={onHome} className="runner-hud__home" />
        <div className="runner-hud__badges">
          <PixelBadge variant="pink">💰 {wallet} جنيه</PixelBadge>
          <PixelBadge variant="purple">ضرب {knocked}</PixelBadge>
          <PixelBadge variant="sky" className="runner-hud__speedometer">
            {kmh ?? 0} كم/س
          </PixelBadge>
        </div>
      </div>

      <div className="runner-hud__progress-wrap">
        <div className="runner-hud__progress-track">
          <div className="runner-hud__progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <span className="runner-hud__progress-label">الكورنيش</span>
      </div>

      <div className="runner-hud__center">
        {banner && <div className="runner-hud__banner pixel-text-title">{banner}</div>}
        {popupText && <div className="runner-hud__popup pixel-text-title">{popupText}</div>}
      </div>

      {floatingPopups?.map((p) => (
        <div
          key={p.id}
          className={`runner-hud__floating-popup pixel-text-title${p.variant ? ` runner-hud__floating-popup--${p.variant === 'nearMiss' ? 'near-miss' : p.variant}` : ''}`}
          style={{ left: `${p.xPct * 100}%`, top: `${p.yPct * 100}%` }}
        >
          {p.text}
        </div>
      ))}
    </>
  )
}
