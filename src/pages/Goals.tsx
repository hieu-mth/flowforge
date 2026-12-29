import { useState } from 'react'
import { Pencil, Target, Trash2 } from 'lucide-react'
import type { Transaction } from '../types/transaction'
import { GoalForm } from '../features/planning/GoalForm'
import { isGoal, monthlyNeeded, type Goal } from '../features/planning/models'
import { allocateGoals, averageSaving, savingsHistory } from '../features/planning/savings'
import {MoneySetting} from '../features/storage/MoneySetting'
import { confirmDialog } from '../utils/confirmDialog'
import { formatCurrency } from '../utils/formatCurrency'
import {useLedger} from '../features/storage/useLedger'
import {repository} from '../features/storage/repository'
import { useStoredList } from '../utils/useStored'
import { today } from '../utils/date'


const monthLabel = (month: string) => `${Number(month.slice(5))}/${month.slice(0, 4)}`

interface CardProps {
  goal: Goal
  saved: number
  eta: string | null
  onSave: (goal: Goal,expected?:Goal) => Promise<boolean>
  onRemove: () => Promise<boolean>
}

function GoalCard({ goal, saved, eta, onSave, onRemove }: CardProps) {
  const [editing, setEditing] = useState<Goal|undefined>()
  const ratio = saved / goal.target
  const needed = monthlyNeeded({ ...goal, saved }, today())
  const late = goal.deadline && ratio < 1 && (goal.deadline < today() || (eta && eta > goal.deadline.slice(0, 7)))

  async function askRemove() {
    if (await confirmDialog({ title: 'Xóa mục tiêu', message: `Xóa "${goal.name}"?` })) onRemove()
  }

  if (editing) {
    return (
      <GoalForm
        initial={editing}
        onCancel={() => setEditing(undefined)}
        onSubmit={async values=>{const ok=await onSave({...editing,...values},editing);if(ok)setEditing(undefined);return ok}}
      />
    )
  }

  return (
    <section className="card stack">
      <div className="heading">
        <h2><Target size={18} aria-hidden="true" /> {goal.name}</h2>
        <div>
          <button type="button" className="remove" aria-label={`Sửa ${goal.name}`} onClick={() => setEditing(goal)}>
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
          <small>{eta ? `Với tốc độ hiện tại: đủ vào tháng ${monthLabel(eta)}` : 'Chưa đủ dữ liệu đóng góp để dự báo chính xác'}</small>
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
  const {doc}=useLedger()
  const opening=doc.data.opening
  const [error,setError]=useState('')
  const current = today().slice(0, 7)
  const history = savingsHistory(all, current, opening)
  const total = history.at(-1)?.total ?? opening
  const average = averageSaving(history, current)
  const thisMonth = history.find((r) => r.month === current)?.balance ?? 0
  const pool=doc.data.otherGoalCash??0
  const allocated = allocateGoals(goals.items, pool, null, current)
  const free = Math.max(0, pool - allocated.reduce((sum, a) => sum + a.saved, 0))

  async function changeOpening(value:number,expected:number|null){try{await repository.mutate('Số dư nhật ký đầu kỳ',d=>{if(d.opening!==expected)throw Error('Số dư đầu kỳ đã thay đổi.');d.opening=value});setError('');return true}catch(e){setError(e instanceof Error?e.message:'Không lưu được.');return false}}
 async function changePool(value:number,expected:number|null){try{await repository.mutate('Quỹ mục tiêu khác',d=>{if((d.otherGoalCash??null)!==expected)throw Error('Quỹ đã thay đổi.');d.otherGoalCash=value});setError('');return true}catch(e){setError(e instanceof Error?e.message:'Không lưu được.');return false}}

  const tiles = [
    ['Tổng theo nhật ký (ước tính)', formatCurrency(total)],
    ['Tiết kiệm tháng này', formatCurrency(thisMonth)],
    ['Trung bình 3 tháng gần nhất', average === null ? '—' : formatCurrency(average)],
    ['Quỹ riêng chưa phân bổ', formatCurrency(free)],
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
            <MoneySetting label="Quỹ mục tiêu khác (ngoài quỹ cưới và tiền thanh toán)" value={doc.data.otherGoalCash??null} onSave={changePool}/><small>Không tự phân bổ toàn bộ số dư nhật ký vào mục tiêu; chưa đủ dữ liệu để dự đoán tốc độ tiết kiệm.</small>
            <MoneySetting label="Số tiền có sẵn trước khi ghi sổ" value={opening} onSave={changeOpening}/>
            {history.length === 0 ? (
              <p className="empty">Thêm giao dịch thu và chi, số tiết kiệm sẽ tự được tính.</p>
            ) : (
              <div className="table-scroll"><table className="stats-table">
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
              </table></div>
            )}
          </section>
          <GoalForm onSubmit={(values) => goals.upsert({ ...values, id: crypto.randomUUID() })} />
        </div>
        <div>
          {error&&<p role="alert">{error}</p>}
          {goals.saveFailed && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
          {goals.items.length === 0 && <p className="card empty">Chưa có mục tiêu nào.</p>}
          {allocated.length > 1 && <p className="caption">Quỹ riêng đã xác nhận được chia lần lượt, mục tiêu có hạn gần nhất trước.</p>}
          {allocated.map(({ goal, saved, eta }) => (
            <GoalCard key={goal.id} goal={goal} saved={saved} eta={eta} onSave={goals.upsert} onRemove={() => goals.remove(goal.id)} />
          ))}
        </div>
      </div>
    </>
  )
}
