import { ArrowDownLeft, ArrowUpRight, PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import type { Transaction } from '../types/transaction'
import { isGoal } from '../features/planning/models'
import { Budget } from '../features/transactions/Budget'
import { CategoryChart } from '../features/transactions/CategoryChart'
import { TransactionList } from '../features/transactions/TransactionList'
import { TrendChart } from '../features/transactions/TrendChart'
import { expenseByCategory, monthlyTotals } from '../features/transactions/calculations'
import { formatCurrency } from '../utils/formatCurrency'
import { shiftMonth } from '../utils/date'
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
  const saved = goals.items.reduce((sum, g) => sum + g.saved, 0)

  const cards = [
    { label: 'Số dư trong tháng', icon: Wallet, value: current.balance, delta: <Delta now={current.balance} before={previous.balance} goodWhenUp />, main: true },
    { label: 'Tổng thu', icon: ArrowDownLeft, value: current.income, delta: <Delta now={current.income} before={previous.income} goodWhenUp /> },
    { label: 'Tổng chi', icon: ArrowUpRight, value: current.expense, delta: <Delta now={current.expense} before={previous.expense} goodWhenUp={false} /> },
    { label: 'Đã để dành cho mục tiêu', icon: PiggyBank, value: saved, delta: <small>{goals.items.length} mục tiêu</small> },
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

      <div className="grid wide">
        <section className="card">
          <h2>Dòng tiền 6 tháng</h2>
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
          <Budget spent={current.expense} />
          <section className="card">
            <h2>Mục tiêu</h2>
            {goals.items.length === 0 && <p className="empty">Chưa có mục tiêu nào.</p>}
            {goals.items.slice(0, 3).map((g) => (
              <div className="goal" key={g.id}>
                <div className="heading">
                  <span>{g.name}</span>
                  <small>{Math.floor(Math.min(g.saved / g.target, 1) * 100)}%</small>
                </div>
                <div className="track">
                  <div className="bar" style={{ width: `${Math.min(g.saved / g.target, 1) * 100}%` }} />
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
