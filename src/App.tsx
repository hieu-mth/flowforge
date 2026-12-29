import { ArrowLeftRight, CalendarClock, CalendarRange, ChartPie, ChevronLeft, ChevronRight, CreditCard, DatabaseBackup, Lock, Gem, LayoutDashboard, Plus, ReceiptText, ShieldCheck, SlidersHorizontal, Target, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Transaction } from './types/transaction'
import { isTransaction } from './features/transactions/calculations'
import { TransactionForm } from './features/transactions/TransactionForm'
import { Finance, type FinanceTab } from './features/finance/Finance'
import {DataCenter} from './features/storage/DataCenter'
import {Reconcile} from './pages/Reconcile'
import { Dashboard } from './pages/Dashboard'
import { Goals } from './pages/Goals'
import { Plan } from './pages/Plan'
import { Statistics } from './pages/Statistics'
import { Transactions } from './pages/Transactions'
import { shiftMonth, today } from './utils/date'
import { useStoredList } from './utils/useStored'

type Page = { path: string; icon: LucideIcon; label: string; subtitle: string; tab?: FinanceTab }
const FINANCE: Page[] = [
  {path:'#/', icon:LayoutDashboard, label:'Tổng quan tài chính', subtitle:'Tài sản, nghĩa vụ và tiến độ mục tiêu', tab:'overview'},
  {path:'#/chi-phi', icon:SlidersHorizontal, label:'Ngân sách chi phí', subtitle:'Theo dõi trần, thực chi và cơ hội tiết kiệm', tab:'budget'},
  {path:'#/no', icon:CreditCard, label:'Nợ & khoản vay', subtitle:'Quản lý hạn trả và ưu tiên giảm lãi suất', tab:'debt'},
  {path:'#/du-bao', icon:CalendarRange, label:'Dự báo dòng tiền', subtitle:'Phân bổ thu nhập theo tháng và nhìn trước rủi ro', tab:'months'},
  {path:'#/cuoi-vang', icon:Gem, label:'Cưới & vàng', subtitle:'Ngân sách mục tiêu và tiến độ mua vàng', tab:'wedding'},
]
const ACTUAL: Page[] = [
  {path:'#/giao-dich', icon:ReceiptText, label:'Giao dịch', subtitle:'Nhật ký thu chi đã ghi nhận'},
  {path:'#/dong-tien', icon:ArrowLeftRight, label:'Dòng tiền thực tế', subtitle:'Đối chiếu thu nhập, chi tiêu và số dư'},
  {path:'#/doi-soat', icon:Lock, label:'Đối soát & chốt tháng', subtitle:'Kiểm tra số dư và khóa kỳ đã hoàn thành'},
  {path:'#/ke-hoach', icon:CalendarClock, label:'Định kỳ & hạn mức', subtitle:'Khoản định kỳ và hạn mức của nhật ký giao dịch'},
  {path:'#/muc-tieu', icon:Target, label:'Mục tiêu khác', subtitle:'Theo dõi các mục tiêu tiết kiệm'},
]
const DATA: Page[] = [{path:'#/du-lieu', icon:DatabaseBackup, label:'Dữ liệu & sao lưu', subtitle:'Quản lý bản sao riêng tư trên thiết bị',tab:'data'}]
const GROUPS = [{label:'KẾ HOẠCH TÀI CHÍNH', pages:FINANCE},{label:'THỰC TẾ',pages:ACTUAL},{label:'HỆ THỐNG',pages:DATA}]
const PAGES=[...GROUPS.flatMap(g=>g.pages),{path:'#/thong-ke',icon:ChartPie,label:'Thống kê',subtitle:'Phân tích thói quen chi tiêu'} as Page]
function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange',onChange)
}
function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const page = PAGES.find(p=>p.path===hash)??FINANCE[0]
  const { items, upsert, remove, saveFailed,error } = useStoredList('flowforge.transactions', isTransaction)
  const [month, setMonth] = useState(() => today().slice(0, 7))
  const [transactionOpen,setTransactionOpen]=useState(false)
  const visible = items.filter((t) => t.date.startsWith(month))
  const actual=items.filter(t=>t.date<=today())
  const [year, monthNumber] = month.split('-')
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(()=>{window.scrollTo(0,0)},[page.path])
  useEffect(()=>{if(transactionOpen&&!dialog.current?.open)dialog.current?.showModal()},[transactionOpen])
  async function add(input: Omit<Transaction, 'id'>) {
    const ok=await upsert({ ...input, id: crypto.randomUUID() });if(ok)setMonth(input.date.slice(0, 7));return ok
  }
  function goFinance(tab:FinanceTab){const target=PAGES.find(p=>p.tab===tab);if(target)location.hash=target.path}
  function closeTransaction(){dialog.current?.close();setTransactionOpen(false)}
  const PageIcon=page.icon
  const hasMonth=!['#/muc-tieu','#/no','#/du-bao','#/cuoi-vang','#/du-lieu','#/doi-soat'].includes(page.path)
  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#/"><span className="logo"><Wallet size={20} aria-hidden="true" /></span><span>FlowForge<small>PERSONAL FINANCE</small></span></a>
        <nav className="menu" aria-label="Điều hướng chính">
          {GROUPS.map(group=><div className="menu-group" key={group.label}><p>{group.label}</p>{group.pages.map(({path,icon:Icon,label})=>(
            <a key={path} href={path} aria-current={page.path===path||(page.path==='#/thong-ke'&&path==='#/dong-tien')?'page':undefined}><Icon size={18} aria-hidden="true"/><span>{label}</span></a>
          ))}</div>)}
        </nav>
        <div className="sidebar-footer"><ShieldCheck size={18}/><div><strong>Dữ liệu riêng tư</strong><small>Lưu trên thiết bị</small></div></div>
      </aside>
      <div className="mobile-nav">
        <a className="brand" href="#/"><span className="logo"><Wallet size={18}/></span><span>FlowForge</span></a>
        <select aria-label="Đi tới trang" value={page.path==='#/thong-ke'?'#/dong-tien':page.path} onChange={e=>location.hash=e.target.value}>{GROUPS.map(g=><optgroup key={g.label} label={g.label}>{g.pages.map(p=><option key={p.path} value={p.path}>{p.label}</option>)}</optgroup>)}</select>
      </div>
      <main>
        <header className="page-header">
          <div className="page-title"><span className="page-icon"><PageIcon size={22}/></span><div><h1>{page.label}</h1><p>{page.subtitle}</p></div></div>
          <div className="actions">
          {hasMonth && <nav className="month" aria-label="Chọn tháng">
              <button type="button" aria-label="Tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
              <label className="month-picker"><span>{String(monthNumber).padStart(2,'0')}/{year}</span><input aria-label="Đến tháng" type="month" value={month} onChange={e=>{if(/^20\d{2}-(0[1-9]|1[0-2])$/.test(e.target.value))setMonth(e.target.value)}}/></label>
              <button type="button" aria-label="Tháng sau" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} aria-hidden="true" /></button>
              {month!==today().slice(0,7)&&<button type="button" className="today-button" onClick={()=>setMonth(today().slice(0,7))}>Hiện tại</button>}
            </nav>}
            <button type="button" className="primary add-transaction" onClick={()=>setTransactionOpen(true)}><Plus size={18} aria-hidden="true" /> Thêm giao dịch</button>
          </div>
        </header>
        {saveFailed && <p role="alert" className="finance-note warning">{error}</p>}
        <div hidden={!page.tab}><Finance all={actual} month={month} tab={page.tab??'overview'} visible={!!page.tab} onNavigate={goFinance}/></div>
        {page.path==='#/du-lieu'&&<DataCenter/>}
        {page.path==='#/doi-soat'&&<Reconcile/>}
        {page.path==='#/dong-tien'&&<Dashboard all={actual} month={month}/>}
        {page.path==='#/giao-dich'&&<Transactions all={items} visible={visible} onSave={upsert} onRemove={remove}/>}
        {page.path==='#/thong-ke'&&<Statistics all={actual} month={month}/>}
        {page.path==='#/ke-hoach'&&<Plan month={month} visible={visible} onAdd={input=>upsert({...input,id:crypto.randomUUID()})}/>}
        {page.path==='#/muc-tieu'&&<Goals all={actual}/>}
      </main>
      <dialog ref={dialog} {...{closedby:'any'}} aria-label="Thêm giao dịch" onClose={()=>setTransactionOpen(false)}>
        {transactionOpen&&<TransactionForm onSubmit={async input=>{const ok=await add(input);if(ok)closeTransaction();return ok}} onCancel={closeTransaction}/>}
      </dialog>
    </div>
  )
}
export default App
