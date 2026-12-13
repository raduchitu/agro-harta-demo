import type { IsoDate } from '@/domain/types';

/** Today in the user's time zone. The Swedish locale formats dates as `YYYY-MM-DD`. */
export function today(): IsoDate {
  return new Date().toLocaleDateString('sv-SE');
}
