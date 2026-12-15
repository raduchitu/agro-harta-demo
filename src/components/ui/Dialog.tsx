import { useEffect, useId, useRef, type ComponentProps } from 'react';

interface DialogProps extends Omit<
  ComponentProps<'dialog'>,
  'ref' | 'className' | 'aria-labelledby' | 'title'
> {
  open: boolean;
  title: string;
  /** Called after every close, also by Escape. Set `open` to false here. */
  onClose: () => void;
}

/** A modal dialog. The browser keeps the focus inside, and returns it to the opener. */
export function Dialog({ open, title, onClose, children, ...dialog }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [open]);

  return (
    <dialog
      {...dialog}
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-full max-w-md rounded-lg bg-white p-6 text-stone-800 shadow-xl backdrop:bg-black/40"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {/* Removed while closed, so that a form inside starts fresh each time. */}
      {open && children}
    </dialog>
  );
}
