import { useState, type SubmitEvent } from 'react'
import type { Transaction, TransactionType } from '../../types/transaction'
import { today } from '../../utils/date'
import { CATEGORIES } from './categories'
import { CategoryIcon } from './CategoryIcon'
import {useLedger} from '../storage/useLedger'
import {isCalendarDate} from '../../utils/date'
import { MoneyInput } from './MoneyInput'

interface Props {
  onSubmit: (input: Omit<Transaction, 'id'>) => Promise<boolean>
  /** Truyền vào khi sửa giao dịch */
  initial?: Transaction
  onCancel?: () => void
}

const QUICK_AMOUNTS = [20_000, 50_000, 100_000, 500_000]

export function TransactionForm({ onSubmit, initial, onCancel }: Props) {
  const {doc}=useLedger()
  const linkedBudget=doc.data.plan?.budgets.find(b=>b.id===initial?.budgetId)
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense')
  const [amount, setAmount] = useState(initial?.amount ?? 0)
  const [category, setCategory] = useState(linkedBudget?.name??initial?.category??CATEGORIES.expense[0])
  const [date, setDate] = useState(initial?.date ?? today)
  const [note, setNote] = useState(initial?.note ?? '')
  const [saving,setSaving]=useState(false)
  const [failed,setFailed]=useState(false)
  const valid = amount > 0 && amount<=1e12 && isCalendarDate(date) && date<=today() && category.trim() !== ''
  const custom=doc.data.plan?.budgets.map(b=>b.name)??[]
  const categories = [...new Set([...CATEGORIES[type], ...(type==='expense'?custom:[]), ...(initial?.type===type?[initial.category]:[])])]

  function changeType(next: TransactionType) {
    setType(next)
    setCategory(CATEGORIES[next][0])
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!valid||saving) return
    setSaving(true);setFailed(false)
    try{if(!await onSubmit({ recurringId: initial?.recurringId,debtId:initial?.debtId,cardPayment:initial?.cardPayment,weddingId:initial?.weddingId,goldPurchaseId:initial?.goldPurchaseId, type, amount, category, budgetId:type==='expense'&&!(initial?.debtId||initial?.cardPayment||initial?.weddingId||initial?.goldPurchaseId)?doc.data.plan?.budgets.find(b=>b.name===category)?.id:undefined,date,note: note.trim() || undefined })){setFailed(true);return}}finally{setSaving(false)}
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
        <input type="date" aria-label="Ngày" max={today()} required value={date} onChange={(e) => setDate(e.target.value)} />
        <input aria-label="Ghi chú" placeholder="Ghi chú" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {date>today()&&<p role="alert">Giao dịch thực tế không thể ở ngày tương lai. Dùng khoản định kỳ hoặc kế hoạch.</p>}
      {failed&&<p role="alert">Không lưu được giao dịch. Dữ liệu nhập được giữ lại để kiểm tra.</p>}
      <button type="submit" className="primary" disabled={!valid||saving}>
        {initial ? 'Lưu thay đổi' : type === 'expense' ? 'Thêm khoản chi' : 'Thêm khoản thu'}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel}>Hủy</button>
      )}
    </form>
  )
}
