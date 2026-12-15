import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import MapTiles from './MapTiles';

// Улаанбаатарын төв (Сүхбаатарын талбай)
export const UB_CENTER = [47.9185, 106.9176];

// Ангиллын өнгөтэй, одоо хямдралтай бол хувийг нь харуулдаг тэмдэглэгээ
function markerIcon(place, active) {
  const discount = place.quiet_discount_now;
  const html = `
    <div style="position:relative;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
      <div style="display:flex;align-items:center;gap:4px;padding:${discount ? '4px 8px 4px 4px' : '4px'};border-radius:999px;
                  background:${active ? '#0A0A0A' : '#fff'};box-shadow:0 6px 16px -4px rgba(21,18,46,.35);
                  border:2px solid ${active ? '#0A0A0A' : '#fff'};white-space:nowrap">
        <span style="width:20px;height:20px;border-radius:999px;background:${active ? "#D3262E" : "#0A0A0A"};display:block"></span>
        ${discount ? `<span style="font:700 11px 'Montserrat Variable',sans-serif;color:${active ? '#D9952F' : '#D3262E'}">−${discount}%</span>` : ''}
      </div>
      <div style="width:2px;height:8px;background:${active ? '#0A0A0A' : '#fff'}"></div>
    </div>`;
  return L.divIcon({ html, className: 'lm-marker', iconSize: [0, 0] });
}

// Хэрэглэгчийн өөрийн байршил: цэнхэр, долгилсон цэг + «Та энд» шошго (газруудаас ялгарна)
const ME_ICON = L.divIcon({
  className: 'lm-marker',
  iconSize: [0, 0],
  html: `<div class="lm-me"><span class="lm-me-pulse"></span><span class="lm-me-dot"></span><span class="lm-me-label">Та энд</span></div>`,
});

// Сонгосон газар руу зөөлөн шилжинэ
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
  }, [target, map]);
  return null;
}

export default function PlacesMap({
  places, selectedId, onSelect, me, className = 'h-[480px]', interactive = true, zoom = 12, center,
}) {
  const withCoords = useMemo(() => places.filter((p) => p.lat != null && p.lng != null), [places]);
  const selected = withCoords.find((p) => p.id === selectedId);

  return (
    <MapContainer center={center ?? UB_CENTER} zoom={zoom} scrollWheelZoom={interactive} dragging={interactive}
                  zoomControl={interactive} attributionControl className={`${className} w-full`}>
      <MapTiles />
      {withCoords.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={markerIcon(p, p.id === selectedId)}
                eventHandlers={{ click: () => onSelect?.(p.id) }}>
          {interactive && (
            <Popup>
              <p style={{ margin: 0 }} className="text-xs font-bold text-ink-soft">{p.category_name}</p>
              <p style={{ margin: '2px 0 6px' }} className="text-sm font-bold text-ink">{p.name}</p>
              <p style={{ margin: 0 }} className="text-xs text-ink-soft">{p.active_deals} идэвхтэй хямдрал</p>
              <Link to={`/places/${p.id}`} className="mt-2 inline-block text-xs font-bold text-brand">Дэлгэрэнгүй үзэх</Link>
            </Popup>
          )}
        </Marker>
      ))}
      {me && <Marker position={[me.lat, me.lng]} icon={ME_ICON} zIndexOffset={1000}><Popup>Таны байршил</Popup></Marker>}
      <FlyTo target={selected} />
    </MapContainer>
  );
}
