import { describe, expect, it } from 'vitest';
import { stereo70ToWgs84, wgs84ToStereo70 } from '@/gis/projection';

/** Reference results from PROJ 9 (pyproj 3.7.2, EPSG v11.022), EPSG:3844 to EPSG:4326. */
const PROJ_RESULTS = [
  { place: 'Ilfov', stereo70: [595382.1, 345177.4], wgs84: [26.20001395, 44.59998701] },
  { place: 'Teleorman', stereo70: [516162.9, 277818.8], wgs84: [25.20000835, 43.99998405] },
  { place: 'Constanța', stereo70: [763873.9, 305404.6], wgs84: [28.30002284, 44.19998401] },
  { place: 'Timiș', stereo70: [205000, 480000], wgs84: [21.20510592, 45.75657038] },
];
const METRES_PER_DEGREE = 111_320;
const MAX_ERROR_M = 1;

describe('Stereo 70 projection', () => {
  it.each(PROJ_RESULTS)('matches PROJ within 1 m in $place', ({ stereo70, wgs84 }) => {
    const [lon = 0, lat = 0] = stereo70ToWgs84(stereo70);
    const [refLon = 0, refLat = 0] = wgs84;
    const east = (lon - refLon) * METRES_PER_DEGREE * Math.cos((refLat * Math.PI) / 180);
    const north = (lat - refLat) * METRES_PER_DEGREE;
    expect(Math.hypot(east, north)).toBeLessThan(MAX_ERROR_M);
  });

  it('returns to the same point after a round trip', () => {
    const [x = 0, y = 0] = wgs84ToStereo70(stereo70ToWgs84([600000, 340000]));
    expect(x).toBeCloseTo(600000, 1);
    expect(y).toBeCloseTo(340000, 1);
  });
});
