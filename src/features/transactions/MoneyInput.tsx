import {useState} from 'react'
interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  className?: string
  disabled?: boolean
}

const formatter = new Intl.NumberFormat('vi-VN')

/** Ô nhập số tiền, tự thêm dấu phân cách hàng nghìn */
export function MoneyInput({ label, value, onChange, className,disabled }: Props) {
  const [invalid,setInvalid]=useState(false)
  return (
    <input
      className={className}
      disabled={disabled}
      aria-label={label}
      placeholder="0 ₫"
      inputMode="numeric"
      value={value ? formatter.format(value) : ''}
      aria-invalid={invalid}
      title={invalid?'Nhập số VND nguyên không âm, tối đa 1.000 tỷ':'Số tiền VND'}
      onChange={e=>{const raw=e.target.value;const n=Number(raw.replace(/[.,\s]/g,''));const ok=/^[\d.,\s]*$/.test(raw)&&Number.isSafeInteger(n)&&n>=0&&n<=1e12;setInvalid(!ok);e.target.setCustomValidity(ok?'':'Nhập số VND nguyên không âm.');if(ok)onChange(n)}}
      onBlur={e=>{if(invalid)e.target.reportValidity()}}
    />
  )
}
