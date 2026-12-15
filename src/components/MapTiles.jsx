import { TileLayer } from 'react-leaflet';
import { useTheme } from '../context/ThemeContext';

// Газрын зургийн суурь давхарга.
// Анхдагчаар OpenStreetMap-ийн үнэгүй, түлхүүргүй tile ашиглаж, брэндийн монохром
// өнгөнд CSS filter-ээр тааруулна (бараан горимд урвуулна).
// Өөр үйлчилгээ (MapTiler, Stadia г.м.) ашиглах бол .env-д:
//   VITE_MAP_TILE_URL, VITE_MAP_TILE_DARK_URL, VITE_MAP_ATTRIBUTION
const CUSTOM_LIGHT = import.meta.env.VITE_MAP_TILE_URL;
const CUSTOM_DARK = import.meta.env.VITE_MAP_TILE_DARK_URL;
const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION
  || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> хувь нэмэр оруулагчид';

export default function MapTiles() {
  const { isDark } = useTheme();
  const custom = isDark ? (CUSTOM_DARK || CUSTOM_LIGHT) : CUSTOM_LIGHT;
  // Тусгай бараан tile байхгүй үед л filter-ээр урвуулна
  const filter = custom && (!isDark || CUSTOM_DARK) ? '' : isDark ? 'lm-tiles-dark' : 'lm-tiles-light';
  return (
    <TileLayer
      key={`${isDark}-${custom ?? 'osm'}`}
      url={custom || OSM}
      attribution={ATTRIBUTION}
      maxZoom={19}
      className={filter}
    />
  );
}
