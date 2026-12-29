import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ArrowDownToLine, CalendarRange, CircleAlert, CreditCard, Gem, Landmark, ListChecks, PiggyBank, Plus, ShieldCheck, SlidersHorizontal, Trash2, Upload, Wallet } from 'lucide-react'
import { blankPlan, budgetTotals, forecast, isFinancePlan, PLAN_KEY, persistPlan, readPlan, type FinancePlan, type Bill, type BudgetLine, type WeddingLine, type GoldPurchase } from './model'
import { MoneyInput } from '../transactions/MoneyInput'
import { formatCurrency as money } from '../../utils/formatCurrency'
import { today } from '../../utils/date'
import type { Transaction } from '../../types/transaction'
import { summarize } from '../transactions/calculations'
import { confirmDialog } from '../../utils/confirmDialog'

const monthLabel=(m: string|null)=>m?m.slice(5)+'/'+m.slice(0,4):'Chưa xác định'
const dateLabel=(d: string)=>d?d.split('-').reverse().join('/'):'Chưa xác định'
const uuid=()=>crypto.randomUUID()
const tabs = [
 ['overview','Tổng quan',Wallet],['budget','Chi phí',SlidersHorizontal],['debt','Nợ & khoản vay',CreditCard],
 ['months','Dòng tiền dự phóng',CalendarRange],['wedding','Cưới & vàng',Gem],['data','Dữ liệu',ShieldCheck],
] as const
type Tab=typeof tabs[number][0]

function MoneyField({label,value,onChange,help}:{label:string;value:number;onChange:(n:number)=>void;help?:string}){
 return <label className="field"><span>{label}</span><MoneyInput label={label} value={value} onChange={onChange}/>{help&&<small>{help}</small>}</label>
}
function TextField({label,value,onChange,type='text'}:{label:string;value:string;onChange:(s:string)=>void;type?:string}){
 return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)}/></label>
}
function UnitField({label,value,onChange,max=1000,step=1}:{label:string;value:number;onChange:(n:number)=>void;max?:number;step?:number}){
 return <label className="field"><span>{label}</span><input type="number" min="0" max={max} step={step} value={value} onChange={e=>onChange(Math.min(max,Math.max(0,Number(e.target.value)||0)))}/></label>
}
function Metric({title,value,detail,kind=''}:{title:string;value:string;detail:string;kind?:string}){
 return <div className={'card finance-metric '+kind}><small>{title}</small><strong>{value}</strong><small>{detail}</small></div>
}
function Section({title,icon,children}:{title:string;icon?:ReactNode;children:ReactNode}){
 return <section className="card finance-section"><h2>{icon}{title}</h2>{children}</section>
}
function removeButton(label:string,action:()=>void){return <button className="remove" type="button" aria-label={label} onClick={action}><Trash2 size={16}/></button>}
function download(p:FinancePlan){
 const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='flowforge-ke-hoach-rieng-tu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function Finance({all,month}:{all:Transaction[];month:string}){
 const [initial]=useState(()=>{let raw:string|null=null;try{raw=localStorage.getItem(PLAN_KEY);return {data:readPlan(),raw,error:''}}catch{return {data:null,raw,error:'Không đọc được kế hoạch đã lưu. Hãy khôi phục từ bản sao; dữ liệu cũ chưa bị ghi đè.'}}})
 const baseline=useRef(initial.raw)
 const [p,setPlan]=useState<FinancePlan|null>(initial.data)
 const [saved,setSaved]=useState(initial.data?JSON.stringify(initial.data):'')
 const [tab,setTab]=useState<Tab>('overview')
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
   if(save(raw))setTab('overview')
  }catch{setNotice('File không hợp lệ hoặc không đúng định dạng kế hoạch FlowForge. Dữ liệu cũ được giữ nguyên.')}
  finally{setImporting(false)}
 }
 const importer=<label className="file-action"><Upload size={16}/> Nhập kế hoạch JSON<input disabled={importing} type="file" accept="application/json,.json" onChange={restore}/></label>
 if(!p)return <Section title="Bắt đầu quản lý tài chính" icon={<Landmark size={20}/>}>
   <p>Nhập file kế hoạch riêng tư đã chuẩn bị hoặc tạo kế hoạch mới. Giao dịch đã lưu không bị thay đổi.</p>
   <div className="finance-toolbar">{importer}<button type="button" className="primary" onClick={()=>{setPlan(blankPlan(today()));setTab('budget')}}><Plus size={16}/> Tạo kế hoạch mới</button></div>
   {notice&&<p role="status" className="finance-note">{notice}</p>}
   <p className="caption"><ShieldCheck size={16}/> Dữ liệu lưu tại trình duyệt, không gửi lên máy chủ. Hãy sao lưu định kỳ; dữ liệu không tự đồng bộ giữa các thiết bị.</p>
 </Section>
 // Do not calculate an invalid draft (e.g. blank date while editing).
 const valid=isFinancePlan(p)
 const f=valid?forecast(p):null
 const actualRows=all.filter(t=>t.date.startsWith(month))
 const actual=summarize(actualRows)
 const spendByName=(name:string)=>actualRows.filter(t=>t.type==='expense'&&t.category===name).reduce((n,t)=>n+t.amount,0)
 const unclassified=actualRows.filter(t=>t.type==='expense'&&!p.budgets.some(b=>b.name===t.category)).reduce((n,t)=>n+t.amount,0)
 const updateBudget=(id:string,patch:Partial<BudgetLine>)=>set('budgets',p.budgets.map(x=>x.id===id?{...x,...patch}:x))
 const updateBill=(id:string,patch:Partial<Bill>)=>set('bills',p.bills.map(x=>x.id===id?{...x,...patch}:x))
 const updateWedding=(id:string,patch:Partial<WeddingLine>)=>set('wedding',p.wedding.map(x=>x.id===id?{...x,...patch}:x))
 const purchases=p.goldPurchases??[]
 const updateGold=(id:string,patch:Partial<GoldPurchase>)=>set('goldPurchases',purchases.map(x=>x.id===id?{...x,...patch}:x))
 const outstanding=p.bills.filter(b=>!b.paid).sort((a,b)=>a.due.localeCompare(b.due))
 const cardMinWarning=p.cardMinimum>0&&!p.cardMinimumConfirmed
 const next=outstanding[0]
 return <div className="finance">
  <div className="finance-toolbar finance-top">
   <div><strong>Kế hoạch tài chính cá nhân</strong><small>{dirty?'Có thay đổi chưa lưu':'Kế hoạch đã lưu trên thiết bị'}</small></div>
   <button type="button" className="primary" disabled={!dirty||!valid} onClick={()=>save()}>Lưu kế hoạch</button>
  </div>
  {notice&&<p className="finance-note" role="status">{notice}</p>}
  {!valid&&<p className="finance-note warning" role="alert">Một số trường không hợp lệ. Kiểm tra tên, ngày và số tiền; chưa lưu hoặc tính dự báo.</p>}
  <nav className="finance-nav" aria-label="Các phần kế hoạch">
   {tabs.map(([id,label,Icon])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={17}/>{label}</button>)}
  </nav>
  {tab==='overview'&&f&&<>
   <section className="finance-hero"><div><span className="eyebrow">KẾ HOẠCH · DỰ PHÓNG</span><h2>Tiến độ đến mục tiêu</h2><strong>{money(f.weddingFund)}</strong><p>Đến cuối tháng trước {dateLabel(p.weddingDate)} · không bao gồm quỹ đệm</p></div><div className="hero-side"><small>Ngân sách mục tiêu</small><b>{money(f.wedding.target)}</b><div className="track"><div className="bar" style={{width:Math.max(0,Math.min(100,f.wedding.target?f.weddingFund/f.wedding.target*100:0))+'%'}}/></div><small>{f.gap?'Thiếu '+money(f.gap):'Đạt mục tiêu theo dự phóng'}</small></div></section>
   <div className="finance-metrics">
    <Metric title="Nợ tham chiếu" value={money(p.cardBalance+outstanding.reduce((n,b)=>n+b.amount,0))} detail="Số dư đầu kỳ thẻ + hóa đơn chưa đánh dấu trả"/>
    <Metric title="Dự kiến hết nợ thẻ" value={p.cardBalance?monthLabel(f.cardClear):'Không có nợ thẻ'} detail={'Lãi ước tính: '+money(f.interestTotal)}/>
    <Metric title="Sinh hoạt / tháng" value={money(f.budget.total)} detail={'Tháng đầu: '+money(f.budget.first)}/>
    <Metric title="Đệm thanh toán" value={money(p.buffer)} detail="Tách khỏi quỹ mục tiêu"/>
   </div>
   {!f.covered&&<p className="finance-note warning">Ngày cưới ngoài kỳ dự phóng 36 tháng. Số quỹ mới chỉ tính tới cuối kỳ.</p>}
   {f.shortfall&&<p className="finance-note warning"><CircleAlert size={18}/> Có tháng thiếu tiền sau nghĩa vụ; cần điều chỉnh trước khi thực hiện.</p>}
   {!p.cardVerified&&p.cardBalance>0&&<p className="finance-note warning"><CircleAlert size={18}/> Dư nợ thẻ chưa xác nhận hiện tại. Cập nhật theo app ngân hàng để tránh tính trùng thanh toán.</p>}
   {cardMinWarning&&<p className="finance-note warning">Kiểm tra khoản tối thiểu {money(p.cardMinimum)} hạn {dateLabel(p.cardMinimumDue)}. Chưa xác nhận đã thanh toán.</p>}
   <div className="layout">
    <Section title="Hóa đơn gần nhất" icon={<CalendarRange size={18}/>}>
     {next?<><strong className="big">{money(next.amount)}</strong><p>{next.lender} · {next.dueEstimated?monthLabel(next.due.slice(0,7))+' (dự kiến)':dateLabel(next.due)}{next.due<today()&&!next.dueEstimated?' · Cần kiểm tra quá hạn':''}</p><button onClick={()=>setTab('debt')}>Xem lịch trả nợ</button></>:<p className="empty">Không có hóa đơn chưa đánh dấu trả.</p>}
     <p className="caption">Tiền lương và thưởng dự phóng theo tháng không đảm bảo có tiền trước ngày đến hạn.</p>
    </Section>
    <Section title={'Giao dịch thực tế · '+monthLabel(month)} icon={<ListChecks size={18}/>}>
     <div className="finance-summary"><span>Thu</span><b>{money(actual.income)}</b><span>Chi</span><b>{money(actual.expense)}</b><span>Còn lại</span><b>{money(actual.balance)}</b></div>
     <p className="caption">Chỉ từ giao dịch đã nhập, không tự tạo giao dịch từ dự báo.</p><a href="#/giao-dich">Xem sổ giao dịch →</a>
    </Section>
   </div>
  </>}
  {tab==='budget'&&<>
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
    <div className="table-scroll"><table className="finance-table"><thead><tr><th>Hạng mục</th><th>Nhóm</th><th>Trước đây</th><th>Trần/tháng</th><th>Thực chi {monthLabel(month)}</th><th></th></tr></thead><tbody>
    {p.budgets.map((b,i)=><tr key={b.id}><td><input aria-label={'Tên chi phí '+(i+1)} value={b.name} onChange={e=>updateBudget(b.id,{name:e.target.value})}/></td><td><select aria-label={'Nhóm '+b.name} value={b.group} onChange={e=>updateBudget(b.id,{group:e.target.value as BudgetLine['group']})}><option value="fixed">Cố định</option><option value="flexible">Linh hoạt</option></select></td><td><MoneyInput label={'Chi trước đây '+b.name} value={b.previous??0} onChange={v=>updateBudget(b.id,{previous:v})}/></td><td><MoneyInput label={'Trần '+b.name} value={b.cap} onChange={v=>updateBudget(b.id,{cap:v})}/></td><td className={spendByName(b.name)>b.cap?'bad':''}>{money(spendByName(b.name))}</td><td>{removeButton('Xóa '+b.name,()=>set('budgets',p.budgets.filter(x=>x.id!==b.id)))}</td></tr>)}
    </tbody></table></div>
    <button onClick={()=>set('budgets',[...p.budgets,{id:uuid(),name:'Hạng mục mới',group:'fixed',cap:0,previous:null}])}><Plus size={16}/> Thêm khoản chi</button>
    <div className="finance-summary"><span>Cố định</span><b>{money(budgetTotals(p).fixed)}</b><span>Linh hoạt</span><b>{money(budgetTotals(p).flexible)}</b><span>Tổng trần</span><b>{money(budgetTotals(p).total)}</b><span>Chi đã ghi nhận ngoài nhóm có trần</span><b>{money(unclassified)}</b></div><small>Thực chi theo danh mục trùng tên và tháng đang chọn; khoản chưa phân loại không gán tự động. Trần và dự báo không thay đổi theo nhật ký.</small>
   </Section>
   <Section title="Giảm chi tháng đầu">
    <div className="fields"><MoneyField label="Giảm cố định" value={p.firstFixedReduction} onChange={v=>set('firstFixedReduction',v)}/><MoneyField label="Giảm linh hoạt" value={p.firstFlexibleReduction} onChange={v=>set('firstFlexibleReduction',v)}/></div>
    <p className="finance-note">Sinh hoạt tháng đầu: {money(budgetTotals(p).first)}. Chỉ giảm nếu khả thi; nhập 0 nếu không chắc chắn.</p>
   </Section>
  </>}
  {tab==='debt'&&<>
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
    <div className="table-scroll"><table className="finance-table"><thead><tr><th>Khoản nợ</th><th>Hạn trả</th><th>Số tiền</th><th>Đã trả</th><th></th></tr></thead><tbody>{[...p.bills].sort((a,b)=>a.due.localeCompare(b.due)).map(b=><tr key={b.id}><td><input aria-label="Tên khoản nợ" value={b.lender} onChange={e=>updateBill(b.id,{lender:e.target.value})}/></td><td><input aria-label={'Hạn '+b.lender} type="date" value={b.due} onChange={e=>updateBill(b.id,{due:e.target.value,dueEstimated:false})}/>{b.dueEstimated&&<small>Ngày quy ước, chỉ chốt tháng</small>}</td><td><MoneyInput label={'Số tiền '+b.lender} value={b.amount} onChange={v=>updateBill(b.id,{amount:v})}/></td><td><input aria-label={'Đã trả '+b.lender+' '+b.due} type="checkbox" checked={b.paid} onChange={e=>updateBill(b.id,{paid:e.target.checked})}/></td><td>{removeButton('Xóa khoản '+b.lender,()=>set('bills',p.bills.filter(x=>x.id!==b.id)))}</td></tr>)}</tbody></table></div>
    <button onClick={()=>set('bills',[...p.bills,{id:uuid(),lender:'Khoản nợ mới',due:today(),amount:0,paid:false}])}><Plus size={16}/> Thêm kỳ trả</button>
    <div className="finance-summary">{[...new Set(p.bills.map(b=>b.lender))].map(n=><div className="summary-row" key={n}><span>{n} chưa trả</span><b>{money(outstanding.filter(b=>b.lender===n).reduce((s,b)=>s+b.amount,0))}</b></div>)}</div>
   </Section>
  </>}
  {tab==='months'&&f&&<>
   <Section title="Dự báo 36 tháng" icon={<CalendarRange size={18}/>}>
    <p className="caption">Chi sinh hoạt + nghĩa vụ đúng hạn → đệm → ưu tiên thẻ có lãi → quỹ cưới. Không tính tiền vay mới. Các tháng thiếu dòng tiền không phải lịch trả nợ khả thi. Quỹ cưới gồm tiền mặt + giá vốn vàng, chưa trừ chi cưới.</p>
    <div className="table-scroll"><table className="finance-table forecast-table"><thead><tr>{['Tháng','Tiền vào','Sinh hoạt','Nợ định kỳ','Lãi thẻ','Trả thẻ','Đệm','Quỹ tháng','Quỹ cộng dồn','Dư nợ','Vàng mua'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{f.rows.map(r=><tr key={r.month} className={r.shortfall?'risk-row':''}><td>{monthLabel(r.month)}</td>{[r.income,r.fixed+r.flexible,r.installments,r.interest,r.cardPayment,r.bufferContribution,r.contribution,r.fund,r.debt].map((v,i)=><td key={i} className={v<0?'bad':''}>{money(v)}</td>)}<td>{r.goldBuy?'+1 chỉ':'—'}</td></tr>)}</tbody></table></div>
   </Section>
   <Section title="So sánh quỹ cưới theo tháng"><div className="fund-chart">{f.rows.slice(0,18).map(r=><div key={r.month} className="fund-bar"><small>{monthLabel(r.month)}</small><div className="track"><div className="bar" style={{width:Math.max(0,Math.min(100,r.fund/Math.max(1,f.wedding.target,...f.rows.map(x=>x.fund))*100))+'%'}}/></div><b>{money(r.fund)}</b></div>)}</div></Section>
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
    {f&&<><div className="finance-summary"><span>Giá dự toán vàng</span><b>{money(f.wedding.gold)}</b><span>Quỹ tới trước ngày cưới</span><b>{money(f.weddingFund)}</b><span>Thiếu so với mục tiêu</span><b>{money(f.gap)}</b></div><p className="caption">Dự kiến mua tối đa 1 chỉ/tháng khi thẻ đã hết nợ và đủ tiền mặt. Mua vàng chuyển tiền mặt thành giá vốn vàng, không trừ hai lần.</p>{f.rows.filter(r=>r.goldBuy).map(r=><p className="finance-note" key={r.month}>{monthLabel(r.month)} · 1 chỉ · tiền mặt còn dự kiến {money(r.cash)}</p>)}</>}
   </Section>
   <Section title="Vàng đã mua thực tế" icon={<Gem size={18}/>}>
    <p className="caption">Chỉ nhập giao dịch mua sau mốc bắt đầu, không nhập lặp vàng đầu kỳ. Nhật ký không tự sửa dự phóng; khi chuyển mốc đầu kỳ, cập nhật tiền mặt và giá vốn tương ứng.</p>
    <div className="table-scroll"><table className="finance-table"><thead><tr><th>Ngày mua</th><th>Số chỉ</th><th>Giá/chỉ</th><th>Giá vốn</th><th></th></tr></thead><tbody>{purchases.map(g=><tr key={g.id}><td><input type="date" aria-label="Ngày mua vàng" value={g.date} onChange={e=>updateGold(g.id,{date:e.target.value})}/></td><td><input type="number" aria-label="Số chỉ đã mua" min="1" max="1000" value={g.units} onChange={e=>updateGold(g.id,{units:Number(e.target.value)})}/></td><td><MoneyInput label="Giá mua thực tế" value={g.unitPrice} onChange={v=>updateGold(g.id,{unitPrice:v})}/></td><td>{money(g.units*g.unitPrice)}</td><td>{removeButton('Xóa lần mua '+g.date,()=>set('goldPurchases',purchases.filter(x=>x.id!==g.id)))}</td></tr>)}</tbody></table></div>
    <button onClick={()=>set('goldPurchases',[...purchases,{id:uuid(),date:today(),units:1,unitPrice:0}])}><Plus size={16}/> Ghi lần mua vàng</button>
    <div className="finance-summary"><span>Vàng đầu kỳ + đã ghi nhận</span><b>{p.openingGoldUnits+purchases.filter(g=>g.date.slice(0,7)>=p.startMonth).reduce((n,g)=>n+g.units,0)} chỉ</b><span>Giá vốn mua trong kỳ</span><b>{money(purchases.filter(g=>g.date.slice(0,7)>=p.startMonth).reduce((n,g)=>n+g.unitPrice*g.units,0))}</b></div>
   </Section>
   <Section title="Ngân sách cưới theo hạng mục">
    <label className="field">Phương án áp dụng<select value={p.weddingMode} onChange={e=>set('weddingMode',e.target.value as FinancePlan['weddingMode'])}><option value="original">Ngân sách gốc</option><option value="alternative">Trần đề xuất (chỉ chọn nếu đồng ý)</option></select></label>
    {f&&<div className="finance-metrics"><Metric title="Gốc" value={money(f.wedding.original)} detail="Gồm vàng"/><Metric title="Đề xuất" value={money(f.wedding.alternative)} detail="Chưa phải báo giá"/><Metric title="Dự kiến đủ mục tiêu" value={monthLabel(f.targetMonth)} detail="Nếu không phát sinh mới"/></div>}
    <div className="table-scroll"><table className="finance-table"><thead><tr><th>Hạng mục (ngoài vàng)</th><th>Gốc</th><th>Đề xuất</th><th>Thực chi</th><th></th></tr></thead><tbody>{p.wedding.map(w=><tr key={w.id}><td><input aria-label="Tên hạng mục cưới" value={w.name} onChange={e=>updateWedding(w.id,{name:e.target.value})}/></td><td><MoneyInput label={'Gốc '+w.name} value={w.original} onChange={v=>updateWedding(w.id,{original:v})}/></td><td><MoneyInput label={'Đề xuất '+w.name} value={w.alternative} onChange={v=>updateWedding(w.id,{alternative:v})}/></td><td><MoneyInput label={'Thực chi '+w.name} value={w.actual??0} onChange={v=>updateWedding(w.id,{actual:v||null})}/></td><td>{removeButton('Xóa '+w.name,()=>set('wedding',p.wedding.filter(x=>x.id!==w.id)))}</td></tr>)}</tbody></table></div>
    <button onClick={()=>set('wedding',[...p.wedding,{id:uuid(),name:'Hạng mục mới',original:0,alternative:0,actual:null}])}><Plus size={16}/> Thêm hạng mục</button>
    <p className="caption">Thực chi đã nhập: {money(f?.wedding.recordedActual??0)}. Chỉ theo dõi, không tự ghi giao dịch hay thay đổi dự báo.</p>
   </Section>
  </>}
  {tab==='data'&&<Section title="Sao lưu & nhập dữ liệu" icon={<ShieldCheck size={18}/>}>
   <p>Kế hoạch được lưu trong trình duyệt này; repo công khai chỉ chứa mã nguồn. Không chia sẻ file sao lưu vì chứa thông tin tài chính.</p>
   <div className="finance-toolbar"><button disabled={!valid} onClick={()=>download(p)}><ArrowDownToLine size={16}/> Tải kế hoạch JSON</button>{importer}</div>
   <p className="caption">File kế hoạch không bao gồm giao dịch. Sao lưu toàn bộ tại trang Giao dịch để giữ cả hai.</p>
  </Section>}
 </div>
}
