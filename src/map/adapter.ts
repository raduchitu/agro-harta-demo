/**
 * The map contract. Features talk to this interface, never to a map SDK (AD-3).
 * Frozen after Phase 1.
 */
import type { Polygon, Position } from 'geojson';
import type { FlatNamespace, ParseKeysWithoutVariables } from 'i18next';
import type { AreaGeometry } from '@/domain/types';
import type { MapLayerId } from './layers/order';

/** `'off'` shows the layers on a plain background. */
export type BaseMap = 'satellite' | 'street' | 'off';

export interface PolygonStyle {
  fill: string;
  /** 0 to 1. */
  fillOpacity: number;
  stroke: string;
  /** Pixels. */
  strokeWidth: number;
}

export interface LayerFeature {
  id: string;
  geometry: AreaGeometry;
  style: PolygonStyle;
}

/** A translation key with its namespace, so that each feature keeps its own texts. */
export type LegendLabel = {
  [Namespace in FlatNamespace]: `${Namespace}:${ParseKeysWithoutVariables<Namespace>}`;
}[FlatNamespace];

export interface LegendItem {
  label: LegendLabel;
  style: PolygonStyle;
}

/** Dash and gap of a dashed layer, in line widths. */
export const DASH_PATTERN = [3, 2];

/** The solid outline of a layer's selected feature. The fill stays as it is. */
export interface HighlightStyle {
  stroke: string;
  /** Pixels. */
  strokeWidth: number;
}

export interface PolygonLayer {
  id: MapLayerId;
  features: LayerFeature[];
  visible: boolean;
  /** Whether a click on this layer reports a feature. */
  interactive: boolean;
  dashed: boolean;
  /** Without it, `setSelection` shows nothing on this layer. */
  highlight?: HighlightStyle;
  /** What the legend shows while the layer is visible. */
  legend: LegendItem[];
}

export interface FeatureClick {
  layerId: MapLayerId;
  featureId: string;
}

/** `[west, south, east, north]`. */
export type Bounds = [number, number, number, number];

export interface EditCallbacks {
  /** Called with the draft after each change, for a live comparison. */
  onChange(draft: Polygon): void;
}

/** One boundary edit. It owns the draft; saving is the caller's job (AD-5). */
export interface EditSession {
  /** The draft as it stands. */
  draft(): Polygon;
  /** Replaces the draft, for example with the original boundary. */
  replace(geometry: Polygon): void;
  /** Ends the session and removes the handles. The draft is discarded. A second call does nothing. */
  stop(): void;
}

export interface MapAdapter {
  /** Adds the layer, or replaces it when the id exists. */
  setLayer(layer: PolygonLayer): void;
  setBaseMap(baseMap: BaseMap): void;
  /** Highlights one feature of a layer, or none. Call it after `setLayer` added the layer. */
  setSelection(layerId: MapLayerId, featureId: string | null): void;
  /**
   * Shows the bounds in the middle of the map, as large as possible but not above `maxZoom`.
   * Zoom levels are those of MapLibre, with 512-pixel tiles: Google Maps counts one more.
   */
  fitBounds(bounds: Bounds, maxZoom?: number): void;
  /**
   * Reports the topmost interactive feature, or `null` for empty map. Returns "unsubscribe".
   * While an edit session is open it reports nothing: those clicks belong to the editor.
   */
  onClick(handler: (click: FeatureClick | null) => void): () => void;
  /** Opens an edit session. There is one at a time: a session that is still open ends first. */
  startEdit(geometry: Polygon, callbacks: EditCallbacks): EditSession;
  /** Ends an open edit session, then removes the map. */
  destroy(): void;
}

export interface MapOptions {
  container: HTMLElement;
  centre: Position;
  zoom: number;
  baseMap: BaseMap;
}

/** Resolves when the map accepts layers. */
export type CreateMapAdapter = (options: MapOptions) => Promise<MapAdapter>;
