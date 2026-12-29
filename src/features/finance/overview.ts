import type { Transaction } from '../../types/transaction.ts'
import { billRemaining, type Bill, type BudgetLine } from './model.ts'
/** Use stable category identity for planned recurring charges; legacy entries may match by name. */
export function recurringBudget(budgets:BudgetLine[],r:{budgetId?:string;category:string}){
 return r.budgetId?budgets.find(b=>b.id===r.budgetId):budgets.find(b=>b.name===r.category)
}
/** Actual spending exactly matched to the user's plan categories; never guess aliases. */
export function budgetReport(budgets:BudgetLine[],all:Transaction[],month:string){
 const names=new Map(budgets.map(b=>[b.name,b.id])),ids=new Set(budgets.map(b=>b.id))
 const spent=new Map<string,number>(),outsideMap=new Map<string,number>(),linkedMap=new Map<string,number>()
 for(const t of all){
  if(t.type!=='expense'||!t.date.startsWith(month))continue
  if(t.debtId||t.cardPayment||t.weddingId||t.goldPurchaseId){linkedMap.set(t.category,(linkedMap.get(t.category)??0)+t.amount);continue}
  const id=t.budgetId?(ids.has(t.budgetId)?t.budgetId:undefined):names.get(t.category)
  if(id)spent.set(id,(spent.get(id)??0)+t.amount)
  else outsideMap.set(t.category,(outsideMap.get(t.category)??0)+t.amount)
 }
 const rows=budgets.map(b=>({...b,spent:spent.get(b.id)??0}))
 const planned=rows.reduce((s,r)=>s+r.cap,0),matched=rows.reduce((s,r)=>s+r.spent,0)
 const outside=[...outsideMap].sort((a,b)=>b[1]-a[1]),linked=[...linkedMap].sort((a,b)=>b[1]-a[1]),unmatchedTotal=outside.reduce((s,r)=>s+r[1],0),linkedTotal=linked.reduce((s,r)=>s+r[1],0),outsideTotal=unmatchedTotal+linkedTotal
 const comparable=rows.filter(r=>r.previous!==null),proposedReduction=comparable.reduce((s,r)=>s+(r.previous??0)-r.cap,0)
 return {rows,planned,matched,outside,outsideTotal,linked,linkedTotal,unmatchedTotal,proposedReduction,over:rows.filter(r=>r.spent>r.cap)}
}
export function debtReport(bills:Bill[],today:string){
 const open=bills.filter(b=>billRemaining(b)>0).sort((a,b)=>a.due.localeCompare(b.due))
 const cutoff=new Date(today+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()+7)
 const soon=cutoff.toISOString().slice(0,10)
 const overdue=open.filter(b=>!b.dueEstimated&&b.due<today)
 const next7=open.filter(b=>!b.dueEstimated&&b.due>=today&&b.due<=soon)
 return {open,overdue,next7,remaining:open.reduce((n,b)=>n+billRemaining(b),0),groups:[...new Set(bills.map(b=>b.lender))].map(name=>({name,remaining:open.filter(b=>b.lender===name).reduce((s,b)=>s+billRemaining(b),0),count:open.filter(b=>b.lender===name).length}))}
}
