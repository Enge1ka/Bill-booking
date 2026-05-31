import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import { formatCurrency, formatDate } from './billUtils'

const COLS = ['Bill No', 'Date', 'Client', 'File No', 'Subject', 'Total Bill', 'Tax Value', 'VAT', 'Disbursement', 'WHT', 'Status', 'Amount Paid', 'Balance']

function billsToRows(bills) {
  return bills.map(b => [
    b.bill_no, formatDate(b.bill_date), b.client_name, b.file_number, b.subject,
    Number(b.total_bill), Number(b.tax_value), Number(b.vat),
    Number(b.disbursement), Number(b.withholding_tax),
    b.status, Number(b.amount_paid), Number(b.balance),
  ])
}

export function exportToExcel(bills, currency, filename) {
  const rows = [COLS, ...billsToRows(bills)]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = COLS.map((_, i) => ({ wch: i < 2 ? 10 : i === 2 ? 24 : 16 }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, `${currency} Register`)
  XLSX.writeFile(wb, filename || `BillBook-${currency}-${new Date().toISOString().slice(0,10)}.xlsx`)
}

export function exportToPDF(bills, currency) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pw = doc.internal.pageSize.getWidth()

  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, pw, 18, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(`Bill Register — ${currency}`, pw / 2, 11, { align: 'center' })

  doc.setTextColor(0)
  doc.setFontSize(7)
  let y = 26
  const headers = ['Bill No', 'Date', 'Client', 'File No', 'Subject', 'Tax Value', 'VAT', 'WHT', 'Status', 'Paid', 'Balance']
  const widths  = [14, 18, 38, 18, 22, 22, 18, 18, 22, 22, 22]
  let x = 8
  doc.setFont('helvetica', 'bold')
  headers.forEach((h, i) => { doc.text(h, x, y); x += widths[i] })
  y += 2
  doc.setDrawColor(200)
  doc.line(8, y, pw - 8, y)
  y += 4
  doc.setFont('helvetica', 'normal')

  for (const b of bills) {
    if (y > 190) { doc.addPage(); y = 16 }
    x = 8
    const row = [
      b.bill_no, formatDate(b.bill_date), b.client_name?.slice(0, 18), b.file_number,
      b.subject?.slice(0, 14),
      formatCurrency(b.tax_value, currency),
      formatCurrency(b.vat, currency),
      formatCurrency(b.withholding_tax, currency),
      b.status,
      formatCurrency(b.amount_paid, currency),
      formatCurrency(b.balance, currency),
    ]
    row.forEach((v, i) => { doc.text(String(v ?? ''), x, y); x += widths[i] })
    y += 5
  }

  doc.save(`BillBook-${currency}-${new Date().toISOString().slice(0,10)}.pdf`)
}
