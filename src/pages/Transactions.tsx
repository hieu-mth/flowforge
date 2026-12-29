import { ArrowDownToLine, ArrowDownLeft, ArrowUpRight, DatabaseBackup, Search, Wallet } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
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
const PAGE_SIZE=40
export function Transactions({ all, visible, onSave, onRemove }: Props) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [category,setCategory]=useState('')
  const [allMonths, setAllMonths] = useState(false)
  const [page,setPage]=useState(0)
  const [editing, setEditing] = useState<Transaction>()
  const editor=useRef<HTMLDialogElement>(null)
  const keyword = query.trim().toLocaleLowerCase('vi')
  const base=allMonths?all:visible
  const categories=[...new Set(base.map(t=>t.category))].sort((a,b)=>a.localeCompare(b,'vi'))
  const found = base.filter(t=>(type==='all'||t.type===type)&&(!category||t.category===category)&&`${t.category} ${t.note??''} ${t.date}`.toLocaleLowerCase('vi').includes(keyword)).sort((a,b)=>b.date.localeCompare(a.date))
  const { income, expense, balance } = summarize(found)
  const count=Math.max(1,Math.ceil(found.length/PAGE_SIZE)),current=Math.min(page,count-1)
  useEffect(()=>{if(editing&&!editor.current?.open)editor.current?.showModal()},[editing])
  function closeEditor(){editor.current?.close();setEditing(undefined)}
  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input=event.target,file=input.files?.[0];input.value='';if(!file)return
    const ok=await confirmDialog({title:'Khôi phục dữ liệu',message:'Dữ liệu hiện tại sẽ bị thay thế theo nội dung bản sao lưu. Hãy sao lưu trước nếu cần.',confirmText:'Khôi phục'})
    if(!ok)return
    try{if(file.size>10_000_000)throw Error('large file');importBackup(await file.text());location.reload()}
    catch{await confirmDialog({title:'Lỗi',message:'Không đọc được file sao lưu. Dữ liệu không được thay thế bằng file không hợp lệ.',confirmText:'Đóng',hideCancel:true})}
  }
  return <>
    <div className="finance-metrics">
      {[['Tổng thu đang lọc',income,ArrowDownLeft],['Tổng chi đang lọc',expense,ArrowUpRight],['Số dư đang lọc',balance,Wallet]].map(([label,value,Icon])=>{
        const Component=Icon as typeof Wallet
        return <div className="card finance-metric" key={String(label)}><div className="metric-heading"><small>{String(label)}</small><span className="metric-icon"><Component size={19}/></span></div><strong>{formatCurrency(Number(value))}</strong><small>{found.length} giao dịch phù hợp</small></div>
      })}
    </div>
    <section className="card transaction-filters">
      <div className="heading"><h2><Search size={18}/> Bộ lọc giao dịch</h2><button type="button" className="text-action" onClick={()=>{setQuery('');setType('all');setCategory('');setAllMonths(false);setPage(0)}}>Đặt lại</button></div>
      <div className="filter-bar transaction-filter-bar">
        <input aria-label="Tìm kiếm" placeholder="Tìm tên, ghi chú hoặc ngày..." value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>
        <select aria-label="Loại" value={type} onChange={e=>{setType(e.target.value);setPage(0)}}><option value="all">Cả thu và chi</option><option value="expense">Chỉ khoản chi</option><option value="income">Chỉ khoản thu</option></select>
        <select aria-label="Danh mục" value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="">Tất cả danh mục</option>{[...new Set([...categories,...(category?[category]:[])])].map(c=><option key={c}>{c}</option>)}</select>
        <label className="check"><input type="checkbox" checked={allMonths} onChange={e=>{setAllMonths(e.target.checked);setCategory('');setPage(0)}}/> Tất cả các tháng</label>
      </div>
      <div className="heading"><small>{found.length} kết quả</small><button type="button" disabled={!found.length} onClick={()=>exportCsv(found)}><ArrowDownToLine size={16}/> Xuất CSV</button></div>
    </section>
    <TransactionList title={'Nhật ký giao dịch · '+found.length+' mục'} transactions={found.slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE)} onRemove={onRemove} onEdit={setEditing}/>
    {count>1&&<div className="pagination"><button disabled={current===0} onClick={()=>setPage(current-1)}>Trước</button><span>Trang {current+1}/{count}</span><button disabled={current===count-1} onClick={()=>setPage(current+1)}>Sau</button></div>}
    <details className="card backup-details"><summary><DatabaseBackup size={17}/> Sao lưu / khôi phục toàn bộ dữ liệu</summary><p className="caption">Bao gồm nhật ký và kế hoạch đã lưu. Không tải lên máy chủ.</p><div className="finance-toolbar"><button type="button" onClick={()=>{try{exportBackup()}catch{void confirmDialog({title:'Lỗi sao lưu',message:'Không đọc được dữ liệu đã lưu. Kiểm tra kế hoạch trước khi thử lại.',confirmText:'Đóng',hideCancel:true})}}}>Sao lưu toàn bộ</button><label className="file-action">Khôi phục từ file<input type="file" accept=".json,application/json" onChange={restore}/></label></div></details>
    <dialog ref={editor} aria-label="Sửa giao dịch" onClose={()=>setEditing(undefined)}>
      {editing&&<TransactionForm key={editing.id} initial={editing} onCancel={closeEditor} onSubmit={input=>{onSave({...input,id:editing.id});closeEditor()}}/>}
    </dialog>
  </>
}
