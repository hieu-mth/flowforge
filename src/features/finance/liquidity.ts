import {billRemaining,type FinancePlan,type forecast} from './model.ts'
export type CashEvent={date:string;label:string;inflow:number;outflow:number;estimated:boolean}
const dayCount=(month:string)=>{const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m,0)).getUTCDate()}
const dateAt=(month:string,day:number)=>month+'-'+String(Math.min(dayCount(month),Math.max(1,day))).padStart(2,'0')
/** Required cash balance by date. This is a timing stress test, not a claim of actual payment. */
export function liquidityForecast(p:FinancePlan,rows:ReturnType<typeof forecast>['rows']){
 const unknown:string[]=[]
 if(!p.salaryDay&&p.salary>0)unknown.push('Ngày nhận lương')
 if(!p.bonusDay&&p.bonus>0)unknown.push('Ngày nhận thưởng')
 if(p.workingOpeningCash===null||p.workingOpeningCash===undefined)unknown.push('Tiền thanh toán có sẵn đầu kỳ (không gồm quỹ cưới)')
 if(unknown.length)return {ready:false as const,unknown,months:[],events:[]}
 let cash=p.workingOpeningCash??0
 const all: (CashEvent&{balance:number})[]=[],months:{month:string;lowest:number;end:number;gap:number;firstGap:string|null}[]=[]
 for(const r of rows){
  const days=dayCount(r.month),events:CashEvent[]=[]
  const add=(date:string,label:string,inflow:number,outflow:number,estimated=false)=>{if(inflow||outflow)events.push({date,label,inflow,outflow,estimated})}
  add(dateAt(r.month,p.salaryDay||1),'Lương dự kiến',p.salary,0)
  if(r.month===p.bonusMonth)add(dateAt(r.month,p.bonusDay||1),'Thưởng dự kiến',p.bonus,0)
  // Use explicit fixed dates when available; distribute remaining monthly living expenses conservatively.
  const fixedDated=p.budgets.filter(b=>b.group==='fixed'&&!!b.dueDay)
  const fixedTotal=p.budgets.filter(b=>b.group==='fixed').reduce((n,b)=>n+b.cap,0)
  let assigned=0
  for(const b of fixedDated){const n=Math.min(b.cap,Math.floor(b.cap*r.fixed/Math.max(1,fixedTotal)));assigned+=n;add(dateAt(r.month,b.dueDay!),b.name,0,n,r.fixed!==fixedTotal)}
  const undated=r.fixed+r.flexible-assigned
  const base=Math.floor(undated/days),rem=undated%days
  for(let i=1;i<=days;i++)add(dateAt(r.month,i),'Sinh hoạt phân bổ (ước tính)',0,base+(i<=rem?1:0),true)
  for(const b of r.due)add(b.due.slice(0,7)<r.month?dateAt(r.month,1):b.due,b.lender,0,b.due.slice(0,7)<r.month?billRemaining(b):b.amount,!!b.dueEstimated)
  if(r.minimumDue>0)add(p.cardMinimumDue.slice(0,7)<r.month?dateAt(r.month,1):p.cardMinimumDue,'Tối thiểu thẻ đến hạn',0,r.minimumDue)
  add(dateAt(r.month,days),'Trả thêm thẻ',0,Math.max(0,r.cardPayment-r.minimumPaid),true)
  add(dateAt(r.month,days),'Giữ đệm',0,r.bufferContribution,true)
  add(dateAt(r.month,days),'Chuyển quỹ tích lũy',0,Math.max(0,r.contribution),true)
  // Income on the same day is assumed available before due payments; flag intraday order as unverified.
  events.sort((a,b)=>a.date.localeCompare(b.date)||b.inflow-a.inflow)
  let lowest=cash,firstGap:string|null=cash<0?dateAt(r.month,1):null
  for(const e of events){cash+=e.inflow-e.outflow;lowest=Math.min(lowest,cash);if(cash<0&&!firstGap)firstGap=e.date;all.push({...e,balance:cash})}
  months.push({month:r.month,lowest,end:cash,gap:Math.max(0,-lowest),firstGap})
 }
 return {ready:true as const,unknown,months,events:all}
}
