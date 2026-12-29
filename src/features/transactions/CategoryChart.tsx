import { formatCurrency } from '../../utils/formatCurrency'
import { CategoryIcon } from './CategoryIcon'

export function CategoryChart({ data }: { data: [string, number][] }) {
  const total = data.reduce((sum, [, amount]) => sum + amount, 0)

  return (
    <section className="card">
      <h2>Chi theo danh mục</h2>
      {data.length === 0 && <p className="empty">Chưa có khoản chi nào.</p>}
      <ul>
        {data.map(([category, amount]) => {
          const percent = (amount / total) * 100
          return (
            <li className="item" key={category}>
              <span className="icon"><CategoryIcon category={category} /></span>
              <div className="grow">
                <div className="heading">
                  <span>{category} <small>{percent.toFixed(0)}%</small></span>
                  <span className="number">{formatCurrency(amount)}</span>
                </div>
                <div className="track">
                  <div className="bar" style={{ width: `${percent}%` }} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
