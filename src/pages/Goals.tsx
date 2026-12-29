import { Target, Trash2 } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { isGoal, monthlyNeeded, type Goal } from '../features/planning/models'
import { MoneyInput } from '../features/transactions/MoneyInput'
import { formatCurrency } from '../utils/formatCurrency'
import { useStoredList } from '../utils/useStored'
import { today } from '../utils/date'

function GoalCard({ goal, onSave, onRemove }: { goal: Goal; onSave: (g: Goal) => void; onRemove: () => void }) {
  const [amount, setAmount] = useState(0)
  const ratio = Math.min(goal.saved / goal.target, 1)
  const needed = monthlyNeeded(goal, today())

  function move(delta: number) {
    onSave({ ...goal, saved: Math.max(0, goal.saved + delta) })
    setAmount(0)
  }

  return (
    <section className="card stack">
      <div className="heading">
        <h2><Target size={18} aria-hidden="true" /> {goal.name}</h2>
        <button type="button" className="remove" aria-label={`Xóa ${goal.name}`} onClick={() => confirm(`Xóa mục tiêu ${goal.name}?`) && onRemove()}>
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="heading">
        <strong>{formatCurrency(goal.saved)}</strong>
        <small>trên {formatCurrency(goal.target)} · {Math.floor(ratio * 100)}%</small>
      </div>
      <div className="track">
        <div className="bar" style={{ width: `${ratio * 100}%` }} />
      </div>
      <small>
        {ratio === 1
          ? 'Đã đạt mục tiêu'
          : needed
            ? `Cần để dành ${formatCurrency(needed)} mỗi tháng`
            : goal.deadline
              ? 'Đã quá hạn'
              : 'Chưa đặt thời hạn'}
      </small>
      <div className="row">
        <MoneyInput label="Số tiền nạp hoặc rút" value={amount} onChange={setAmount} />
        <button type="button" disabled={!amount} onClick={() => move(amount)}>Nạp</button>
        <button type="button" disabled={!amount || amount > goal.saved} onClick={() => move(-amount)}>Rút</button>
      </div>
    </section>
  )
}

export function Goals() {
  const goals = useStoredList('flowforge.goals', isGoal)
  const [name, setName] = useState('')
  const [target, setTarget] = useState(0)
  const [deadline, setDeadline] = useState('')
  const valid = name.trim() !== '' && target > 0

  function add(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    goals.upsert({ id: crypto.randomUUID(), name: name.trim(), target, saved: 0, deadline: deadline || undefined })
    setName('')
    setTarget(0)
    setDeadline('')
  }

  return (
    <div className="layout">
      <form className="card stack" onSubmit={add}>
        <h2>Mục tiêu mới</h2>
        <input aria-label="Tên mục tiêu" placeholder="Vd: Mua laptop" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <MoneyInput label="Số tiền cần đạt" value={target} onChange={setTarget} />
        <label>
          Thời hạn (không bắt buộc)
          <input type="date" min={today()} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </label>
        <button type="submit" className="primary" disabled={!valid}>Tạo mục tiêu</button>
      </form>
      <div>
        {goals.saveFailed && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
        {goals.items.length === 0 && <p className="card empty">Chưa có mục tiêu nào.</p>}
        {goals.items.map((goal) => (
          <GoalCard key={goal.id} goal={goal} onSave={goals.upsert} onRemove={() => goals.remove(goal.id)} />
        ))}
      </div>
    </div>
  )
}
