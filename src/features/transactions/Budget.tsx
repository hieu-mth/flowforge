import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { formatCurrency } from '../../utils/formatCurrency'
import { MoneyInput } from './MoneyInput'

const STORAGE_KEY = 'flowforge.budget'

function load(): number {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY))
    return Number.isSafeInteger(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

/** Ngân sách chi dùng chung cho mọi tháng */
export function Budget({ spent }: { spent: number }) {
  const [budget, setBudget] = useState(load)
  const over = budget > 0 && spent > budget

  function change(value: number) {
    setBudget(value)
    try {
      localStorage.setItem(STORAGE_KEY, String(value))
    } catch {
      // Không lưu được thì vẫn dùng giá trị trong phiên hiện tại
    }
  }

  return (
    <section className="card">
      <div className="heading">
        <h2>Ngân sách mỗi tháng</h2>
        <MoneyInput className="budget-input" label="Ngân sách mỗi tháng" value={budget} onChange={change} />
      </div>
      {budget === 0 ? (
        <p className="empty">Nhập hạn mức để theo dõi mức chi.</p>
      ) : (
        <>
          <div className="track">
            <div className={over ? 'bar over' : 'bar'} style={{ width: `${Math.min(spent / budget, 1) * 100}%` }} />
          </div>
          <p className="caption">
            {over
              ? <><TriangleAlert size={14} aria-hidden="true" /> Vượt ngân sách {formatCurrency(spent - budget)}</>
              : `Còn lại ${formatCurrency(budget - spent)}`}
          </p>
        </>
      )}
    </section>
  )
}
