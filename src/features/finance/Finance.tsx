import {useEffect,useState,type ChangeEvent} from 'react'
import {ArrowDownToLine,CheckCircle2,Landmark,Plus,ShieldCheck,Upload,Clock,Save,RotateCcw} from 'lucide-react'
import {blankPlan,forecast,isFinancePlan,billRemaining,type FinancePlan,type Bill,type BudgetLine,type WeddingLine,type GoldPurchase} from './model'
import {repository} from '../storage/repository'
import {useLedger} from '../storage/useLedger'
import {liquidityForecast} from './liquidity'
import {deriveBills,deriveForecastBills} from './reconciliation'
import {RecordActual,type RecordRequest} from './RecordActual'
import {budgetReport,debtReport} from './overview'
import {today} from '../../utils/date'
import type {Transaction} from '../../types/transaction'
import {summarize} from '../transactions/calculations'
import {confirmDialog} from '../../utils/confirmDialog'
import {Section} from './FinanceFields'
import type {FinanceTab} from './labels'
import type {FinanceViewModel} from './viewTypes'
import {OverviewView} from './views/OverviewView'
import {BudgetView} from './views/BudgetView'
import {DebtView} from './views/DebtView'
import {MonthsView} from './views/MonthsView'
import {WeddingView} from './views/WeddingView'
export type {FinanceTab} from './labels'
function download(p:FinancePlan){
 const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='flowforge-ke-hoach-rieng-tu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function Finance({all,month,tab,visible,onNavigate}:{all:Transaction[];month:string;tab:FinanceTab;visible:boolean;onNavigate:(tab:FinanceTab)=>void}){
 const {doc}=useLedger()
 const current=doc.data.plan
 const currentRaw=JSON.stringify(current)
 const [draft,setDraft]=useState<{base:string;value:FinancePlan|null}|null>(null)
 const p=draft?draft.value:current
 const saved=draft?.base??currentRaw
 function setPlan(update:FinancePlan|null|((old:FinancePlan|null)=>FinancePlan|null)){
  if(saving)return
  setDraft(old=>{const base=old?.base??currentRaw;const value=typeof update==='function'?update(old?old.value:current):update;return JSON.stringify(value)===base?null:{base,value}})
 }
 const [saving,setSaving]=useState(false)
 const [billFilter,setBillFilter]=useState<'open'|'all'|'paid'>('all')
 const [lenderFilter,setLenderFilter]=useState('')
 const [billSearch,setBillSearch]=useState('')
 const [range,setRange]=useState(12)
 const [focusedMonth,setFocusedMonth]=useState('')
 const [notice,setNotice]=useState('')
 const [importing,setImporting]=useState(false)
 const [record,setRecord]=useState<RecordRequest|null>(null)
 const dirty=draft!==null
 const conflict=dirty&&saved!==currentRaw
 useEffect(()=>{
  if(!dirty)return
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 function set<K extends keyof FinancePlan>(key:K,value:FinancePlan[K]){setPlan(old=>old?{...old,[key]:value}:old);setNotice('')}
 async function save(value=p){
  if(!value||!isFinancePlan(value)){setNotice('Kiểm tra tên, ngày, số tiền và các khoản trùng.');return false}
  if(saving)return false
  setSaving(true)
  try{await repository.mutate('Lưu kế hoạch',data=>{if(JSON.stringify(data.plan)!==saved)throw Error('Kế hoạch đã thay đổi ở tab khác.');data.plan=value});setDraft(null);setNotice('Đã lưu kế hoạch trên trình duyệt này.');return true}
  catch(error){setNotice(error instanceof Error?error.message:'Không lưu được. Hãy tải bản sao trước khi đóng trang.');return false}
  finally{setSaving(false)}
 }
 async function restore(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  setImporting(true)
  try{
   if(file.size>2_000_000)throw Error()
   const raw:unknown=JSON.parse(await file.text())
   if(!isFinancePlan(raw))throw Error()
   if(p&&!await confirmDialog({title:'Nhập kế hoạch tài chính',message:'Thay thế kế hoạch đang có? Giao dịch thực tế không bị thay đổi.',confirmText:'Thay thế'}))return
   if(await save(raw))onNavigate('overview')
  }catch{setNotice('File không hợp lệ hoặc không đúng định dạng kế hoạch FlowForge. Dữ liệu cũ được giữ nguyên.')}
  finally{setImporting(false)}
 }
 if(!visible)return null
 const importer=<label className="file-action"><Upload size={16}/> Nhập kế hoạch JSON<input disabled={importing} type="file" accept="application/json,.json" onChange={restore}/></label>
 if(!p)return <Section title="Bắt đầu quản lý tài chính" icon={<Landmark size={20}/>}>
   <p>Nhập file kế hoạch riêng tư đã chuẩn bị hoặc tạo kế hoạch mới. Giao dịch đã lưu không bị thay đổi.</p>
   <div className="finance-toolbar">{importer}<button type="button" className="primary" onClick={()=>{setPlan(blankPlan(today()));onNavigate('budget')}}><Plus size={16}/> Tạo kế hoạch mới</button></div>
   {notice&&<p role="status" className="finance-note">{notice}</p>}
   <p className="caption"><ShieldCheck size={16}/> Dữ liệu lưu tại trình duyệt, không gửi lên máy chủ. Hãy sao lưu định kỳ; dữ liệu không tự đồng bộ giữa các thiết bị.</p>
 </Section>
 // Do not calculate an invalid draft (e.g. blank date while editing).
 const valid=isFinancePlan(p)
 const effective=deriveBills(p,all)
 const forecastInput={...p,bills:deriveForecastBills(p,all)}
 const f=valid?forecast(forecastInput):null
 const timing=f?liquidityForecast(forecastInput,f.rows):null
 const billStatus=new Map(effective.map(b=>[b.id,b]))
 const billLinks=new Map<string,number>(),weddingLinks=new Map<string,number>()
 for(const t of all){if(t.debtId)billLinks.set(t.debtId,(billLinks.get(t.debtId)??0)+t.amount);if(t.weddingId)weddingLinks.set(t.weddingId,(weddingLinks.get(t.weddingId)??0)+t.amount)}
 const linked=(id:string)=>billLinks.get(id)??0
 const weddingLinked=(id:string)=>weddingLinks.get(id)??0
 const cardRecorded=all.filter(t=>t.cardPayment&&(!p.cardAsOf||t.date>p.cardAsOf)).reduce((sum,t)=>sum+t.amount,0)
 const actualRows=all.filter(t=>t.date.startsWith(month))
 const actual=summarize(actualRows)
 const report=budgetReport(p.budgets,all,month)
 const spendByName=(name:string)=>report.rows.find(r=>r.name===name)?.spent??0
 const debt=debtReport(effective,today())
 const updateBudget=(id:string,patch:Partial<BudgetLine>)=>set('budgets',p.budgets.map(x=>x.id===id?{...x,...patch}:x))
 const updateBill=(id:string,patch:Partial<Bill>)=>set('bills',p.bills.map(x=>x.id===id?{...x,...patch}:x))
 const updateWedding=(id:string,patch:Partial<WeddingLine>)=>set('wedding',p.wedding.map(x=>x.id===id?{...x,...patch}:x))
 const purchases=p.goldPurchases??[]
 const updateGold=(id:string,patch:Partial<GoldPurchase>)=>set('goldPurchases',purchases.map(x=>x.id===id?{...x,...patch}:x))
 const outstanding=debt.open
 const billRows=[...p.bills].sort((a,b)=>a.due.localeCompare(b.due)).filter(b=>(billFilter==='all'||(billFilter==='open'?billRemaining(billStatus.get(b.id)??b)>0:billRemaining(billStatus.get(b.id)??b)===0))&&(!lenderFilter||b.lender===lenderFilter)&&(!billSearch||b.lender.toLocaleLowerCase('vi').includes(billSearch.toLocaleLowerCase('vi'))||b.due.includes(billSearch)))
 const monthRow=f?.rows.find(r=>r.month===focusedMonth)??f?.rows[0]
 const resetDraft=async()=>{if(await confirmDialog({title:'Hủy thay đổi',message:'Khôi phục kế hoạch đã lưu? Bản nháp chưa lưu sẽ bị bỏ.',confirmText:'Hủy thay đổi'})){setDraft(null);setNotice('Đã bỏ bản nháp.')}}
 const cardMinWarning=p.cardMinimum>0&&!p.cardMinimumConfirmed

 const view:FinanceViewModel={p,f,timing,debt,outstanding,actual,actualRows,report,month,cardMinWarning,onNavigate,set,spendByName,updateBudget,cardRecorded,dirty,saving,setRecord,setPlan,setNotice,billFilter,setBillFilter,billSearch,setBillSearch,lenderFilter,setLenderFilter,billRows,billStatus,linked,updateBill,range,setRange,monthRow,setFocusedMonth,purchases,updateGold,all,weddingLinked,updateWedding}
 return <div className="finance">
  <div className="finance-toolbar finance-top">
   <span className={dirty?'save-state unsaved':'save-state'}>{dirty?<Clock size={15}/>:<CheckCircle2 size={15}/>} {dirty?'Có thay đổi chưa lưu':'Đã lưu trên thiết bị'}</span>
   <div className="inline-actions">{dirty&&<button type="button" onClick={resetDraft}><RotateCcw size={15}/> Hủy thay đổi</button>}<button type="button" className="primary" disabled={!dirty||!valid||saving||conflict} onClick={()=>void save()}><Save size={16}/> {saving?'Đang lưu…':'Lưu kế hoạch'}</button></div>
  </div>
  {conflict&&<p role="alert" className="finance-note warning">Kế hoạch đã đổi từ tab khác. Tải bản nháp ở Dữ liệu hoặc hủy thay đổi để lấy phiên bản mới.</p>}
  {notice&&notice!=='Đã lưu kế hoạch trên trình duyệt này.'&&<p className="finance-note" role="status">{notice}</p>}
  {!valid&&<p className="finance-note warning" role="alert">Một số trường không hợp lệ. Kiểm tra tên, ngày và số tiền; chưa lưu hoặc tính dự báo.</p>}
  {tab==='overview'&&<OverviewView {...view}/>}

  {tab==='budget'&&<BudgetView {...view}/>}

  {tab==='debt'&&<DebtView {...view}/>}

  {tab==='months'&&<MonthsView {...view}/>}

  {tab==='wedding'&&<WeddingView {...view}/>}

  {tab==='data'&&<Section title="Sao lưu & nhập dữ liệu" icon={<ShieldCheck size={18}/>}>
   <p>Kế hoạch được lưu trong trình duyệt này; repo công khai chỉ chứa mã nguồn. Không chia sẻ file sao lưu vì chứa thông tin tài chính.</p>
   <div className="finance-toolbar"><button disabled={!valid} onClick={()=>download(p)}><ArrowDownToLine size={16}/> Tải kế hoạch JSON</button>{importer}</div>
   <p className="caption">File kế hoạch chỉ bao gồm kế hoạch. Sao lưu toàn bộ ở phần kho dữ liệu bên dưới để giữ cả lịch sử giao dịch và tháng đã khóa.</p>
  </Section>}
  {record&&<RecordActual key={record.kind+record.reference} entry={record} onClose={()=>setRecord(null)}/>}
 </div>
}
