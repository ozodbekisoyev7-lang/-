import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  LocateFixed,
  MousePointerClick,
  Plus,
  RefreshCw,
  Warehouse,
  WifiOff,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type {
  Pharmacy,
  RouteTrip,
  Vehicle,
  WarehouseLocation,
} from '../types/pharma';
import { interpolateLatLngOnRoute } from '../utils/osrmRouting';

export type MapPickMode = 'view' | 'addPharmacy' | 'moveWarehouse';

export const VEHICLE_ROUTE_COLORS = [
  '#0B3D2E',
  '#1D6FA5',
  '#C6922B',
  '#7B3F8C',
  '#C0392B',
  '#0E7C6B',
  '#D96B27',
  '#3B5BDB',
];

export function getVehicleColor(index: number): string {
  return VEHICLE_ROUTE_COLORS[index % VEHICLE_ROUTE_COLORS.length];
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeWarehouseIcon(): L.DivIcon {
  return L.divIcon({
    className: 'medflow-wh-icon',
    html: `
      <div style="
        position:relative;
        width:42px;height:42px;
        display:flex;align-items:center;justify-content:center;
      ">
        <div style="
          position:absolute;inset:0;
          border-radius:12px;
          background:rgba(11,61,46,0.18);
          transform:scale(1.18);
        "></div>
        <div style="
          position:relative;
          width:36px;height:36px;
          border-radius:10px;
          background:#0B3D2E;
          border:2.5px solid #C6922B;
          box-shadow:0 6px 16px rgba(8,47,35,0.38);
          display:flex;align-items:center;justify-content:center;
          color:#FAF6EB;
          font-family:'JetBrains Mono',monospace;
          font-size:11px;font-weight:700;
          cursor:grab;
        ">WH</div>
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -22],
  });
}

function makePharmacyIcon(
  label: string,
  requiresCold: boolean,
  ringColor: string,
): L.DivIcon {
  const coldBadge = requiresCold
    ? `<span style="
        position:absolute;top:-5px;right:-6px;
        width:14px;height:14px;border-radius:9999px;
        background:#1E6F9F;border:1.5px solid #ffffff;
        color:#ffffff;font-size:8.5px;line-height:1;
        display:flex;align-items:center;justify-content:center;
      ">❄</span>`
    : '';

  return L.divIcon({
    className: 'medflow-ph-icon',
    html: `
      <div style="
        position:relative;
        width:28px;height:28px;
        border-radius:9999px;
        background:#ffffff;
        border:3px solid ${ringColor};
        box-shadow:0 3px 10px rgba(8,47,35,0.28);
        display:flex;align-items:center;justify-content:center;
        color:#10211B;
        font-family:'JetBrains Mono',monospace;
        font-size:10.5px;font-weight:700;
        cursor:grab;
      ">
        ${escapeHtml(label)}
        ${coldBadge}
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
}

function makeTruckIcon(color: string, label: string, headingDeg: number): L.DivIcon {
  return L.divIcon({
    className: 'medflow-truck-icon',
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <div class="truck-rotor" style="
          transform:rotate(${headingDeg.toFixed(1)}deg);
          width:34px;height:22px;
          border-radius:7px;
          background:${color};
          border:2px solid #FAF6EB;
          box-shadow:0 4px 12px rgba(8,47,35,0.42);
          display:flex;align-items:center;justify-content:space-between;
          padding:0 4px;
          color:#ffffff;
          font-family:'JetBrains Mono',monospace;
          font-size:9px;font-weight:700;
        ">
          <span>${escapeHtml(label)}</span>
          <span style="
            width:7px;height:14px;border-radius:2px;
            background:#FAF6EB;opacity:0.92;display:inline-block;
          "></span>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

interface TashkentLeafletMapProps {
  t: TranslationDict;
  warehouse: WarehouseLocation;
  pharmacies: Pharmacy[];
  vehicles: Vehicle[];
  trips: RouteTrip[];
  pickMode: MapPickMode;
  onChangePickMode: (mode: MapPickMode) => void;
  onMoveWarehouse: (lat: number, lng: number) => void;
  onMovePharmacy: (pharmacyId: string, lat: number, lng: number) => void;
  onMapClickAddPharmacy: (lat: number, lng: number) => void;
  onEditPharmacy: (pharmacy: Pharmacy) => void;
  onSelectPharmacy?: (pharmacy: Pharmacy) => void;
  onRetryRouting: () => void;
}

export function TashkentLeafletMap({
  t,
  warehouse,
  pharmacies,
  vehicles,
  trips,
  pickMode,
  onChangePickMode,
  onMoveWarehouse,
  onMovePharmacy,
  onMapClickAddPharmacy,
  onEditPharmacy,
  onSelectPharmacy,
  onRetryRouting,
}: TashkentLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routesLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const trucksLayerRef = useRef<L.LayerGroup | null>(null);
  const truckMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const didFitInitialRef = useRef(false);
  const tileErrorCountRef = useRef(0);
  const [tileError, setTileError] = useState(false);

  // Keep latest callbacks in refs so Leaflet event listeners never go stale
  const pickModeRef = useRef(pickMode);
  const onMoveWarehouseRef = useRef(onMoveWarehouse);
  const onMovePharmacyRef = useRef(onMovePharmacy);
  const onMapClickAddPharmacyRef = useRef(onMapClickAddPharmacy);
  const onEditPharmacyRef = useRef(onEditPharmacy);
  const onSelectPharmacyRef = useRef(onSelectPharmacy);
  const pharmaciesRef = useRef(pharmacies);
  const tRef = useRef(t);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);
  useEffect(() => {
    onMoveWarehouseRef.current = onMoveWarehouse;
  }, [onMoveWarehouse]);
  useEffect(() => {
    onMovePharmacyRef.current = onMovePharmacy;
  }, [onMovePharmacy]);
  useEffect(() => {
    onMapClickAddPharmacyRef.current = onMapClickAddPharmacy;
  }, [onMapClickAddPharmacy]);
  useEffect(() => {
    onEditPharmacyRef.current = onEditPharmacy;
  }, [onEditPharmacy]);
  useEffect(() => {
    onSelectPharmacyRef.current = onSelectPharmacy;
  }, [onSelectPharmacy]);
  useEffect(() => {
    pharmaciesRef.current = pharmacies;
  }, [pharmacies]);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const vehicleIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    vehicles.forEach((v, idx) => map.set(v.id, idx));
    return map;
  }, [vehicles]);

  const pharmacyMap = useMemo(
    () => new Map(pharmacies.map((p) => [p.id, p])),
    [pharmacies],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [warehouse.lat, warehouse.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tileLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors | <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>',
      },
    );

    tileLayer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 4) {
        setTileError(true);
      }
    });
    tileLayer.on('tileload', () => {
      tileErrorCountRef.current = 0;
      setTileError(false);
    });

    tileLayer.addTo(map);

    routesLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    trucksLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      if (pickModeRef.current === 'moveWarehouse') {
        onMoveWarehouseRef.current(lat, lng);
      } else if (pickModeRef.current === 'addPharmacy') {
        onMapClickAddPharmacyRef.current(lat, lng);
      }
    });

    map.on('popupopen', (e: L.PopupEvent) => {
      const popupEl = e.popup.getElement();
      if (!popupEl) return;
      const editBtn = popupEl.querySelector<HTMLButtonElement>('[data-edit-pharmacy]');
      if (editBtn) {
        editBtn.onclick = () => {
          const phId = editBtn.getAttribute('data-edit-pharmacy');
          const found = pharmaciesRef.current.find((p) => p.id === phId);
          if (found) {
            map.closePopup();
            onEditPharmacyRef.current(found);
          }
        };
      }
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      truckMarkersRef.current.clear();
      map.remove();
      mapRef.current = null;
      routesLayerRef.current = null;
      markersLayerRef.current = null;
      trucksLayerRef.current = null;
    };
  }, []);

  const fitAllBounds = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const pts: L.LatLngExpression[] = [[warehouse.lat, warehouse.lng]];
    pharmacies.forEach((p) => pts.push([p.lat, p.lng]));
    trips.forEach((tr) => {
      tr.geometry?.forEach((coord) => pts.push(coord));
    });
    if (pts.length === 1) {
      map.setView(pts[0], 13);
      return;
    }
    const bounds = L.latLngBounds(pts);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
  }, [warehouse.lat, warehouse.lng, pharmacies, trips]);

  // Fit map bounds once on initial load
  useEffect(() => {
    if (!mapRef.current || didFitInitialRef.current) return;
    didFitInitialRef.current = true;
    fitAllBounds();
  }, [fitAllBounds]);

  // Build route polylines layer
  useEffect(() => {
    const layer = routesLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    trips.forEach((trip, tripIdx) => {
      const vIdx = vehicleIndexMap.get(trip.vehicleId) ?? tripIdx;
      const color = getVehicleColor(vIdx);
      const vehicle = vehicles.find((v) => v.id === trip.vehicleId);

      const coords: Array<[number, number]> =
        trip.geometry && trip.geometry.length >= 2
          ? trip.geometry
          : [
              [warehouse.lat, warehouse.lng],
              ...trip.pharmacyIds
                .map((id) => pharmacyMap.get(id))
                .filter((p): p is Pharmacy => Boolean(p))
                .map((p): [number, number] => [p.lat, p.lng]),
              [warehouse.lat, warehouse.lng],
            ];

      const isFallback = trip.routeSource === 'fallback';
      const isEnRoute = trip.status === 'enRoute';

      // High-contrast white casing beneath road route
      L.polyline(coords, {
        color: '#FFFFFF',
        weight: isFallback ? 5 : 7,
        opacity: isFallback ? 0.65 : 0.9,
        lineJoin: 'round',
        lineCap: 'round',
        interactive: false,
      }).addTo(layer);

      const mainLine = L.polyline(coords, {
        color,
        weight: isFallback ? 3 : 4.2,
        opacity: isFallback ? 0.72 : 0.94,
        dashArray: isFallback ? '6 8' : undefined,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(layer);

      if (isEnRoute && !isFallback) {
        L.polyline(coords, {
          color: '#FAF6EB',
          weight: 2.2,
          opacity: 0.75,
          dashArray: '8 10',
          className: 'route-flow-anim',
          interactive: false,
        }).addTo(layer);
      }

      const stopSummary = trip.pharmacyIds
        .map((id, i) => `${i + 1}. ${escapeHtml(pharmacyMap.get(id)?.district ?? id)}`)
        .join('<br/>');

      mainLine.bindPopup(`
        <div style="min-width:190px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;color:${color};margin-bottom:4px;">
            ${escapeHtml(vehicle?.name ?? trip.vehicleId)}
            ${trip.requiresCold ? ' ❄' : ''}
          </div>
          <div style="color:#435A51;margin-bottom:6px;">
            ${trip.distanceKm} ${t.transport.units.km} · ${trip.durationMin} ${t.transport.units.min} · ${trip.fuelCostUzs.toLocaleString()} ${t.transport.units.uzs}
          </div>
          <div style="border-top:1px solid #E2EAE4;padding-top:4px;font-size:11.5px;color:#10211B;">
            ${stopSummary}
          </div>
          <div style="margin-top:4px;font-size:10.5px;color:${isFallback ? '#9A6D14' : '#0B3D2E'};font-weight:600;">
            ${isFallback ? t.transport.routeSourceFallback : t.transport.routeSourceOsrm}
          </div>
        </div>
      `);
    });
  }, [trips, vehicles, vehicleIndexMap, pharmacyMap, warehouse.lat, warehouse.lng, t]);

  // Build draggable warehouse & pharmacy markers layer
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // Map each pharmacy to its assigned vehicle color and stop sequence number
    const stopMeta = new Map<string, { color: string; order: number; vehicleName: string }>();
    trips.forEach((trip, tripIdx) => {
      const vIdx = vehicleIndexMap.get(trip.vehicleId) ?? tripIdx;
      const color = getVehicleColor(vIdx);
      const vehName = vehicles.find((v) => v.id === trip.vehicleId)?.name ?? trip.vehicleId;
      trip.pharmacyIds.forEach((phId, idx) => {
        stopMeta.set(phId, { color, order: idx + 1, vehicleName: vehName });
      });
    });

    // Central warehouse marker (draggable)
    const whMarker = L.marker([warehouse.lat, warehouse.lng], {
      icon: makeWarehouseIcon(),
      draggable: true,
      zIndexOffset: 500,
    }).addTo(layer);

    whMarker.bindPopup(`
      <div style="min-width:190px;font-size:12px;line-height:1.45;">
        <div style="font-weight:700;color:#0B3D2E;margin-bottom:2px;">${escapeHtml(warehouse.name)}</div>
        <div style="color:#435A51;">${escapeHtml(warehouse.district)}</div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#5E736A;margin-top:4px;">
          ${warehouse.lat.toFixed(5)}, ${warehouse.lng.toFixed(5)}
        </div>
      </div>
    `);

    whMarker.on('dragend', () => {
      const pos = whMarker.getLatLng();
      onMoveWarehouseRef.current(
        Number(pos.lat.toFixed(5)),
        Number(pos.lng.toFixed(5)),
      );
    });

    // Pharmacy markers (draggable)
    pharmacies.forEach((p, idx) => {
      const meta = stopMeta.get(p.id);
      const ringColor = meta?.color ?? (p.requiresCold ? '#1E6F9F' : '#0B3D2E');
      const badgeLabel = meta ? String(meta.order) : String(idx + 1);

      const marker = L.marker([p.lat, p.lng], {
        icon: makePharmacyIcon(badgeLabel, p.requiresCold, ringColor),
        draggable: true,
        zIndexOffset: 250,
      }).addTo(layer);

      marker.bindTooltip(`${p.district}${p.requiresCold ? ' ❄' : ''}`, {
        direction: 'top',
        offset: [0, -14],
        opacity: 0.92,
      });

      marker.on('click', () => {
        if (pickModeRef.current === 'view' && onSelectPharmacyRef.current) {
          onSelectPharmacyRef.current(p);
        }
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onMovePharmacyRef.current(
          p.id,
          Number(pos.lat.toFixed(5)),
          Number(pos.lng.toFixed(5)),
        );
      });
    });
  }, [warehouse, pharmacies, trips, vehicles, vehicleIndexMap]);

  // Smoothly update moving vehicle markers imperatively without recreating icons
  useEffect(() => {
    const layer = trucksLayerRef.current;
    if (!layer) return;

    const activeIds = new Set<string>();

    trips.forEach((trip, tripIdx) => {
      const vIdx = vehicleIndexMap.get(trip.vehicleId) ?? tripIdx;
      const color = getVehicleColor(vIdx);
      const label = String(vIdx + 1);
      const coords: Array<[number, number]> =
        trip.geometry && trip.geometry.length >= 2
          ? trip.geometry
          : [
              [warehouse.lat, warehouse.lng],
              ...trip.pharmacyIds
                .map((id) => pharmacyMap.get(id))
                .filter((p): p is Pharmacy => Boolean(p))
                .map((p): [number, number] => [p.lat, p.lng]),
              [warehouse.lat, warehouse.lng],
            ];

      // Show truck at warehouse when planned, moving smoothly along road when enRoute, or parked when delivered
      const pos =
        trip.status === 'planned'
          ? { lat: warehouse.lat, lng: warehouse.lng, headingDeg: 0 }
          : interpolateLatLngOnRoute(coords, trip.progress);

      activeIds.add(trip.id);

      const existing = truckMarkersRef.current.get(trip.id);
      if (existing) {
        existing.setLatLng([pos.lat, pos.lng]);
        const el = existing.getElement();
        const rotor = el?.querySelector<HTMLElement>('.truck-rotor');
        if (rotor) {
          rotor.style.transform = `rotate(${pos.headingDeg.toFixed(1)}deg)`;
        }
      } else {
        const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
        const marker = L.marker([pos.lat, pos.lng], {
          icon: makeTruckIcon(color, label, pos.headingDeg),
          zIndexOffset: 700,
          interactive: true,
        }).addTo(layer);
        marker.bindTooltip(
          `${vehicle?.name ?? trip.vehicleId} (${trip.distanceKm} ${t.transport.units.km})`,
          { direction: 'top', offset: [0, -16] },
        );
        truckMarkersRef.current.set(trip.id, marker);
      }
    });

    // Clean up removed trips
    truckMarkersRef.current.forEach((marker, tripId) => {
      if (!activeIds.has(tripId)) {
        layer.removeLayer(marker);
        truckMarkersRef.current.delete(tripId);
      }
    });
  }, [trips, vehicles, vehicleIndexMap, pharmacyMap, warehouse.lat, warehouse.lng, t.transport.units.km]);

  return (
    <div className="space-y-2">
      {/* Compact Map Mode Toolbar */}
      <div className="px-3.5 py-2 bg-[#F8FBF9] border-b border-[#E2EAE4] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangePickMode('view')}
            className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              pickMode === 'view'
                ? 'bg-[#0B3D2E] text-[#FAF6EB]'
                : 'bg-white border border-[#C9D6CE] text-[#2F473E] hover:bg-[#EAF2EE]'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            {t.transport.modeView}
          </button>

          <button
            type="button"
            onClick={() => onChangePickMode(pickMode === 'addPharmacy' ? 'view' : 'addPharmacy')}
            className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              pickMode === 'addPharmacy'
                ? 'bg-[#C6922B] text-[#082F23]'
                : 'bg-white border border-[#C9D6CE] text-[#2F473E] hover:bg-[#EAF2EE]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {t.transport.modeAddPharmacy}
          </button>

          <button
            type="button"
            onClick={() => onChangePickMode(pickMode === 'moveWarehouse' ? 'view' : 'moveWarehouse')}
            className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              pickMode === 'moveWarehouse'
                ? 'bg-[#1B5E7A] text-white'
                : 'bg-white border border-[#C9D6CE] text-[#2F473E] hover:bg-[#EAF2EE]'
            }`}
          >
            <Warehouse className="w-3.5 h-3.5" />
            {t.transport.modeMoveWarehouse}
          </button>
        </div>

        <button
          type="button"
          onClick={fitAllBounds}
          className="h-8 px-2.5 rounded-lg bg-white border border-[#C9D6CE] text-[#2F473E] text-[11.5px] font-medium inline-flex items-center gap-1 hover:bg-[#EAF2EE] cursor-pointer"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          {t.transport.fitMap}
        </button>
      </div>

      {/* Contextual Hint */}
      <div className="px-3.5 text-[11.5px] flex items-center gap-1.5 text-[#435A51]">
        <Crosshair
          className={`w-3.5 h-3.5 shrink-0 ${
            pickMode === 'addPharmacy'
              ? 'text-[#9A6D14]'
              : pickMode === 'moveWarehouse'
                ? 'text-[#1B5E7A]'
                : 'text-[#0B3D2E]'
          }`}
        />
        <span className={pickMode !== 'view' ? 'font-semibold text-[#10211B]' : ''}>
          {pickMode === 'addPharmacy'
            ? t.transport.clickMapAddHint
            : pickMode === 'moveWarehouse'
              ? t.transport.clickMapMoveHint
              : t.transport.dragHint}
        </span>
      </div>

      {/* Tile Load Failure Warning */}
      {tileError && (
        <div className="mx-3.5 px-3 py-2 rounded-lg bg-[#FDF3E3] border border-[#E5C585] text-[#7A5207] text-[12px] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <WifiOff className="w-4 h-4 shrink-0" />
            {t.transport.tileError}
          </span>
          <button
            type="button"
            onClick={() => {
              setTileError(false);
              tileErrorCountRef.current = 0;
              mapRef.current?.invalidateSize();
              onRetryRouting();
            }}
            className="h-7 px-2.5 rounded-md bg-[#9A6D14] text-white text-[11.5px] font-semibold inline-flex items-center gap-1 hover:bg-[#7A5207] cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            {t.transport.retryBtn}
          </button>
        </div>
      )}

      {/* Isolated Leaflet Map Canvas */}
      <div
        className={`medflow-leaflet relative isolate z-0 w-full h-[460px] sm:h-[520px] bg-[#E8EFEA] ${
          pickMode !== 'view' ? 'map-pick-cursor' : ''
        }`}
      >
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
}
