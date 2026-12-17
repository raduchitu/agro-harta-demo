import { useEffect, useRef, useState } from 'react';
import type { BaseMap, Bounds, MapAdapter, PolygonLayer } from './adapter';
import { createMapAdapter, useIsDemoMap } from './createMapAdapter';

/** Southern Romania, shown until the first fit. */
const INITIAL_CENTRE = [26.8, 44.3];
const INITIAL_ZOOM = 7;

interface MapViewProps {
  baseMap: BaseMap;
  /** Pass memoised layers: a layer is sent to the map again when its object changes. */
  layers: PolygonLayer[];
  /** The map fits these bounds when their values change. */
  bounds: Bounds | null;
  /** A new value or object fits the bounds again, even when they are the same. */
  fitTrigger?: unknown;
  label: string;
  /** Gives the adapter to the parent once the map is ready. */
  onReady?: (adapter: MapAdapter) => void;
}

/** Mounts a map adapter and keeps its layers in step with React state. */
export function MapView({ baseMap, layers, bounds, fitTrigger, label, onReady }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  // Fixed at the first render: a later change must not create the map again.
  const [initialBaseMap] = useState(baseMap);
  const [adapter, setAdapter] = useState<MapAdapter | null>(null);
  // When Google fails, the map is created again as the demo map. The layers, the base map and the
  // fit follow from the effects below; the parent's effects get the new adapter through onReady.
  const isDemoMap = useIsDemoMap();

  useEffect(() => {
    if (!container.current) return;
    // Strict Mode unmounts before the map is ready, so destroy a late adapter too.
    let cancelled = false;
    let created: MapAdapter | null = null;
    void createMapAdapter({
      container: container.current,
      centre: INITIAL_CENTRE,
      zoom: INITIAL_ZOOM,
      baseMap: initialBaseMap,
    }).then((ready) => {
      if (cancelled) {
        ready.destroy();
        return;
      }
      created = ready;
      setAdapter(ready);
    });
    return () => {
      cancelled = true;
      created?.destroy();
      setAdapter(null);
    };
  }, [initialBaseMap, isDemoMap]);

  useEffect(() => {
    if (adapter) onReady?.(adapter);
  }, [adapter, onReady]);

  useEffect(() => {
    adapter?.setBaseMap(baseMap);
  }, [adapter, baseMap]);

  useEffect(() => {
    layers.forEach((layer) => adapter?.setLayer(layer));
  }, [adapter, layers]);

  const [west, south, east, north] = bounds ?? [];
  useEffect(() => {
    if (west === undefined || south === undefined || east === undefined || north === undefined) {
      return;
    }
    adapter?.fitBounds([west, south, east, north]);
  }, [adapter, west, south, east, north, fitTrigger]);

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      data-ready={adapter !== null}
      className="h-full w-full"
    />
  );
}
