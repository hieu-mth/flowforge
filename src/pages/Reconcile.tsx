import {useState} from 'react'
import {CheckCircle2,Lock,Unlock,ArrowRight} from 'lucide-react'
import {useLedger} from '../features/storage/useLedger'
import {repository} from '../features/storage/repository'
import {calculateClose,closeMonth,reopenMonth} from '../features/finance/reconciliation'
import {MoneyInput} from '../features/transactions/MoneyInput'
import {formatCurrency as money} from '../utils/formatCurrency'
import {shiftMonth,today} from '../utils/date'
import {confirmDialog} from '../utils/confirmDialog'
export function Reconcile(){
 const {doc}=useLedger(),data=doc.data,current=today().slice(0,7)
 const [month,setMonth]=useState(shiftMonth(current,-1))
 const [opening,setOpening]=useState(0),[confirmed,setConfirmed]=useState(0)
 const [checked,setChecked]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
 const row=calculateClose(data,month,opening),existing=data.closes.find(c=>c.month===month)
 const latest=[...data.closes].sort((a,b)=>b.month.localeCompare(a.month))[0]
 async function run(reason:string,fn:()=>Promise<unknown>){setBusy(true);try{await fn();setNotice(reason);setChecked(false)}catch(e){setNotice(e instanceof Error?e.message:'Không thực hiện được.')}finally{setBusy(false)}}
 return <div className="layout">
  <section className="card stack"><h2><CheckCircle2 size={19}/> Đối soát số dư thực tế</h2><p className="caption">Chọn tháng đã kết thúc. Đối chiếu tiền thanh toán thực tế (không cộng quỹ cưới/vàng hai lần). Không tự tạo chênh lệch giả.</p>
   <label className="field">Tháng đối soát<input type="month" value={month} max={shiftMonth(current,-1)} onChange={e=>{if(e.target.value){setMonth(e.target.value);setChecked(false)}}}/></label>
   <label className="field">Số dư đầu kỳ {row.previous?'(từ tháng trước đã chốt)':''}{row.previous?<strong>{money(row.opening)}</strong>:<MoneyInput label="Số dư đầu kỳ đối soát" value={opening} onChange={v=>{setOpening(v);setChecked(false)}}/>}</label>
   <div className="finance-summary"><span>Thu đã ghi</span><b>{money(row.income)}</b><span>Chi đã ghi</span><b>{money(row.expense)}</b><span>Số dư dự tính</span><b>{money(row.expected)}</b></div>
   <label className="field">Số dư thực tế đã đối chiếu<MoneyInput label="Số dư thực tế cuối kỳ" value={confirmed} onChange={v=>{setConfirmed(v);setChecked(false)}}/></label>
   <p className={'finance-note '+(confirmed!==row.expected?'warning':'')}>Chênh lệch: {money(confirmed-row.expected)} {confirmed!==row.expected?'· Kiểm tra nhật ký trước khi chốt.':'· Khớp sổ.'}</p>
   <label className="check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> Đã đối chiếu số dư với tài khoản/thực tế</label>
   <button className="primary" disabled={busy||!checked||!!existing||month>=current||confirmed!==row.expected} onClick={()=>void run('Đã khóa tháng '+month,()=>repository.mutate('Chốt tháng '+month,d=>{closeMonth(d,month,opening,confirmed,current)},doc.revision))}><Lock size={17}/> Khóa tháng đã chốt</button>
   {existing&&<small>Tháng này đã khóa: {money(existing.closing)}. Chỉ mở khóa có xác nhận mới được sửa giao dịch.</small>}
   {notice&&<p role="status" className="finance-note">{notice}</p>}
  </section>
  <section className="card stack"><h2><Lock size={19}/> Các kỳ đã chốt</h2>{data.closes.length===0?<p className="empty">Chưa chốt tháng nào.</p>:[...data.closes].sort((a,b)=>b.month.localeCompare(a.month)).map(c=><div className="item" key={c.month}><div className="grow"><strong>{c.month}</strong><small>Đầu {money(c.opening)} · cuối {money(c.closing)}</small></div>{latest?.month===c.month&&<button disabled={busy} aria-label={'Mở khóa '+c.month} onClick={async()=>{if(await confirmDialog({title:'Mở khóa tháng',message:'Cho phép sửa lại giao dịch của kỳ này. Bản trước vẫn nằm trong lịch sử.',confirmText:'Mở khóa'}))await run('Đã mở khóa '+c.month,()=>repository.mutate('Mở khóa '+c.month,d=>reopenMonth(d,c.month),doc.revision))}}><Unlock size={16}/></button>}</div>)}
   {latest&&data.plan&&<><p className="caption">Chuyển tiền thanh toán đã đối soát sang tháng sau. Số dư thẻ, quỹ cưới và vàng đầu kỳ vẫn phải kiểm tra riêng.</p><button disabled={busy} onClick={async()=>{if(await confirmDialog({title:'Chuyển mốc dự phóng',message:'Dùng số dư thực tế đã chốt làm tiền thanh toán đầu kỳ mới. Đặt lại giảm chi một lần tháng đầu về 0; cần xác nhận lại dư nợ thẻ và quỹ cưới. Không thay đổi lịch sử giao dịch.',confirmText:'Cập nhật mốc'}))await run('Đã cập nhật mốc dự phóng.',()=>repository.mutate('Chuyển mốc dự phóng',d=>{if(!d.plan)throw Error('Không có kế hoạch.');const next=shiftMonth(latest.month,1);if(d.plan.weddingDate&&d.plan.weddingDate.slice(0,7)<next)throw Error('Ngày cưới trước mốc mới; hãy quyết định lại ngày trong mục Cưới & vàng trước.');d.plan={...d.plan,startMonth:next,workingOpeningCash:latest.closing,cardVerified:false,openingNeedsReview:true,firstFixedReduction:0,firstFlexibleReduction:0}},doc.revision))}}><ArrowRight size={16}/> Dùng số dư cho tháng sau</button><a href="#/chi-phi">Kiểm tra giả định đầu kỳ →</a></>}
  </section>
 </div>
}
