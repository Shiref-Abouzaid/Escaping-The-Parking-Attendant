import './PixelButton.css'

export function PixelButton({
  children,
  onClick,
  disabled = false,
  variant = 'peach',
  className = '',
  type = 'button',
  ...rest
}) {
  function handleClick(event) {
    if (disabled) return
    onClick?.(event)
  }

  return (
    <button
      type={type}
      className={`pk-button pk-button--${variant} ${className}`}
      onClick={handleClick}
      disabled={disabled}
      {...rest}
    >
      <span className="pk-button__label">{children}</span>
    </button>
  )
}
