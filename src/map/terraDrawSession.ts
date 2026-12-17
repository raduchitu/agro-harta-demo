/**
 * The boundary editor of both maps: Terra Draw with one polygon, which stays selected (AD-5). It
 * talks to the map through the Terra Draw adapter only, so each map builds its adapter and calls
 * this.
 */
import type { Polygon } from 'geojson';
// The SDK-free core shared by map/fallback/ and map/google/: it imports Terra Draw only (INV-3).
// eslint-disable-next-line no-restricted-imports
import { TerraDraw, TerraDrawExtend, TerraDrawRenderMode, TerraDrawSelectMode } from 'terra-draw';
import { COORDINATE_DECIMALS } from '@/gis/areaDiff';
import type { EditCallbacks, EditSession } from './adapter';

/** Terra Draw needs a mode for the polygon itself; the select mode moves it and its points. */
const PARCEL_MODE = 'parcel';
/** The default of 40 pixels covers a whole parcel at the zoom of a row click. */
const POINTER_DISTANCE_PX = 10;
/**
 * A shorter move between press and release is still a click. Without it, a right-click with a
 * slightly moving hand drags the point instead of removing it.
 */
const MIN_DRAG_DISTANCE_PX = 5;

/** Each map gives these to its Terra Draw adapter. */
export const TERRA_DRAW_ADAPTER_CONFIG = {
  coordinatePrecision: COORDINATE_DECIMALS,
  minPixelDragDistanceSelecting: MIN_DRAG_DISTANCE_PX,
};

/** Orange-red, unlike the selection highlight, the parcels and the blocks. */
const DRAFT_COLOUR = '#ff3300';
const WHITE = '#ffffff';

const round = (value = 0): number => Number(value.toFixed(COORDINATE_DECIMALS));

/** Also drops a height, which the editor does not need. */
function rounded({ coordinates }: Polygon): Polygon {
  return {
    type: 'Polygon',
    coordinates: coordinates.map((ring) => ring.map(([x, y]) => [round(x), round(y)])),
  };
}

type DragStart = Parameters<TerraDrawSelectMode['onDragStart']>;

/**
 * Terra Draw chooses what to drag at the first mouse move past the minimum distance. By then a fast
 * pointer can be over something else, so this mode chooses at the press instead.
 */
class PressSelectMode extends TerraDrawSelectMode {
  /** Where the button went down, or `null` beside the parcel: that drag belongs to the map. */
  press: Pick<DragStart[0], 'lng' | 'lat' | 'containerX' | 'containerY'> | null = null;

  override onDragStart(event: DragStart[0], setMapDraggability: DragStart[1]): void {
    if (this.press) super.onDragStart({ ...event, ...this.press }, setMapDraggability);
  }
}

function createSelectMode(): PressSelectMode {
  return new PressSelectMode({
    pointerDistance: POINTER_DISTANCE_PX,
    // All off: Delete would remove the polygon, and Ctrl+R and Ctrl+S would not reach the browser.
    keyEvents: null,
    allowManualDeselection: false,
    // Follow every mouse move. The default skips one in five.
    dragEventThrottle: 0,
    flags: {
      [PARCEL_MODE]: {
        feature: {
          draggable: true,
          // Otherwise a drag stops at a crossing, and the user never learns why.
          selfIntersectable: true,
          coordinates: { draggable: true, midpoints: { draggable: true }, deletable: true },
        },
      },
    },
    styles: {
      selectedPolygonColor: DRAFT_COLOUR,
      selectedPolygonFillOpacity: 0.15,
      selectedPolygonOutlineColor: DRAFT_COLOUR,
      selectedPolygonOutlineWidth: 3,
      selectionPointColor: DRAFT_COLOUR,
      selectionPointWidth: 6,
      selectionPointOutlineColor: WHITE,
      selectionPointOutlineWidth: 2,
      // Smaller and inverted, so that a point that does not exist yet looks different.
      midPointColor: WHITE,
      midPointWidth: 4,
      midPointOutlineColor: DRAFT_COLOUR,
      midPointOutlineWidth: 2,
    },
  });
}

/** Throws when Terra Draw refuses the boundary. The map is then as before. */
export function startTerraDrawSession(
  drawAdapter: TerraDrawExtend.TerraDrawBaseAdapter,
  geometry: Polygon,
  callbacks: EditCallbacks,
): EditSession {
  const selectMode = createSelectMode();
  const draw = new TerraDraw({
    adapter: drawAdapter,
    modes: [new TerraDrawRenderMode({ modeName: PARCEL_MODE, styles: {} }), selectMode],
  });
  const element = drawAdapter.getMapEventElement();
  // Terra Draw listens on this element only. Without the capture, a point released outside the
  // map would stay on the pointer.
  const onPointerDown = (event: PointerEvent): void => {
    element.setPointerCapture(event.pointerId);
    // The map pans after a few pixels, before Terra Draw starts its drag, so the map would move
    // too. This finds the points near the pointer, and the parcel only with the pointer inside it,
    // so a drag beside the parcel still pans. Terra Draw turns the panning on again when the
    // pointer goes up.
    const pressed = draw.getFeaturesAtPointerEvent(event, {
      pointerDistance: POINTER_DISTANCE_PX,
      ignoreSelectFeatures: false,
    });
    if (pressed.length === 0) {
      selectMode.press = null;
      return;
    }
    drawAdapter.setDraggability(false);
    const { left, top } = element.getBoundingClientRect();
    const containerX = event.clientX - left;
    const containerY = event.clientY - top;
    const { lng, lat } = drawAdapter.unproject(containerX, containerY);
    selectMode.press = { lng, lat, containerX, containerY };
  };
  let stopped = false;
  const stop = (): void => {
    stopped = true;
    element.removeEventListener('pointerdown', onPointerDown);
    draw.stop();
    // Terra Draw leaves the cursor of the last point under the pointer.
    drawAdapter.setCursor('unset');
  };

  // MapLibre is ready at the start. Google is ready a moment later, and selecting needs it.
  let ready = false;
  draw.on('ready', () => {
    ready = true;
  });
  draw.start();
  element.addEventListener('pointerdown', onPointerDown);
  const id = draw.getFeatureId();
  const [added] = draw.addFeatures([
    { id, type: 'Feature', geometry: rounded(geometry), properties: { mode: PARCEL_MODE } },
  ]);
  if (!added?.valid) {
    stop();
    throw new Error(`Terra Draw refused the boundary: ${added?.reason ?? 'no reason given'}`);
  }
  if (ready) {
    draw.selectFeature(id);
  } else {
    draw.on('ready', () => {
      if (!stopped) draw.selectFeature(id);
    });
  }

  const draft = (): Polygon => {
    const feature = draw.getSnapshotFeature(id);
    if (feature?.geometry.type !== 'Polygon') throw new Error('The edit session has ended');
    return feature.geometry;
  };
  /** Terra Draw remembers the point under the pointer, also after that point is gone. */
  const forgetPointUnderPointer = (): void => {
    draw.deselectFeature(id);
    draw.selectFeature(id);
  };

  // "finish" comes once per drag, added point and removed point; "change" for each mouse move.
  draw.on('finish', (_id, { action }) => {
    // Otherwise a drag right after the removal moves the next point instead of the map.
    if (action === 'deleteCoordinate') forgetPointUnderPointer();
    callbacks.onChange(draft());
  });

  return {
    draft,
    replace: (replacement) => {
      draw.updateFeatureGeometry(id, rounded(replacement));
      forgetPointUnderPointer();
      callbacks.onChange(draft());
    },
    stop,
  };
}
