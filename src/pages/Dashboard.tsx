import { ArrowDownLeft, ArrowUpRight, PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import type { Transaction } from '../types/transaction'
import { Insights } from '../features/planning/Insights'
import { allocateGoals, savingsHistory } from '../features/planning/savings'
import { isGoal } from '../features/planning/models'
import { Budget } from '../features/transactions/Budget'
import { CategoryChart } from '../features/transactions/CategoryChart'
import { TransactionList } from '../features/transactions/TransactionList'
import { TrendChart } from '../features/transactions/TrendChart'
import { expenseByCategory, monthlyTotals } from '../features/transactions/calculations'
import { formatCurrency } from '../utils/formatCurrency'
import {useLedger} from '../features/storage/useLedger'
import {budgetReport} from '../features/finance/overview'
import { shiftMonth, today } from '../utils/date'
import { useStoredList } from '../utils/useStored'

interface Props {
  all: Transaction[]
  month: string
}

/** Chênh lệch so với tháng trước; goodWhenUp quyết định màu */
function Delta({ now, before, goodWhenUp }: { now: number; before: number; goodWhenUp: boolean }) {
  if (!before) return <small>Chưa có dữ liệu tháng trước</small>
  const percent = Math.round(((now - before) / Math.abs(before)) * 100)
  if (!percent) return <small>Không đổi so với tháng trước</small>
  return (
    <small className={percent > 0 === goodWhenUp ? 'good' : 'bad'}>
      {percent > 0 ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />} {Math.abs(percent)}% so với tháng trước
    </small>
  )
}

export function Dashboard({ all, month }: Props) {
  const goals = useStoredList('flowforge.goals', isGoal)
  const rows = monthlyTotals(all, [-5, -4, -3, -2, -1, 0].map((d) => shiftMonth(month, d)))
  const current = rows[5]
  const previous = rows[4]
  const visible = all.filter((t) => t.date.startsWith(month))
  const recent = [...visible].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const now = today().slice(0, 7)
  const {doc}=useLedger()
  const opening=doc.data.opening
  const history = savingsHistory(all, now, opening)
  const total = history.at(-1)?.total ?? opening
  const allocated = allocateGoals(goals.items,doc.data.otherGoalCash??0,null,now)

  const cards = [
    { label: 'Tiết kiệm trong tháng', icon: Wallet, value: current.balance, delta: <Delta now={current.balance} before={previous.balance} goodWhenUp />, main: true },
    { label: 'Tổng thu', icon: ArrowDownLeft, value: current.income, delta: <Delta now={current.income} before={previous.income} goodWhenUp /> },
    { label: 'Tổng chi', icon: ArrowUpRight, value: current.expense, delta: <Delta now={current.expense} before={previous.expense} goodWhenUp={false} /> },
    { label: 'Tổng tiết kiệm', icon: PiggyBank, value: total, delta: <small>Cộng dồn đến hôm nay</small> },
  ]

  return (
    <>
      <section className="kpis">
        {cards.map((c) => (
          <div className={c.main ? 'card kpi main' : 'card kpi'} key={c.label}>
            <div className="heading">
              <span>{c.label}</span>
              <span className="icon"><c.icon size={18} aria-hidden="true" /></span>
            </div>
            <strong>{formatCurrency(c.value)}</strong>
            {c.delta}
          </div>
        ))}
      </section>

      {month === now && <Insights all={all} />}

      <div className="grid wide">
        <section className="card">
          <div className="heading"><h2>Dòng tiền 6 tháng</h2><a href="#/thong-ke">Thống kê chi tiết →</a></div>
          <TrendChart rows={rows} />
        </section>
        <CategoryChart data={expenseByCategory(visible)} />
      </div>

      <div className="grid wide">
        <div>
          <TransactionList title="Giao dịch gần đây" transactions={recent} />
          <p><a href="#/giao-dich">Xem tất cả giao dịch →</a></p>
        </div>
        <div>
          <Budget month={month} spent={doc.data.plan?budgetReport(doc.data.plan.budgets,all,month).matched:current.expense} />
          <section className="card">
            <h2>Mục tiêu</h2>
            {goals.items.length === 0 && <p className="empty">Chưa có mục tiêu nào.</p>}
            {allocated.slice(0, 3).map(({ goal, saved }) => (
              <div className="goal" key={goal.id}>
                <div className="heading">
                  <span>{goal.name}</span>
                  <small>{Math.floor((saved / goal.target) * 100)}%</small>
                </div>
                <div className="track">
                  <div className="bar" style={{ width: `${(saved / goal.target) * 100}%` }} />
                </div>
              </div>
            ))}
            <p className="caption"><a href="#/muc-tieu">Quản lý mục tiêu →</a></p>
          </section>
        </div>
      </div>
    </>
  )
}
