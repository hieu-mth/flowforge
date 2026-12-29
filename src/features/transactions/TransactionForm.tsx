import { useState, type SubmitEvent } from 'react'
import type { Transaction, TransactionType } from '../../types/transaction'
import { today } from '../../utils/date'
import { CATEGORIES } from './categories'
import { CategoryIcon } from './CategoryIcon'
import { readPlan } from '../finance/model'
import { MoneyInput } from './MoneyInput'

interface Props {
  onSubmit: (input: Omit<Transaction, 'id'>) => void
  /** Truyền vào khi sửa giao dịch */
  initial?: Transaction
  onCancel?: () => void
}

const QUICK_AMOUNTS = [20_000, 50_000, 100_000, 500_000]

export function TransactionForm({ onSubmit, initial, onCancel }: Props) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense')
  const [amount, setAmount] = useState(initial?.amount ?? 0)
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES.expense[0])
  const [date, setDate] = useState(initial?.date ?? today)
  const [note, setNote] = useState(initial?.note ?? '')
  const valid = amount > 0 && date !== '' && category.trim() !== ''
  let custom: string[] = []
  try { custom = readPlan()?.budgets.map(b=>b.name) ?? [] } catch { /* existing categories remain usable */ }
  const categories = [...new Set([...CATEGORIES[type], ...(type==='expense'?custom:[]), ...(initial?.type===type?[initial.category]:[])])]

  function changeType(next: TransactionType) {
    setType(next)
    setCategory(CATEGORIES[next][0])
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    onSubmit({ recurringId: initial?.recurringId, type, amount, category, date, note: note.trim() || undefined })
    if (initial) return
    setAmount(0)
    setNote('')
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <div className="tabs">
        {(['expense', 'income'] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={value}
            aria-pressed={type === value}
            onClick={() => changeType(value)}
          >
            {value === 'expense' ? 'Khoản chi' : 'Khoản thu'}
          </button>
        ))}
      </div>

      <MoneyInput className="amount" label="Số tiền" value={amount} onChange={setAmount} />
      <div className="chips">
        {QUICK_AMOUNTS.map((quick) => (
          <button key={quick} type="button" onClick={() => setAmount(quick)}>
            {quick / 1000}k
          </button>
        ))}
      </div>

      <div className="categories" role="group" aria-label="Danh mục">
        {categories.map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
            <CategoryIcon category={c} />
            {c}
          </button>
        ))}
      </div>

      <div className="row">
        <input type="date" aria-label="Ngày" required value={date} onChange={(e) => setDate(e.target.value)} />
        <input aria-label="Ghi chú" placeholder="Ghi chú" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <button type="submit" className="primary" disabled={!valid}>
        {initial ? 'Lưu thay đổi' : type === 'expense' ? 'Thêm khoản chi' : 'Thêm khoản thu'}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel}>Hủy</button>
      )}
    </form>
  )
}
