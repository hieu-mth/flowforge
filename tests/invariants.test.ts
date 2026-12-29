import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blankPlan,forecast,isFinancePlan} from '../src/features/finance/model.ts'
import {liquidityForecast} from '../src/features/finance/liquidity.ts'
test('250 deterministic scenarios, 9,000 rows conserve card, reserve and liquidity balances',()=>{
 let seed=1234567;const next=(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n}
 for(let i=0;i<250;i++){
  const p={...blankPlan('2027-01-01'),salary:next(20_000_000),salaryDay:1+next(31),bonus:next(10_000_000),bonusDay:1+next(31),bonusMonth:'2027-02',workingOpeningCash:next(3_000_000),buffer:next(4_000_000),cardBalance:next(50_000_000),cardApr:next(100),cardMinimum:next(3_000_000),cardMinimumDue:'2027-01-14',goldUnits:1+next(10),goldPrice:3_000_000,weddingDate:'2028-01-01',goalMode:'wedding' as const,budgets:[{id:'a',name:'Nhà',group:'fixed' as const,cap:next(10_000_000),previous:null,dueDay:1+next(31)},{id:'b',name:'Khác',group:'flexible' as const,cap:next(5_000_000),previous:null}],bills:[{id:'c',lender:'Ví',due:'2027-01-10',amount:1+next(12_000_000),paid:false}]}
  assert.ok(isFinancePlan(p));const f=forecast(p);let prior=p.openingCash+p.openingGoldCost,res=0
  for(const r of f.rows){assert.equal(r.cardOpening+r.interest-r.cardPayment,r.cardClosing);assert.ok(r.cardPayment>=r.minimumPaid);assert.ok(r.minimumDue>=r.minimumPaid);assert.ok(r.arrears>=0&&r.reserve>=res&&r.reserve<=p.buffer);assert.ok(r.fund>=prior&&r.cash>=0);prior=r.fund;res=r.reserve}
  const l=liquidityForecast(p,f.rows);assert.ok(l.ready)
  let cash=p.workingOpeningCash;for(const e of l.events){cash+=e.inflow-e.outflow;assert.equal(cash,e.balance)}
  assert.equal(l.months.at(-1)?.end,cash)
  for(let j=0;j<f.rows.length;j++){const r=f.rows[j];assert.equal(r.workingOpening-r.workingUsed,r.workingClosing);assert.equal(l.months[j].end,r.workingClosing-r.arrears)}
 }
})
