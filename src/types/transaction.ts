export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  /** Số tiền (VND), số nguyên dương */
  amount: number
  category: string
  /** Định dạng YYYY-MM-DD */
  date: string
  note?: string
  /** Có giá trị khi được ghi từ khoản định kỳ */
  recurringId?: string
}
