import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emptyData,isLedgerData,makeDocument,isDocument,migrateLegacy,parseBackup,assertMonthOpen} from '../src/features/storage/schema.ts'
import {isCalendarDate} from '../src/utils/date.ts'
import {isTransaction} from '../src/features/transactions/calculations.ts'
const t={id:'x',type:'expense' as const,amount:100,category:'Test',date:'2027-01-02'}
test('impossible dates rejected at transaction and backup boundary',()=>{
 assert.equal(isCalendarDate('2027-02-29'),false);assert.equal(isCalendarDate('2028-02-29'),true);assert.ok(!isTransaction({...t,date:'2027-99-99'}))
 assert.throws(()=>parseBackup({'flowforge.transactions':[{...t,date:'2027-99-99'}],'flowforge.goals':[],'flowforge.limits':[],'flowforge.recurring':[]}))
})
test('legacy migration preserves valid records, never discards malformed or duplicates',()=>{
 const values=new Map([['flowforge.transactions',JSON.stringify([t])],['flowforge.opening','42']])
 const d=migrateLegacy({getItem:k=>values.get(k)??null});assert.deepEqual(d.transactions,[t]);assert.equal(d.opening,42);assert.ok(isDocument(makeDocument(d)))
 values.set('flowforge.transactions',JSON.stringify([t,t]));assert.throws(()=>migrateLegacy({getItem:k=>values.get(k)??null}))
 values.set('flowforge.transactions','{oops');assert.throws(()=>migrateLegacy({getItem:k=>values.get(k)??null}))
})
test('closed month validates actual immutable totals and rejects mismatched backup',()=>{
 const d=emptyData();d.transactions=[t];d.closes=[{month:'2027-01',opening:1000,closing:900,income:0,expense:100,closedAt:'2027-02-01T00:00:00Z'}]
 assert.ok(isLedgerData(d));assert.throws(()=>assertMonthOpen(d,t.date));assert.ok(!isLedgerData({...d,transactions:[]}))
})
test('large valid ledger is accepted without duplicate or unsafe aggregate; future/invalid dates are checked',()=>{
 const d=emptyData();d.transactions=Array.from({length:10000},(_,i)=>({...t,id:'tx-'+i,amount:1000}))
 assert.ok(isLedgerData(d))
 d.transactions.push({...t,id:'tx-1'});assert.ok(!isLedgerData(d))
 const huge=emptyData();huge.transactions=Array.from({length:10000},(_,i)=>({...t,id:'huge-'+i,amount:1e12}))
 assert.ok(!isLedgerData(huge))
})
test('a recurring item cannot create two actual payments in the same month',()=>{
 const d=emptyData();d.transactions=[{...t,id:'a',recurringId:'r'},{...t,id:'b',recurringId:'r'}]
 assert.ok(!isLedgerData(d))
 d.transactions[1].date='2027-02-01';assert.ok(isLedgerData(d))
})

test('backup cannot lock a period that was still in the future at receipt time',()=>{
 const d=emptyData();d.closes=[{month:'2098-01',opening:1,closing:1,income:0,expense:0,closedAt:'2026-12-30T00:00:00Z'}]
 assert.equal(isLedgerData(d),false)
 d.closes[0].month='2026-12';d.closes[0].closedAt='2026-12-31T17:00:00Z'
 assert.equal(isLedgerData(d),true) // midnight January 1 in Vietnam
})
