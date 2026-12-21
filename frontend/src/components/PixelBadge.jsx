import './PixelBadge.css'

export function PixelBadge({ children, variant = 'purple', className = '' }) {
  return (
    <div className={`pk-badge pk-badge--${variant} ${className}`}>
      <span className="pk-badge__label">{children}</span>
    </div>
  )
}
