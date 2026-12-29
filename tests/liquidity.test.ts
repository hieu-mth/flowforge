import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blankPlan,forecast,isFinancePlan} from '../src/features/finance/model.ts'
import {liquidityForecast} from '../src/features/finance/liquidity.ts'
test('monthly positive does not conceal an obligation before salary arrives',()=>{
 const p={...blankPlan('2027-01-01'),salary:10_000_000,salaryDay:25,workingOpeningCash:0,bills:[{id:'a',lender:'Ví',due:'2027-01-10',amount:4_000_000,paid:false}],goldUnits:1,goldPrice:2_000_000}
 const f=forecast(p);assert.ok(!f.shortfall)
 const r=liquidityForecast(p,f.rows);assert.ok(r.ready);assert.equal(r.months[0].firstGap,'2027-01-10');assert.equal(r.months[0].gap,4_000_000)
})
test('unknown timing does not become fabricated certainty',()=>{const p={...blankPlan('2027-01-01'),salary:10};const r=liquidityForecast(p,forecast(p).rows);assert.equal(r.ready,false);assert.ok(r.unknown.length>=2)})
test('gold-only goal does not require wedding date or cash budget; historical cutoffs preserved but not projected',()=>{const p={...blankPlan('2027-01-01'),salary:4_000_000,goldUnits:2,goldPrice:1_000_000};assert.ok(isFinancePlan(p));assert.equal(forecast(p).targetMonth,'2027-02');const old={...p,weddingDate:'2026-12-01'};assert.ok(isFinancePlan(old));assert.equal(forecast(old).pastCutoff,true);assert.equal(forecast(old).covered,false);assert.equal(forecast(old).weddingFund,0)})

test('blank goals do not claim achieved timing',()=>{const f=forecast(blankPlan('2027-01-01'));assert.equal(f.targetConfigured,false);assert.equal(f.targetMonth,null)})
