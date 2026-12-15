import { useId, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** Called after every close: confirm, cancel or Escape. Set `open` to false here. */
  onClose: () => void;
}

/** Closes the element itself, so that `onClose` runs once, as it does after Escape. */
function closeDialog({ currentTarget }: MouseEvent<HTMLButtonElement>) {
  currentTarget.closest('dialog')?.close();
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
  const textId = useId();
  return (
    <Dialog open={open} title={title} aria-describedby={textId} onClose={onClose}>
      <p id={textId} className="mt-2 text-sm text-stone-600">
        {text}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        {/* First in the dialog, so the browser focuses the safe choice when it opens. */}
        <Button onClick={closeDialog}>{t('cancel')}</Button>
        <Button
          variant="danger"
          onClick={(event) => {
            onConfirm();
            closeDialog(event);
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
