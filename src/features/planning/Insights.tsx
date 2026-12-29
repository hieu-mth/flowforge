import { CircleCheck, TriangleAlert } from 'lucide-react'
import type { Transaction } from '../../types/transaction'
import { expenseByCategory, summarize } from '../transactions/calculations'
import { formatCurrency } from '../../utils/formatCurrency'
import { readNumber } from '../../utils/storedNumber'
import { useStoredList } from '../../utils/useStored'
import { shiftMonth, today } from '../../utils/date'
import { isCategoryLimit, isRecurring } from './models'
import { dailyAllowance } from './savings'

/** Tình hình của tháng hiện tại: còn được chi bao nhiêu và cần chú ý gì */
export function Insights({ all }: { all: Transaction[] }) {
  const limits = useStoredList('flowforge.limits', isCategoryLimit)
  const recurring = useStoredList('flowforge.recurring', isRecurring)
  const budget = readNumber('flowforge.budget')
  const now = today()
  const month = now.slice(0, 7)
  const current = all.filter((t) => t.date.startsWith(month))
  const allowance = dailyAllowance(all, recurring.items, budget, now)
  const spent = new Map(expenseByCategory(current))

  const warnings: string[] = []
  if (budget && summarize(current).expense > budget) warnings.push('Đã vượt ngân sách tháng.')
  for (const { id, limit } of limits.items) {
    const used = spent.get(id) ?? 0
    if (used > limit) warnings.push(`${id} vượt hạn mức ${formatCurrency(used - limit)}.`)
  }
  for (const r of allowance.pending) {
    if (r.due <= now) warnings.push(`${r.name} (${formatCurrency(r.amount)}) đến hạn nhưng chưa ghi.`)
  }
  // So với cùng kỳ tháng trước để không lệch do tháng chưa kết thúc
  const sameDay = `${shiftMonth(month, -1)}-${now.slice(8)}`
  const before = new Map(expenseByCategory(all.filter((t) => t.date.startsWith(sameDay.slice(0, 7)) && t.date <= sameDay)))
  for (const [category, amount] of spent) {
    const previous = before.get(category)
    if (previous && amount > previous * 1.3) {
      warnings.push(`${category} tăng ${Math.round((amount / previous - 1) * 100)}% so với cùng kỳ tháng trước.`)
    }
  }

  return (
    <div className="grid wide">
      <section className="card">
        <h2>Còn được chi mỗi ngày</h2>
        {allowance.hasLimit ? (
          <>
            <strong className={allowance.remaining < 0 ? 'big bad' : 'big'}>{formatCurrency(allowance.perDay)}</strong>
            <p className="caption">
              {allowance.remaining < 0
                ? `Đã chi vượt ${formatCurrency(-allowance.remaining)} (tính cả khoản định kỳ chưa ghi).`
                : `Còn ${formatCurrency(allowance.remaining)} cho ${allowance.daysLeft} ngày, đã trừ khoản định kỳ chưa ghi.`}
              {' '}Tính theo {{ budget: 'ngân sách tháng', average: 'mức chi trung bình 3 tháng trước', income: 'thu nhập tháng này' }[allowance.basis]}.
            </p>
          </>
        ) : (
          <p className="empty">Ghi khoản thu tháng này hoặc đặt ngân sách ở trang Kế hoạch.</p>
        )}
      </section>
      <section className="card">
        <h2>Cần chú ý</h2>
        {warnings.length === 0 && (
          <p className="good"><CircleCheck size={16} aria-hidden="true" /> Chưa có gì bất thường.</p>
        )}
        <ul>
          {warnings.map((text) => (
            <li className="item" key={text}>
              <TriangleAlert size={16} className="bad" aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
