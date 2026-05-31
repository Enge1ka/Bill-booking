import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0f172a] focus:border-transparent disabled:opacity-50 appearance-none',
      className
    )}
    {...props}
  >
    {children}
  </select>
))
Select.displayName = 'Select'
export { Select }
