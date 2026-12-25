import './RunnerEndScreens.css'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { PixelButton } from '../components/PixelButton.jsx'

export function RunnerLoseScreen({ onRetry, onHome }) {
  return (
    <div className="runner-end">
      <PixelPanel className="runner-end__panel">
        <p className="runner-end__title pixel-text-title">اتمسكت ومعاكش ولا جنيه!</p>
        <div className="runner-end__buttons">
          <PixelButton variant="pink" onClick={onRetry}>
            حاول تاني
          </PixelButton>
          <PixelButton variant="sky" onClick={onHome}>
            الرئيسية
          </PixelButton>
        </div>
      </PixelPanel>
    </div>
  )
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function RunnerWinScreen({ money, knocked, timeMs, best, onRetry, onHome }) {
  const isNewBest = best && best.money === money && best.knocked === knocked && best.timeMs === timeMs
  return (
    <div className="runner-end">
      <PixelPanel className="runner-end__panel">
        <p className="runner-end__title pixel-text-title">هربت!</p>
        <p className="runner-end__stat">فاضلك {money} جنيه</p>
        <p className="runner-end__stat">ضربت {knocked} سايس</p>
        <p className="runner-end__stat">الوقت: {formatTime(timeMs)}</p>
        {best && (
          <p className="runner-end__best">
            {isNewBest
              ? 'رقم قياسي جديد! 🎉'
              : `أحسن نتيجة: ${best.money} جنيه / ${best.timeMs != null ? formatTime(best.timeMs) : '-'}`}
          </p>
        )}
        <div className="runner-end__buttons">
          <PixelButton variant="peach" onClick={onRetry}>
            العب تاني
          </PixelButton>
          <PixelButton variant="sky" onClick={onHome}>
            الرئيسية
          </PixelButton>
        </div>
      </PixelPanel>
    </div>
  )
}
