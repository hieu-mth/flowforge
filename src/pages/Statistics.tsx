import type { Transaction } from '../types/transaction'
import { CategoryChart } from '../features/transactions/CategoryChart'
import { TrendChart } from '../features/transactions/TrendChart'
import { expenseByCategory, monthlyTotals, summarize } from '../features/transactions/calculations'
import { formatCurrency } from '../utils/formatCurrency'
import { shiftMonth, today } from '../utils/date'

interface Props {
  all: Transaction[]
  month: string
}

const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 })

export function Statistics({ all, month }: Props) {
  const months = [-5, -4, -3, -2, -1, 0].map((d) => shiftMonth(month, d))
  const rows = monthlyTotals(all, months)
  const visible = all.filter((t) => t.date.startsWith(month))
  const { income, expense } = summarize(visible)
  const previous = rows[4].expense

  // Tháng hiện tại chỉ chia cho số ngày đã qua
  const [y, m] = month.split('-').map(Number)
  const days = month === today().slice(0, 7) ? Number(today().slice(8)) : new Date(y, m, 0).getDate()
  const biggest = visible.filter((t) => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0]

  const tiles = [
    ['Chi trung bình mỗi ngày', formatCurrency(Math.round(expense / days))],
    ['Tỷ lệ tiết kiệm', income ? `${Math.round(((income - expense) / income) * 100)}%` : '—'],
    ['So với tháng trước', previous ? `${expense >= previous ? 'Tăng' : 'Giảm'} ${Math.abs(Math.round(((expense - previous) / previous) * 100))}% chi` : '—'],
    ['Khoản chi lớn nhất', biggest ? `${biggest.category} · ${formatCurrency(biggest.amount)}` : '—'],
  ]

  return (
    <>
      <section className="tiles">
        {tiles.map(([label, value]) => (
          <div className="card" key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </section>
      <section className="card">
        <h2>Thu và chi 6 tháng</h2>
        <TrendChart rows={rows} />
        <table>
          <thead>
            <tr><th>Tháng</th><th>Thu</th><th>Chi</th><th>Còn lại</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.month}>
                <td>{Number(r.month.slice(5))}/{r.month.slice(0, 4)}</td>
                <td>{compact.format(r.income)}</td>
                <td>{compact.format(r.expense)}</td>
                <td>{compact.format(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <CategoryChart data={expenseByCategory(visible)} />
    </>
  )
}
