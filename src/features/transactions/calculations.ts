import {isCalendarDate} from '../../utils/date.ts'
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
    typeof t.id === 'string' && t.id.trim().length>0 && t.id.length<=160 &&
    (t.type === 'income' || t.type === 'expense') &&
    Number.isSafeInteger(t.amount) &&
    (t.amount as number) > 0 && (t.amount as number)<=1e12 &&
    typeof t.category === 'string' && t.category.trim().length>0 && t.category.length<=1000 &&
    isCalendarDate(t.date) &&
    (t.budgetId===undefined||(t.type==='expense'&&typeof t.budgetId==='string'&&t.budgetId.length>0)) &&
    (t.note === undefined || (typeof t.note === 'string'&&t.note.length<=1000)) &&
    (t.recurringId===undefined || (t.type==='expense'&&typeof t.recurringId==='string'&&t.recurringId.length>0)) &&
    (t.debtId===undefined || (t.type==='expense'&&typeof t.debtId==='string'&&t.debtId.length>0)) &&
    (t.cardPayment===undefined||(t.type==='expense'&&t.cardPayment===true)) &&
    (t.weddingId===undefined||(t.type==='expense'&&typeof t.weddingId==='string'&&t.weddingId.length>0)) &&
    (t.goldPurchaseId===undefined||(t.type==='expense'&&typeof t.goldPurchaseId==='string'&&t.goldPurchaseId.length>0)) &&
    [t.debtId,t.cardPayment,t.weddingId,t.goldPurchaseId].filter(v=>v!==undefined).length<=1
  )
}

export function monthlyTotals(transactions: Transaction[], months: string[]) {
  return months.map((month) => ({
    month,
    ...summarize(transactions.filter((t) => t.date.startsWith(month))),
  }))
}
