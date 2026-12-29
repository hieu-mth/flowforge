import { Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '../../types/transaction'
import { confirmDialog } from '../../utils/confirmDialog'
import { formatCurrency } from '../../utils/formatCurrency'
import {today} from '../../utils/date'
import { CategoryIcon } from './CategoryIcon'

interface Props {
  transactions: Transaction[]
  onRemove?: (id: string,expected?:Transaction) => Promise<boolean>
  onEdit?: (transaction: Transaction) => void
  title?: string
}

const dayFormatter = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })

export function TransactionList({ transactions, onRemove, onEdit, title = 'Giao dịch' }: Props) {
  const grouped=new Map<string,Transaction[]>()
  for(const t of transactions){const day=grouped.get(t.date)??[];day.push(t);grouped.set(t.date,day)}
  const days=[...grouped.keys()].sort().reverse()

  return (
    <section className="card transactions-list">
      <h2>{title}</h2>
      {days.length === 0 && <p className="empty">Không có giao dịch nào.</p>}
      {days.map((day) => (
        <div key={day}>
          <h3 className="transaction-day">{dayFormatter.format(new Date(`${day}T00:00:00`))}<span>{grouped.get(day)?.length} mục</span></h3>
          <ul>
            {grouped.get(day)?.map((t) => (
                <li className="item" key={t.id}>
                  <span className="icon"><CategoryIcon category={t.category} /></span>
                  <div className="grow">
                    {t.category}
                    {t.note && <small>{t.note}</small>}{t.date>today()&&<small>Dự kiến (không tính thực tế)</small>}{(t.debtId||t.cardPayment)&&<small>Liên kết trả nợ</small>}{t.weddingId&&<small>Liên kết chi cưới</small>}{t.goldPurchaseId&&<small>Liên kết mua vàng</small>}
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
                      if (await confirmDialog({ title: 'Xóa giao dịch', message: `Xóa ${t.category} ${formatCurrency(t.amount)}?` })) void onRemove(t.id,t)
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
