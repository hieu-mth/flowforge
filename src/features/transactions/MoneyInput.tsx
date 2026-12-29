interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  className?: string
}

const formatter = new Intl.NumberFormat('vi-VN')

/** Ô nhập số tiền, tự thêm dấu phân cách hàng nghìn */
export function MoneyInput({ label, value, onChange, className }: Props) {
  return (
    <input
      className={className}
      aria-label={label}
      placeholder="0 ₫"
      inputMode="numeric"
      value={value ? formatter.format(value) : ''}
      onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 13)))}
    />
  )
}
