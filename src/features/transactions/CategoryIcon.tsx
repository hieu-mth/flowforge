import {
  Bike, Briefcase, Ellipsis, Gamepad2, Gift, HeartPulse, House, Droplet, Wifi, Smartphone, Fuel, Heart, Cat, Monitor, Package, CreditCard, Gem, CalendarHeart,
  ShoppingBag, TrendingUp, Utensils, Zap, type LucideIcon,
} from 'lucide-react'

const ICONS: Record<string, LucideIcon> = {
  'Ăn uống': Utensils,
  'Đi lại': Bike,
  'Nhà ở': House,
  'Hóa đơn': Zap, Điện: Zap, Nước: Droplet, Internet: Wifi, 'Điện thoại': Smartphone, 'Ăn đi làm': Utensils, 'Xăng xe': Fuel, Dating: Heart, 'Nuôi mèo': Cat, 'Dịch vụ số / GPT / ứng dụng': Monitor, 'Đồ dùng / cá nhân': Package, 'Trả nợ': CreditCard, Cưới: CalendarHeart, Vàng: Gem,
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
