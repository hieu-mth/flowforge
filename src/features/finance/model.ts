export type BudgetLine = { id: string; name: string; group: 'fixed' | 'flexible'; cap: number; previous: number | null; dueDay?: number }
export type Bill = { id: string; lender: string; due: string; amount: number; paid: boolean; paidAmount?: number; paidDate?: string; dueEstimated?: boolean }
export type GoldPurchase = { id: string; date: string; units: number; unitPrice: number }
export type WeddingLine = { id: string; name: string; original: number; alternative: number; actual: number | null }
export type FinancePlan = {
  version: 1
  startMonth: string
  salary: number
  /** Optional verified deposit day (1–31); zero/undefined means unknown. */
  salaryDay?: number
  bonusDay?: number
  workingOpeningCash?: number|null
  openingNeedsReview?: boolean
  goalMode?: 'wedding'|'gold'
  bonus: number
  bonusMonth: string
  weddingDate: string
  openingCash: number
  openingGoldCost: number
  openingGoldUnits: number
  buffer: number
  firstFixedReduction: number
  firstFlexibleReduction: number
  goldPrice: number
  goldUnits: number
  goldPurchaseStep?: number
  weddingMode: 'original' | 'alternative'
  cardName: string
  cardBalance: number
  cardApr: number
  cardAsOf: string
  cardVerified: boolean
  cardMinimum: number
  cardMinimumDue: string
  cardMinimumConfirmed: boolean
  sourceNote: string
  budgets: BudgetLine[]
  bills: Bill[]
  wedding: WeddingLine[]
  goldPurchases?: GoldPurchase[]
}

export const PLAN_KEY = 'flowforge.finance.v1'
export const isMoney = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e12
// Use hundredths of a chỉ for exact unit arithmetic; money is rounded to whole VND.
export const goldTicks=(units:number)=>Math.round(units*100)
export const goldValue=(units:number,price:number)=>{const ticks=goldTicks(units);return Math.floor(ticks/100)*price+Math.round(ticks%100*price/100)}
export const goldUnitsLabel=(units:number)=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(units)
const validGoldUnits=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1000&&Math.abs(x*100-goldTicks(x))<1e-7
const isText = (s: unknown): s is string => typeof s === 'string' && s.length <= 1000
const day=(x:unknown)=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=31
const nonempty = (s: unknown): s is string => isText(s) && !!s.trim()
export function isMonth(s: unknown): s is string {
  return typeof s === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(s)
}
export function isDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === s
}
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const unique = (xs: { id: string }[]) => new Set(xs.map(x => x.id)).size === xs.length
function isBudget(x: unknown): x is BudgetLine {
  return obj(x) && nonempty(x.id) && nonempty(x.name) && (x.group === 'fixed' || x.group === 'flexible') && isMoney(x.cap) && (x.previous === null || isMoney(x.previous)) && (x.dueDay===undefined||day(x.dueDay))
}
function isBill(x: unknown): x is Bill {
  return obj(x) && nonempty(x.id) && nonempty(x.lender) && isDate(x.due) && isMoney(x.amount) && x.amount > 0 && typeof x.paid === 'boolean' && (x.paidAmount === undefined || (isMoney(x.paidAmount) && x.paidAmount <= x.amount && x.paid === (x.paidAmount === x.amount))) && (x.paidDate===undefined||x.paidDate===''||isDate(x.paidDate)) && (x.dueEstimated === undefined || typeof x.dueEstimated === 'boolean')
}
function isGoldPurchase(x: unknown): x is GoldPurchase {
  return obj(x) && nonempty(x.id) && isDate(x.date) && validGoldUnits(x.units) && x.units > 0 && isMoney(x.unitPrice) && x.unitPrice > 0 && Number.isSafeInteger(goldValue(x.units,x.unitPrice)) && goldValue(x.units,x.unitPrice)>0
}
function isWedding(x: unknown): x is WeddingLine {
  return obj(x) && nonempty(x.id) && nonempty(x.name) && isMoney(x.original) && isMoney(x.alternative) && (x.actual === null || isMoney(x.actual))
}
export function isFinancePlan(x: unknown): x is FinancePlan {
  if (!obj(x) || x.version !== 1 || !isMonth(x.startMonth) || !isMonth(x.bonusMonth) || !(x.weddingDate===''||isDate(x.weddingDate))) return false
  if(x.openingNeedsReview!==undefined&&typeof x.openingNeedsReview!=='boolean')return false
  if((x.salaryDay!==undefined&&!day(x.salaryDay))||(x.bonusDay!==undefined&&!day(x.bonusDay))||(x.workingOpeningCash!==undefined&&x.workingOpeningCash!==null&&!isMoney(x.workingOpeningCash))||(x.goalMode!==undefined&&x.goalMode!=='wedding'&&x.goalMode!=='gold'))return false
  if (!['salary','bonus','openingCash','openingGoldCost','buffer','firstFixedReduction','firstFlexibleReduction','goldPrice','cardBalance','cardMinimum'].every(k => isMoney(x[k]))) return false
  if (![x.openingGoldUnits,x.goldUnits].every(validGoldUnits) || (x.goldPurchaseStep!==undefined&&(!validGoldUnits(x.goldPurchaseStep)||x.goldPurchaseStep<=0||x.goldPurchaseStep>1))) return false
  if (typeof x.cardApr !== 'number' || !Number.isFinite(x.cardApr) || x.cardApr < 0 || x.cardApr > 100) return false
  if (!nonempty(x.cardName) || !(x.cardAsOf === '' || isDate(x.cardAsOf)) || !(x.cardMinimumDue === '' || isDate(x.cardMinimumDue)) || !isText(x.sourceNote)) return false
  if (typeof x.cardVerified !== 'boolean' || typeof x.cardMinimumConfirmed !== 'boolean' || !['original','alternative'].includes(String(x.weddingMode))) return false
  return Array.isArray(x.budgets) && x.budgets.length <= 200 && x.budgets.every(isBudget) && unique(x.budgets) && new Set(x.budgets.map(b=>b.name.trim().toLocaleLowerCase('vi'))).size===x.budgets.length
    && Array.isArray(x.bills) && x.bills.length <= 500 && x.bills.every(isBill) && unique(x.bills)
    && Array.isArray(x.wedding) && x.wedding.length <= 200 && x.wedding.every(isWedding) && unique(x.wedding)
    && (x.goldPurchases === undefined || (Array.isArray(x.goldPurchases) && x.goldPurchases.length <= 200 && x.goldPurchases.every(isGoldPurchase) && unique(x.goldPurchases) && Number.isSafeInteger(x.goldPurchases.reduce((n,g)=>n+goldValue(g.units,g.unitPrice),0))))
}
export function blankPlan(today: string): FinancePlan {
  return { version: 1, startMonth: today.slice(0,7), salary: 0, bonus: 0, bonusMonth: today.slice(0,7), weddingDate: '', goalMode:'gold', salaryDay:0, bonusDay:0, workingOpeningCash:null,
    openingCash: 0, openingGoldCost: 0, openingGoldUnits: 0, buffer: 0, firstFixedReduction: 0, firstFlexibleReduction: 0,
    goldPrice: 0, goldUnits: 0, weddingMode: 'original', cardName: 'Thẻ tín dụng', cardBalance: 0, cardApr: 0, cardAsOf: '', cardVerified: false,
    cardMinimum: 0, cardMinimumDue: '', cardMinimumConfirmed: false, sourceNote: '', budgets: [], bills: [], wedding: [] }
}
const monthAdd = (m: string, i: number) => {
  const [y, a] = m.split('-').map(Number)
  const n = y * 12 + a - 1 + i
  return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2,'0')}`
}
const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0)
/** Older backups use only paid; new records can represent a verified partial payment. */
export const billPaidAmount = (b: Bill): number => b.paid ? b.amount : Math.min(b.amount, b.paidAmount ?? 0)
export const billRemaining = (b: Bill): number => Math.max(0,b.amount-billPaidAmount(b))
/** Manual payment date is optional for old plans. Only verified pre-opening payments are excluded from in-period bills. */
export const scheduledBillAmount=(b:Bill,startMonth:string)=>b.due.slice(0,7)<startMonth?billRemaining(b):Math.max(0,b.amount-(b.paidDate&&b.paidDate<startMonth+'-01'?billPaidAmount(b):0))
export function budgetTotals(p: FinancePlan) {
  const fixed = sum(p.budgets.filter(x=>x.group==='fixed'), x=>x.cap)
  const flexible = sum(p.budgets.filter(x=>x.group==='flexible'), x=>x.cap)
  return {fixed, flexible, total: fixed + flexible, first: Math.max(0,fixed-p.firstFixedReduction)+Math.max(0,flexible-p.firstFlexibleReduction)}
}
export function monthlyBudget(p:FinancePlan,month:string) {
  const b=budgetTotals(p)
  const fixed=Math.max(0,b.fixed-(month===p.startMonth?p.firstFixedReduction:0))
  const flexible=Math.max(0,b.flexible-(month===p.startMonth?p.firstFlexibleReduction:0))
  return {fixed,flexible,total:fixed+flexible}
}
export function weddingTotals(p: FinancePlan) {
  const gold = goldValue(p.goldUnits,p.goldPrice)
  const original = gold + sum(p.wedding, x=>x.original)
  const alternative = gold + sum(p.wedding, x=>x.alternative)
  return { gold, original, alternative, target: p.goalMode==='gold'?gold:p.weddingMode === 'original' ? original : alternative, recordedActual: sum(p.wedding,x=>x.actual??0) }
}
export function forecast(p: FinancePlan, horizon = 36) {
  const budget = budgetTotals(p)
  const wedding = weddingTotals(p)
  let balance = p.cardBalance, reserve = 0, fund = p.openingCash + p.openingGoldCost, goldUnits = p.openingGoldUnits, goldCost = p.openingGoldCost
  let interestTotal = 0, arrears = 0, workingCash=p.workingOpeningCash??0
  const rows = []
  for (let i=0; i<Math.min(36, Math.max(1,horizon)); i++) {
    const month = monthAdd(p.startMonth,i)
    const income = p.salary + (month === p.bonusMonth ? p.bonus : 0)
    const {fixed,flexible}=monthlyBudget(p,month)
    // Kỳ trước tháng bắt đầu chưa trả vẫn phải có nguồn tiền; kỳ đã trả trước mốc không cộng lại.
    const due = p.bills.filter(b=>(b.due.slice(0,7)===month || (i===0 && b.due.slice(0,7)<month))&&scheduledBillAmount(b,p.startMonth)>0)
    const installments = sum(due,b=>scheduledBillAmount(b,p.startMonth))
    const cardOpening = balance
    const interest = Math.round(cardOpening*p.cardApr/1200)
    const workingOpening=workingCash
    // Verified payment cash outside the wedding fund covers obligations when income is insufficient.
    const fromWorking=Math.min(workingCash,Math.max(0,fixed+flexible+installments-income))
    workingCash-=fromWorking
    const available = income-fixed-flexible-installments+fromWorking
    // A cash deficit is not silently financed. Cover carried funding gaps before
    // reserve, revolving-card payment, or new savings; opening goal assets stay separate.
    const shortfall = Math.max(0,-available)
    const arrearsPayment = Math.min(arrears,Math.max(0,available))
    arrears += shortfall-arrearsPayment
    const availableAfterArrears=available-arrearsPayment
    // Verified minimum due is a part of card payment, not an additional balance.
    // If due before forecast start and unconfirmed, reserve the amount in first month.
    const minimumDue=!p.cardMinimumConfirmed&&((i===0&&(!p.cardMinimumDue||p.cardMinimumDue.slice(0,7)<=month))||p.cardMinimumDue.slice(0,7)===month)?Math.min(p.cardMinimum,cardOpening+interest):0
    const fromWorkingMinimum=Math.min(workingCash,Math.max(0,minimumDue-Math.max(0,availableAfterArrears)))
    workingCash-=fromWorkingMinimum
    const allocatable=availableAfterArrears+fromWorkingMinimum
    const minimumPaid=Math.min(minimumDue,Math.max(0,allocatable))
    const minimumShortfall=minimumDue-minimumPaid
    const bufferContribution = Math.min(Math.max(0,allocatable-minimumPaid), Math.max(0,p.buffer-reserve))
    reserve += bufferContribution
    const cardPayment = minimumPaid + Math.min(cardOpening+interest-minimumPaid, Math.max(0,allocatable-minimumPaid-bufferContribution))
    balance = cardOpening+interest-cardPayment
    interestTotal += interest
    const contribution = allocatable-bufferContribution-cardPayment
    fund += Math.max(0,contribution)
    let goldBuy = 0
    const remainingTicks=Math.max(0,goldTicks(p.goldUnits)-goldTicks(goldUnits))
    const purchaseTicks=Math.min(remainingTicks,goldTicks(p.goldPurchaseStep??1))
    const purchase=purchaseTicks/100,price=goldValue(purchase,p.goldPrice)
    if (arrears===0 && balance===0 && purchaseTicks>0 && price>0 && fund-goldCost>=price) {
      goldBuy=purchase; goldUnits=(goldTicks(goldUnits)+purchaseTicks)/100; goldCost+=price
    }
    const futureBills = sum(p.bills.filter(b=>b.due.slice(0,7)>month),b=>scheduledBillAmount(b,p.startMonth))
    rows.push({month,income,fixed,flexible,installments,due,workingOpening,workingUsed:fromWorking+fromWorkingMinimum,workingClosing:workingCash,cardOpening,interest,minimumDue,minimumPaid,minimumShortfall,cardPayment,cardClosing:balance,bufferContribution,reserve,contribution,fund,
      goldBuy,goldUnits,goldCost,cash:fund-goldCost,debt:balance+futureBills,shortfall,arrears,arrearsPayment})
  }
  const cutoff=p.weddingDate?p.weddingDate.slice(0,7):monthAdd(p.startMonth,Math.min(12,rows.length))
  const pastCutoff=cutoff<p.startMonth
  const beforeWedding=rows.filter(r=>r.month<cutoff)
  // A valid old plan may have a historical target. Keep it intact, but never present today's opening balance as a historical projection.
  const weddingFund=pastCutoff?0:beforeWedding.at(-1)?.fund??p.openingCash+p.openingGoldCost
  const targetUnpriced=p.goldPrice===0&&p.goldUnits>0&&(p.goalMode!=='gold'||p.openingGoldUnits<p.goldUnits)
  const targetConfigured=!targetUnpriced&&(p.goalMode==='gold'?p.goldUnits>0:wedding.target>0)
  const targetMonth=targetConfigured?(rows.find(r=>p.goalMode==='gold'?r.goldUnits>=p.goldUnits:r.fund>=wedding.target)?.month??null):null
  const goldAtCutoff=pastCutoff?0:beforeWedding.at(-1)?.goldUnits??p.openingGoldUnits
  const cardClear=p.cardBalance===0?null:rows.find(r=>r.cardClosing===0)?.month??null
  return {rows,budget,wedding,weddingFund,gap:p.goalMode==='gold'?Math.max(0,goldValue(Math.max(0,(goldTicks(p.goldUnits)-goldTicks(goldAtCutoff))/100),p.goldPrice)-(pastCutoff?0:beforeWedding.at(-1)?.cash??p.openingCash)):Math.max(0,wedding.target-weddingFund),targetMonth,cardClear,interestTotal,cutoff,goldAtCutoff,pastCutoff,targetConfigured,targetUnpriced,
    covered:!pastCutoff&&cutoff<=monthAdd(p.startMonth,rows.length),shortfall:rows.some(r=>r.shortfall>0||r.minimumShortfall>0)}
}
