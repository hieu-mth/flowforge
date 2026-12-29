import {
  Bike, Briefcase, Ellipsis, Gamepad2, Gift, HeartPulse, House,
  ShoppingBag, TrendingUp, Utensils, Zap, type LucideIcon,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  'Ăn uống': Utensils,
  'Đi lại': Bike,
  'Nhà ở': House,
  'Hóa đơn': Zap,
  'Mua sắm': ShoppingBag,
  'Giải trí': Gamepad2,
  'Sức khỏe': HeartPulse,
  Lương: Briefcase,
  Thưởng: Gift,
  'Đầu tư': TrendingUp,
}

export function CategoryIcon({ category }: { category: string }) {
  const Icon = ICONS[category] ?? Ellipsis
  return <Icon size={18} aria-hidden="true" />
}
