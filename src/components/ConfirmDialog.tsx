import { useEffect, useId, useRef, type ReactNode } from 'react'
import './ConfirmDialog.css'

interface ConfirmDialogProps {
  /** Keep the dialog in the page and change this. Focus then returns to where it was. */
  open: boolean
  title: string
  children: ReactNode
  /** Names the action, such as "Delete all requests". */
  confirmLabel: string
  onConfirm: () => void
  /** Cancel or Escape. Set `open` to false here, and in `onConfirm`. */
  onCancel: () => void
}

/** Asks before something that cannot be undone. */
export default function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal()
      cancel.current?.focus()
    }
    if (!open) dialog.current?.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      // Escape closes the dialog itself, so this is where the page hears of it.
      onClose={() => open && onCancel()}
    >
      <h2 id={`${id}-title`}>{title}</h2>
      <div className="confirm-dialog-body" id={`${id}-body`}>
        {children}
      </div>
      <div className="confirm-dialog-actions">
        <button type="button" className="btn" ref={cancel} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-bad" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
