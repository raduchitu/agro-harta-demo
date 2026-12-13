import { NotImplementedError } from '@/lib/errors';
import type { CreateMapAdapter } from '../adapter';

// TODO(5.4): implement MapAdapter over the Google Maps JavaScript API. Needs @googlemaps/js-api-loader,
// terra-draw-google-maps-adapter and VITE_GOOGLE_MAPS_API_KEY. Not used until then (AD-4).
export const createGoogleAdapter: CreateMapAdapter = async () => {
  throw new NotImplementedError('5.4');
};
