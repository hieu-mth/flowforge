import type { Transaction } from '../../types/transaction.ts'
import { monthlyTotals, summarize } from '../transactions/calculations.ts'
import { shiftMonth } from '../../utils/date.ts'
import { dueDate, type Goal, type Recurring } from './models.ts'

/** Các tháng có giao dịch, đến hết tháng hiện tại, cũ trước; kèm số tiết kiệm lũy kế */
export function savingsHistory(transactions: Transaction[], currentMonth: string, opening: number) {
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].filter((m) => m <= currentMonth).sort()
  let total = opening
  return monthlyTotals(transactions, months).map((row) => {
    total += row.balance
    return { ...row, total }
  })
}

/** Tiết kiệm trung bình của tối đa 3 tháng đã kết thúc; null nếu chưa có dữ liệu */
export function averageSaving(history: { month: string; balance: number }[], currentMonth: string): number | null {
  const months=[-3,-2,-1].map(d=>shiftMonth(currentMonth,d));const done=months.map(month=>history.find(r=>r.month===month));
  if(done.some(r=>r===undefined))return null
  return Math.round(done.reduce((sum,r)=>sum+(r?.balance??0),0)/3)
}

/**
 * Chia tiền tiết kiệm cho mục tiêu theo thứ tự hạn gần nhất trước.
 * eta là tháng dự kiến đủ tiền (YYYY-MM), null nếu chưa dự báo được.
 */
export function allocateGoals(goals: Goal[], total: number, average: number | null, currentMonth: string) {
  let left = Math.max(0, total)
  let missing = 0
  return [...goals]
    .sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'))
    .map((goal) => {
      const saved = Math.min(goal.target, left)
      left -= saved
      missing += goal.target - saved
      let eta: string | null = null
      if (saved < goal.target && average && average > 0) {
        const months = Math.ceil(missing / average)
        if (months <= 600) eta = shiftMonth(currentMonth, months)
      }
      return { goal, saved, eta }
    })
}

/** Số tiền còn chi được mỗi ngày từ hôm nay tới cuối tháng, đã trừ khoản định kỳ chưa ghi */
export function dailyAllowance(transactions: Transaction[], recurring: Recurring[], budget: number, todayIso: string) {
  const month = todayIso.slice(0, 7)
  const current = transactions.filter((t) => t.date.startsWith(month))
  const { income, expense } = summarize(current)
  const pending = recurring.filter((r) => !current.some((t) => t.recurringId === r.id))
  const reserved = pending.reduce((sum, r) => sum + r.amount, 0)
  // Chưa đặt ngân sách thì lấy mức chi trung bình, để không khuyên tiêu hết phần tiết kiệm
  const past = monthlyTotals(transactions, [-1, -2, -3].map((d) => shiftMonth(month, d))).filter((r) => r.expense > 0)
  const usual = past.length ? Math.round(past.reduce((sum, r) => sum + r.expense, 0) / past.length) : 0
  const basis: 'budget' | 'average' | 'income' = budget ? 'budget' : usual ? 'average' : 'income'
  const limit = budget || usual || income
  const remaining = limit - expense - reserved
  const [y, m] = month.split('-').map(Number)
  const daysLeft = new Date(y, m, 0).getDate() - Number(todayIso.slice(8)) + 1
  return {
    basis,
    hasLimit: limit > 0,
    remaining,
    daysLeft,
    perDay: Math.max(0, Math.floor(remaining / daysLeft)),
    pending: pending.map((r) => ({ ...r, due: dueDate(month, r.day) })),
  }
}
