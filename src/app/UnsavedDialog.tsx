import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlocker, type BlockerFunction } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useUi } from '@/store';

/**
 * The one question before a boundary edit or unsaved form input is lost: when another screen opens,
 * and when an action waits in the store. In the shell, because React Router supports one blocker.
 */
export function UnsavedDialog() {
  const { t } = useTranslation();
  const boundaryEditOpen = useUi((state) => state.boundaryEditOpen);
  const formsUnsaved = useUi((state) => state.unsavedForms.length > 0);
  const actionWaits = useUi((state) => state.waitingAction !== null);
  const setBoundaryEditOpen = useUi((state) => state.setBoundaryEditOpen);
  const answerDiscard = useUi((state) => state.answerDiscard);
  const confirmed = useRef(false);
  const asksToLeave = boundaryEditOpen || formsUnsaved;
  const blocker = useBlocker(
    useCallback<BlockerFunction>(
      ({ currentLocation, nextLocation }) =>
        asksToLeave && currentLocation.pathname !== nextLocation.pathname,
      [asksToLeave],
    ),
  );
  const leaving = blocker.state === 'blocked';

  const question = boundaryEditOpen ? 'leaveEdit' : 'discardForms';
  return (
    <ConfirmDialog
      open={leaving || actionWaits}
      title={t(`${question}.title`)}
      text={boundaryEditOpen && formsUnsaved ? t('leaveEdit.textWithForms') : t(`${question}.text`)}
      confirmLabel={t(`${question}.confirm`)}
      onConfirm={() => {
        confirmed.current = true;
        // "Back" works while the question is open. Leaving then wins over the waiting action.
        if (leaving) {
          answerDiscard(false);
          // Not left to the map screen's unmount: the next route can redirect before that, and the
          // redirect would be blocked too.
          setBoundaryEditOpen(false);
        }
        answerDiscard(true);
        blocker.proceed?.();
      }}
      onClose={() => {
        // The dialog also closes after "confirm". `blocker` can then still say "blocked", because
        // the router updates React in a transition, and a reset would cancel the confirmed leave.
        if (!confirmed.current) {
          answerDiscard(false);
          if (leaving) blocker.reset();
        }
        confirmed.current = false;
      }}
    />
  );
}
