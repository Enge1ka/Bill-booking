import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { formatCurrency, formatDate, statusVariant, SUBJECTS } from '@/lib/billUtils'
import { exportToExcel, exportToPDF } from '@/lib/exportUtils'
import { Plus, Search, Download, FileText, ChevronUp, ChevronDown } from 'lucide-react'
import BillForm from '@/components/BillForm'
import BillDetail from '@/components/BillDetail'

const CURRENCIES = ['ZMW', 'USD']

export default function BillRegister() {
  const { canEdit } = useAuth()
  const [currency, setCurrency] = useState('ZMW')
  const [bills, setBills] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [sortKey, setSortKey] = useState('bill_no')
  const [sortDir, setSortDir] = useState('desc')
  const [showForm, setShowForm] = useState(false)
  const [selectedBill, setSelectedBill] = useState(null)

  useEffect(() => { fetchBills() }, [currency])

  async function fetchBills() {
    setLoading(true)
    const { data } = await supabase
      .from('bills')
      .select('*')
      .eq('currency', currency)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
    setBills(data || [])
    setLoading(false)
  }

  const filtered = useMemo(() => {
    let rows = bills.filter(b => {
      const q = search.toLowerCase()
      const matchSearch = !search ||
        b.client_name?.toLowerCase().includes(q) ||
        b.file_number?.toLowerCase().includes(q) ||
        b.bill_no?.toLowerCase().includes(q)
      const matchStatus = !filterStatus || b.status === filterStatus
      const matchSubject = !filterSubject || b.subject === filterSubject
      return matchSearch && matchStatus && matchSubject
    })

    rows = [...rows].sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey]
      if (sortKey === 'bill_no') { av = parseInt(av) || 0; bv = parseInt(bv) || 0 }
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return rows
  }, [bills, search, filterStatus, filterSubject, sortKey, sortDir])

  function toggleSort(key) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortIcon({ col }) {
    if (sortKey !== col) return <ChevronUp size={12} className="text-gray-300 ml-1 inline" />
    return sortDir === 'asc'
      ? <ChevronUp size={12} className="text-[#b8960c] ml-1 inline" />
      : <ChevronDown size={12} className="text-[#b8960c] ml-1 inline" />
  }

  const totals = useMemo(() => ({
    totalBill:      filtered.reduce((s, b) => s + Number(b.total_bill), 0),
    taxValue:       filtered.reduce((s, b) => s + Number(b.tax_value), 0),
    vat:            filtered.reduce((s, b) => s + Number(b.vat), 0),
    disbursement:   filtered.reduce((s, b) => s + Number(b.disbursement), 0),
    wht:            filtered.reduce((s, b) => s + Number(b.withholding_tax), 0),
    amountPaid:     filtered.reduce((s, b) => s + Number(b.amount_paid), 0),
    balance:        filtered.reduce((s, b) => s + Number(b.balance), 0),
  }), [filtered])

  const sym = currency === 'USD' ? '$' : 'K'

  const cols = [
    { key: 'bill_no',     label: 'Bill No',    sortable: true,  w: 'w-20' },
    { key: 'bill_date',   label: 'Date',        sortable: true,  w: 'w-24' },
    { key: 'client_name', label: 'Client',      sortable: true,  w: 'min-w-[160px]' },
    { key: 'file_number', label: 'File No',     sortable: false, w: 'w-24' },
    { key: 'subject',     label: 'Subject',     sortable: false, w: 'w-32' },
    { key: 'total_bill',  label: 'Total Bill',  sortable: true,  w: 'w-28 text-right' },
    { key: 'tax_value',   label: 'Tax Value',   sortable: true,  w: 'w-28 text-right' },
    { key: 'vat',         label: 'VAT (16%)',   sortable: false, w: 'w-24 text-right' },
    { key: 'disbursement',label: 'Disbursement',sortable: false, w: 'w-28 text-right' },
    { key: 'withholding_tax', label: 'WHT (15%)', sortable: false, w: 'w-24 text-right' },
    { key: 'status',      label: 'Status',      sortable: true,  w: 'w-28' },
    { key: 'amount_paid', label: 'Amount Paid', sortable: true,  w: 'w-28 text-right' },
    { key: 'balance',     label: 'Balance',     sortable: true,  w: 'w-28 text-right' },
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Bill Register</h1>
          <p className="text-sm text-gray-500">{filtered.length} bill{filtered.length !== 1 ? 's' : ''} shown</p>
        </div>
        {canEdit && (
          <Button variant="gold" onClick={() => setShowForm(true)}>
            <Plus size={16} /> New Bill
          </Button>
        )}
      </div>

      {/* Currency tabs */}
      <div className="flex bg-white rounded-xl border border-gray-200 p-1 gap-1 w-fit shadow-sm">
        {CURRENCIES.map(c => (
          <button key={c}
            onClick={() => setCurrency(c)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${currency === c ? 'bg-[#0f172a] text-white' : 'text-gray-500 hover:text-gray-800'}`}
          >
            {c === 'ZMW' ? '🇿🇲 Kwacha (ZMW)' : '🇺🇸 Dollar (USD)'}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search client, file no, bill no…" className="pl-9 h-9"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="h-9 text-sm w-36">
          <option value="">All statuses</option>
          <option>Fully Paid</option>
          <option>Partially Paid</option>
          <option>Unpaid</option>
        </Select>
        <Select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} className="h-9 text-sm w-40">
          <option value="">All subjects</option>
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </Select>
        <Button variant="outline" size="sm" onClick={() => exportToExcel(filtered, currency)}>
          <Download size={14} /> Excel
        </Button>
        <Button variant="outline" size="sm" onClick={() => exportToPDF(filtered, currency)}>
          <FileText size={14} /> PDF
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#0f172a] text-white">
                {cols.map(col => (
                  <th key={col.key}
                    onClick={col.sortable ? () => toggleSort(col.key) : undefined}
                    className={`px-3 py-3 text-left font-semibold text-xs uppercase tracking-wider whitespace-nowrap ${col.w} ${col.sortable ? 'cursor-pointer hover:bg-white/10 select-none' : ''}`}
                  >
                    {col.label}
                    {col.sortable && <SortIcon col={col.key} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={cols.length} className="text-center py-16 text-gray-400">Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={cols.length} className="text-center py-16 text-gray-400">
                  No bills found. {canEdit && <button onClick={() => setShowForm(true)} className="text-[#b8960c] hover:underline font-medium">Create the first one.</button>}
                </td></tr>
              ) : (
                filtered.map((b, i) => (
                  <tr key={b.id}
                    onClick={() => setSelectedBill(b)}
                    className={`border-b border-gray-100 cursor-pointer hover:bg-amber-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                  >
                    <td className="px-3 py-2.5 font-mono font-bold text-[#0f172a]">{b.bill_no}</td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{formatDate(b.bill_date)}</td>
                    <td className="px-3 py-2.5 font-medium text-gray-800">{b.client_name}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-500">{b.file_number || '—'}</td>
                    <td className="px-3 py-2.5 text-gray-500">{b.subject || '—'}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(b.total_bill, currency)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-700">{formatCurrency(b.tax_value, currency)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-500">{formatCurrency(b.vat, currency)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-500">{formatCurrency(b.disbursement, currency)}</td>
                    <td className="px-3 py-2.5 text-right text-gray-500">{formatCurrency(b.withholding_tax, currency)}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={statusVariant(b.status)}>{b.status}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-green-700">{formatCurrency(b.amount_paid, currency)}</td>
                    <td className={`px-3 py-2.5 text-right font-semibold ${Number(b.balance) > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                      {formatCurrency(b.balance, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="bg-[#0f172a] text-white font-semibold text-xs">
                  <td colSpan={5} className="px-3 py-3">TOTALS ({filtered.length})</td>
                  <td className="px-3 py-3 text-right">{sym} {totals.totalBill.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-right">{sym} {totals.taxValue.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-right">{sym} {totals.vat.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-right">{sym} {totals.disbursement.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-right">{sym} {totals.wht.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3"></td>
                  <td className="px-3 py-3 text-right text-green-400">{sym} {totals.amountPaid.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-right text-red-400">{sym} {totals.balance.toLocaleString('en', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* New Bill modal */}
      {showForm && (
        <BillForm
          currency={currency}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchBills() }}
        />
      )}

      {/* Bill detail / payment modal */}
      {selectedBill && (
        <BillDetail
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
          onUpdated={() => { setSelectedBill(null); fetchBills() }}
        />
      )}
    </div>
  )
}
