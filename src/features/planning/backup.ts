import type { Transaction } from '../../types/transaction'
import { isTransaction } from '../transactions/calculations'
import { isCategoryLimit, isGoal, isRecurring } from './models'

const LISTS = {
  'flowforge.transactions': isTransaction,
  'flowforge.limits': isCategoryLimit,
  'flowforge.recurring': isRecurring,
  'flowforge.goals': isGoal,
}
const BUDGET_KEY = 'flowforge.budget'

function download(name: string, content: string, type: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

export function exportBackup() {
  const data: Record<string, unknown> = { [BUDGET_KEY]: Number(localStorage.getItem(BUDGET_KEY)) || 0 }
  for (const key of Object.keys(LISTS)) data[key] = JSON.parse(localStorage.getItem(key) ?? '[]')
  download('so-chi-tieu-backup.json', JSON.stringify(data, null, 2), 'application/json')
}

/** Kiểm tra toàn bộ file trước khi ghi đè; ném lỗi nếu không hợp lệ */
export function importBackup(text: string) {
  const data = JSON.parse(text) as Record<string, unknown>
  for (const [key, isItem] of Object.entries(LISTS)) {
    const list = data?.[key]
    if (!Array.isArray(list) || !list.every((item) => isItem(item))) throw new Error('File không hợp lệ')
  }
  for (const key of Object.keys(LISTS)) localStorage.setItem(key, JSON.stringify(data[key]))
  localStorage.setItem(BUDGET_KEY, String(Number(data[BUDGET_KEY]) || 0))
}

/** Ô bắt đầu bằng = + - @ được thêm dấu ' để Excel không chạy công thức */
export function csvCell(value: string | number): string {
  const text = String(value)
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export function exportCsv(transactions: Transaction[]) {
  const rows = [
    ['Ngày', 'Loại', 'Danh mục', 'Số tiền', 'Ghi chú'],
    ...transactions.map((t) => [t.date, t.type === 'income' ? 'Thu' : 'Chi', t.category, t.amount, t.note ?? '']),
  ]
  download('giao-dich.csv', '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
}
