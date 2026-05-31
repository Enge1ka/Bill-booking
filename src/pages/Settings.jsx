import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Label } from '@/components/ui/Label'
import toast from 'react-hot-toast'
import { Users } from 'lucide-react'

const ROLES = ['admin', 'accounts', 'viewer']
const roleVariant = { admin: 'danger', accounts: 'info', viewer: 'default' }

export default function Settings() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAdmin) { navigate('/'); return }
    fetchUsers()
  }, [isAdmin])

  async function fetchUsers() {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('created_at')
    setUsers(data || [])
    setLoading(false)
  }

  async function changeRole(id, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
    if (error) { toast.error(error.message); return }
    toast.success('Role updated')
    fetchUsers()
  }

  if (!isAdmin) return null

  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="text-xl font-bold text-gray-900">Admin Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users size={16} /> User Management</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center text-gray-400 py-8">Loading…</div>
          ) : users.length === 0 ? (
            <div className="text-center text-gray-400 py-8">No users found</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Name</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Current Role</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-gray-50 last:border-0">
                    <td className="px-5 py-3 font-medium text-gray-800">{u.full_name || 'Unnamed'}</td>
                    <td className="px-5 py-3">
                      <Badge variant={roleVariant[u.role] || 'default'} className="capitalize">{u.role}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Select value={u.role} onChange={e => changeRole(u.id, e.target.value)} className="h-8 text-xs w-28">
                        {ROLES.map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Invite New User</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">
            To add a new user, go to your <strong>Supabase dashboard → Authentication → Users → Add user</strong>, create their account, then return here to set their role.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
