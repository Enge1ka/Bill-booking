import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Toaster } from 'react-hot-toast'
import {
  Scale, LayoutDashboard, BookOpen, CreditCard,
  BarChart3, Settings, LogOut, Menu, X, ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/',        label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/register',label: 'Bill Register', icon: BookOpen },
  { to: '/payments',label: 'Payments',   icon: CreditCard },
  { to: '/reports', label: 'Reports',    icon: BarChart3 },
]

function SidebarLink({ to, label, icon: Icon, onClick }) {
  return (
    <NavLink to={to} end={to === '/'} onClick={onClick}
      className={({ isActive }) => cn(
        'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors',
        isActive
          ? 'bg-[#b8960c] text-white'
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      )}
    >
      <Icon size={18} />
      {label}
    </NavLink>
  )
}

export default function AppLayout() {
  const { profile, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const sidebar = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#b8960c] flex items-center justify-center shrink-0">
            <Scale size={18} className="text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">Legal Bill Book</p>
            <p className="text-white/40 text-xs">Billing System</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(item => (
          <SidebarLink key={item.to} {...item} onClick={() => setMobileOpen(false)} />
        ))}
        {isAdmin && (
          <SidebarLink to="/settings" label="Settings" icon={Settings} onClick={() => setMobileOpen(false)} />
        )}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-[#b8960c] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {profile?.full_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{profile?.full_name || 'User'}</p>
            <p className="text-white/40 text-xs capitalize">{profile?.role}</p>
          </div>
          <button onClick={handleSignOut} className="text-white/40 hover:text-white">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 bg-[#0f172a] flex-col shrink-0">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-56 bg-[#0f172a] flex flex-col">{sidebar}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-[#0f172a] shrink-0">
          <button onClick={() => setMobileOpen(true)} className="text-white">
            <Menu size={22} />
          </button>
          <Scale size={18} className="text-[#b8960c]" />
          <span className="text-white font-semibold text-sm">Legal Bill Book</span>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      <Toaster position="top-right"
        toastOptions={{ style: { borderRadius: '8px', fontSize: '14px' } }} />
    </div>
  )
}
