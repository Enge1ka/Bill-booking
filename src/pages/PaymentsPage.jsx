import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { formatCurrency, formatDate } from '@/lib/billUtils'
import { Search, CreditCard } from 'lucide-react'

export default function PaymentsPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => { fetchPayments() }, [])

  async function fetchPayments() {
    setLoading(true)
    const { data } = await supabase
      .from('payments')
      .select('*, bill:bills(bill_no, client_name, currency, file_number)')
      .order('payment_date', { ascending: false })
    setPayments(data || [])
    setLoading(false)
  }

  const filtered = payments.filter(p => {
    const q = search.toLowerCase()
    return !search ||
      p.bill?.client_name?.toLowerCase().includes(q) ||
      p.bill?.bill_no?.includes(q) ||
      p.bill?.file_number?.toLowerCase().includes(q)
  })

  const totalZMW = filtered.filter(p => p.bill?.currency === 'ZMW').reduce((s, p) => s + Number(p.amount_paid), 0)
  const totalUSD = filtered.filter(p => p.bill?.currency === 'USD').reduce((s, p) => s + Number(p.amount_paid), 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Payments</h1>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Total Collected (ZMW)</p>
            <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(totalZMW, 'ZMW')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Total Collected (USD)</p>
            <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(totalUSD, 'USD')}</p>
          </CardContent>
        </Card>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <Input placeholder="Search by client, bill no, file number…" className="pl-9"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-12">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <CreditCard size={36} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400">No payments found</p>
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {['Date','Bill No','Client','File No','Currency','Amount Paid','Notes'].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-3 py-2.5 text-gray-500">{formatDate(p.payment_date)}</td>
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0f172a]">{p.bill?.bill_no}</td>
                    <td className="px-3 py-2.5 font-medium text-gray-800">{p.bill?.client_name}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-500">{p.bill?.file_number || '—'}</td>
                    <td className="px-3 py-2.5">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.bill?.currency === 'USD' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                        {p.bill?.currency}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-green-600">
                      {formatCurrency(p.amount_paid, p.bill?.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-gray-400">{p.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
