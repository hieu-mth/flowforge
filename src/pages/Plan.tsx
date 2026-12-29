import { Check, Trash2, TriangleAlert } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import type { Transaction } from '../types/transaction'
import { dueDate, isCategoryLimit, isRecurring } from '../features/planning/models'
import { Budget } from '../features/transactions/Budget'
import { MoneyInput } from '../features/transactions/MoneyInput'
import { CATEGORIES } from '../features/transactions/categories'
import { CategoryIcon } from '../features/transactions/CategoryIcon'
import { expenseByCategory, summarize } from '../features/transactions/calculations'
import { confirmDialog } from '../utils/confirmDialog'
import { formatCurrency } from '../utils/formatCurrency'
import { useStoredList } from '../utils/useStored'

interface Props {
  month: string
  visible: Transaction[]
  onAdd: (input: Omit<Transaction, 'id'>) => void
}

export function Plan({ month, visible, onAdd }: Props) {
  const limits = useStoredList('flowforge.limits', isCategoryLimit)
  const recurring = useStoredList('flowforge.recurring', isRecurring)
  const spent = new Map(expenseByCategory(visible))

  const [name, setName] = useState('')
  const [category, setCategory] = useState(CATEGORIES.expense[0])
  const [amount, setAmount] = useState(0)
  const [day, setDay] = useState(1)
  const valid = name.trim() !== '' && amount > 0 && day >= 1 && day <= 31

  function addRecurring(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    recurring.upsert({ id: crypto.randomUUID(), name: name.trim(), category, amount, day })
    setName('')
    setAmount(0)
  }

  return (
    <div className="layout">
      <div>
        <Budget spent={summarize(visible).expense} />
        <section className="card">
          <h2>Hạn mức theo danh mục</h2>
          <ul>
            {CATEGORIES.expense.map((c) => {
              const limit = limits.items.find((l) => l.id === c)?.limit ?? 0
              const used = spent.get(c) ?? 0
              return (
                <li className="item" key={c}>
                  <span className="icon"><CategoryIcon category={c} /></span>
                  <div className="grow">
                    <div className="heading">
                      <span>{c}</span>
                      <MoneyInput
                        className="budget-input"
                        label={`Hạn mức ${c}`}
                        value={limit}
                        onChange={(v) => (v ? limits.upsert({ id: c, limit: v }) : limits.remove(c))}
                      />
                    </div>
                    {limit > 0 && (
                      <>
                        <div className="track">
                          <div className={used > limit ? 'bar over' : 'bar'} style={{ width: `${Math.min(used / limit, 1) * 100}%` }} />
                        </div>
                        <small>
                          {used > limit ? <><TriangleAlert size={14} aria-hidden="true" /> Vượt {formatCurrency(used - limit)}</> : `Đã chi ${formatCurrency(used)}`}
                        </small>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
      <div>
        <section className="card">
          <h2>Khoản chi định kỳ</h2>
          {recurring.items.length === 0 && <p className="empty">Thêm tiền nhà, điện, internet… để khỏi quên.</p>}
          <ul>
            {recurring.items.map((r) => {
              const paid = visible.some((t) => t.recurringId === r.id)
              return (
                <li className="item" key={r.id}>
                  <span className="icon"><CategoryIcon category={r.category} /></span>
                  <div className="grow">
                    {r.name}
                    <small>Ngày {r.day} · {formatCurrency(r.amount)}</small>
                  </div>
                  <button
                    type="button"
                    disabled={paid}
                    onClick={() =>
                      onAdd({ type: 'expense', amount: r.amount, category: r.category, date: dueDate(month, r.day), note: r.name, recurringId: r.id })
                    }
                  >
                    {paid ? <><Check size={16} aria-hidden="true" /> Đã ghi</> : 'Ghi nhận'}
                  </button>
                  <button type="button" className="remove" aria-label={`Xóa ${r.name}`} onClick={async () => {
                    if (await confirmDialog({ title: 'Xóa khoản định kỳ', message: `Xóa ${r.name}?` })) recurring.remove(r.id)
                  }}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        <form className="card stack" onSubmit={addRecurring}>
          <h2>Thêm khoản định kỳ</h2>
          <input aria-label="Tên khoản" placeholder="Tên khoản (vd: Tiền nhà)" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <select aria-label="Danh mục" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.expense.map((c) => <option key={c}>{c}</option>)}
          </select>
          <MoneyInput label="Số tiền" value={amount} onChange={setAmount} />
          <label>
            Ngày đến hạn trong tháng
            <input type="number" min={1} max={31} value={day || ''} onChange={(e) => setDay(Number(e.target.value))} />
          </label>
          <button type="submit" className="primary" disabled={!valid}>Thêm</button>
        </form>
        {(limits.saveFailed || recurring.saveFailed) && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
      </div>
    </div>
  )
}
