import { Check, Trash2 } from 'lucide-react'
import {useEffect,useRef,useState,type SubmitEvent} from 'react'
import type { Transaction } from '../types/transaction'
import {dueDate,isRecurring,type Recurring} from '../features/planning/models'
import {today} from '../utils/date'
import {useLedger} from '../features/storage/useLedger'
import {budgetReport,recurringBudget} from '../features/finance/overview'
import { Budget } from '../features/transactions/Budget'
import { MoneyInput } from '../features/transactions/MoneyInput'
import { CATEGORIES } from '../features/transactions/categories'
import { CategoryIcon } from '../features/transactions/CategoryIcon'
import { summarize } from '../features/transactions/calculations'
import { confirmDialog } from '../utils/confirmDialog'
import { formatCurrency } from '../utils/formatCurrency'
import { useStoredList } from '../utils/useStored'

interface Props {
  month: string
  visible: Transaction[]
  onAdd: (input: Omit<Transaction, 'id'>) => Promise<boolean>
}

export function Plan({ month, visible, onAdd }: Props) {
  const {doc}=useLedger()
  const budgets=doc.data.plan?.budgets??[]
  const recurrenceCategories=[...new Set([...CATEGORIES.expense,...budgets.map(b=>b.name)])]
  const recurring = useStoredList('flowforge.recurring', isRecurring)

  const [record,setRecord]=useState<Recurring|null>(null)
  const [recordDate,setRecordDate]=useState(today())
  const [recordAmount,setRecordAmount]=useState(0)
  const [busy,setBusy]=useState(false)
  const recordDialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{if(record&&!recordDialog.current?.open)recordDialog.current?.showModal()},[record])
  const [name, setName] = useState('')
  const [category, setCategory] = useState(CATEGORIES.expense[0])
  const [amount, setAmount] = useState(0)
  const [day, setDay] = useState(1)
  const valid = name.trim() !== '' && amount > 0 && Number.isInteger(day) && day >= 1 && day <= 31

  async function addRecurring(event: SubmitEvent) {
    event.preventDefault()
    if (!valid||busy) return
    setBusy(true);try{if(!await recurring.upsert({ id: crypto.randomUUID(), name: name.trim(), category, budgetId:budgets.find(b=>b.name===category)?.id, amount, day }))return}finally{setBusy(false)}
    setName('')
    setAmount(0)
  }

  return (
    <div className="layout">
      <div>
        <Budget month={month} spent={doc.data.plan?budgetReport(doc.data.plan.budgets,visible.filter(t=>t.date<=today()),month).matched:summarize(visible.filter(t=>t.date<=today())).expense} />
        <section className="card stack"><h2>Hạn mức theo danh mục</h2><p className="caption">Một nguồn ngân sách duy nhất tại Kế hoạch tài chính. Chi định kỳ chỉ tạo giao dịch khi xác nhận đã thanh toán; để phản ánh trong dự báo, đưa các khoản này vào ngân sách chi phí, không tạo thêm ngân sách thứ hai.</p><a href="#/chi-phi">Mở ngân sách chi phí →</a>{!doc.data.plan&&doc.data.limits.length>0&&<details><summary>Hạn mức cũ · {doc.data.limits.length} mục (tham chiếu)</summary>{doc.data.limits.map(l=><div key={l.id} className="heading"><span>{l.id}</span><b>{formatCurrency(l.limit)}</b></div>)}</details>}</section>
      </div>
      <div>
        <section className="card">
          <h2>Khoản chi định kỳ</h2>
          {recurring.items.length === 0 && <p className="empty">Thêm tiền nhà, điện, internet… để khỏi quên.</p>}
          <ul>
            {recurring.items.map((r) => {
              const paid = visible.some((t) => t.recurringId === r.id&&t.type==='expense')
              return (
                <li className="item" key={r.id}>
                  <span className="icon"><CategoryIcon category={r.category} /></span>
                  <div className="grow">
                    {r.name}
                    <small>Ngày {r.day} · {formatCurrency(r.amount)} · {recurringBudget(budgets,r)?.name??r.category}</small>
                  </div>
                  <button
                    type="button"
                    disabled={paid||month>today().slice(0,7)}
                    onClick={()=>{setRecordAmount(r.amount);setRecordDate(month===today().slice(0,7)?today():dueDate(month,r.day));setRecord(r)}}
                  >
                    {paid ? <><Check size={16} aria-hidden="true" /> Đã ghi</> : 'Ghi nhận'}
                  </button>
                  <button type="button" className="remove" aria-label={`Xóa ${r.name}`} onClick={async () => {
                    if (await confirmDialog({ title: 'Xóa khoản định kỳ', message: `Xóa ${r.name}?` })) recurring.remove(r.id)
                  }}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        <form className="card stack" onSubmit={addRecurring}>
          <h2>Thêm khoản định kỳ</h2>
          <input aria-label="Tên khoản" placeholder="Tên khoản (vd: Tiền nhà)" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <select aria-label="Danh mục" value={category} onChange={(e) => setCategory(e.target.value)}>
            {recurrenceCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <MoneyInput label="Số tiền" value={amount} onChange={setAmount} />
          <label>
            Ngày đến hạn trong tháng
            <input type="number" min={1} max={31} value={day || ''} onChange={(e) => setDay(Number(e.target.value))} />
          </label>
          <button type="submit" className="primary" disabled={!valid||busy}>Thêm</button>
        </form>
        {recurring.saveFailed && <p role="alert">Không lưu được dữ liệu vào trình duyệt.</p>}
      </div>
      <dialog ref={recordDialog} aria-label="Ghi khoản định kỳ" onClose={()=>setRecord(null)}>{record&&<form className="card stack" onSubmit={async e=>{e.preventDefault();if(busy||recordDate>today()||recordDate.slice(0,7)!==month||recordAmount<=0)return;setBusy(true);try{if(await onAdd({type:'expense',amount:recordAmount,category:recurringBudget(budgets,record)?.name??record.category,budgetId:record.budgetId??recurringBudget(budgets,record)?.id,date:recordDate,note:record.name,recurringId:record.id})){recordDialog.current?.close();setRecord(null)}}finally{setBusy(false)}}}><h2>Ghi nhận {record.name}</h2><small>Chỉ ghi sau khi đã thanh toán thật; ngày đến hạn không tự động thành ngày trả.</small><label className="field">Ngày thực trả<input type="date" value={recordDate} max={today()} required onChange={e=>setRecordDate(e.target.value)}/></label><MoneyInput label="Số tiền thực trả" value={recordAmount} onChange={setRecordAmount}/><button type="submit" className="primary" disabled={busy||recordAmount<=0||recordDate.slice(0,7)!==month||recordDate>today()}>Ghi khoản chi</button><button type="button" disabled={busy} onClick={()=>recordDialog.current?.close()}>Hủy</button></form>}</dialog>
    </div>
  )
}
