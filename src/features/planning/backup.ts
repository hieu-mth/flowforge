import { PLAN_KEY, isFinancePlan, readPlan } from '../finance/model'
import type { Transaction } from '../../types/transaction'
import { isTransaction } from '../transactions/calculations'
import { isCategoryLimit, isGoal, isRecurring } from './models'

const LISTS = {
  'flowforge.transactions': isTransaction,
  'flowforge.limits': isCategoryLimit,
  'flowforge.recurring': isRecurring,
  'flowforge.goals': isGoal,
}
const NUMBER_KEYS = ['flowforge.budget', 'flowforge.opening']

function download(name: string, content: string, type: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

export function exportBackup() {
  const data: Record<string, unknown> = {}
  for (const key of NUMBER_KEYS) data[key] = Number(localStorage.getItem(key)) || 0
  for (const key of Object.keys(LISTS)) data[key] = JSON.parse(localStorage.getItem(key) ?? '[]')
  const plan = readPlan()
  if (plan) data[PLAN_KEY] = plan
  download('so-chi-tieu-backup.json', JSON.stringify(data, null, 2), 'application/json')
}

/** Kiểm tra toàn bộ file trước khi ghi đè; ném lỗi nếu không hợp lệ */
export function importBackup(text: string) {
  const data = JSON.parse(text) as Record<string, unknown>
  for (const [key, isItem] of Object.entries(LISTS)) {
    const list = data?.[key]
    if (!Array.isArray(list) || !list.every((item) => isItem(item))) throw new Error('File không hợp lệ')
  }
  if (data[PLAN_KEY] !== undefined && !isFinancePlan(data[PLAN_KEY])) throw new Error('Kế hoạch không hợp lệ')
  const changes = new Map<string, string>()
  for (const key of Object.keys(LISTS)) changes.set(key, JSON.stringify(data[key]))
  for (const key of NUMBER_KEYS) {
    const n = data[key] ?? 0
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw new Error('Số tiền không hợp lệ')
    changes.set(key, String(n))
  }
  if (data[PLAN_KEY] !== undefined) changes.set(PLAN_KEY, JSON.stringify(data[PLAN_KEY]))
  const previous = new Map([...changes.keys()].map(key => [key, localStorage.getItem(key)]))
  try { for (const [key, value] of changes) localStorage.setItem(key, value) }
  catch (error) {
    for (const [key, value] of previous) {
      try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* retain original error */ }
    }
    throw error
  }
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
