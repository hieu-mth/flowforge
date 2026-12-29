import type { Transaction } from '../../types/transaction.ts'
import { billRemaining, type Bill, type BudgetLine } from './model.ts'
/** Actual spending exactly matched to the user's plan categories; never guess aliases. */
export function budgetReport(budgets:BudgetLine[],all:Transaction[],month:string){
 const spent=new Map<string,number>()
 for(const t of all)if(t.type==='expense'&&t.date.startsWith(month))spent.set(t.category,(spent.get(t.category)??0)+t.amount)
 const rows=budgets.map(b=>({...b,spent:spent.get(b.name)??0}))
 const names=new Set(budgets.map(b=>b.name))
 const planned=rows.reduce((s,r)=>s+r.cap,0)
 const matched=rows.reduce((s,r)=>s+r.spent,0)
 const outside=[...spent].filter(([name])=>!names.has(name)).sort((a,b)=>b[1]-a[1])
 const outsideTotal=outside.reduce((s,r)=>s+r[1],0)
 const comparable=rows.filter(r=>r.previous!==null)
 const proposedReduction=comparable.reduce((s,r)=>s+(r.previous??0)-r.cap,0)
 return {rows,planned,matched,outside,outsideTotal,proposedReduction,over:rows.filter(r=>r.spent>r.cap)}
}
export function debtReport(bills:Bill[],today:string){
 const open=bills.filter(b=>billRemaining(b)>0).sort((a,b)=>a.due.localeCompare(b.due))
 const cutoff=new Date(today+'T00:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()+7)
 const soon=cutoff.toISOString().slice(0,10)
 const overdue=open.filter(b=>!b.dueEstimated&&b.due<today)
 const next7=open.filter(b=>!b.dueEstimated&&b.due>=today&&b.due<=soon)
 return {open,overdue,next7,remaining:open.reduce((n,b)=>n+billRemaining(b),0),groups:[...new Set(bills.map(b=>b.lender))].map(name=>({name,remaining:open.filter(b=>b.lender===name).reduce((s,b)=>s+billRemaining(b),0),count:open.filter(b=>b.lender===name).length}))}
}
