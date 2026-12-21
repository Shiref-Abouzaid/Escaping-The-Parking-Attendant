import { useEffect, useRef } from 'react'
import './ChatBubble.css'
import { useTypewriter } from '../game/useTypewriter.js'
import { playVoiceBlip, shouldVoiceChar } from '../audio/voice.js'
import { getCharacter } from '../game/characters.js'

export function ChatBubble({ role, text, level, instant, isLast, onTypingDone }) {
  const character = getCharacter(level)
  const animate = role === 'sayes' && !instant
  const onDoneRef = useRef(onTypingDone)
  useEffect(() => {
    onDoneRef.current = onTypingDone
  }, [onTypingDone])

  const { displayedText, done } = useTypewriter(
    animate ? text : '',
    character.voice.msPerLetter,
    (char, index) => {
      if (shouldVoiceChar(char, index)) playVoiceBlip(level)
    },
  )

  useEffect(() => {
    if (!isLast || role !== 'sayes') return
    if (!animate || done) onDoneRef.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, animate, isLast, role])

  const shown = animate ? displayedText : text

  return (
    <div className={`chat-bubble chat-bubble--${role}`}>
      <span className="chat-bubble__tail" aria-hidden="true" />
      <div className="chat-bubble__label">{role === 'player' ? 'إنت' : character.name}</div>
      <div className="chat-bubble__text">{shown}</div>
    </div>
  )
}
