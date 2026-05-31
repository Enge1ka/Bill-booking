import { cn } from '@/lib/utils'
export function Label({ className, children, ...props }) {
  return (
    <label className={cn('block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide', className)} {...props}>
      {children}
    </label>
  )
}
