import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency, formatDate } from '@/lib/billUtils'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { TrendingUp, AlertCircle, CheckCircle, Clock, DollarSign } from 'lucide-react'

function KPICard({ label, value, sub, icon: Icon, color }) {
  const colors = {
    navy:   'bg-[#0f172a] text-[#b8960c]',
    green:  'bg-green-50 text-green-700',
    red:    'bg-red-50 text-red-700',
    yellow: 'bg-amber-50 text-amber-700',
    gray:   'bg-gray-100 text-gray-600',
  }
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">{label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <div className={`p-3 rounded-xl ${colors[color]}`}>
            <Icon size={20} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const { profile } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    const { data: bills } = await supabase
      .from('bills').select('*').is('deleted_at', null)

    if (!bills) { setLoading(false); return }

    const zmw = bills.filter(b => b.currency === 'ZMW')
    const usd = bills.filter(b => b.currency === 'USD')

    const summarise = (arr) => ({
      total: arr.length,
      billed: arr.reduce((s, b) => s + Number(b.tax_value), 0),
      collected: arr.reduce((s, b) => s + Number(b.amount_paid), 0),
      outstanding: arr.reduce((s, b) => s + Number(b.balance), 0),
      fullyPaid: arr.filter(b => b.status === 'Fully Paid').length,
      partial: arr.filter(b => b.status === 'Partially Paid').length,
      unpaid: arr.filter(b => b.status === 'Unpaid').length,
    })

    // Monthly billing trend (last 6 months, ZMW)
    const monthMap = {}
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i)
      const key = d.toISOString().slice(0, 7)
      monthMap[key] = { month: d.toLocaleString('default', { month: 'short' }), ZMW: 0, USD: 0 }
    }
    for (const b of bills) {
      const key = b.bill_date?.slice(0, 7)
      if (monthMap[key]) monthMap[key][b.currency] += Number(b.tax_value)
    }
    const trend = Object.values(monthMap)

    // Top unpaid clients (ZMW)
    const clientMap = {}
    for (const b of zmw.filter(b => b.balance > 0)) {
      clientMap[b.client_name] = (clientMap[b.client_name] || 0) + Number(b.balance)
    }
    const topUnpaid = Object.entries(clientMap)
      .sort(([, a], [, b]) => b - a).slice(0, 5)
      .map(([name, balance]) => ({ name, balance }))

    setData({ zmw: summarise(zmw), usd: summarise(usd), trend, topUnpaid })
    setLoading(false)
  }

  if (loading) return <div className="text-center text-gray-400 py-20">Loading…</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Welcome, {profile?.full_name}</p>
      </div>

      {/* ZMW KPIs */}
      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">🇿🇲 Kwacha (ZMW)</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard label="Total Billed" value={formatCurrency(data.zmw.billed, 'ZMW')} sub={`${data.zmw.total} bills`} icon={TrendingUp} color="navy" />
          <KPICard label="Collected" value={formatCurrency(data.zmw.collected, 'ZMW')} icon={CheckCircle} color="green" />
          <KPICard label="Outstanding" value={formatCurrency(data.zmw.outstanding, 'ZMW')} icon={AlertCircle} color="red" />
          <KPICard label="Unpaid Bills" value={data.zmw.unpaid} sub={`${data.zmw.partial} partially paid`} icon={Clock} color="yellow" />
        </div>
      </div>

      {/* USD KPIs */}
      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">🇺🇸 Dollar (USD)</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard label="Total Billed" value={formatCurrency(data.usd.billed, 'USD')} sub={`${data.usd.total} bills`} icon={DollarSign} color="navy" />
          <KPICard label="Collected" value={formatCurrency(data.usd.collected, 'USD')} icon={CheckCircle} color="green" />
          <KPICard label="Outstanding" value={formatCurrency(data.usd.outstanding, 'USD')} icon={AlertCircle} color="red" />
          <KPICard label="Unpaid Bills" value={data.usd.unpaid} sub={`${data.usd.partial} partially paid`} icon={Clock} color="yellow" />
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly trend */}
        <Card>
          <CardHeader><CardTitle>Monthly Billing Trend (6 months)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.trend} barGap={4}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={60}
                  tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip formatter={(v, name) => [
                  name === 'ZMW' ? `K ${v.toLocaleString()}` : `$ ${v.toLocaleString()}`, name
                ]} />
                <Legend />
                <Bar dataKey="ZMW" fill="#0f172a" radius={[3,3,0,0]} />
                <Bar dataKey="USD" fill="#b8960c" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top unpaid */}
        <Card>
          <CardHeader><CardTitle>Top Outstanding — ZMW</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data.topUnpaid.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-6">No outstanding balances 🎉</p>
            ) : data.topUnpaid.map((c, i) => (
              <div key={c.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                  <span className="text-sm font-medium text-gray-700 truncate max-w-[160px]">{c.name}</span>
                </div>
                <span className="text-sm font-semibold text-red-600 shrink-0">{formatCurrency(c.balance, 'ZMW')}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Fully Paid', zmw: data.zmw.fullyPaid, usd: data.usd.fullyPaid, variant: 'success' },
          { label: 'Partially Paid', zmw: data.zmw.partial, usd: data.usd.partial, variant: 'warning' },
          { label: 'Unpaid', zmw: data.zmw.unpaid, usd: data.usd.unpaid, variant: 'danger' },
        ].map(row => (
          <Card key={row.label}>
            <CardContent className="p-4 text-center">
              <Badge variant={row.variant} className="mb-2">{row.label}</Badge>
              <p className="text-2xl font-bold text-gray-900">{row.zmw + row.usd}</p>
              <p className="text-xs text-gray-400 mt-1">ZMW: {row.zmw} · USD: {row.usd}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
