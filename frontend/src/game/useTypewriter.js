import { useEffect, useRef, useState } from 'react'

/** Reveals `text` one character at a time, calling onChar(char, index) along the way. */
export function useTypewriter(text, msPerChar, onChar) {
  const [length, setLength] = useState(0)
  const onCharRef = useRef(onChar)

  useEffect(() => {
    onCharRef.current = onChar
  }, [onChar])

  useEffect(() => {
    setLength(0)
    if (!text) return undefined

    let i = 0
    let timeoutId = null

    const tick = () => {
      i += 1
      setLength(i)
      onCharRef.current?.(text[i - 1], i - 1)
      if (i < text.length) {
        timeoutId = setTimeout(tick, msPerChar)
      }
    }

    timeoutId = setTimeout(tick, msPerChar)
    return () => clearTimeout(timeoutId)
  }, [text, msPerChar])

  const done = text ? length >= text.length : true
  return { displayedText: text ? text.slice(0, length) : '', done }
}
