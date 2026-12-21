import './PixelPanel.css'

export function PixelPanel({ children, className = '', padded = true }) {
  return (
    <div className={`pk-panel ${className}`}>
      <div className={`pk-panel__content ${padded ? 'pk-panel__content--padded' : ''}`}>
        {children}
      </div>
    </div>
  )
}
