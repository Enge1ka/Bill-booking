import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { formatCurrency, formatDate } from '@/lib/billUtils'
import { exportToExcel, exportToPDF } from '@/lib/exportUtils'
import { Download, FileText } from 'lucide-react'

const firstOfMonth = () => { const d = new Date(); d.setDate(1); return d.toISOString().split('T')[0] }
const today = () => new Date().toISOString().split('T')[0]

export default function Reports() {
  const [from, setFrom] = useState(firstOfMonth)
  const [to, setTo] = useState(today)
  const [currency, setCurrency] = useState('ZMW')
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetchBills() }, [from, to, currency])

  async function fetchBills() {
    setLoading(true)
    const { data } = await supabase.from('bills').select('*')
      .eq('currency', currency)
      .is('deleted_at', null)
      .gte('bill_date', from)
      .lte('bill_date', to)
      .order('bill_date')
    setBills(data || [])
    setLoading(false)
  }

  const totals = {
    totalBill: bills.reduce((s, b) => s + Number(b.total_bill), 0),
    taxValue:  bills.reduce((s, b) => s + Number(b.tax_value), 0),
    vat:       bills.reduce((s, b) => s + Number(b.vat), 0),
    wht:       bills.reduce((s, b) => s + Number(b.withholding_tax), 0),
    collected: bills.reduce((s, b) => s + Number(b.amount_paid), 0),
    balance:   bills.reduce((s, b) => s + Number(b.balance), 0),
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Reports</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportToExcel(bills, currency)}>
            <Download size={14} /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportToPDF(bills, currency)}>
            <FileText size={14} /> PDF
          </Button>
        </div>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-4 items-end">
          <div>
            <Label>Currency</Label>
            <div className="flex rounded-lg border border-gray-300 overflow-hidden">
              {['ZMW', 'USD'].map(c => (
                <button key={c} onClick={() => setCurrency(c)}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${currency === c ? 'bg-[#0f172a] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>From</Label>
            <Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-9 w-36" />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-9 w-36" />
          </div>
          <div className="flex gap-2 ml-auto">
            {[
              { label: 'This Month', fn: () => { setFrom(firstOfMonth()); setTo(today()) } },
              { label: 'This Year',  fn: () => { setFrom(`${new Date().getFullYear()}-01-01`); setTo(today()) } },
              { label: 'All Time',   fn: () => { setFrom('2020-01-01'); setTo(today()) } },
            ].map(p => (
              <Button key={p.label} variant="outline" size="sm" onClick={p.fn}>{p.label}</Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Bills',       value: bills.length, isMoney: false },
          { label: 'Total Billed',value: totals.totalBill },
          { label: 'Tax Value',   value: totals.taxValue },
          { label: 'VAT',         value: totals.vat },
          { label: 'Collected',   value: totals.collected, green: true },
          { label: 'Outstanding', value: totals.balance, red: true },
        ].map(({ label, value, isMoney = true, green, red }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
              <p className={`text-lg font-bold mt-1 ${green ? 'text-green-600' : red ? 'text-red-600' : 'text-gray-900'}`}>
                {isMoney ? formatCurrency(value, currency) : value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Full table */}
      <Card>
        <CardHeader>
          <CardTitle>{currency} Bills — {formatDate(from)} to {formatDate(to)}</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {['Bill No','Date','Client','File No','Subject','Tax Value','VAT','WHT','Collected','Balance','Status'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} className="text-center py-10 text-gray-400">Loading…</td></tr>
              ) : bills.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-10 text-gray-400">No bills in this range</td></tr>
              ) : bills.map(b => (
                <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono font-bold text-[#0f172a]">{b.bill_no}</td>
                  <td className="px-3 py-2 text-gray-500">{formatDate(b.bill_date)}</td>
                  <td className="px-3 py-2 font-medium text-gray-800">{b.client_name}</td>
                  <td className="px-3 py-2 font-mono text-gray-500">{b.file_number || '—'}</td>
                  <td className="px-3 py-2 text-gray-500">{b.subject}</td>
                  <td className="px-3 py-2 text-right">{formatCurrency(b.tax_value, currency)}</td>
                  <td className="px-3 py-2 text-right text-gray-400">{formatCurrency(b.vat, currency)}</td>
                  <td className="px-3 py-2 text-right text-gray-400">{formatCurrency(b.withholding_tax, currency)}</td>
                  <td className="px-3 py-2 text-right text-green-600 font-medium">{formatCurrency(b.amount_paid, currency)}</td>
                  <td className={`px-3 py-2 text-right font-semibold ${Number(b.balance) > 0 ? 'text-red-600' : 'text-gray-300'}`}>{formatCurrency(b.balance, currency)}</td>
                  <td className="px-3 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${b.status === 'Fully Paid' ? 'bg-green-100 text-green-700' : b.status === 'Partially Paid' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
