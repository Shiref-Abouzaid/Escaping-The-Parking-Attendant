import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './SceneImage.css'
import { getCharacter } from '../game/characters.js'
import { subscribeImageStore, getImageStoreSnapshot, isImageFailed } from '../game/imageStore.js'

const FALLBACK_STATE = { leave: 'talk', lose: 'talk' }
const CROSSFADE_MS = 150

export function SceneImage({ level, state }) {
  useSyncExternalStore(subscribeImageStore, getImageStoreSnapshot)
  const character = getCharacter(level)

  let resolvedState = state
  if ((state === 'leave' || state === 'lose') && isImageFailed(character.images[state])) {
    resolvedState = FALLBACK_STATE[state]
  }
  const targetSrc = character.images[resolvedState] || character.images.idle

  const [layers, setLayers] = useState(() => [{ src: targetSrc, visible: true }])
  const prevSrcRef = useRef(targetSrc)

  useEffect(() => {
    if (targetSrc === prevSrcRef.current) return undefined
    prevSrcRef.current = targetSrc

    setLayers((current) => [...current, { src: targetSrc, visible: false }])

    const frameId = requestAnimationFrame(() => {
      setLayers((current) =>
        current.map((layer) => (layer.src === targetSrc ? { ...layer, visible: true } : layer)),
      )
    })
    const cleanupId = setTimeout(() => {
      setLayers((current) => current.filter((layer) => layer.src === targetSrc))
    }, CROSSFADE_MS + 60)

    return () => {
      cancelAnimationFrame(frameId)
      clearTimeout(cleanupId)
    }
  }, [targetSrc])

  return (
    <div className="scene-image">
      {layers.map((layer) => (
        <img
          key={layer.src}
          src={layer.src}
          alt=""
          className={`scene-image__img ${layer.visible ? 'scene-image__img--visible' : ''}`}
        />
      ))}
    </div>
  )
}
