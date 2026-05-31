import { useEffect } from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

export function Dialog({ open, onClose, children, size = 'md' }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose?.() }
    if (open) document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [open, onClose])

  if (!open) return null
  const maxW = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size]
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={cn('relative z-10 w-full bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto', maxW)}>
        {children}
      </div>
    </div>
  )
}
export function DialogHeader({ children, onClose }) {
  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-[#0f172a] rounded-t-xl">
      <div className="text-white">{children}</div>
      {onClose && (
        <button onClick={onClose} className="text-white/60 hover:text-white p-1"><X size={18} /></button>
      )}
    </div>
  )
}
export function DialogTitle({ children }) {
  return <h2 className="text-base font-semibold">{children}</h2>
}
export function DialogContent({ className, children }) {
  return <div className={cn('p-5', className)}>{children}</div>
}
export function DialogFooter({ className, children }) {
  return <div className={cn('flex gap-3 px-5 pb-5', className)}>{children}</div>
}
