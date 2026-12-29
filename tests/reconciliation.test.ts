import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emptyData,isLedgerData,assertMonthOpen} from '../src/features/storage/schema.ts'
import {blankPlan} from '../src/features/finance/model.ts'
import {recordBillPayment,deriveBills,deriveForecastBills,calculateClose,closeMonth,reopenMonth} from '../src/features/finance/reconciliation.ts'
test('linked bill payment derives remaining balance from actual ledger without duplicate manual deduction',()=>{
 const d=emptyData();d.plan={...blankPlan('2027-01-01'),bills:[{id:'a',lender:'Ví',due:'2027-01-20',amount:1000,paid:false,paidAmount:200}]}
 recordBillPayment(d,'a',350,'2027-01-10','x','2027-01-15')
 assert.equal(deriveBills(d.plan,d.transactions)[0].paidAmount,550);assert.equal(d.plan.bills[0].paidAmount,200);assert.equal(d.transactions[0].amount,350);assert.ok(isLedgerData(d))
 assert.throws(()=>recordBillPayment(d,'a',500,'2027-01-10','z','2027-01-15'))
 d.transactions=[];assert.equal(deriveBills(d.plan,d.transactions)[0].paidAmount,200)
})
test('close only ended month with matching cash; carry previous closing; reopen latest only',()=>{
 const d=emptyData();d.transactions=[{id:'a',type:'income',amount:200,category:'Lương',date:'2027-01-10'}]
 assert.throws(()=>closeMonth(d,'2027-01',100,299,'2027-02','2027-02-01T00:00:00Z'))
 closeMonth(d,'2027-01',100,300,'2027-02','2027-02-01T00:00:00Z');assert.throws(()=>assertMonthOpen(d,'2027-01-02'))
 assert.equal(calculateClose(d,'2027-02',999).opening,300)
 closeMonth(d,'2027-02',999,300,'2027-03','2027-03-01T00:00:00Z');assert.throws(()=>reopenMonth(d,'2027-01'));reopenMonth(d,'2027-02');assert.equal(d.closes.length,1);assert.ok(isLedgerData(d))
})

test('payments before a new forecast opening reduce future scheduled obligation exactly once',()=>{
 const d=emptyData();d.plan={...blankPlan('2027-02-01'),bills:[{id:'a',lender:'Ví',due:'2027-02-10',amount:1000,paid:false}]}
 recordBillPayment(d,'a',250,'2027-01-10','x','2027-02-15')
 recordBillPayment(d,'a',100,'2027-02-10','y','2027-02-15')
 assert.equal(deriveForecastBills(d.plan,d.transactions)[0].amount,750)
 assert.equal(deriveBills(d.plan,d.transactions)[0].paidAmount,350)
})
test('safe allowance requires opening cash and reserves verified debt before suggesting daily spend',async()=>{
 const {safeAllowance}=await import('../src/features/finance/reconciliation.ts')
 const d=emptyData();d.plan={...blankPlan('2027-01-01'),salary:10000,budgets:[{id:'b',name:'Điện',group:'fixed',cap:1000,previous:null}],bills:[{id:'a',lender:'Ví',amount:9000,paid:false,due:'2027-01-15'}]}
 assert.equal(safeAllowance(d,'2027-01-01')?.ready,false)
 d.plan.workingOpeningCash=1000
 const r=safeAllowance(d,'2027-01-01')
 assert.ok(r?.ready);assert.equal(r.perDay,0);assert.equal(r.mandatory,9000)
})
