import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** Called after every close: confirm, cancel or Escape. Set `open` to false here. */
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
  }, [open]);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={textId}
      className="m-auto w-full max-w-md rounded-lg bg-white p-6 text-stone-800 shadow-xl backdrop:bg-black/40"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      <p id={textId} className="mt-2 text-sm text-stone-600">
        {text}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        {/* First in the dialog, so the browser focuses the safe choice when it opens. */}
        <button
          type="button"
          className="rounded border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-100"
          onClick={close}
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          className="rounded bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          onClick={() => {
            onConfirm();
            close();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
