/** Ngày hiện tại theo giờ địa phương, định dạng YYYY-MM-DD */
export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Cộng/trừ số tháng cho chuỗi YYYY-MM */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(year, m - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function isCalendarDate(value:unknown):value is string {
 if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(value))return false
 const d=new Date(value+'T00:00:00Z')
 return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value
}
