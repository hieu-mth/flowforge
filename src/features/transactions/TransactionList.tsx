import { Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '../../types/transaction'
import { confirmDialog } from '../../utils/confirmDialog'
import { formatCurrency } from '../../utils/formatCurrency'
import { CategoryIcon } from './CategoryIcon'

interface Props {
  transactions: Transaction[]
  onRemove?: (id: string) => void
  onEdit?: (transaction: Transaction) => void
  title?: string
}

const dayFormatter = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })

export function TransactionList({ transactions, onRemove, onEdit, title = 'Giao dịch' }: Props) {
  const days = [...new Set(transactions.map((t) => t.date))].sort().reverse()

  return (
    <section className="card">
      <h2>{title}</h2>
      {days.length === 0 && <p className="empty">Không có giao dịch nào.</p>}
      {days.map((day) => (
        <div key={day}>
          <h3>{dayFormatter.format(new Date(`${day}T00:00:00`))}</h3>
          <ul>
            {transactions
              .filter((t) => t.date === day)
              .map((t) => (
                <li className="item" key={t.id}>
                  <span className="icon"><CategoryIcon category={t.category} /></span>
                  <div className="grow">
                    {t.category}
                    {t.note && <small>{t.note}</small>}
                  </div>
                  <span className={`number ${t.type}`}>
                    {t.type === 'income' ? '+' : '−'}
                    {formatCurrency(t.amount)}
                  </span>
                  {onEdit && (
                    <button type="button" className="remove" aria-label={`Sửa ${t.category}`} onClick={() => onEdit(t)}>
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                  )}
                  {onRemove && (
                  <button
                    type="button"
                    className="remove"
                    aria-label={`Xóa ${t.category} ${formatCurrency(t.amount)}`}
                    onClick={async () => {
                      if (await confirmDialog({ title: 'Xóa giao dịch', message: `Xóa ${t.category} ${formatCurrency(t.amount)}?` })) onRemove(t.id)
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
