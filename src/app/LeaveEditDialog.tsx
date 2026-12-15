import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker, type BlockerFunction } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useUi } from '@/store';

/** Asks before another screen opens and ends a boundary edit. Belongs in the map screen. */
export function LeaveEditDialog() {
  const { t } = useTranslation();
  const boundaryEditOpen = useUi((state) => state.boundaryEditOpen);
  const confirmed = useRef(false);
  const blocker = useBlocker(
    useCallback<BlockerFunction>(
      ({ currentLocation, nextLocation }) =>
        boundaryEditOpen && currentLocation.pathname !== nextLocation.pathname,
      [boundaryEditOpen],
    ),
  );
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      title={t('leaveEdit.title')}
      text={t('leaveEdit.text')}
      confirmLabel={t('leaveEdit.confirm')}
      onConfirm={() => {
        confirmed.current = true;
        blocker.proceed?.();
      }}
      onClose={() => {
        // The dialog also closes after "confirm". `blocker` can then still say "blocked", because
        // the router updates React in a transition, and a reset would cancel the confirmed leave.
        if (!confirmed.current && blocker.state === 'blocked') blocker.reset();
        confirmed.current = false;
      }}
    />
  );
}
