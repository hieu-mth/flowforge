/** Số nguyên không âm lưu trong localStorage; 0 nếu chưa có hoặc không hợp lệ */
export function readNumber(key: string): number {
  try {
    const value = Number(localStorage.getItem(key))
    return Number.isSafeInteger(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}
