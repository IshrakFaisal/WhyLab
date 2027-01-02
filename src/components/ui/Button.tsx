import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'quiet'
}

export function Button({ variant = 'primary', className = '', ...props }: Props) {
  const look =
    variant === 'primary'
      ? 'bg-petrol px-5 text-white shadow-[0_2px_0_#06262b] hover:bg-petrol-bright disabled:shadow-none disabled:bg-line disabled:text-muted'
      : 'border border-muted bg-white px-4 text-ink hover:border-petrol hover:text-petrol disabled:bg-transparent disabled:border-line disabled:text-muted'
  return (
    <button
      type="button"
      className={`min-h-11 rounded-lg py-2 font-bold transition-[background-color,border-color,transform] duration-150 active:translate-y-0.5 disabled:active:translate-y-0 motion-reduce:transform-none ${look} ${className}`}
      {...props}
    />
  )
}
