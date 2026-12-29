import { useState, type SubmitEvent } from 'react'
import { MoneyInput } from '../transactions/MoneyInput'
import { today } from '../../utils/date'
import type { Goal } from './models'

interface Props {
  initial?: Goal
  onSubmit: (values: Pick<Goal, 'name' | 'target' | 'deadline'>) => void
  onCancel?: () => void
}

export function GoalForm({ initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [target, setTarget] = useState(initial?.target ?? 0)
  const [deadline, setDeadline] = useState(initial?.deadline ?? '')
  const valid = name.trim() !== '' && target > 0

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    onSubmit({ name: name.trim(), target, deadline: deadline || undefined })
    if (initial) return
    setName('')
    setTarget(0)
    setDeadline('')
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <h2>{initial ? 'Sửa mục tiêu' : 'Mục tiêu mới'}</h2>
      <input aria-label="Tên mục tiêu" placeholder="Vd: Mua laptop" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      <MoneyInput label="Số tiền cần đạt" value={target} onChange={setTarget} />
      <label>
        Thời hạn (không bắt buộc)
        {/* Khi sửa, không ép min để giữ được mục tiêu đã quá hạn */}
        <input type="date" min={initial ? undefined : today()} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </label>
      <button type="submit" className="primary" disabled={!valid}>
        {initial ? 'Lưu thay đổi' : 'Tạo mục tiêu'}
      </button>
      {onCancel && <button type="button" onClick={onCancel}>Hủy</button>}
    </form>
  )
}
