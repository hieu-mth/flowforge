import type { TransactionType } from '../../types/transaction'

export const CATEGORIES: Record<TransactionType, readonly string[]> = {
  expense: ['Ăn uống', 'Đi lại', 'Nhà ở', 'Hóa đơn', 'Mua sắm', 'Giải trí', 'Sức khỏe', 'Khác'],
  income: ['Lương', 'Thưởng', 'Đầu tư', 'Khác'],
}
