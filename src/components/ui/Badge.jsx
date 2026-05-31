import { cn } from '@/lib/utils'
const variants = {
  success: 'bg-green-100 text-green-800 border border-green-200',
  warning: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  danger:  'bg-red-100 text-red-800 border border-red-200',
  default: 'bg-gray-100 text-gray-700 border border-gray-200',
  info:    'bg-blue-100 text-blue-800 border border-blue-200',
}
export function Badge({ variant = 'default', className, children }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  )
}
