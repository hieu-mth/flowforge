import { formatCurrency } from '../../utils/formatCurrency'
import type { monthlyTotals } from './calculations'

const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 })

/** Biểu đồ cột thu/chi theo tháng */
export function TrendChart({ rows }: { rows: ReturnType<typeof monthlyTotals> }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]))

  return (
    <>
      <div className="legend">
        <span><i className="swatch income" />Thu</span>
        <span><i className="swatch expense" />Chi</span>
      </div>
      <div className="plot">
        <div className="axis" aria-hidden="true">
          <span>{compact.format(max)}</span>
          <span>{compact.format(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="columns">
          {rows.map((r) => (
            <div key={r.month}>
              <div className="pair">
                <div className="column income" style={{ height: `${(r.income / max) * 100}%` }} title={`Thu ${formatCurrency(r.income)}`} />
                <div className="column expense" style={{ height: `${(r.expense / max) * 100}%` }} title={`Chi ${formatCurrency(r.expense)}`} />
              </div>
              <small>T{Number(r.month.slice(5))}</small>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
