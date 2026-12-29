import type { TransactionType } from '../../types/transaction'

export const CATEGORIES: Record<TransactionType, readonly string[]> = {
  expense: ['Ăn uống', 'Đi lại', 'Nhà ở', 'Hóa đơn', 'Mua sắm', 'Giải trí', 'Sức khỏe', 'Điện', 'Nước', 'Internet', 'Điện thoại', 'Ăn đi làm', 'Xăng xe', 'Dating', 'Nuôi mèo', 'Dịch vụ số / GPT / ứng dụng', 'Đồ dùng / cá nhân', 'Trả nợ', 'Cưới', 'Vàng', 'Khác'],
  income: ['Lương', 'Thưởng', 'Đầu tư', 'Khác'],
}
