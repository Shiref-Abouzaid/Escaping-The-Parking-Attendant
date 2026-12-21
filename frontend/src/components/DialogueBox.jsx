import { useEffect, useRef } from 'react'
import './DialogueBox.css'
import { ChatBubble } from './ChatBubble.jsx'
import { getLayoutForLevel } from '../game/layout.js'
import { getCharacter } from '../game/characters.js'

export function DialogueBox({ level, messages, loading, onTypingDone }) {
  const layout = getLayoutForLevel(level).dialogueBox
  const character = getCharacter(level)
  const scrollRef = useRef(null)
  const contentRef = useRef(null)

  // Tracks the messages wrapper's actual rendered height, not just message count,
  // so the view keeps following text as it grows letter by letter mid-typewriter —
  // not only when a whole new message is appended.
  useEffect(() => {
    const scrollEl = scrollRef.current
    const contentEl = contentRef.current
    if (!scrollEl || !contentEl) return undefined
    const observer = new ResizeObserver(() => {
      scrollEl.scrollTop = scrollEl.scrollHeight
    })
    observer.observe(contentEl)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className="dialogue-box"
      style={{
        top: layout.top,
        bottom: layout.bottom,
        left: layout.left,
        right: layout.right,
        '--dialogue-accent': character.accentColor,
      }}
    >
      <div
        ref={scrollRef}
        className="dialogue-box__scroll pixel-scrollbar"
        style={{ padding: `calc(${layout.padding} + var(--pk-frame-width))` }}
      >
        <div ref={contentRef} className="dialogue-box__messages">
          {messages.map((message, index) => (
            <ChatBubble
              key={message.id}
              role={message.role}
              text={message.text}
              level={level}
              instant={message.instant}
              isLast={index === messages.length - 1}
              onTypingDone={onTypingDone}
            />
          ))}
          {loading && (
            <div className="chat-bubble chat-bubble--sayes chat-bubble--loading">
              <span className="chat-bubble__tail" aria-hidden="true" />
              <div className="chat-bubble__label">{character.name}</div>
              <div className="chat-bubble__text">
                <span className="dialogue-box__dots">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
