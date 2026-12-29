export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  /** Số tiền (VND), số nguyên dương */
  amount: number
  category: string
  budgetId?: string
  /** Định dạng YYYY-MM-DD */
  date: string
  note?: string
  /** Có giá trị khi được ghi từ khoản định kỳ */
  recurringId?: string
  /** Optional link to a specific installment; recorded payment is derived from ledger. */
  debtId?: string
  cardPayment?: boolean
  weddingId?: string
  goldPurchaseId?: string
}
