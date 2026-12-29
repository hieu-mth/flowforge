import { CircleCheck, TriangleAlert } from 'lucide-react'
import type { Transaction } from '../../types/transaction'
import { expenseByCategory, summarize } from '../transactions/calculations'
import { formatCurrency } from '../../utils/formatCurrency'
import {useLedger} from '../storage/useLedger'
import {monthlyBudget} from '../finance/model'
import {safeAllowance} from '../finance/reconciliation'
import {budgetReport} from '../finance/overview'
import { useStoredList } from '../../utils/useStored'
import { shiftMonth, today } from '../../utils/date'
import { isCategoryLimit, isRecurring } from './models'
import { dailyAllowance } from './savings'

/** Tình hình của tháng hiện tại: còn được chi bao nhiêu và cần chú ý gì */
export function Insights({ all }: { all: Transaction[] }) {
  const limits = useStoredList('flowforge.limits', isCategoryLimit)
  const recurring = useStoredList('flowforge.recurring', isRecurring)
  const {doc}=useLedger()
  const now = today()
  const month = now.slice(0, 7)
  const budget=doc.data.plan?monthlyBudget(doc.data.plan,month).total:doc.data.budget
  const current = all.filter((t) => t.date.startsWith(month))
  const allowance = dailyAllowance(all, recurring.items, budget, now)
  const safe=safeAllowance(doc.data,now)
  const report=doc.data.plan?budgetReport(doc.data.plan.budgets,all,month):null
  const spent = new Map(expenseByCategory(current))

  const warnings: string[] = []
  if ((doc.data.plan||budget>0) && (report?.matched??summarize(current).expense) > budget) warnings.push('Đã vượt ngân sách tháng.')
  for (const { id, limit } of (doc.data.plan?doc.data.plan.budgets.map(b=>({id:b.name,limit:b.cap})):limits.items)) {
    const used=report?.rows.find(r=>r.name===id)?.spent??spent.get(id)??0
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
        <h2>Còn được chi thêm mỗi ngày</h2>
        {safe!==null?(safe.ready?<><strong className={safe.remaining<0?'big bad':'big'}>{formatCurrency(safe.perDay)}</strong><p className="caption">Ước tính còn chi/ngày sau nghĩa vụ, tối thiểu thẻ, khoản định kỳ, phần chi cố định chưa ghi và đệm. Tiền thực có tính từ mốc đã xác nhận, không cộng lương chưa nhận.</p><small>Tiền thanh toán: {formatCurrency(safe.cash)} · dư nghĩa vụ: {formatCurrency(safe.mandatory)} · trần cố định chưa dành: {formatCurrency(safe.fixedPending)}</small></>:<p className="empty">Chưa đủ số dư thực tế để đề xuất mức chi an toàn. <a href="#/doi-soat">Đối soát tháng</a> hoặc xác nhận tiền thanh toán đầu kỳ.</p>):allowance.hasLimit?<><strong className="big">{formatCurrency(allowance.perDay)}</strong><p className="caption">Ước tính theo hạn mức, không xác nhận khả năng chi vì chưa có kế hoạch nghĩa vụ.</p></>:<p className="empty">Ghi thu chi hoặc thiết lập kế hoạch tài chính.</p>}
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
