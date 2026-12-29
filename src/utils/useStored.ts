import { useState } from 'react'

function read<T>(key: string, isItem: (value: unknown) => value is T): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(data) ? data.filter(isItem) : []
  } catch {
    return []
  }
}

/** Danh sách được lưu trong localStorage */
export function useStoredList<T extends { id: string }>(key: string, isItem: (value: unknown) => value is T) {
  const [items, setItems] = useState(() => read(key, isItem))
  const [saveFailed, setSaveFailed] = useState(false)

  function save(next: T[]) {
    setItems(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }

  return {
    items,
    saveFailed,
    /** Thêm mới, hoặc thay thế nếu trùng id */
    upsert: (item: T) =>
      save(items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [item, ...items]),
    remove: (id: string) => save(items.filter((i) => i.id !== id)),
  }
}
