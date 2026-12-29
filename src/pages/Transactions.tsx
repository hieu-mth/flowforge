import { useState, type ChangeEvent } from 'react'
import type { Transaction } from '../types/transaction'
import { exportBackup, exportCsv, importBackup } from '../features/planning/backup'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { TransactionList } from '../features/transactions/TransactionList'
import { summarize } from '../features/transactions/calculations'
import { confirmDialog } from '../utils/confirmDialog'
import { formatCurrency } from '../utils/formatCurrency'

interface Props {
  all: Transaction[]
  visible: Transaction[]
  onSave: (transaction: Transaction) => void
  onRemove: (id: string) => void
}

export function Transactions({ all, visible, onSave, onRemove }: Props) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [allMonths, setAllMonths] = useState(false)
  const [editing, setEditing] = useState<Transaction>()

  const keyword = query.trim().toLocaleLowerCase('vi')
  const found = (allMonths ? all : visible).filter(
    (t) =>
      (type === 'all' || t.type === type) &&
      `${t.category} ${t.note ?? ''}`.toLocaleLowerCase('vi').includes(keyword),
  )
  const { income, expense } = summarize(found)

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    // Xóa lựa chọn để có thể chọn lại cùng một file
    input.value = ''
    if (!file) return
    const ok = await confirmDialog({
      title: 'Khôi phục dữ liệu',
      message: 'Toàn bộ dữ liệu hiện tại sẽ bị ghi đè.',
      confirmText: 'Khôi phục',
    })
    if (!ok) return
    try {
      importBackup(await file.text())
      location.reload()
    } catch {
      await confirmDialog({ title: 'Lỗi', message: 'Không đọc được file sao lưu.', confirmText: 'Đóng', hideCancel: true })
    }
  }

  return (
    <div className="layout">
      <div>
        {editing && (
          <TransactionForm
            key={editing.id}
            initial={editing}
            onCancel={() => setEditing(undefined)}
            onSubmit={(input) => {
              onSave({ ...input, id: editing.id })
              setEditing(undefined)
            }}
          />
        )}
        <section className="card stack">
          <h2>Tìm và lọc</h2>
          <input aria-label="Tìm kiếm" placeholder="Tìm theo danh mục, ghi chú" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="Loại" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">Cả thu và chi</option>
            <option value="expense">Chỉ khoản chi</option>
            <option value="income">Chỉ khoản thu</option>
          </select>
          <label className="check">
            <input type="checkbox" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} />
            Tất cả các tháng
          </label>
          <p className="caption">
            {found.length} giao dịch · Thu {formatCurrency(income)} · Chi {formatCurrency(expense)}
          </p>
        </section>
        <section className="card stack">
          <h2>Dữ liệu</h2>
          <button type="button" onClick={() => exportCsv(found)}>Xuất CSV (danh sách đang lọc)</button>
          <button type="button" onClick={exportBackup}>Sao lưu toàn bộ</button>
          <label>
            Khôi phục từ file sao lưu
            <input type="file" accept=".json,application/json" onChange={restore} />
          </label>
        </section>
      </div>
      <TransactionList transactions={found} onRemove={onRemove} onEdit={setEditing} />
    </div>
  )
}
