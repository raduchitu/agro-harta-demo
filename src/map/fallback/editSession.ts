/** The boundary editor of the demo map: Terra Draw with one polygon, which stays selected (AD-5). */
import type { Polygon } from 'geojson';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { TerraDraw, TerraDrawRenderMode, TerraDrawSelectMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { EditCallbacks, EditSession } from '../adapter';

/** Terra Draw needs a mode for the polygon itself; the select mode moves it and its points. */
const PARCEL_MODE = 'parcel';
/** Terra Draw refuses more decimals. Nine are about 0.1 mm. */
const COORDINATE_DECIMALS = 9;
/** The default of 40 pixels covers a whole parcel at the zoom of a row click. */
const POINTER_DISTANCE_PX = 10;
/**
 * A shorter move between press and release is still a click. Without it, a right-click with a
 * slightly moving hand drags the point instead of removing it.
 */
const MIN_DRAG_DISTANCE_PX = 5;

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
export function startEditSession(
  map: MapLibreMap,
  geometry: Polygon,
  callbacks: EditCallbacks,
): EditSession {
  const selectMode = createSelectMode();
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({
      map,
      coordinatePrecision: COORDINATE_DECIMALS,
      minPixelDragDistanceSelecting: MIN_DRAG_DISTANCE_PX,
    }),
    modes: [new TerraDrawRenderMode({ modeName: PARCEL_MODE, styles: {} }), selectMode],
  });
  const canvas = map.getCanvas();
  // Terra Draw listens on the map only. Without the capture, a point released outside the map
  // would stay on the pointer.
  const onPointerDown = (event: PointerEvent): void => {
    canvas.setPointerCapture(event.pointerId);
    // MapLibre pans after 3 pixels, before Terra Draw starts its drag, so the map would move too.
    // This finds the points near the pointer, and the parcel only with the pointer inside it, so a
    // drag beside the parcel still pans. Terra Draw turns the panning on again when the pointer
    // goes up.
    const pressed = draw.getFeaturesAtPointerEvent(event, {
      pointerDistance: POINTER_DISTANCE_PX,
      ignoreSelectFeatures: false,
    });
    if (pressed.length === 0) {
      selectMode.press = null;
      return;
    }
    map.dragPan.disable();
    const { left, top } = canvas.getBoundingClientRect();
    const containerX = event.clientX - left;
    const containerY = event.clientY - top;
    const { lng, lat } = map.unproject([containerX, containerY]);
    selectMode.press = { lng, lat, containerX, containerY };
  };
  const stop = (): void => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    draw.stop();
    // Terra Draw leaves the cursor of the last point under the pointer.
    canvas.style.removeProperty('cursor');
  };

  draw.start();
  canvas.addEventListener('pointerdown', onPointerDown);
  const id = draw.getFeatureId();
  const [added] = draw.addFeatures([
    { id, type: 'Feature', geometry: rounded(geometry), properties: { mode: PARCEL_MODE } },
  ]);
  if (!added?.valid) {
    stop();
    throw new Error(`Terra Draw refused the boundary: ${added?.reason ?? 'no reason given'}`);
  }
  draw.selectFeature(id);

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
