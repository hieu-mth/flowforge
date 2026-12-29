interface Options {
  title: string
  message: string
  confirmText?: string
  /** Ẩn nút Hủy khi chỉ cần thông báo */
  hideCancel?: boolean
}

let dialogId = 0

/** Hộp thoại xác nhận dùng <dialog>; trả về true khi người dùng đồng ý */
export function confirmDialog({ title, message, confirmText = 'Xóa', hideCancel }: Options): Promise<boolean> {
  const dialog = document.createElement('dialog')
  dialog.className = 'confirm'

  const heading = document.createElement('h2')
  heading.textContent = title
  heading.id = `confirm-title-${++dialogId}`
  dialog.setAttribute('aria-labelledby',heading.id)
  const text = document.createElement('p')
  text.textContent = message
  text.id = `confirm-text-${dialogId}`
  dialog.setAttribute('aria-describedby',text.id)

  // method="dialog": bấm nút sẽ đóng hộp thoại và gán returnValue
  const form = document.createElement('form')
  form.method = 'dialog'
  const button = (label: string, value: string, className = '') => {
    const element = document.createElement('button')
    Object.assign(element, { value, className, textContent: label })
    form.append(element)
  }
  if (!hideCancel) button('Hủy', 'cancel')
  button(confirmText, 'ok', 'primary')

  dialog.append(heading, text, form)
  document.body.append(dialog)
  dialog.showModal()

  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'ok')
      dialog.remove()
    })
  })
}
