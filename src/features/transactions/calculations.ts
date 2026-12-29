import type { Transaction } from '../../types/transaction.ts'

export function summarize(transactions: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, balance: income - expense }
}

/** Tổng chi theo danh mục, sắp xếp giảm dần */
export function expenseByCategory(transactions: Transaction[]): [string, number][] {
  const totals = new Map<string, number>()
  for (const t of transactions) {
    if (t.type !== 'expense') continue
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount)
  }
  return [...totals].sort((a, b) => b[1] - a[1])
}

/** Kiểm tra dữ liệu đọc từ localStorage */
export function isTransaction(value: unknown): value is Transaction {
  if (typeof value !== 'object' || value === null) return false
  const t = value as Record<string, unknown>
  return (
    typeof t.id === 'string' &&
    (t.type === 'income' || t.type === 'expense') &&
    Number.isSafeInteger(t.amount) &&
    (t.amount as number) > 0 &&
    typeof t.category === 'string' &&
    typeof t.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
    (t.note === undefined || typeof t.note === 'string')
  )
}

export function monthlyTotals(transactions: Transaction[], months: string[]) {
  return months.map((month) => ({
    month,
    ...summarize(transactions.filter((t) => t.date.startsWith(month))),
  }))
}
