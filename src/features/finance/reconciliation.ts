import {billPaidAmount,goldValue,goldUnitsLabel,monthlyBudget,type Bill,type FinancePlan} from './model.ts'
import type {Transaction} from '../../types/transaction.ts'
import type {LedgerData,MonthClose} from '../storage/schema.ts'
import {budgetReport,recurringBudget} from './overview.ts'
import {summarize} from '../transactions/calculations.ts'
import {shiftMonth,isCalendarDate,isCloseTimestamp} from '../../utils/date.ts'
export function deriveBills(p:FinancePlan,transactions:Transaction[],before?:string):Bill[]{
 const linked=new Map<string,number>()
 for(const t of transactions)if(t.type==='expense'&&t.debtId&&(!before||t.date<before))linked.set(t.debtId,(linked.get(t.debtId)??0)+t.amount)
 return p.bills.map(b=>{const paidAmount=Math.min(b.amount,billPaidAmount(b)+(linked.get(b.id)??0));return {...b,paid:paidAmount===b.amount,paidAmount}})
}
export function recordBillPayment(data:LedgerData,billId:string,amount:number,date:string,id:string,today:string){
 if(!data.plan||!Number.isSafeInteger(amount)||amount<=0||!isCalendarDate(date)||date>today)throw Error('Ngày hoặc số tiền thanh toán không hợp lệ.')
 if(data.closes.some(c=>c.month===date.slice(0,7)))throw Error('Tháng đã chốt; cần mở khóa trước.')
 const bill=deriveBills(data.plan,data.transactions).find(b=>b.id===billId)
 if(!bill||amount>bill.amount-billPaidAmount(bill))throw Error('Khoản trả vượt dư nợ hoặc không còn tồn tại.')
 if(data.transactions.some(t=>t.id===id))throw Error('Giao dịch đã ghi.')
 data.transactions.unshift({id,type:'expense',amount,category:'Trả nợ',date,note:'Thanh toán '+bill.lender,debtId:bill.id})
}
export function calculateClose(data:LedgerData,month:string,opening:number){
 const previous=data.closes.find(c=>c.month===shiftMonth(month,-1))
 const base=previous?.closing??opening
 const {income,expense}=summarize(data.transactions.filter(t=>t.date.startsWith(month)))
 return {opening:base,income,expense,expected:base+income-expense,previous}
}
export function closeMonth(data:LedgerData,month:string,opening:number,confirmed:number,currentMonth:string,closedAt=new Date().toISOString()){
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)||month>=currentMonth||!isCloseTimestamp(month,closedAt))throw Error('Chỉ chốt tháng đã kết thúc.')
 if(data.closes.some(c=>c.month>=month))throw Error('Chốt theo thứ tự thời gian; mở lại kỳ mới hơn trước.')
 const c=calculateClose(data,month,opening)
 if(!Number.isSafeInteger(c.opening)||!Number.isSafeInteger(confirmed)||c.opening<0||confirmed<0||c.expected!==confirmed)throw Error('Số dư không khớp. Đối soát và ghi khoản chênh lệch thực tế trước khi chốt.')
 const result:MonthClose={month,opening:c.opening,closing:confirmed,income:c.income,expense:c.expense,closedAt}
 data.closes.push(result);return result
}
export function reopenMonth(data:LedgerData,month:string){
 const latest=[...data.closes].sort((a,b)=>b.month.localeCompare(a.month))[0]
 if(latest?.month!==month)throw Error('Chỉ có thể mở lại tháng chốt mới nhất.')
 data.closes=data.closes.filter(c=>c.month!==month)
}
export type ActualKind='bill'|'card'|'wedding'|'gold'
export function recordActual(data:LedgerData,kind:ActualKind,reference:string,amount:number,date:string,id:string,today:string){
 if(kind==='bill'){recordBillPayment(data,reference,amount,date,id,today);return}
 if(!data.plan||!Number.isSafeInteger(amount)||amount<=0||!isCalendarDate(date)||date>today||data.closes.some(c=>c.month===date.slice(0,7))||data.transactions.some(t=>t.id===id))throw Error('Không thể ghi giao dịch: ngày, số tiền, kỳ đã khóa hoặc ID trùng.')
 if(kind==='card'){data.transactions.unshift({id,type:'expense',amount,date,category:'Trả nợ',note:'Thanh toán '+data.plan.cardName,cardPayment:true});return}
 if(kind==='wedding'){const w=data.plan.wedding.find(w=>w.id===reference);if(!w)throw Error('Không tìm thấy hạng mục cưới.');data.transactions.unshift({id,type:'expense',amount,date,category:'Cưới hỏi',note:w.name,weddingId:w.id});return}
 const g=data.plan.goldPurchases?.find(g=>g.id===reference)
 if(!g||g.date!==date||goldValue(g.units,g.unitPrice)!==amount||data.transactions.some(t=>t.goldPurchaseId===reference))throw Error('Không khớp nhật ký mua vàng hoặc đã ghi giao dịch.')
 data.transactions.unshift({id,type:'expense',amount,date,category:'Vàng cưới',note:goldUnitsLabel(g.units)+' chỉ vàng',goldPurchaseId:g.id})
}
/** Actual cash is available only after a verified opening anchor or prior closed month. */
export function safeAllowance(data:LedgerData,today:string){
 const p=data.plan,month=today.slice(0,7)
 if(!p)return null
 const prev=data.closes.find(c=>c.month===shiftMonth(month,-1))
 const opening=prev?.closing??(p.startMonth===month?p.workingOpeningCash:null)
 if(opening===undefined||opening===null)return {ready:false as const}
 const current=data.transactions.filter(t=>t.date.startsWith(month)&&t.date<=today)
 const totals=summarize(current)
 const bills=deriveBills(p,data.transactions.filter(t=>t.date<=today)).filter(b=>b.due.slice(0,7)<=month)
 const mandatory=bills.reduce((n,b)=>n+b.amount-billPaidAmount(b),0)
 const minimum=!p.cardMinimumConfirmed&&(!p.cardMinimumDue||p.cardMinimumDue.slice(0,7)<=month)?Math.min(p.cardMinimum,p.cardBalance):0
 const unpaidRecurring=data.recurring.filter(r=>!current.some(t=>t.recurringId===r.id))
 const pending=unpaidRecurring.reduce((n,r)=>n+r.amount,0)
 const report=budgetReport(p.budgets,current,month)
 const cap=monthlyBudget(p,month)
 const pendingBudget=unpaidRecurring.filter(r=>!!recurringBudget(p.budgets,r)).reduce((n,r)=>n+r.amount,0)
 const pendingFixed=unpaidRecurring.filter(r=>recurringBudget(p.budgets,r)?.group==='fixed').reduce((n,r)=>n+r.amount,0)
 const fixedSpent=report.rows.filter(b=>b.group==='fixed').reduce((n,b)=>n+b.spent,0)
 // Reserve the remaining fixed budget even if it hasn't been added to recurring bills.
 // An unpaid recurring charge matching a fixed category is reserved once.
 const fixedPending=Math.max(0,cap.fixed-fixedSpent-pendingFixed)
 const budgetRemaining=cap.total-report.matched
 const cash=opening+totals.balance
 const remaining=Math.min(budgetRemaining-pendingBudget-fixedPending,cash-mandatory-minimum-pending-fixedPending-p.buffer)
 const [y,m]=month.split('-').map(Number),daysLeft=new Date(y,m,0).getDate()-Number(today.slice(8))+1
 return {ready:true as const,cash,mandatory,minimum,pending,fixedPending,budgetRemaining,remaining,daysLeft,perDay:Math.max(0,Math.floor(remaining/daysLeft))}
}
/** Linked cash paid before the opening month must not be scheduled a second time. */
export function deriveForecastBills(p:FinancePlan,transactions:Transaction[]):Bill[]{
 const before=p.startMonth+'-01'
 const known=new Map<string,number>()
 for(const t of transactions)if(t.debtId&&t.type==='expense'&&t.date<before)known.set(t.debtId,(known.get(t.debtId)??0)+t.amount)
 const effective=deriveBills(p,transactions,before)
 return p.bills.flatMap((b,i)=>{
  if(b.due<before)return [effective[i]]
  const amount=b.amount-(known.get(b.id)??0)
  if(amount<=0)return []
  const paidAmount=Math.min(amount,billPaidAmount(b))
  return [{...b,amount,paidAmount,paid:paidAmount===amount}]
 })
}
