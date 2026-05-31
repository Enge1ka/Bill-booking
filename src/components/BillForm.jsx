import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Select } from '@/components/ui/Select'
import { calcVAT, calcWHT, formatCurrency, SUBJECTS, todayISO } from '@/lib/billUtils'
import toast from 'react-hot-toast'

const EMPTY = {
  bill_date: todayISO(), client_name: '', file_number: '', subject: 'Civil',
  total_bill: '', tax_value: '', disbursement: '0',
}

export default function BillForm({ currency, onClose, onSaved, editBill }) {
  const { user } = useAuth()
  const [form, setForm] = useState(editBill ? {
    bill_date: editBill.bill_date,
    client_name: editBill.client_name,
    file_number: editBill.file_number || '',
    subject: editBill.subject || 'Civil',
    total_bill: editBill.total_bill,
    tax_value: editBill.tax_value,
    disbursement: editBill.disbursement,
  } : EMPTY)
  const [saving, setSaving] = useState(false)

  const vat = calcVAT(form.tax_value)
  const wht = calcWHT(form.tax_value)
  const sym = currency === 'USD' ? '$' : 'K'

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleSave() {
    if (!form.client_name || !form.tax_value) {
      toast.error('Client name and tax value are required')
      return
    }
    setSaving(true)

    if (editBill) {
      const { error } = await supabase.from('bills').update({
        bill_date: form.bill_date,
        client_name: form.client_name,
        file_number: form.file_number || null,
        subject: form.subject,
        total_bill: Number(form.total_bill) || 0,
        tax_value: Number(form.tax_value),
        disbursement: Number(form.disbursement) || 0,
        updated_at: new Date().toISOString(),
      }).eq('id', editBill.id)
      setSaving(false)
      if (error) { toast.error(error.message); return }
      toast.success('Bill updated')
      onSaved()
      return
    }

    const year = new Date().getFullYear()
    const { data: seq, error: seqErr } = await supabase.rpc('next_seq', {
      seq_name: currency,
      seq_year: year,
    })
    if (seqErr) { toast.error('Could not generate bill number'); setSaving(false); return }

    const billNo = String(seq).padStart(3, '0')

    const { error } = await supabase.from('bills').insert({
      bill_no: billNo,
      bill_date: form.bill_date,
      client_name: form.client_name,
      file_number: form.file_number || null,
      subject: form.subject,
      currency,
      total_bill: Number(form.total_bill) || 0,
      tax_value: Number(form.tax_value),
      disbursement: Number(form.disbursement) || 0,
      status: 'Unpaid',
      amount_paid: 0,
      created_by: user?.id,
    })

    setSaving(false)
    if (error) { toast.error(error.message); return }
    toast.success(`Bill ${billNo} created`)
    onSaved()
  }

  return (
    <Dialog open onClose={onClose} size="md">
      <DialogHeader onClose={onClose}>
        <DialogTitle>{editBill ? 'Edit Bill' : `New Bill — ${currency}`}</DialogTitle>
      </DialogHeader>
      <DialogContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Date</Label>
            <Input type="date" value={form.bill_date} onChange={e => set('bill_date', e.target.value)} />
          </div>
          <div>
            <Label>Subject / Matter</Label>
            <Select value={form.subject} onChange={e => set('subject', e.target.value)}>
              {SUBJECTS.map(s => <option key={s}>{s}</option>)}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label>Client Name *</Label>
            <Input placeholder="e.g. Buks Haulage Ltd" value={form.client_name}
              onChange={e => set('client_name', e.target.value)} />
          </div>
        </div>

        <div>
          <Label>File Number</Label>
          <Input placeholder="e.g. B-850" value={form.file_number}
            onChange={e => set('file_number', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Total Bill ({sym})</Label>
            <Input type="number" placeholder="0.00" value={form.total_bill}
              onChange={e => set('total_bill', e.target.value)} />
          </div>
          <div>
            <Label>Tax Value ({sym}) *</Label>
            <Input type="number" placeholder="0.00" value={form.tax_value}
              onChange={e => set('tax_value', e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Disbursement ({sym})</Label>
          <Input type="number" placeholder="0.00" value={form.disbursement}
            onChange={e => set('disbursement', e.target.value)} />
        </div>

        {/* Auto-calculated preview */}
        {Number(form.tax_value) > 0 && (
          <div className="bg-[#0f172a] rounded-lg p-4 grid grid-cols-2 gap-2 text-sm">
            <span className="text-white/60">VAT (16%):</span>
            <span className="text-[#b8960c] font-semibold text-right">{formatCurrency(vat, currency)}</span>
            <span className="text-white/60">WHT (15%):</span>
            <span className="text-[#b8960c] font-semibold text-right">{formatCurrency(wht, currency)}</span>
          </div>
        )}
      </DialogContent>
      <DialogFooter>
        <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button variant="gold" className="flex-1" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : editBill ? 'Update Bill' : 'Create Bill'}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
