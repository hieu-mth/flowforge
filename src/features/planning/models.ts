import {isCalendarDate} from '../../utils/date.ts'
/** Hạn mức chi theo danh mục, id là tên danh mục */
export interface CategoryLimit {
  id: string
  limit: number
}

/** Khoản chi lặp lại hằng tháng */
export interface Recurring {
  id: string
  name: string
  category: string
  budgetId?: string
  amount: number
  day: number
}

export interface Goal {
  id: string
  name: string
  target: number
  /** YYYY-MM-DD, không bắt buộc */
  deadline?: string
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isAmount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0 && (v as number)<=1e12

export const isCategoryLimit = (v: unknown): v is CategoryLimit =>
  isObject(v) && typeof v.id === 'string' && v.id.trim().length>0 && isAmount(v.limit)

export const isRecurring = (v: unknown): v is Recurring =>
  isObject(v) &&
  typeof v.id === 'string' && v.id.trim().length>0 &&
  typeof v.name === 'string' && v.name.trim().length>0 &&
  typeof v.category === 'string' && v.category.trim().length>0 &&
  (v.budgetId===undefined||(typeof v.budgetId==='string'&&!!v.budgetId.trim())) &&
  isAmount(v.amount) &&
  isAmount(v.day) &&
  v.day <= 31

export const isGoal = (v: unknown): v is Goal =>
  isObject(v) &&
  typeof v.id === 'string' && v.id.trim().length>0 &&
  typeof v.name === 'string' && v.name.trim().length>0 &&
  isAmount(v.target) &&
  (v.deadline === undefined || isCalendarDate(v.deadline))

/** Số tiền cần để dành mỗi tháng để kịp hạn (tính cả tháng hiện tại) */
// saved được tính từ thu chi, không lưu trong mục tiêu
export function monthlyNeeded(goal: Goal & { saved: number }, todayIso: string): number | null {
  const left = goal.target - goal.saved
  if (!goal.deadline || left <= 0 || goal.deadline < todayIso) return null
  const [y1, m1] = todayIso.split('-').map(Number)
  const [y2, m2] = goal.deadline.split('-').map(Number)
  return Math.ceil(left / ((y2 - y1) * 12 + (m2 - m1) + 1))
}

/** Ngày đến hạn trong tháng YYYY-MM; ngày 31 sẽ lùi về cuối tháng ngắn hơn */
export function dueDate(month: string, day: number): string {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return `${month}-${String(Math.min(day, last)).padStart(2, '0')}`
}
