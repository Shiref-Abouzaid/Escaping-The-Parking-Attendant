import './LevelIntroCard.css'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { getCharacter } from '../game/characters.js'

export function LevelIntroCard({ level }) {
  const character = getCharacter(level)

  return (
    <div className="level-intro">
      <PixelPanel className="level-intro__panel">
        <span className="level-intro__title pixel-text-title">المستوى {level}</span>
        <span className="level-intro__name pixel-text-title">{character.name}</span>
      </PixelPanel>
    </div>
  )
}
