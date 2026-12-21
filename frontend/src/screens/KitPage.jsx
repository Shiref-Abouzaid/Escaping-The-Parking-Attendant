import { useState } from 'react'
import './KitPage.css'
import { PixelButton } from '../components/PixelButton.jsx'
import { PixelIconButton } from '../components/PixelIconButton.jsx'
import { PixelPanel } from '../components/PixelPanel.jsx'
import { PixelBadge } from '../components/PixelBadge.jsx'
import { PixelInput } from '../components/PixelInput.jsx'
import { ChatBubble } from '../components/ChatBubble.jsx'
import { LEVELS, DRIVE_SCENES, WIN_FINAL_BG } from '../game/characters.js'
import { unlockAudio } from '../audio/audioManager.js'
import { playEngineSound, playDriveWhistle } from '../audio/driveSounds.js'
import { playWinJingle } from '../audio/lofiMusic.js'

function Row({ title, children }) {
  return (
    <section className="kit-page__row">
      <h2>{title}</h2>
      <div className="kit-page__swatches">{children}</div>
    </section>
  )
}

function Swatch({ label, children }) {
  return (
    <div className="kit-page__swatch">
      <span className="kit-page__swatch-label">{label}</span>
      {children}
    </div>
  )
}

/**
 * Dev-only page (?kit=1 or /kit) showing every pixel-kit component in every
 * state, laid over a scene image, so the sprite construction can be checked
 * without opening every screen in the actual game flow.
 */
export function KitPage() {
  const [unlocked, setUnlocked] = useState(false)

  function ensureUnlocked() {
    if (!unlocked) {
      unlockAudio()
      setUnlocked(true)
    }
  }

  function previewDrive() {
    ensureUnlocked()
    playEngineSound()
    setTimeout(playDriveWhistle, 1200)
  }

  function previewFinal() {
    ensureUnlocked()
    playEngineSound()
    setTimeout(playWinJingle, 1500)
  }

  return (
    <div className="kit-page">
      <img className="kit-page__bg" src={LEVELS[1].images.idle} alt="" />
      <div className="kit-page__content">
        <h1>Pixel Kit — /kit</h1>
        <p className="kit-page__note">
          Built from the text pixel-maps in the fix request (design/reference-buttons.png was not
          found on disk, so this was not checked against it). Hover/press the real controls below
          for their live states; the "forced press" swatches simulate :active without a click.
        </p>

        <Row title="Drive scenes + final screen (image + sounds)">
          {[1, 2, 3].map((n) => (
            <Swatch key={n} label={`drive-${n}`}>
              <img
                src={DRIVE_SCENES[n]}
                alt={`drive-${n}`}
                style={{ width: 90, height: 160, objectFit: 'cover', imageRendering: 'pixelated' }}
              />
              <PixelButton variant="sky" onClick={previewDrive} playSound={false}>
                اسمع الصوت
              </PixelButton>
            </Swatch>
          ))}
          <Swatch label="win-final">
            <img
              src={WIN_FINAL_BG}
              alt="win-final"
              style={{ width: 90, height: 160, objectFit: 'cover', imageRendering: 'pixelated' }}
            />
            <PixelButton variant="peach" onClick={previewFinal} playSound={false}>
              اسمع الصوت
            </PixelButton>
          </Swatch>
        </Row>

        <Row title="PixelButton — variants, normal">
          <Swatch label="peach">
            <PixelButton variant="peach" playSound={false}>
              ابدأ اللعبة
            </PixelButton>
          </Swatch>
          <Swatch label="sky">
            <PixelButton variant="sky" playSound={false}>
              كمّل
            </PixelButton>
          </Swatch>
          <Swatch label="pink">
            <PixelButton variant="pink" playSound={false}>
              جرّب تاني
            </PixelButton>
          </Swatch>
          <Swatch label="purple">
            <PixelButton variant="purple" playSound={false}>
              ابعت
            </PixelButton>
          </Swatch>
        </Row>

        <Row title="PixelButton — disabled (gray sprite, no opacity)">
          <Swatch label="peach disabled">
            <PixelButton variant="peach" disabled playSound={false}>
              ابدأ اللعبة
            </PixelButton>
          </Swatch>
        </Row>

        <Row title="PixelButton — forced pressed preview">
          <Swatch label="peach :active (hold down to see live)">
            <PixelButton
              variant="peach"
              playSound={false}
              style={{ transform: 'translateY(var(--pk-shadow-offset))' }}
            >
              ابعت
            </PixelButton>
          </Swatch>
        </Row>

        <Row title="PixelIconButton">
          <Swatch label="purple normal">
            <PixelIconButton variant="purple" label="mute" icon={<DotIcon />} />
          </Swatch>
          <Swatch label="peach normal">
            <PixelIconButton variant="peach" label="mute" icon={<DotIcon />} />
          </Swatch>
          <Swatch label="purple disabled">
            <PixelIconButton variant="purple" label="mute" icon={<DotIcon />} disabled />
          </Swatch>
        </Row>

        <Row title="PixelBadge">
          <Swatch label="purple">
            <PixelBadge variant="purple">المستوى 1 / 3</PixelBadge>
          </Swatch>
          <Swatch label="peach">
            <PixelBadge variant="peach">فاضل 3 رسايل</PixelBadge>
          </Swatch>
        </Row>

        <Row title="PixelPanel">
          <Swatch label="dark panel">
            <PixelPanel>لوحة بيكسل عادية بالنص ده</PixelPanel>
          </Swatch>
        </Row>

        <Row title="PixelInput">
          <Swatch label="normal">
            <PixelInput value="اكتب للسايس..." onChange={() => {}} />
          </Swatch>
          <Swatch label="disabled">
            <PixelInput value="" onChange={() => {}} placeholder="معطل" disabled />
          </Swatch>
        </Row>

        <Row title="ChatBubble">
          <Swatch label="player">
            <ChatBubble role="player" text="مش هدفع العشرين جنيه" level={1} instant isLast={false} />
          </Swatch>
          <Swatch label="sayes">
            <ChatBubble role="sayes" text="لازم تدفع يا باشا" level={1} instant isLast={false} />
          </Swatch>
        </Row>
      </div>
    </div>
  )
}

function DotIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="6" width="4" height="4" fill="currentColor" />
    </svg>
  )
}
