import {test} from 'node:test'
import assert from 'node:assert/strict'
import {budgetReport,debtReport} from '../src/features/finance/overview.ts'
import type {Transaction} from '../src/types/transaction.ts'
test('budget compares only recorded matching expense categories in selected month',()=>{
 const budgets=[{id:'a',name:'Điện',group:'fixed' as const,cap:100,previous:150},{id:'b',name:'Nước',group:'fixed' as const,cap:20,previous:null}]
 const all:Transaction[]=[
 {id:'1',type:'expense',category:'Điện',date:'2027-01-02',amount:120},
 {id:'2',type:'expense',category:'Khác',date:'2027-01-02',amount:30},
 {id:'3',type:'expense',category:'Điện',date:'2027-02-02',amount:400},
 {id:'4',type:'income',category:'Điện',date:'2027-01-02',amount:900}
 ]
 const r=budgetReport(budgets,all,'2027-01')
 assert.equal(r.matched,120);assert.equal(r.planned,120);assert.equal(r.proposedReduction,50);assert.equal(r.outsideTotal,30);assert.equal(r.over.length,1)
})
test('debt summarizes remaining partial payment, excludes estimate from overdue warning and marks next seven days',()=>{
 const r=debtReport([
 {id:'1',lender:'A',due:'2027-01-01',amount:100,paid:false,paidAmount:25},
 {id:'2',lender:'A',due:'2027-01-02',amount:200,paid:false,dueEstimated:true},
 {id:'3',lender:'B',due:'2027-01-10',amount:50,paid:false},
 {id:'4',lender:'B',due:'2027-01-03',amount:40,paid:true},
 {id:'5',lender:'C',due:'2027-02-03',amount:20,paid:false},
 ],'2027-01-04')
 assert.equal(r.remaining,345);assert.deepEqual(r.overdue.map(b=>b.id),['1']);assert.deepEqual(r.next7.map(b=>b.id),['3']);assert.deepEqual(r.groups.find(g=>g.name==='A'),{name:'A',remaining:275,count:2})
})
test('stable budget identity survives category rename; retired ID remains outside',()=>{
 const budget=[{id:'a',name:'Điện mới',group:'fixed' as const,cap:100,previous:null}]
 const all:Transaction[]=[{id:'x',type:'expense',category:'Điện cũ',budgetId:'a',amount:70,date:'2027-01-01'},{id:'y',type:'expense',category:'Điện mới',budgetId:'deleted',amount:20,date:'2027-01-01'}]
 const r=budgetReport(budget,all,'2027-01');assert.equal(r.matched,70);assert.equal(r.outsideTotal,20)
})

test('linked debt and wedding transactions are intentionally outside living budget, not unmatched',()=>{
 const b=[{id:'a',name:'Trả nợ',group:'fixed' as const,cap:100,previous:null}]
 const r=budgetReport(b,[{id:'x',type:'expense',category:'Trả nợ',amount:75,date:'2027-01-01',debtId:'debt'},{id:'y',type:'expense',category:'Khác',amount:25,date:'2027-01-01'}],'2027-01')
 assert.equal(r.matched,0);assert.equal(r.linkedTotal,75);assert.equal(r.unmatchedTotal,25);assert.equal(r.outsideTotal,100);assert.deepEqual(r.outside,[['Khác',25]])
})
