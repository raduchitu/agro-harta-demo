import { NotImplementedError } from './errors';

// TODO(5.3): write an .xlsx file with SheetJS and start the download.
export function exportRowsToXlsx(
  _rows: Record<string, string | number>[],
  _fileName: string,
): void {
  throw new NotImplementedError('5.3');
}
