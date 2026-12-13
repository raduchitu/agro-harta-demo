/**
 * Stereo 70 (EPSG:3844) to WGS84.
 *
 * Do not copy the definition from epsg.io and do not trust the projection in a `.prj` file.
 * An ESRI `.prj` has no datum shift (about 120 m error), and epsg.io publishes the rotation
 * terms in the opposite sign convention to the one proj4js reads (about 38 m error).
 * tests/unit/projection.test.ts checks this definition against PROJ results (AD-6).
 */
import type { Position } from 'geojson';
import proj4 from 'proj4';

const STEREO_70 =
  '+proj=sterea +lat_0=46 +lon_0=25 +k=0.99975 +x_0=500000 +y_0=500000 +ellps=krass ' +
  '+towgs84=2.329,-147.042,-92.08,-0.309,0.325,0.497,5.69 +units=m +no_defs';

const converter = proj4(STEREO_70, 'WGS84');

/** Converts `[easting, northing]` in metres to `[longitude, latitude]`. */
export function stereo70ToWgs84(position: Position): Position {
  return converter.forward([position[0] ?? NaN, position[1] ?? NaN]);
}

/** Converts `[longitude, latitude]` to `[easting, northing]` in metres. */
export function wgs84ToStereo70(position: Position): Position {
  return converter.inverse([position[0] ?? NaN, position[1] ?? NaN]);
}
