import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Scale, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await signIn(email, password)
      if (error) toast.error('Invalid email or password')
      else navigate('/')
    } catch {
      toast.error('Cannot reach server — check your connection or try again shortly')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#b8960c] mb-4">
            <Scale size={30} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Legal Bill Book</h1>
          <p className="text-white/50 text-sm mt-1">Billing Management System</p>
        </div>

        <div className="bg-white rounded-xl shadow-2xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-5">Sign in to continue</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Email</label>
              <Input type="email" autoComplete="email" placeholder="you@lawfirm.co.zm"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Password</label>
              <div className="relative">
                <Input type={show ? 'text' : 'password'} autoComplete="current-password"
                  placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
                  required className="pr-10" />
                <button type="button" onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
        <p className="text-center text-white/30 text-xs mt-6">Confidential — Authorised Users Only</p>
      </div>
    </div>
  )
}
