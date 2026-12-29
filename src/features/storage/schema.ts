import {billPaidAmount,goldValue,isFinancePlan,PLAN_KEY,type FinancePlan} from '../finance/model.ts'
import {isTransaction} from '../transactions/calculations.ts'
import {isCategoryLimit,isGoal,isRecurring,type CategoryLimit,type Goal,type Recurring} from '../planning/models.ts'
import {isCloseTimestamp} from '../../utils/date.ts'
import type {Transaction} from '../../types/transaction.ts'

export interface MonthClose {month:string;opening:number;closing:number;income:number;expense:number;closedAt:string}
export interface LedgerData {transactions:Transaction[];limits:CategoryLimit[];recurring:Recurring[];goals:Goal[];budget:number;opening:number;otherGoalCash?:number|null;plan:FinancePlan|null;closes:MonthClose[]}
export interface Document {version:2;revision:number;updatedAt:string;data:LedgerData}
export interface Snapshot {id:string;createdAt:string;reason:string;doc:Document;kind:'change'|'daily'}
export const emptyData=():LedgerData=>({transactions:[],limits:[],recurring:[],goals:[],budget:0,opening:0,otherGoalCash:null,plan:null,closes:[]})
export const makeDocument=(data:LedgerData,revision=0):Document=>({version:2,revision,updatedAt:new Date().toISOString(),data})
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const amount=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&Math.abs(x)<=1e12
const number=(x:unknown)=>amount(x)&&Number(x)>=0
const list=<T extends {id:string}>(x:unknown,check:(v:unknown)=>v is T,max:number):x is T[]=>Array.isArray(x)&&x.length<=max&&x.every(check)&&new Set(x.map(v=>v.id)).size===x.length
const close=(x:unknown):x is MonthClose=>obj(x)&&typeof x.month==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(x.month)&&amount(x.opening)&&amount(x.closing)&&number(x.income)&&number(x.expense)&&isCloseTimestamp(x.month,x.closedAt)&&Number(x.opening)+Number(x.income)-Number(x.expense)===Number(x.closing)
export function isLedgerData(x:unknown):x is LedgerData{
 if(!obj(x)||!list(x.transactions,isTransaction,100000)||!list(x.limits,isCategoryLimit,500)||!list(x.recurring,isRecurring,500)||!list(x.goals,isGoal,500)||!number(x.budget)||!number(x.opening)||(x.otherGoalCash!==undefined&&x.otherGoalCash!==null&&!number(x.otherGoalCash))||!(x.plan===null||isFinancePlan(x.plan))||!Array.isArray(x.closes)||x.closes.length>1200||!x.closes.every(close)||new Set(x.closes.map(c=>c.month)).size!==x.closes.length)return false
 // Avoid unsafe aggregate arithmetic, and verify that closed snapshots still match the immutable ledger.
 let totalIncome=0,totalExpense=0
 const linked=new Map<string,number>()
 const goldLinks=new Set<string>(),recurringKeys=new Set<string>()
 const byMonth=new Map<string,{income:number;expense:number}>()
 for(const t of x.transactions){if(t.type==='income')totalIncome+=t.amount;else totalExpense+=t.amount;const month=t.date.slice(0,7),r=byMonth.get(month)??{income:0,expense:0};r[t.type]+=t.amount;byMonth.set(month,r);if(t.recurringId){const key=t.recurringId+'@'+month;if(recurringKeys.has(key))return false;recurringKeys.add(key)}
  if(t.debtId)linked.set(t.debtId,(linked.get(t.debtId)??0)+t.amount)
  if(t.cardPayment&&!x.plan)return false
  if(t.weddingId&&!x.plan?.wedding.some(w=>w.id===t.weddingId))return false
  if(t.goldPurchaseId){const g=x.plan?.goldPurchases?.find(g=>g.id===t.goldPurchaseId);if(!g||goldLinks.has(g.id)||g.date!==t.date||goldValue(g.units,g.unitPrice)!==t.amount)return false;goldLinks.add(g.id)}
 }
 for(const [id,paid] of linked){const b=x.plan?.bills.find(v=>v.id===id);if(!b||paid+billPaidAmount(b)>b.amount)return false}
 if(!Number.isSafeInteger(totalIncome)||!Number.isSafeInteger(totalExpense))return false
 for(const c of x.closes){const [y,m]=c.month.split('-').map(Number);const prev=new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7);const previous=x.closes.find(v=>v.month===prev);if(previous&&previous.closing!==c.opening)return false;const r=byMonth.get(c.month)??{income:0,expense:0};if(c.income!==r.income||c.expense!==r.expense)return false}
 return true
}
export function isDocument(x:unknown):x is Document{return obj(x)&&x.version===2&&Number.isSafeInteger(x.revision)&&Number(x.revision)>=0&&typeof x.updatedAt==='string'&&!Number.isNaN(Date.parse(x.updatedAt))&&isLedgerData(x.data)}
export const legacyKeys=['flowforge.transactions','flowforge.limits','flowforge.recurring','flowforge.goals','flowforge.budget','flowforge.opening',PLAN_KEY] as const
/** All fields validated together. Legacy backups lacking a plan explicitly preserve the current plan. */
export function parseBackup(raw:unknown,current=emptyData()):LedgerData{
 if(isDocument(raw))return structuredClone(raw.data)
 if(!obj(raw)||'version' in raw)throw Error('Định dạng hoặc phiên bản sao lưu không hợp lệ.')
 const data={transactions:raw['flowforge.transactions'],limits:raw['flowforge.limits'],recurring:raw['flowforge.recurring'],goals:raw['flowforge.goals'],
 budget:raw['flowforge.budget']??0,opening:raw['flowforge.opening']??0,otherGoalCash:null,plan:raw[PLAN_KEY]===undefined?current.plan:raw[PLAN_KEY],closes:[]}
 if(!isLedgerData(data))throw Error('Dữ liệu không hợp lệ: kiểm tra ngày, ID trùng, số tiền.')
 return structuredClone(data)
}
export function migrateLegacy(storage:Pick<Storage,'getItem'>):LedgerData{
 const raw:Record<string,unknown>={}
 for(const key of legacyKeys){
  const value=storage.getItem(key)
  if(value===null){if(key!==PLAN_KEY)raw[key]=key==='flowforge.budget'||key==='flowforge.opening'?0:[];continue}
  if(key==='flowforge.budget'||key==='flowforge.opening'){if(!/^\d+$/.test(value))throw Error('Số dư/hạn mức cũ sai định dạng.');raw[key]=Number(value)}
  else raw[key]=JSON.parse(value)
 }
 return parseBackup(raw)
}
export function preview(d:LedgerData){return {transactions:d.transactions.length,bills:d.plan?.bills.length??0,goals:d.goals.length,closedMonths:d.closes.length,hasPlan:!!d.plan}}
export function assertMonthOpen(data:LedgerData,date:string){if(data.closes.some(c=>c.month===date.slice(0,7)))throw Error('Tháng đã chốt. Hãy mở khóa có xác nhận trước khi thay đổi.')}
