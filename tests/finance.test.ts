import { test } from 'node:test'
import assert from 'node:assert/strict'
import {blankPlan,forecast,isFinancePlan,weddingTotals} from '../src/features/finance/model.ts'
function example(){
 const p=blankPlan('2027-01-01')
 return {...p,goalMode:'wedding' as const,salary:10000000,bonus:4000000,bonusMonth:'2027-01',weddingDate:'2027-04-15',buffer:1000000,
 cardBalance:6000000,cardApr:36, goldPrice:2000000,goldUnits:2,
 budgets:[{id:'one',name:'Sinh hoạt',group:'fixed' as const,cap:3000000,previous:4000000}],
 bills:[{id:'a',lender:'Ví',due:'2027-01-10',amount:2000000,paid:false},{id:'b',lender:'Ví',due:'2027-02-10',amount:1000000,paid:false}],
 wedding:[{id:'w',name:'Tiệc',original:6000000,alternative:5000000,actual:null}]}
}
test('validates dates and unique IDs',()=>{
 const p=example();assert.ok(isFinancePlan(p));assert.ok(!isFinancePlan({...p,weddingDate:'2027-02-30'}));assert.ok(!isFinancePlan({...p,bills:[p.bills[0],p.bills[0]]}))
})
test('mandatory bills, reserve, card interest, then savings; gold allocation is not double charged',()=>{
 const f=forecast(example());const [jan,feb,mar]=f.rows
 assert.equal(jan.interest,180000);assert.equal(jan.cardPayment,6180000);assert.equal(jan.reserve,1000000);assert.equal(jan.fund,1820000)
 assert.equal(feb.interest,0);assert.equal(feb.fund,7820000);assert.equal(feb.goldBuy,1);assert.equal(feb.cash,5820000)
 assert.equal(mar.goldUnits,2);assert.equal(f.weddingFund,14820000);assert.equal(f.gap,0);assert.equal(f.cardClear,'2027-01')
})
test('shortfall never manufactures card payment; overdue unpaid rolls to start',()=>{
 const p=example();p.salary=0;p.bonus=0;p.bills[0].due='2026-12-31'
 const f=forecast(p);assert.equal(f.rows[0].installments,2000000);assert.equal(f.rows[0].cardPayment,0);assert.equal(f.rows[0].shortfall,5000000);assert.ok(f.shortfall)
})
test('alternative target is not applied without mode change, excludes wedding month',()=>{
 const p=example();assert.equal(weddingTotals(p).target,10000000);p.weddingMode='alternative';assert.equal(weddingTotals(p).target,9000000)
 p.weddingDate='2027-02-01';assert.equal(forecast(p).weddingFund,1820000)
})
test('rejects duplicated category names even with different ids and rejects invalid purchase',()=>{
 const p=example()
 assert.ok(!isFinancePlan({...p,budgets:[p.budgets[0],{...p.budgets[0],id:'two'}]}))
 assert.ok(!isFinancePlan({...p,goldPurchases:[{id:'g',date:'2027-01-01',units:1,unitPrice:0}]}))
 assert.ok(isFinancePlan({...p,goldPurchases:[{id:'g',date:'2027-01-01',units:1,unitPrice:1000}]}))
})
test('first month reductions bounded at zero and no repeated bonus',()=>{
 const p=example();p.firstFixedReduction=99999999
 const f=forecast(p)
 assert.equal(f.rows[0].fixed,0)
 assert.equal(f.rows[1].fixed,3000000)
 assert.equal(f.rows[0].income,14000000)
 assert.equal(f.rows[1].income,10000000)
})
test('paid obligation before starting month is not charged twice',()=>{
 const p=example();p.bills[0].due='2026-12-31';p.bills[0].paid=true
 assert.equal(forecast(p).rows[0].installments,0)
})
test('no automatic minimum-payment deduction and target mode stays unchanged on actual updates',()=>{
 const p=example();p.cardMinimum=1000000;p.cardMinimumConfirmed=false
 const before=forecast(p);p.cardMinimumConfirmed=true;p.wedding[0].actual=2000000
 assert.equal(forecast(p).rows[0].cardPayment,before.rows[0].cardPayment)
 assert.equal(forecast(p).weddingFund,before.weddingFund)
})

test('partial payment is remaining liability but in-period obligation is not silently removed',()=>{
 const p=example()
 const partial={...p.bills[0],paidAmount:500000}
 p.bills[0]=partial
 assert.ok(isFinancePlan(p))
 assert.equal(forecast(p).rows[0].installments,2000000)
 p.bills[0].due='2026-12-31'
 assert.equal(forecast(p).rows[0].installments,1500000)
 assert.ok(!isFinancePlan({...p,bills:[{...partial,paid:true}]}))
 assert.ok(!isFinancePlan({...p,bills:[{...partial,paidAmount:2000001}]}))
})
test('unfunded obligations carry to next month before card repayment and new savings',()=>{
 const p=example();p.salary=4_000_000;p.bonus=0;p.buffer=0;p.cardApr=0
 p.bills=[{id:'a',lender:'Ví',due:'2027-01-10',amount:4_000_000,paid:false}]
 const [jan,feb,mar,apr,may]=forecast(p).rows
 assert.equal(jan.shortfall,3_000_000);assert.equal(jan.arrears,3_000_000);assert.equal(jan.fund,0)
 assert.equal(feb.arrearsPayment,1_000_000);assert.equal(feb.cardPayment,0)
 assert.equal(mar.arrears,1_000_000);assert.equal(apr.arrears,0);assert.equal(apr.cardPayment,0)
 assert.equal(may.cardPayment,1_000_000)
})
test('known minimum due is funded before reserve, without double-counting principal',()=>{
 const p={...blankPlan('2027-01-01'),goalMode:'wedding' as const,salary:3_000_000,buffer:2_000_000,cardBalance:10_000_000,cardApr:39.4,cardMinimum:1_000_000,cardMinimumDue:'2027-01-10',weddingDate:'2027-12-01',budgets:[{id:'a',name:'Sinh hoạt',group:'fixed' as const,cap:2_000_000,previous:null}]}
 const r=forecast(p).rows[0]
 assert.equal(r.cardPayment,1_000_000);assert.equal(r.minimumPaid,1_000_000);assert.equal(r.bufferContribution,0);assert.equal(r.cardClosing,9_328_333)
 const s=forecast({...p,salary:2_500_000}).rows[0];assert.equal(s.minimumShortfall,500_000);assert.equal(s.bufferContribution,0);assert.ok(forecast({...p,salary:2_500_000}).shortfall)
})
