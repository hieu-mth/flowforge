import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blankPlan,forecast,isFinancePlan,goldValue,monthlyBudget} from '../src/features/finance/model.ts'
import {liquidityForecast} from '../src/features/finance/liquidity.ts'
import {safeAllowance,recordActual} from '../src/features/finance/reconciliation.ts'
import {emptyData,isLedgerData,makeDocument,parseBackup} from '../src/features/storage/schema.ts'

test('first-month reductions govern actual allowance; fixed expenses reserved once',()=>{
 const p={...blankPlan('2027-01-01'),workingOpeningCash:10_000_000,firstFixedReduction:2_400_000,firstFlexibleReduction:600_000,budgets:[{id:'fixed',name:'Cố định',group:'fixed' as const,cap:5_000_000,previous:null},{id:'flex',name:'Linh hoạt',group:'flexible' as const,cap:1_000_000,previous:null}]}
 const d={...emptyData(),plan:p,recurring:[{id:'r',name:'Hóa đơn',category:'Cố định',amount:1_000_000,day:10}]}
 assert.equal(monthlyBudget(p,'2027-01').total,3_000_000)
 assert.equal(monthlyBudget(p,'2027-02').total,6_000_000)
 const r=safeAllowance(d,'2027-01-01');assert.ok(r?.ready)
 assert.equal(r.budgetRemaining,3_000_000);assert.equal(r.fixedPending,1_600_000);assert.equal(r.remaining,400_000)
 d.transactions.push({id:'t',type:'expense',amount:1_000_000,date:'2027-01-01',category:'Cố định',budgetId:'fixed',recurringId:'r'})
 const paid=safeAllowance(d,'2027-01-01');assert.ok(paid?.ready);assert.equal(paid.pending,0);assert.equal(paid.remaining,400_000)
})
test('verified opening cash pays obligatory gap once and keeps rest outside wedding fund',()=>{
 const p={...blankPlan('2027-01-01'),workingOpeningCash:1_000_000,bills:[{id:'b',lender:'Mẫu',due:'2027-01-10',amount:600_000,paid:false},{id:'b2',lender:'Mẫu',due:'2027-02-10',amount:500_000,paid:false}]}
 const f=forecast(p,2);assert.equal(f.rows[0].arrears,0);assert.equal(f.rows[0].workingUsed,600_000);assert.equal(f.rows[0].workingClosing,400_000);assert.equal(f.rows[0].fund,0)
 assert.equal(f.rows[1].arrears,100_000);assert.equal(f.rows[1].workingClosing,0)
 const l=liquidityForecast(p,f.rows);assert.ok(l.ready);assert.equal(l.months[0].gap,0);assert.equal(l.months[0].end,400_000);assert.equal(l.months[1].end,-100_000)
})
test('unpaid minimum is timing risk but not fictional debit of the next month',()=>{
 const p={...blankPlan('2027-01-01'),workingOpeningCash:500_000,cardBalance:1_000_000,cardMinimum:800_000,cardMinimumDue:'2027-01-15'}
 const f=forecast(p,2);assert.equal(f.rows[0].minimumPaid,500_000);assert.equal(f.rows[0].minimumShortfall,300_000);assert.equal(f.rows[0].cardClosing,500_000)
 const l=liquidityForecast(p,f.rows);assert.ok(l.ready);assert.equal(l.months[0].gap,300_000);assert.equal(l.months[0].end,0);assert.equal(l.months[1].gap,0);assert.equal(l.months[1].end,0)
 const unknown={...p,cardMinimumDue:''};assert.equal(forecast(unknown,1).rows[0].minimumDue,800_000);assert.equal(liquidityForecast(unknown,forecast(unknown,1).rows).ready,false)
})
test('gold half and hundredth units validated, planned, recorded and restored without floating VND',()=>{
 const p={...blankPlan('2027-01-01'),salary:10_000_000,openingGoldUnits:0.5,openingGoldCost:7_000_000,goldUnits:1.75,goldPurchaseStep:0.5,goldPrice:14_000_000,goldPurchases:[{id:'g',date:'2027-01-01',units:0.5,unitPrice:14_000_001}]}
 assert.ok(isFinancePlan(p));assert.equal(goldValue(0.5,14_000_001),7_000_001)
 assert.ok(!isFinancePlan({...p,goldUnits:1.123}));assert.ok(!isFinancePlan({...p,goldPurchaseStep:0}))
 const rows=forecast(p,3).rows;assert.deepEqual(rows.map(r=>r.goldBuy),[0.5,0.5,0.25]);assert.equal(rows[2].goldUnits,1.75);assert.equal(rows[2].goldCost,24_500_000)
 const d={...emptyData(),plan:p};recordActual(d,'gold','g',7_000_001,'2027-01-01','tx','2027-01-02');assert.ok(isLedgerData(d));assert.deepEqual(parseBackup(makeDocument(d)),d)
 assert.throws(()=>recordActual(d,'gold','g',7_000_001,'2027-01-01','tx2','2027-01-02'))
})
test('large valid backup roundtrips instead of exceeding an arbitrary import contract',()=>{
 const d=makeDocument({...emptyData(),transactions:Array.from({length:20000},(_,i)=>({id:'t'+i,type:'expense',amount:1,date:'2026-12-01',category:'Mẫu',note:'x'.repeat(1000)}))})
 const json=JSON.stringify(d);assert.ok(Buffer.byteLength(json)>20_000_000);assert.deepEqual(parseBackup(JSON.parse(json)),d.data)
})

test('minimum shortfall remains in the required cash stress through the rest of that month',()=>{
 const p={...blankPlan('2027-01-01'),workingOpeningCash:1_000_000,cardBalance:1_000_000,cardMinimum:500_000,cardMinimumDue:'2027-01-05',bills:[{id:'b',lender:'Mẫu',due:'2027-01-20',amount:1_000_000,paid:false}]}
 const f=forecast(p,2);assert.equal(f.rows[0].minimumShortfall,500_000)
 const l=liquidityForecast(p,f.rows);assert.ok(l.ready);assert.equal(l.months[0].gap,500_000);assert.equal(l.months[0].firstGap,'2027-01-20');assert.equal(l.months[1].gap,0)
})
test('missing gold price does not report a fully funded target',()=>{
 const p={...blankPlan('2027-01-01'),goldUnits:5,salary:10_000_000}
 const f=forecast(p);assert.equal(f.targetUnpriced,true);assert.equal(f.targetConfigured,false);assert.equal(f.targetMonth,null)
 const wedding=forecast({...p,goalMode:'wedding',wedding:[{id:'w',name:'Mẫu',original:1,alternative:1,actual:null}]});assert.equal(wedding.targetUnpriced,true);assert.equal(wedding.targetConfigured,false)
 const owned=forecast({...p,openingGoldUnits:5});assert.equal(owned.targetUnpriced,false);assert.equal(owned.targetConfigured,true)
})
test('confirmed manual prepaid and linked prepaid share one schedule without double deduction',async()=>{
 const {deriveForecastBills,recordBillPayment}=await import('../src/features/finance/reconciliation.ts')
 const p={...blankPlan('2027-02-01'),workingOpeningCash:1_000_000,bills:[{id:'b',lender:'Mẫu',due:'2027-03-10',amount:900_000,paid:false,paidAmount:200_000,paidDate:'2027-01-05'}]}
 const d={...emptyData(),plan:p};recordBillPayment(d,'b',100_000,'2027-01-10','linked','2027-01-20');assert.ok(isLedgerData(d))
 const withLinks={...p,bills:deriveForecastBills(p,d.transactions)}
 const f=forecast(withLinks,2);assert.equal(f.rows[0].debt,600_000);assert.equal(f.rows[1].installments,600_000)
 const l=liquidityForecast(withLinks,f.rows);assert.ok(l.ready);assert.equal(l.months[1].end,400_000)
 const unknown={...p,bills:[{...p.bills[0],paidDate:undefined}]};assert.equal(forecast(unknown,2).rows[1].installments,900_000)
})
test('recurring budget identity survives category rename without double reserve',()=>{
 const p={...blankPlan('2027-01-01'),workingOpeningCash:6000,budgets:[{id:'fixed',name:'Tên mới',group:'fixed' as const,cap:3000,previous:null},{id:'flex',name:'Khác',group:'flexible' as const,cap:1000,previous:null}]}
 const d={...emptyData(),plan:p,recurring:[{id:'r',name:'Mẫu',category:'Tên cũ',budgetId:'fixed',amount:1000,day:1}]}
 assert.ok(isLedgerData(d));const a=safeAllowance(d,'2027-01-01');assert.ok(a?.ready);assert.equal(a.fixedPending,2000);assert.equal(a.remaining,1000)
})
