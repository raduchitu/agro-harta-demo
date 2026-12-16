import { useEffect, useRef, type DragEvent as ReactDragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';

/** The element id of the file button, which gets the focus after a first code. */
export const FILE_BUTTON_ID = 'import-file-button';

interface FileDropProps {
  disabled: boolean;
  hint: string;
  onFiles: (files: File[]) => void;
}

/** Without this, a file dropped beside the drop zone replaces the application in the browser. */
function refuseDrop(event: DragEvent): void {
  // The drop zone took it.
  if (event.defaultPrevented) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
}

/** A drop zone with a file button. While it is disabled, it takes no file in either way. */
export function FileDrop({ disabled, hint, onFiles }: FileDropProps) {
  const { t } = useTranslation('shpImport');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.addEventListener('dragover', refuseDrop);
    window.addEventListener('drop', refuseDrop);
    return () => {
      window.removeEventListener('dragover', refuseDrop);
      window.removeEventListener('drop', refuseDrop);
    };
  }, []);

  const accept = (event: ReactDragEvent): void => {
    if (!disabled) event.preventDefault();
  };

  return (
    <div
      role="group"
      aria-label={t('dropZone')}
      className={`flex items-center gap-4 rounded border-2 border-dashed p-4 text-sm ${
        disabled
          ? 'border-stone-200 bg-stone-50 text-stone-500'
          : 'border-green-700 bg-white text-stone-700'
      }`}
      onDragOver={accept}
      onDrop={(event) => {
        accept(event);
        const files = [...event.dataTransfer.files];
        // Dragged text or a link has no files.
        if (!disabled && files.length > 0) onFiles(files);
      }}
    >
      <Button
        id={FILE_BUTTON_ID}
        disabled={disabled}
        onClick={() => {
          input.current?.click();
        }}
      >
        {t('chooseFile')}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".zip"
        hidden
        disabled={disabled}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Otherwise the browser reports no change when the user chooses the same file again.
          event.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
      <p>{hint}</p>
    </div>
  );
}
