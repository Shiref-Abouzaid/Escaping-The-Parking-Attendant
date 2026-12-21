import { forwardRef } from 'react'
import './PixelInput.css'

export const PixelInput = forwardRef(function PixelInput(
  { value, onChange, onKeyDown, placeholder, disabled, className = '' },
  ref,
) {
  return (
    <span className={`pk-input-frame ${className}`}>
      <span className="pk-input-frame__shadow" aria-hidden="true" />
      <input
        ref={ref}
        type="text"
        className="pk-input"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        dir="rtl"
      />
    </span>
  )
})
