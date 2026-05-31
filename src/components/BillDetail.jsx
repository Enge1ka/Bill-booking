import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency, formatDate, statusVariant, todayISO } from '@/lib/billUtils'
import BillForm from './BillForm'
import toast from 'react-hot-toast'
import { Edit2, Trash2, Plus } from 'lucide-react'

export default function BillDetail({ bill, onClose, onUpdated }) {
  const { canEdit, isAdmin } = useAuth()
  const [payments, setPayments] = useState([])
  const [payForm, setPayForm] = useState({ amount: '', payment_date: todayISO(), notes: '' })
  const [saving, setSaving] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const currency = bill.currency
  const sym = currency === 'USD' ? '$' : 'K'

  useEffect(() => { fetchPayments() }, [bill.id])

  async function fetchPayments() {
    const { data } = await supabase.from('payments').select('*')
      .eq('bill_id', bill.id).order('payment_date')
    setPayments(data || [])
  }

  async function recordPayment() {
    const amount = Number(payForm.amount)
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return }
    setSaving(true)

    const { error } = await supabase.from('payments').insert({
      bill_id: bill.id,
      payment_date: payForm.payment_date,
      amount_paid: amount,
      notes: payForm.notes || null,
      created_by: (await supabase.auth.getUser()).data.user?.id,
    })
    if (error) { toast.error(error.message); setSaving(false); return }

    await supabase.rpc('add_payment_to_bill', { p_bill_id: bill.id, p_delta: amount })

    toast.success('Payment recorded')
    setPayForm({ amount: '', payment_date: todayISO(), notes: '' })
    fetchPayments()
    setSaving(false)
    onUpdated()
  }

  async function handleSoftDelete() {
    await supabase.from('bills').update({ deleted_at: new Date().toISOString() }).eq('id', bill.id)
    toast.success('Bill removed')
    onUpdated()
  }

  if (showEdit) {
    return (
      <BillForm
        currency={currency}
        editBill={bill}
        onClose={() => setShowEdit(false)}
        onSaved={() => { setShowEdit(false); onUpdated() }}
      />
    )
  }

  return (
    <Dialog open onClose={onClose} size="lg">
      <DialogHeader onClose={onClose}>
        <div className="flex items-center justify-between pr-6">
          <DialogTitle>Bill {bill.bill_no} — {bill.client_name}</DialogTitle>
          <div className="flex gap-2 mt-1">
            <Badge variant={statusVariant(bill.status)}>{bill.status}</Badge>
          </div>
        </div>
      </DialogHeader>

      <DialogContent className="space-y-5">
        {/* Bill details grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <Field label="Bill No" value={bill.bill_no} mono />
          <Field label="Date" value={formatDate(bill.bill_date)} />
          <Field label="Currency" value={currency} />
          <Field label="Client" value={bill.client_name} span2 />
          <Field label="File Number" value={bill.file_number || '—'} mono />
          <Field label="Subject" value={bill.subject || '—'} />
        </div>

        {/* Financial summary */}
        <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              <FinRow label="Total Bill" value={formatCurrency(bill.total_bill, currency)} />
              <FinRow label="Tax Value" value={formatCurrency(bill.tax_value, currency)} bold />
              <FinRow label="VAT (16%)" value={formatCurrency(bill.vat, currency)} muted />
              <FinRow label="Disbursement" value={formatCurrency(bill.disbursement, currency)} muted />
              <FinRow label="Withholding Tax (15%)" value={formatCurrency(bill.withholding_tax, currency)} muted />
              <FinRow label="Amount Paid" value={formatCurrency(bill.amount_paid, currency)} green />
              <FinRow label="Balance" value={formatCurrency(bill.balance, currency)} red={Number(bill.balance) > 0} bold />
            </tbody>
          </table>
        </div>

        {/* Payment history */}
        {payments.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Payment History</p>
            <div className="space-y-1">
              {payments.map(p => (
                <div key={p.id} className="flex justify-between text-sm bg-green-50 border border-green-100 rounded-lg px-3 py-2">
                  <div>
                    <span className="font-medium text-gray-700">{formatDate(p.payment_date)}</span>
                    {p.notes && <span className="text-gray-400 ml-2">· {p.notes}</span>}
                  </div>
                  <span className="font-semibold text-green-700">{formatCurrency(p.amount_paid, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Record payment */}
        {canEdit && Number(bill.balance) > 0 && (
          <div className="border border-[#b8960c]/30 bg-amber-50/50 rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold text-[#0f172a] uppercase tracking-wide">Record Payment</p>
            <p className="text-sm text-gray-500">Outstanding: <strong className="text-red-600">{formatCurrency(bill.balance, currency)}</strong></p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Amount ({sym})</Label>
                <Input type="number" placeholder="0.00"
                  value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
              <div>
                <Label>Date</Label>
                <Input type="date" value={payForm.payment_date}
                  onChange={e => setPayForm(f => ({ ...f, payment_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Notes (optional)</Label>
              <Input placeholder="e.g. Bank transfer ref 12345"
                value={payForm.notes} onChange={e => setPayForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <Button variant="gold" onClick={recordPayment} disabled={saving} className="w-full">
              <Plus size={16} /> {saving ? 'Saving…' : 'Record Payment'}
            </Button>
          </div>
        )}
      </DialogContent>

      <DialogFooter className="justify-between">
        <div className="flex gap-2">
          {canEdit && (
            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
              <Edit2 size={14} /> Edit
            </Button>
          )}
          {isAdmin && !confirmDelete && (
            <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} /> Delete
            </Button>
          )}
          {confirmDelete && (
            <Button variant="destructive" size="sm" onClick={handleSoftDelete}>
              Confirm Delete
            </Button>
          )}
        </div>
        <Button variant="outline" onClick={onClose}>Close</Button>
      </DialogFooter>
    </Dialog>
  )
}

function Field({ label, value, mono, span2 }) {
  return (
    <div className={span2 ? 'col-span-2' : ''}>
      <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">{label}</p>
      <p className={`text-gray-800 font-medium mt-0.5 ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  )
}

function FinRow({ label, value, bold, muted, green, red }) {
  return (
    <tr className={`border-b border-gray-100 last:border-0 ${muted ? 'bg-gray-50/50' : ''}`}>
      <td className={`px-4 py-2.5 text-sm ${muted ? 'text-gray-400 pl-8' : 'text-gray-600 font-medium'}`}>{label}</td>
      <td className={`px-4 py-2.5 text-sm text-right font-${bold ? 'semibold' : 'normal'} ${green ? 'text-green-700' : red ? 'text-red-600' : 'text-gray-800'}`}>{value}</td>
    </tr>
  )
}
