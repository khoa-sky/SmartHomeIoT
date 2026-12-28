import React, { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function ConfirmAction({ title, text, action, cancel, accept }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog className="sora-confirm" ref={ref} aria-labelledby={id} aria-describedby={id+'-text'}
      onCancel={e => { e.preventDefault(); cancel() }}>
      <h2 id={id}>{title || action}</h2>
      <p id={id+'-text'}>{text}</p>
      <div>
        <button type="button" onClick={cancel}>Hủy</button>
        <button type="button" onClick={accept}>{action}</button>
      </div>
    </dialog>, document.body)
}
