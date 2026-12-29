import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ArrowDownToLine, ArrowRight, CalendarRange, CheckCircle2, CircleAlert, CreditCard, Gem, Landmark, ListChecks, PiggyBank, Plus, ShieldCheck, SlidersHorizontal, Trash2, Upload, Wallet, TrendingUp, Clock, Save, RotateCcw } from 'lucide-react'
import { blankPlan, budgetTotals, billPaidAmount, billRemaining, forecast, isFinancePlan, PLAN_KEY, persistPlan, readPlan, type FinancePlan, type Bill, type BudgetLine, type WeddingLine, type GoldPurchase } from './model'
import { ForecastChart } from './ForecastChart'
import { budgetReport, debtReport } from './overview'
import { MoneyInput } from '../transactions/MoneyInput'
import { formatCurrency as money } from '../../utils/formatCurrency'
import { today } from '../../utils/date'
import type { Transaction } from '../../types/transaction'
import { summarize } from '../transactions/calculations'
import { confirmDialog } from '../../utils/confirmDialog'

const monthLabel=(m: string|null)=>m?m.slice(5)+'/'+m.slice(0,4):'Chưa xác định'
const dateLabel=(d: string)=>d?d.split('-').reverse().join('/'):'Chưa xác định'
const uuid=()=>crypto.randomUUID()
export type FinanceTab='overview'|'budget'|'debt'|'months'|'wedding'|'data'

function MoneyField({label,value,onChange,help}:{label:string;value:number;onChange:(n:number)=>void;help?:string}){
 return <label className="field"><span>{label}</span><MoneyInput label={label} value={value} onChange={onChange}/>{help&&<small>{help}</small>}</label>
}
function TextField({label,value,onChange,type='text'}:{label:string;value:string;onChange:(s:string)=>void;type?:string}){
 return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)}/></label>
}
function UnitField({label,value,onChange,max=1000,step=1}:{label:string;value:number;onChange:(n:number)=>void;max?:number;step?:number}){
 return <label className="field"><span>{label}</span><input type="number" min="0" max={max} step={step} value={value} onChange={e=>onChange(Math.min(max,Math.max(0,Number(e.target.value)||0)))}/></label>
}
function Metric({title,value,detail,kind='',icon,onClick}:{title:string;value:string;detail:string;kind?:string;icon?:ReactNode;onClick?:()=>void}){
 const body=<><div className="metric-heading"><small>{title}</small>{icon&&<span className="metric-icon">{icon}</span>}</div><strong>{value}</strong><small>{detail}</small></>
 return onClick?<button type="button" className={'card finance-metric metric-link '+kind} onClick={onClick}>{body}</button>:<div className={'card finance-metric '+kind}>{body}</div>
}
function Section({title,icon,children}:{title:string;icon?:ReactNode;children:ReactNode}){
 return <section className="card finance-section"><h2>{icon}{title}</h2>{children}</section>
}
function removeButton(label:string,action:()=>void){return <button className="remove" type="button" aria-label={label} onClick={async()=>{if(await confirmDialog({title:label,message:'Xóa mục này khỏi bản nháp? Chọn Lưu kế hoạch để áp dụng.',confirmText:'Xóa'}))action()}}><Trash2 size={16}/></button>}
function download(p:FinancePlan){
 const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='flowforge-ke-hoach-rieng-tu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function Finance({all,month,tab,onNavigate}:{all:Transaction[];month:string;tab:FinanceTab;onNavigate:(tab:FinanceTab)=>void}){
 const [initial]=useState(()=>{let raw:string|null=null;try{raw=localStorage.getItem(PLAN_KEY);return {data:readPlan(),raw,error:''}}catch{return {data:null,raw,error:'Không đọc được kế hoạch đã lưu. Hãy khôi phục từ bản sao; dữ liệu cũ chưa bị ghi đè.'}}})
 const baseline=useRef(initial.raw)
 const [p,setPlan]=useState<FinancePlan|null>(initial.data)
 const [saved,setSaved]=useState(initial.data?JSON.stringify(initial.data):'')
 const [billFilter,setBillFilter]=useState<'open'|'all'|'paid'>('all')
 const [lenderFilter,setLenderFilter]=useState('')
 const [billSearch,setBillSearch]=useState('')
 const [range,setRange]=useState(12)
 const [focusedMonth,setFocusedMonth]=useState('')
 const [notice,setNotice]=useState(initial.error)
 const [importing,setImporting]=useState(false)
 const dirty=p!==null&&JSON.stringify(p)!==saved
 useEffect(()=>{const changed=(e:StorageEvent)=>{if(e.key===PLAN_KEY||e.key===null)setNotice('Dữ liệu kế hoạch đã thay đổi ở tab khác. Hãy tải lại trang; nếu đang sửa, tải bản sao trước.')};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed)},[])
 useEffect(()=>{
  if(!dirty)return
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 function set<K extends keyof FinancePlan>(key:K,value:FinancePlan[K]){setPlan(old=>old?{...old,[key]:value}:old);setNotice('')}
 function save(value=p){
  if(!value||!isFinancePlan(value)){setNotice('Kiểm tra lại tên, ngày, số tiền và các khoản trùng trước khi lưu.');return false}
  try{const json=persistPlan(localStorage,baseline.current,value);baseline.current=json;setSaved(json);setPlan(value);setNotice('Đã lưu kế hoạch trên trình duyệt này.');return true}
  catch(error){setNotice(error instanceof Error&&error.message==='conflict'?'Kế hoạch đã thay đổi ở tab khác. Tải bản sao bản đang sửa rồi tải lại trang trước khi lưu tiếp.':'Không lưu được. Hãy tải bản sao trước khi đóng trang.');return false}
 }
 async function restore(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  setImporting(true)
  try{
   if(file.size>2_000_000)throw Error()
   const raw:unknown=JSON.parse(await file.text())
   if(!isFinancePlan(raw))throw Error()
   if((p||initial.error)&&!await confirmDialog({title:'Nhập kế hoạch tài chính',message:'Thay thế kế hoạch đang có? Giao dịch thực tế không bị thay đổi.',confirmText:'Thay thế'}))return
   if(save(raw))onNavigate('overview')
  }catch{setNotice('File không hợp lệ hoặc không đúng định dạng kế hoạch FlowForge. Dữ liệu cũ được giữ nguyên.')}
  finally{setImporting(false)}
 }
 const importer=<label className="file-action"><Upload size={16}/> Nhập kế hoạch JSON<input disabled={importing} type="file" accept="application/json,.json" onChange={restore}/></label>
 if(!p)return <Section title="Bắt đầu quản lý tài chính" icon={<Landmark size={20}/>}>
   <p>Nhập file kế hoạch riêng tư đã chuẩn bị hoặc tạo kế hoạch mới. Giao dịch đã lưu không bị thay đổi.</p>
   <div className="finance-toolbar">{importer}<button type="button" className="primary" onClick={()=>{setPlan(blankPlan(today()));onNavigate('budget')}}><Plus size={16}/> Tạo kế hoạch mới</button></div>
   {notice&&<p role="status" className="finance-note">{notice}</p>}
   <p className="caption"><ShieldCheck size={16}/> Dữ liệu lưu tại trình duyệt, không gửi lên máy chủ. Hãy sao lưu định kỳ; dữ liệu không tự đồng bộ giữa các thiết bị.</p>
 </Section>
 // Do not calculate an invalid draft (e.g. blank date while editing).
 const valid=isFinancePlan(p)
 const f=valid?forecast(p):null
 const actualRows=all.filter(t=>t.date.startsWith(month))
 const actual=summarize(actualRows)
 const report=budgetReport(p.budgets,all,month)
 const spendByName=(name:string)=>report.rows.find(r=>r.name===name)?.spent??0
 const debt=debtReport(p.bills,today())
 const updateBudget=(id:string,patch:Partial<BudgetLine>)=>set('budgets',p.budgets.map(x=>x.id===id?{...x,...patch}:x))
 const updateBill=(id:string,patch:Partial<Bill>)=>set('bills',p.bills.map(x=>x.id===id?{...x,...patch}:x))
 const updateWedding=(id:string,patch:Partial<WeddingLine>)=>set('wedding',p.wedding.map(x=>x.id===id?{...x,...patch}:x))
 const purchases=p.goldPurchases??[]
 const updateGold=(id:string,patch:Partial<GoldPurchase>)=>set('goldPurchases',purchases.map(x=>x.id===id?{...x,...patch}:x))
 const outstanding=debt.open
 const billRows=[...p.bills].sort((a,b)=>a.due.localeCompare(b.due)).filter(b=>(billFilter==='all'||(billFilter==='open'?billRemaining(b)>0:billRemaining(b)===0))&&(!lenderFilter||b.lender===lenderFilter)&&(!billSearch||b.lender.toLocaleLowerCase('vi').includes(billSearch.toLocaleLowerCase('vi'))||b.due.includes(billSearch)))
 const monthRow=f?.rows.find(r=>r.month===focusedMonth)??f?.rows[0]
 const resetDraft=async()=>{if(await confirmDialog({title:'Hủy thay đổi',message:'Khôi phục kế hoạch đã lưu? Bản nháp chưa lưu sẽ bị bỏ.',confirmText:'Hủy thay đổi'})){setPlan(saved?JSON.parse(saved):null);setNotice('Đã bỏ bản nháp.')}}
 const cardMinWarning=p.cardMinimum>0&&!p.cardMinimumConfirmed

 return <div className="finance">
  <div className="finance-toolbar finance-top">
   <span className={dirty?'save-state unsaved':'save-state'}>{dirty?<Clock size={15}/>:<CheckCircle2 size={15}/>} {dirty?'Có thay đổi chưa lưu':'Đã lưu trên thiết bị'}</span>
   <div className="inline-actions">{dirty&&<button type="button" onClick={resetDraft}><RotateCcw size={15}/> Hủy thay đổi</button>}<button type="button" className="primary" disabled={!dirty||!valid} onClick={()=>save()}><Save size={16}/> Lưu kế hoạch</button></div>
  </div>
  {notice&&notice!=='Đã lưu kế hoạch trên trình duyệt này.'&&<p className="finance-note" role="status">{notice}</p>}
  {!valid&&<p className="finance-note warning" role="alert">Một số trường không hợp lệ. Kiểm tra tên, ngày và số tiền; chưa lưu hoặc tính dự báo.</p>}
  {tab==='overview'&&f&&<>
   <div className="finance-metrics metrics-primary">
    <Metric title="Còn thiếu trước ngày cưới" value={money(f.gap)} detail={dateLabel(p.weddingDate)} icon={<Gem size={20}/>} onClick={()=>onNavigate('wedding')}/>
    <Metric title="Nợ tham chiếu" value={money(p.cardBalance+debt.remaining)} detail={outstanding.length+' khoản chưa trả + dư thẻ đầu kỳ'} icon={<CreditCard size={20}/>} onClick={()=>onNavigate('debt')}/>
    <Metric title="Chi thực tế tháng" value={money(actual.expense)} detail={'Tháng '+monthLabel(month)+' · '+actualRows.length+' giao dịch'} icon={<ListChecks size={20}/>} onClick={()=>location.hash='#/giao-dich'}/>
    <Metric title="Sinh hoạt kế hoạch" value={money(f.budget.total)} detail={'Tháng đầu '+money(f.budget.first)} icon={<Wallet size={20}/>} onClick={()=>onNavigate('budget')}/>
   </div>
   {(!f.covered||f.shortfall||(!p.cardVerified&&p.cardBalance>0)||cardMinWarning)&&<div className="attention-strip" role="region" aria-label="Cần lưu ý"><CircleAlert size={21}/><div><strong>Cần kiểm tra</strong><ul>
    {!f.covered&&<li>Ngày cưới ngoài kỳ dự phóng 36 tháng.</li>}
    {f.shortfall&&<li>Có tháng thiếu tiền. Khoản thiếu được chuyển kỳ sau và bù trước khi trả thẻ/tích lũy; không giả định đã vay.</li>}
    {!p.cardVerified&&p.cardBalance>0&&<li>Dư nợ thẻ chưa xác nhận hiện tại.</li>}
    {cardMinWarning&&<li>Tối thiểu {money(p.cardMinimum)} hạn {dateLabel(p.cardMinimumDue)} chưa xác nhận đã trả.</li>}
   </ul></div><button onClick={()=>onNavigate('debt')}>Kiểm tra nợ <ArrowRight size={15}/></button></div>}
   <div className="overview-grid">
    <Section title="Xu hướng tài chính" icon={<TrendingUp size={19}/>}>
     <p className="caption">12 tháng · số dư cuối tháng · không phải số dư thực tế</p>
     <ForecastChart rows={f.rows.slice(0,12)} target={f.wedding.target}/>
     <button className="text-action" onClick={()=>onNavigate('months')}>Xem chi tiết từng tháng <ArrowRight size={15}/></button>
    </Section>
    <section className="goal-panel">
     <div className="goal-panel-header"><div><span className="eyebrow">MỤC TIÊU · DỰ PHÓNG</span><h2>Quỹ cưới & vàng</h2></div><span className="goal-icon"><Gem size={24}/></span></div>
     <strong className="goal-value">{money(f.weddingFund)}</strong><small>trên {money(f.wedding.target)}</small>
     <div className="track"><div className="bar" style={{width:Math.max(0,Math.min(100,f.wedding.target?f.weddingFund/f.wedding.target*100:0))+'%'}}/></div>
     <div className="goal-percent"><b>{f.wedding.target?Math.max(0,Math.round(f.weddingFund/f.wedding.target*100)):0}%</b><span>{f.gap?'Thiếu '+money(f.gap):'Đạt mục tiêu theo dự phóng'}</span></div>
     <div className="goal-stats"><div><small>Dự kiến hết thẻ</small><b>{p.cardBalance?monthLabel(f.cardClear):'Không có nợ'}</b></div><div><small>Đệm riêng</small><b>{money(p.buffer)}</b></div><div><small>Lãi thẻ ước tính</small><b>{money(f.interestTotal)}</b></div><div><small>Vàng dự kiến trước cưới</small><b>{f.rows.filter(r=>r.month<p.weddingDate.slice(0,7)).at(-1)?.goldUnits??p.openingGoldUnits}/{p.goldUnits} chỉ</b></div></div>
     <button type="button" className="goal-action" onClick={()=>onNavigate('wedding')}>Quản lý mục tiêu <ArrowRight size={16}/></button>
    </section>
   </div>
   <div className="overview-bottom">
    <Section title="Nghĩa vụ sắp tới" icon={<CalendarRange size={18}/>}>
     <div className="section-hint"><span className="badge warning">{debt.overdue.length} quá hạn</span><span className="badge">{debt.next7.length} trong 7 ngày</span></div>
     {outstanding.length?outstanding.slice(0,4).map(b=><div className="due-row" key={b.id}><span className="metric-icon"><CreditCard size={17}/></span><div className="grow"><strong>{b.lender}</strong><small>{b.dueEstimated?monthLabel(b.due.slice(0,7))+' (dự kiến)':dateLabel(b.due)}{!b.dueEstimated&&b.due<today()?' · Quá hạn':''}</small></div><b>{money(billRemaining(b))}</b></div>):<p className="empty">Không có nghĩa vụ chưa trả.</p>}
     <button className="text-action" onClick={()=>onNavigate('debt')}>Toàn bộ lịch trả nợ <ArrowRight size={15}/></button>
    </Section>
    <Section title="Thu chi đã ghi nhận" icon={<ListChecks size={18}/>}>
     <div className="finance-summary"><span>Thu nhập thực tế</span><b>{money(actual.income)}</b><span>Chi thực tế</span><b>{money(actual.expense)}</b><span>Số dư trong tháng</span><b className={actual.balance<0?'bad':''}>{money(actual.balance)}</b><span>Chi thuộc ngân sách sinh hoạt</span><b>{money(report.matched)}</b><span>Chi ngoài danh mục ngân sách</span><b>{money(report.outsideTotal)}</b></div>
     <p className="caption">Dự báo và giao dịch thực tế được tách riêng.</p><a className="text-action" href="#/giao-dich">Mở nhật ký giao dịch <ArrowRight size={15}/></a>
    </Section>
   </div>
  </>}
  {tab==='budget'&&<>
   <div className="finance-metrics">
    <Metric title="Trần sinh hoạt" value={money(report.planned)} detail="Cố định + linh hoạt" icon={<Wallet size={18}/>}/>
    <Metric title="Chi đã ghi nhận trong nhóm" value={money(report.matched)} detail={'Tháng '+monthLabel(month)} icon={<ListChecks size={18}/>}/>
    <Metric title="Dư trần theo nhóm" value={money(report.planned-report.matched)} detail={report.over.length+' mục vượt trần'} icon={<SlidersHorizontal size={18}/>}/>
    <Metric title="Giảm so với mức cũ" value={money(report.proposedReduction)} detail="Chỉ tính mục có số cũ" icon={<TrendingUp size={18}/>}/>
   </div>
   <Section title="Thiết lập thu nhập và quỹ" icon={<PiggyBank size={18}/>}>
    <div className="fields">
      <TextField label="Tháng bắt đầu dự báo" type="month" value={p.startMonth} onChange={v=>set('startMonth',v)}/>
      <MoneyField label="Lương thực nhận mỗi tháng" value={p.salary} onChange={v=>set('salary',v)}/>
      <MoneyField label="Thưởng một lần" value={p.bonus} onChange={v=>set('bonus',v)}/>
      <TextField label="Tháng nhận thưởng" type="month" value={p.bonusMonth} onChange={v=>set('bonusMonth',v)}/>
      <MoneyField label="Tiền quỹ đầu kỳ" value={p.openingCash} onChange={v=>set('openingCash',v)}/>
      <MoneyField label="Đệm giữ riêng" value={p.buffer} onChange={v=>set('buffer',v)}/>
    </div>
   </Section>
   <Section title="Chi tiết trần chi tiêu" icon={<SlidersHorizontal size={18}/>}>
    <p className="caption">Trần dùng để dự báo, không phải chi thực tế. Sửa từng hạng mục nếu cần.</p>
    <div className="table-scroll"><table className="finance-table editor-table budget-table"><thead><tr><th>Hạng mục</th><th>Nhóm</th><th>Trước đây</th><th>Trần/tháng</th><th>Thực chi {monthLabel(month)}</th><th>Còn / vượt</th><th></th></tr></thead><tbody>
    {p.budgets.map((b,i)=><tr key={b.id}><td><input aria-label={'Tên chi phí '+(i+1)} value={b.name} onChange={e=>updateBudget(b.id,{name:e.target.value})}/></td><td><select aria-label={'Nhóm '+b.name} value={b.group} onChange={e=>updateBudget(b.id,{group:e.target.value as BudgetLine['group']})}><option value="fixed">Cố định</option><option value="flexible">Linh hoạt</option></select></td><td><MoneyInput label={'Chi trước đây '+b.name} value={b.previous??0} onChange={v=>updateBudget(b.id,{previous:v})}/></td><td><MoneyInput label={'Trần '+b.name} value={b.cap} onChange={v=>updateBudget(b.id,{cap:v})}/></td><td className={spendByName(b.name)>b.cap?'bad':''}>{money(spendByName(b.name))}<div className="track mini-track"><div className={'bar '+(spendByName(b.name)>b.cap?'over':'')} style={{width:Math.min(100,spendByName(b.name)/Math.max(1,b.cap)*100)+'%'}}/></div></td><td className={spendByName(b.name)>b.cap?'bad':''}>{money(b.cap-spendByName(b.name))}</td><td>{removeButton('Xóa '+b.name,()=>set('budgets',p.budgets.filter(x=>x.id!==b.id)))}</td></tr>)}
    </tbody></table></div>
    <button onClick={()=>set('budgets',[...p.budgets,{id:uuid(),name:'Hạng mục mới '+(p.budgets.length+1),group:'fixed',cap:0,previous:null}])}><Plus size={16}/> Thêm khoản chi</button>
    <div className="finance-summary"><span>Cố định</span><b>{money(budgetTotals(p).fixed)}</b><span>Linh hoạt</span><b>{money(budgetTotals(p).flexible)}</b><span>Tổng trần</span><b>{money(budgetTotals(p).total)}</b><span>Chi đã ghi nhận ngoài nhóm có trần</span><b>{money(report.outsideTotal)}</b></div><small>Thực chi theo danh mục trùng tên và tháng đang chọn; khoản chưa phân loại không gán tự động. Trần và dự báo không thay đổi theo nhật ký.</small>{report.outside.length>0&&<div className="outside-list"><strong>Chưa khớp danh mục</strong>{report.outside.slice(0,8).map(([name,amount])=><div className="heading" key={name}><span>{name}</span><b>{money(amount)}</b></div>)}<a href="#/giao-dich">Đối chiếu giao dịch →</a></div>}
   </Section>
   <Section title="Giảm chi tháng đầu">
    <div className="fields"><MoneyField label="Giảm cố định" value={p.firstFixedReduction} onChange={v=>set('firstFixedReduction',v)}/><MoneyField label="Giảm linh hoạt" value={p.firstFlexibleReduction} onChange={v=>set('firstFlexibleReduction',v)}/></div>
    <p className="finance-note">Sinh hoạt tháng đầu: {money(budgetTotals(p).first)}. Chỉ giảm nếu khả thi; nhập 0 nếu không chắc chắn.</p>
   </Section>
  </>}
  {tab==='debt'&&<>
   <div className="finance-metrics">
    <Metric title="Thẻ đầu kỳ" value={money(p.cardBalance)} detail={p.cardVerified?'Đã xác nhận':'Chưa xác nhận'} icon={<CreditCard size={18}/>}/>
    <Metric title="Nghĩa vụ còn lại" value={money(debt.remaining)} detail={outstanding.length+' kỳ chưa hoàn thành'} icon={<ListChecks size={18}/>}/>
    <Metric title="Lãi dự phóng" value={money(f?.interestTotal??0)} detail={'Dự kiến hết thẻ: '+monthLabel(f?.cardClear??null)} icon={<TrendingUp size={18}/>}/>
    <Metric title="Quá hạn xác định" value={money(debt.overdue.reduce((n,b)=>n+billRemaining(b),0))} detail={debt.overdue.length+' kỳ quá hạn (không gồm hạn ước tính)'} icon={<CircleAlert size={18}/>}/>
   </div>
   <Section title="Thẻ tín dụng ưu tiên" icon={<CreditCard size={18}/>}>
    <div className="fields">
     <TextField label="Tên thẻ" value={p.cardName} onChange={v=>set('cardName',v)}/>
     <MoneyField label="Dư nợ đầu kỳ dự phóng" value={p.cardBalance} onChange={v=>{setPlan({...p,cardBalance:v,cardVerified:false});setNotice('')}}/>
     <UnitField label="Lãi suất năm (%) tham chiếu" value={p.cardApr} max={100} step={0.1} onChange={v=>set('cardApr',v)}/>
     <TextField label="Ngày ghi nhận dư nợ" type="date" value={p.cardAsOf} onChange={v=>set('cardAsOf',v)}/>
     <MoneyField label="Tối thiểu kỳ sao kê" value={p.cardMinimum} onChange={v=>set('cardMinimum',v)}/>
     <TextField label="Hạn thanh toán tối thiểu" type="date" value={p.cardMinimumDue} onChange={v=>set('cardMinimumDue',v)}/>
    </div>
    <label className="check"><input type="checkbox" checked={p.cardVerified} onChange={e=>set('cardVerified',e.target.checked)}/> Đã xác nhận dư nợ tại mốc đầu kỳ</label>
    <label className="check"><input type="checkbox" checked={p.cardMinimumConfirmed} onChange={e=>set('cardMinimumConfirmed',e.target.checked)}/> Đã xác nhận ngân hàng nhận khoản tối thiểu</label>
    <label className="field">Ghi chú nguồn và giả định<textarea value={p.sourceNote} maxLength={1000} onChange={e=>set('sourceNote',e.target.value)}/></label>
    <p className="finance-note">Lãi dự phóng = dư đầu kỳ × APR/12; thực tế có thể tính theo ngày. Tối thiểu chỉ là cảnh báo, không tự cộng lại vào dư nợ. Không có giao dịch mới trong dự báo.</p>
   </Section>
   <Section title="Hóa đơn trả góp và nợ người thân" icon={<ListChecks size={18}/>}>
    <p className="caption">Đánh dấu đã trả chỉ theo thanh toán thật. Dự báo từ mốc đầu năm vẫn tính các khoản phát sinh trong kỳ, kể cả đã trả; nếu đổi mốc, cập nhật tiền đầu kỳ và số dư thẻ tương ứng.</p>
    <div className="filter-bar">
     <input aria-label="Tìm khoản nợ" placeholder="Tìm theo tên hoặc ngày..." value={billSearch} onChange={e=>setBillSearch(e.target.value)}/>
     <select aria-label="Lọc chủ nợ" value={lenderFilter} onChange={e=>setLenderFilter(e.target.value)}><option value="">Tất cả chủ nợ</option>{debt.groups.map(g=><option key={g.name}>{g.name}</option>)}</select>
     <select aria-label="Lọc trạng thái" value={billFilter} onChange={e=>setBillFilter(e.target.value as typeof billFilter)}><option value="all">Tất cả</option><option value="open">Chưa hoàn thành</option><option value="paid">Đã trả đủ</option></select>
     <button onClick={()=>{setBillFilter('all');setLenderFilter('');setBillSearch('');set('bills',[...p.bills,{id:uuid(),lender:'Khoản nợ mới',due:today(),amount:0,paid:false}])}}><Plus size={16}/> Thêm kỳ trả</button>
    </div>
    <div className="table-scroll"><table className="finance-table editor-table debt-table"><thead><tr><th>Khoản nợ</th><th>Hạn trả</th><th>Số tiền gốc</th><th>Đã trả thực tế</th><th>Còn lại</th><th>Trạng thái</th><th></th></tr></thead><tbody>{billRows.map(b=><tr key={b.id}><td><input aria-label="Tên khoản nợ" value={b.lender} onChange={e=>updateBill(b.id,{lender:e.target.value})}/></td><td><input aria-label={'Hạn '+b.lender} type="date" value={b.due} onChange={e=>updateBill(b.id,{due:e.target.value,dueEstimated:false})}/>{b.dueEstimated&&<small>Ngày quy ước</small>}</td><td><MoneyInput label={'Số tiền '+b.lender} value={b.amount} onChange={v=>{const amount=Math.min(billPaidAmount(b),v);updateBill(b.id,{amount:v,paidAmount:amount,paid:v>0&&amount===v})}}/></td><td><MoneyInput label={'Đã trả thực tế '+b.lender+' '+b.due} value={billPaidAmount(b)} onChange={v=>{const amount=Math.min(v,b.amount);updateBill(b.id,{paidAmount:amount,paid:b.amount>0&&amount===b.amount})}}/></td><td><b>{money(billRemaining(b))}</b></td><td><label className={'bill-badge '+(b.paid?'paid':!b.dueEstimated&&b.due<today()?'overdue':'')}><input aria-label={'Đã trả '+b.lender+' '+b.due} type="checkbox" checked={b.paid} onChange={e=>updateBill(b.id,{paid:e.target.checked,paidAmount:e.target.checked?b.amount:0})}/>{b.paid?'Trả đủ':billPaidAmount(b)>0?'Một phần':'Chưa trả'}</label></td><td>{removeButton('Xóa khoản '+b.lender,()=>set('bills',p.bills.filter(x=>x.id!==b.id)))}</td></tr>)}</tbody></table>{billRows.length===0&&<p className="empty table-empty">Không có khoản phù hợp bộ lọc.</p>}</div>
    <div className="debt-groups">{debt.groups.map(g=><div key={g.name}><small>{g.name} · {g.count} kỳ</small><b>{money(g.remaining)}</b></div>)}</div>
   </Section>
  </>}
  {tab==='months'&&f&&<>
   <div className="finance-metrics">
    <Metric title="Quỹ dự kiến trước cưới" value={money(f.weddingFund)} detail={'Khoảng thiếu '+money(f.gap)} icon={<PiggyBank size={18}/>}/>
    <Metric title="Hết nợ thẻ dự kiến" value={monthLabel(f.cardClear)} detail={'Lãi ước tính '+money(f.interestTotal)} icon={<CreditCard size={18}/>}/>
    <Metric title="Tháng có rủi ro" value={String(f.rows.filter(r=>r.arrears>0).length)} detail="Còn thiếu dòng tiền nghĩa vụ" icon={<CircleAlert size={18}/>}/>
   </div>
   <div className="overview-grid forecast-overview">
    <Section title="Dòng tiền theo kỳ" icon={<TrendingUp size={18}/>}>
     <div className="segmented" aria-label="Số tháng dự báo">{[6,12,36].map(n=><button key={n} aria-pressed={range===n} onClick={()=>setRange(n)}>{n} tháng</button>)}</div>
     <ForecastChart rows={f.rows.slice(0,range)} target={f.wedding.target}/>
    </Section>
    {monthRow&&<Section title="Phân bổ tháng đang xem" icon={<CalendarRange size={18}/>}>
     <select aria-label="Tháng chi tiết" value={monthRow.month} onChange={e=>setFocusedMonth(e.target.value)}>{f.rows.map(r=><option key={r.month} value={r.month}>{monthLabel(r.month)}</option>)}</select>
     <div className="finance-summary"><span>Tiền vào</span><b>{money(monthRow.income)}</b><span>Sinh hoạt</span><b>{money(monthRow.fixed+monthRow.flexible)}</b><span>Nợ định kỳ</span><b>{money(monthRow.installments)}</b>{monthRow.due.map(b=><div className="summary-row subsummary" key={b.id}><small>{b.lender}</small><small>{money(b.due.slice(0,7)<monthRow.month?billRemaining(b):b.amount)}</small></div>)}<span>Bù thiếu kỳ trước</span><b>{money(monthRow.arrearsPayment)}</b><span>Thiếu còn phải bù</span><b className={monthRow.arrears>0?'bad':''}>{money(monthRow.arrears)}</b><span>Trả thẻ (gồm lãi)</span><b>{money(monthRow.cardPayment)}</b><span>Đệm giữ lại</span><b>{money(monthRow.bufferContribution)}</b><span>Quỹ tháng</span><b className={monthRow.contribution<0?'bad':''}>{money(monthRow.contribution)}</b><span>Quỹ lũy kế</span><b>{money(monthRow.fund)}</b></div>
    </Section>}
   </div>
   <Section title={'Bảng kế hoạch '+range+' tháng'} icon={<CalendarRange size={18}/>}>
    <p className="caption">Chi sinh hoạt → nghĩa vụ → đệm → thẻ có lãi → quỹ cưới. Dư nợ theo lịch giả định nghĩa vụ được chi trả; thiếu cần bù được theo dõi riêng và ưu tiên bù trước thẻ. Quỹ gồm tiền mặt + giá vốn vàng; không tính tiền vay mới. Chọn tháng để xem phân bổ.</p>
    <div className="table-scroll"><table className="finance-table forecast-table"><thead><tr>{['Tháng','Tiền vào','Sinh hoạt','Nợ định kỳ','Lãi thẻ','Trả thẻ','Đệm','Quỹ tháng','Quỹ cộng dồn','Dư nợ theo lịch','Thiếu cần bù','Vàng mua'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{f.rows.slice(0,range).map(r=><tr key={r.month} className={(r.arrears>0?'risk-row ':'')+(monthRow?.month===r.month?'selected-row':'')}><td><button className="month-row-button" onClick={()=>setFocusedMonth(r.month)}>{monthLabel(r.month)}</button></td>{[r.income,r.fixed+r.flexible,r.installments,r.interest,r.cardPayment,r.bufferContribution,r.contribution,r.fund,r.debt,r.arrears].map((v,i)=><td key={i} className={v<0?'bad':''}>{money(v)}</td>)}<td>{r.goldBuy?'+1 chỉ':'—'}</td></tr>)}</tbody></table></div>
   </Section>
  </>}
  {tab==='wedding'&&<>
   <Section title="Mục tiêu và vàng cưới" icon={<Gem size={18}/>}>
    <div className="fields">
     <TextField label="Ngày cưới" type="date" value={p.weddingDate} onChange={v=>set('weddingDate',v)}/>
     <UnitField label="Số chỉ mục tiêu" value={p.goldUnits} onChange={v=>set('goldUnits',v)}/>
     <MoneyField label="Giá kế hoạch / chỉ" value={p.goldPrice} onChange={v=>set('goldPrice',v)}/>
     <UnitField label="Số chỉ có trước kỳ dự báo" value={p.openingGoldUnits} onChange={v=>set('openingGoldUnits',v)}/>
     <MoneyField label="Giá vốn vàng có trước kỳ" value={p.openingGoldCost} onChange={v=>set('openingGoldCost',v)}/>
    </div>
    {f&&<><div className="finance-summary"><span>Giá dự toán vàng</span><b>{money(f.wedding.gold)}</b><span>Quỹ tới trước ngày cưới</span><b>{money(f.weddingFund)}</b><span>Thiếu so với mục tiêu</span><b>{money(f.gap)}</b></div><p className="caption">Dự kiến mua tối đa 1 chỉ/tháng khi thẻ đã hết nợ và đủ tiền mặt. Mua vàng chuyển tiền mặt thành giá vốn vàng, không trừ hai lần.</p>{f.rows.filter(r=>r.goldBuy).map(r=><p className="gold-schedule" key={r.month}>{monthLabel(r.month)} · 1 chỉ · tiền mặt còn dự kiến {money(r.cash)}</p>)}</>}
   </Section>
   <Section title="Vàng đã mua thực tế" icon={<Gem size={18}/>}>
    <p className="caption">Chỉ nhập giao dịch mua sau mốc bắt đầu, không nhập lặp vàng đầu kỳ. Nhật ký không tự sửa dự phóng; khi chuyển mốc đầu kỳ, cập nhật tiền mặt và giá vốn tương ứng.</p>
    <div className="table-scroll"><table className="finance-table editor-table gold-table"><thead><tr><th>Ngày mua</th><th>Số chỉ</th><th>Giá/chỉ</th><th>Giá vốn</th><th></th></tr></thead><tbody>{purchases.map(g=><tr key={g.id}><td><input type="date" aria-label="Ngày mua vàng" value={g.date} onChange={e=>updateGold(g.id,{date:e.target.value})}/></td><td><input type="number" aria-label="Số chỉ đã mua" min="1" max="1000" value={g.units} onChange={e=>updateGold(g.id,{units:Number(e.target.value)})}/></td><td><MoneyInput label="Giá mua thực tế" value={g.unitPrice} onChange={v=>updateGold(g.id,{unitPrice:v})}/></td><td>{money(g.units*g.unitPrice)}</td><td>{removeButton('Xóa lần mua '+g.date,()=>set('goldPurchases',purchases.filter(x=>x.id!==g.id)))}</td></tr>)}</tbody></table></div>
    <button onClick={()=>set('goldPurchases',[...purchases,{id:uuid(),date:today(),units:1,unitPrice:0}])}><Plus size={16}/> Ghi lần mua vàng</button>
    <div className="finance-summary"><span>Vàng đầu kỳ + đã ghi nhận</span><b>{p.openingGoldUnits+purchases.filter(g=>g.date.slice(0,7)>=p.startMonth).reduce((n,g)=>n+g.units,0)} chỉ</b><span>Giá vốn mua trong kỳ</span><b>{money(purchases.filter(g=>g.date.slice(0,7)>=p.startMonth).reduce((n,g)=>n+g.unitPrice*g.units,0))}</b></div>
   </Section>
   <Section title="Ngân sách cưới theo hạng mục">
    <label className="field">Phương án áp dụng<select value={p.weddingMode} onChange={e=>set('weddingMode',e.target.value as FinancePlan['weddingMode'])}><option value="original">Ngân sách gốc</option><option value="alternative">Trần đề xuất (chỉ chọn nếu đồng ý)</option></select></label>
    {f&&<div className="finance-metrics"><Metric title="Gốc" value={money(f.wedding.original)} detail="Gồm vàng"/><Metric title="Đề xuất" value={money(f.wedding.alternative)} detail="Chưa phải báo giá"/><Metric title="Dự kiến đủ mục tiêu" value={monthLabel(f.targetMonth)} detail="Nếu không phát sinh mới"/></div>}
    <div className="table-scroll"><table className="finance-table editor-table wedding-table"><thead><tr><th>Hạng mục (ngoài vàng)</th><th>Gốc</th><th>Đề xuất</th><th>Thực chi</th><th></th></tr></thead><tbody>{p.wedding.map(w=><tr key={w.id}><td><input aria-label="Tên hạng mục cưới" value={w.name} onChange={e=>updateWedding(w.id,{name:e.target.value})}/></td><td><MoneyInput label={'Gốc '+w.name} value={w.original} onChange={v=>updateWedding(w.id,{original:v})}/></td><td><MoneyInput label={'Đề xuất '+w.name} value={w.alternative} onChange={v=>updateWedding(w.id,{alternative:v})}/></td><td><MoneyInput label={'Thực chi '+w.name} value={w.actual??0} onChange={v=>updateWedding(w.id,{actual:v||null})}/></td><td>{removeButton('Xóa '+w.name,()=>set('wedding',p.wedding.filter(x=>x.id!==w.id)))}</td></tr>)}</tbody></table></div>
    <button onClick={()=>set('wedding',[...p.wedding,{id:uuid(),name:'Hạng mục mới',original:0,alternative:0,actual:null}])}><Plus size={16}/> Thêm hạng mục</button>
    <p className="caption">Thực chi đã nhập: {money(f?.wedding.recordedActual??0)}. Chỉ theo dõi, không tự ghi giao dịch hay thay đổi dự báo.</p>
   </Section>
  </>}
  {tab==='data'&&<Section title="Sao lưu & nhập dữ liệu" icon={<ShieldCheck size={18}/>}>
   <p>Kế hoạch được lưu trong trình duyệt này; repo công khai chỉ chứa mã nguồn. Không chia sẻ file sao lưu vì chứa thông tin tài chính.</p>
   <div className="finance-toolbar"><button disabled={!valid} onClick={()=>download(p)}><ArrowDownToLine size={16}/> Tải kế hoạch JSON</button>{importer}</div>
   <p className="caption">File kế hoạch không bao gồm giao dịch. <a href="#/giao-dich">Sao lưu toàn bộ tại trang Giao dịch</a> để giữ cả hai.</p>
  </Section>}
 </div>
}
