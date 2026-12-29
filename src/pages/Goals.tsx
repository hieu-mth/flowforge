import { useState } from 'react'
import { Pencil, Target, Trash2 } from 'lucide-react'
import type { Transaction } from '../types/transaction'
import { GoalForm } from '../features/planning/GoalForm'
import { isGoal, monthlyNeeded, type Goal } from '../features/planning/models'
import { allocateGoals, averageSaving, savingsHistory } from '../features/planning/savings'
import { MoneyInput } from '../features/transactions/MoneyInput'
import { confirmDialog } from '../utils/confirmDialog'
import { formatCurrency } from '../utils/formatCurrency'
import { readNumber } from '../utils/storedNumber'
import { useStoredList } from '../utils/useStored'
import { today } from '../utils/date'

const OPENING_KEY = 'flowforge.opening'
const monthLabel = (month: string) => `${Number(month.slice(5))}/${month.slice(0, 4)}`

interface CardProps {
  goal: Goal
  saved: number
  eta: string | null
  onSave: (goal: Goal) => void
  onRemove: () => void
}

function GoalCard({ goal, saved, eta, onSave, onRemove }: CardProps) {
  const [editing, setEditing] = useState(false)
  const ratio = saved / goal.target
  const needed = monthlyNeeded({ ...goal, saved }, today())
  const late = goal.deadline && ratio < 1 && (goal.deadline < today() || (eta && eta > goal.deadline.slice(0, 7)))

  async function askRemove() {
    if (await confirmDialog({ title: 'Xóa mục tiêu', message: `Xóa "${goal.name}"?` })) onRemove()
  }

  if (editing) {
    return (
      <GoalForm
        initial={goal}
        onCancel={() => setEditing(false)}
        onSubmit={(values) => {
          onSave({ ...goal, ...values })
          setEditing(false)
        }}
      />
    )
  }

  return (
    <section className="card stack">
      <div className="heading">
        <h2><Target size={18} aria-hidden="true" /> {goal.name}</h2>
        <div>
          <button type="button" className="remove" aria-label={`Sửa ${goal.name}`} onClick={() => setEditing(true)}>
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button type="button" className="remove" aria-label={`Xóa ${goal.name}`} onClick={askRemove}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="heading">
        <strong>{formatCurrency(saved)}</strong>
        <small>trên {formatCurrency(goal.target)} · {Math.floor(ratio * 100)}%</small>
      </div>
      <div className="track">
        <div className="bar" style={{ width: `${ratio * 100}%` }} />
      </div>
      {ratio === 1 ? (
        <small className="good">Đã đủ tiền</small>
      ) : (
        <>
          <small>{eta ? `Với tốc độ hiện tại: đủ vào tháng ${monthLabel(eta)}` : 'Chưa dự báo được (cần ít nhất một tháng tiết kiệm dương)'}</small>
          {goal.deadline && (
            <small className={late ? 'bad' : ''}>
              Hạn {goal.deadline.split('-').reverse().join('/')}
              {needed ? ` · cần để dành ${formatCurrency(needed)}/tháng` : ' · đã quá hạn'}
              {late && needed ? ' · có nguy cơ trễ' : ''}
            </small>
          )}
        </>
      )}
    </section>
  )
}

export function Goals({ all }: { all: Transaction[] }) {
  const goals = useStoredList('flowforge.goals', isGoal)
  const [opening, setOpening] = useState(() => readNumber(OPENING_KEY))
  const current = today().slice(0, 7)
  const history = savingsHistory(all, current, opening)
  const total = history.at(-1)?.total ?? opening
  const average = averageSaving(history, current)
  const thisMonth = history.find((r) => r.month === current)?.balance ?? 0
  const allocated = allocateGoals(goals.items, total, average, current)
  const free = Math.max(0, total - allocated.reduce((sum, a) => sum + a.saved, 0))

  function changeOpening(value: number) {
    setOpening(value)
    try {
      localStorage.setItem(OPENING_KEY, String(value))
    } catch {
      // Không lưu được thì vẫn dùng giá trị trong phiên hiện tại
    }
  }

  const tiles = [
    ['Tổng tiết kiệm', formatCurrency(total)],
    ['Tiết kiệm tháng này', formatCurrency(thisMonth)],
    ['Trung bình 3 tháng gần nhất', average === null ? '—' : formatCurrency(average)],
    ['Chưa phân bổ cho mục tiêu', formatCurrency(free)],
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
      <div className="layout">
        <div>
          <section className="card">
            <h2>Tiết kiệm theo tháng</h2>
            <label>
              Số tiền có sẵn trước khi ghi sổ
              <MoneyInput label="Số tiền có sẵn" value={opening} onChange={changeOpening} />
            </label>
            {history.length === 0 ? (
              <p className="empty">Thêm giao dịch thu và chi, số tiết kiệm sẽ tự được tính.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Tháng</th><th>Tiết kiệm</th><th>Tỷ lệ</th><th>Lũy kế</th></tr>
                </thead>
                <tbody>
                  {history.slice(-12).reverse().map((r) => (
                    <tr key={r.month}>
                      <td>{monthLabel(r.month)}</td>
                      <td className={r.balance < 0 ? 'bad' : ''}>{formatCurrency(r.balance)}</td>
                      <td>{r.income ? `${Math.round((r.balance / r.income) * 100)}%` : '—'}</td>
                      <td>{formatCurrency(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <GoalForm onSubmit={(values) => goals.upsert({ ...values, id: crypto.randomUUID() })} />
        </div>
        <div>
          {goals.saveFailed && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
          {goals.items.length === 0 && <p className="card empty">Chưa có mục tiêu nào.</p>}
          {allocated.length > 1 && <p className="caption">Tiền tiết kiệm được chia lần lượt, mục tiêu có hạn gần nhất trước.</p>}
          {allocated.map(({ goal, saved, eta }) => (
            <GoalCard key={goal.id} goal={goal} saved={saved} eta={eta} onSave={goals.upsert} onRemove={() => goals.remove(goal.id)} />
          ))}
        </div>
      </div>
    </>
  )
}
