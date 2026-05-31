import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

const variants = {
  default:     'bg-[#0f172a] text-white hover:bg-[#1e293b]',
  gold:        'bg-[#b8960c] text-white hover:bg-[#a07c08]',
  outline:     'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
  ghost:       'text-gray-600 hover:bg-gray-100',
  destructive: 'bg-red-600 text-white hover:bg-red-700',
  success:     'bg-green-600 text-white hover:bg-green-700',
}
const sizes = {
  default: 'h-10 px-4 text-sm',
  sm:      'h-8 px-3 text-xs',
  lg:      'h-11 px-6 text-base',
  icon:    'h-8 w-8',
}

const Button = forwardRef(({ className, variant = 'default', size = 'default', disabled, children, ...props }, ref) => (
  <button
    ref={ref}
    disabled={disabled}
    className={cn(
      'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8960c] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
      variants[variant], sizes[size], className
    )}
    {...props}
  >
    {children}
  </button>
))
Button.displayName = 'Button'
export { Button }
