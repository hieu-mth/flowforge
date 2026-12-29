import { CalendarClock, ChartColumn, Landmark, ChevronLeft, ChevronRight, LayoutDashboard, Plus, ReceiptText, Target, Wallet, type LucideIcon } from 'lucide-react'
import { flushSync } from 'react-dom'
import { useRef, useState, useSyncExternalStore } from 'react'
import type { Transaction } from './types/transaction'
import { isTransaction } from './features/transactions/calculations'
import { TransactionForm } from './features/transactions/TransactionForm'
import { Finance } from './features/finance/Finance'
import { Dashboard } from './pages/Dashboard'
import { Goals } from './pages/Goals'
import { Plan } from './pages/Plan'
import { Statistics } from './pages/Statistics'
import { Transactions } from './pages/Transactions'
import { shiftMonth, today } from './utils/date'
import { useStoredList } from './utils/useStored'

const PAGES: [string, LucideIcon, string][] = [
  ['#/', Landmark, 'Tài chính'],
  ['#/dong-tien', LayoutDashboard, 'Tổng quan giao dịch'],
  ['#/giao-dich', ReceiptText, 'Giao dịch'],
  ['#/thong-ke', ChartColumn, 'Thống kê'],
  ['#/ke-hoach', CalendarClock, 'Định kỳ & hạn mức'],
  ['#/muc-tieu', Target, 'Tiết kiệm'],
]

function subscribe(onChange: () => void) {
  // Chuyển trang mượt bằng View Transitions nếu trình duyệt hỗ trợ
  const update = () => {
    if (document.startViewTransition) document.startViewTransition(() => flushSync(onChange))
    else onChange()
  }
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const page = PAGES.some(([path]) => path === hash) ? hash : '#/'
  const { items, upsert, remove, saveFailed } = useStoredList('flowforge.transactions', isTransaction)
  const [month, setMonth] = useState(() => today().slice(0, 7))
  const visible = items.filter((t) => t.date.startsWith(month))
  const [year, monthNumber] = month.split('-')

  const dialog = useRef<HTMLDialogElement>(null)
  const title = PAGES.find(([path]) => path === page)![2]

  function add(input: Omit<Transaction, 'id'>) {
    upsert({ ...input, id: crypto.randomUUID() })
    setMonth(input.date.slice(0, 7))
  }

  return (
    <div className="shell">
      <aside>
        <p className="brand"><span className="logo"><Wallet size={18} aria-hidden="true" /></span>FlowForge</p>
        <nav className="menu">
          {PAGES.map(([path, Icon, label]) => (
            <a key={path} href={path} aria-current={page === path ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
      </aside>
      <main>
      <header>
        <h1>{title}</h1>
        <div className="actions">
        {page !== '#/muc-tieu' && (
          <nav className="month" aria-label="Chọn tháng">
            <button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
            <span>Tháng {Number(monthNumber)}/{year}</span>
            <button type="button" aria-label="Tháng sau" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} aria-hidden="true" /></button>
          </nav>
        )}
        <button type="button" className="primary" onClick={() => dialog.current?.showModal()}><Plus size={18} aria-hidden="true" /> Thêm giao dịch</button>
        </div>
      </header>
      {saveFailed && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
      <div hidden={page !== '#/'}><Finance all={items} month={month} /></div>
      {page === '#/dong-tien' && <Dashboard all={items} month={month} />}
      {page === '#/giao-dich' && <Transactions all={items} visible={visible} onSave={upsert} onRemove={remove} />}
      {page === '#/thong-ke' && <Statistics all={items} month={month} />}
      {page === '#/ke-hoach' && <Plan month={month} visible={visible} onAdd={(input) => upsert({ ...input, id: crypto.randomUUID() })} />}
      {page === '#/muc-tieu' && <Goals all={items} />}
      </main>
      <dialog ref={dialog} {...{ closedby: 'any' }} aria-label="Thêm giao dịch">
        <TransactionForm
          onSubmit={(input) => {
            add(input)
            dialog.current?.close()
          }}
          onCancel={() => dialog.current?.close()}
        />
      </dialog>
    </div>
  )
}

export default App
