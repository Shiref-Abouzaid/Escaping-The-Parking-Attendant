import './App.css'
import './game/imageStore.js'
// import { StatsBar } from './components/StatsBar.jsx' // hidden for now, see <StatsBar /> below
import { Footer } from './components/Footer.jsx'
import { DevBanner } from './components/DevBanner.jsx'
import { StartScreen } from './screens/StartScreen.jsx'
import { GameScreen } from './screens/GameScreen.jsx'
import { DriveScene } from './screens/DriveScene.jsx'
import { FinalScreen } from './screens/FinalScreen.jsx'
import { useGame } from './game/useGame.js'
import { KitPage } from './screens/KitPage.jsx'
import { isKitRequested } from './screens/kitRequest.js'
import { MusicPage } from './screens/MusicPage.jsx'
import { isMusicPageRequested } from './screens/musicRequest.js'

function App() {
  if (isKitRequested()) return <KitPage />
  if (isMusicPageRequested()) return <MusicPage />

  return <GameApp />
}

function GameApp() {
  const game = useGame()

  return (
    <div className="app-backdrop">
      <DevBanner />
      <div className="phone-frame">
        {/* <StatsBar /> hidden for now — player count / level-win stats nav */}
        <div className="phone-frame__content">
          {game.screen === 'start' ? <StartScreen game={game} /> : <GameScreen game={game} />}
        </div>
        <Footer />
        {game.showFinalScreen && <FinalScreen game={game} />}
        {game.driveLevel !== null && <DriveScene level={game.driveLevel} onDone={game.endDrive} />}
      </div>
    </div>
  )
}

export default App
