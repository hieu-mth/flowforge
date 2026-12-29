export const monthLabel=(m: string|null)=>m?m.slice(5)+'/'+m.slice(0,4):'Chưa xác định'
export const dateLabel=(d: string)=>d?d.split('-').reverse().join('/'):'Chưa xác định'
export const uuid=()=>crypto.randomUUID()
export type FinanceTab='overview'|'budget'|'debt'|'months'|'wedding'|'data'
