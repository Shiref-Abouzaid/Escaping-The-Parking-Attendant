import './PixelIconButton.css'

export function PixelIconButton({
  onClick,
  label,
  icon,
  variant = 'purple',
  className = '',
  disabled = false,
}) {
  return (
    <button
      type="button"
      className={`pk-icon-button pk-icon-button--${variant} ${className}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
    >
      <span className="pk-icon-button__icon">{icon}</span>
    </button>
  )
}
