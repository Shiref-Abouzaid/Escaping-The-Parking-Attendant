import './ModeSelectScreen.css'
import { PixelButton } from '../components/PixelButton.jsx'
import { START_BG } from '../game/characters.js'
import { unlockAudio } from '../audio/audioManager.js'

export function ModeSelectScreen({ onSelectChat, onSelectRunner }) {
  function handleChat() {
    unlockAudio()
    onSelectChat()
  }

  function handleRunner() {
    unlockAudio()
    onSelectRunner()
  }

  return (
    <div className="mode-select-screen">
      <img src={START_BG} alt="" className="mode-select-screen__bg" />
      <div className="mode-select-screen__content">
        <p className="mode-select-screen__subtitle">حاول تعدّي من غير ما تدفع الـ20 جنيه</p>
        <div className="mode-select-screen__buttons">
          <PixelButton variant="sky" onClick={handleChat}>
            اتكلم مع السايس
          </PixelButton>
          <PixelButton variant="purple" onClick={handleRunner}>
            اهرب من السايس
          </PixelButton>
        </div>
      </div>
    </div>
  )
}
