import { Link } from 'react-router-dom';
import { Heart, Star, Clock } from 'lucide-react';
import { useNow } from '../lib/useNow';
import { priceAt, discountAt } from '../lib/pricing';
import { clock, money, friendlyDate } from '../lib/format';
import { iconFor } from '../lib/icons';
import { DEAL_TYPES } from '../lib/ub';
import { distanceKm, kmLabel } from '../lib/geo';
import { useMyLocation } from '../lib/useMyLocation';
import SmartImage from './SmartImage';

// Зураггүй үед: монохром «блюпринт» тор бүхий дэвсгэр + нимгэн шугаман icon.
// (Ангиллын өнгийг ашиглахгүй — брэнд нь хар/саарал + ганц улаан.)
export function coverBackground() {
  return 'var(--surface-2)';
}
const GRID = {
  backgroundColor: 'var(--surface-2)',
  backgroundImage: 'linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
  backgroundPosition: '-1px -1px',
};

// Зурагтай үед: зөөлөн гэрэлтэй хар дэвсгэр (лого голлож, тансаг харагдана)
const LUX = { background: 'radial-gradient(120% 90% at 50% 35%, var(--surface) 0%, var(--surface-2) 75%)' };

export function DealCover({ deal, className = 'aspect-[16/10] sm:aspect-[4/3]', rounded = 'rounded-[6px]', color = true }) {
  const Icon = iconFor(deal.category_icon);
  const img = deal.image_url || deal.business_cover;
  return (
    <div className={`${className} relative w-full overflow-hidden ${rounded}`} style={img ? LUX : GRID}>
      {img ? (
        <>
          <SmartImage src={img} color={color} logoClass="h-[42%] w-[58%]" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 grid place-items-center">
            <Icon className="h-[34%] w-auto text-ink/70 transition-transform duration-700 group-hover:scale-110 group-hover:rotate-[-6deg]" strokeWidth={0.9} aria-hidden="true" />
          </div>
          <span className="mono absolute bottom-3 right-3 text-[9px] text-ink-mute">{deal.category_name}</span>
        </>
      )}
    </div>
  );
}

export function DealTypeBadge({ type, className = '' }) {
  const t = DEAL_TYPES[type] ?? DEAL_TYPES.last_minute;
  return (
    <span className={`mono inline-flex items-center gap-1.5 rounded-[3px] bg-paper px-2 py-1 text-ink ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.color }} /> {t.label}
    </span>
  );
}

export function Rating({ value, count, className = '' }) {
  if (!count) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${className}`} title={`${count} үнэлгээ`}>
      <Star className="h-3 w-3 fill-ink text-ink" /> {Number(value).toFixed(1)}
      <span className="font-normal text-ink-mute">({count})</span>
    </span>
  );
}

// Минимал карт: зураг, хувь, нэр, үнэ, үлдсэн хугацаа. Бусад мэдээлэл дэлгэрэнгүй хуудсанд.
export default function DealCard({ deal, isFavorite, onToggleFavorite }) {
  const now = useNow();
  const { pos } = useMyLocation();
  const secondsLeft = Math.max(0, (new Date(deal.starts_at).getTime() - now) / 1000);
  const urgent = secondsLeft < 3 * 3600;
  const price = priceAt(deal, now);
  const pct = Math.round(discountAt(deal, now));
  const km = deal._km ?? distanceKm(pos, deal);
  const fewLeft = deal.seats_left > 0 && deal.seats_left <= 2;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_20px_40px_-28px_rgba(0,0,0,.7)] transition-[border-color,transform] duration-500 hover:-translate-y-1 hover:border-ink/25">
      <Link to={`/deals/${deal.id}`} className="block focus-visible:outline-none" aria-label={`${deal.business_name}: ${deal.title}`}>
        <div className="relative">
          <DealCover deal={deal} rounded="" color className="aspect-[4/3]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent" />
          <span className="absolute left-4 top-4 rounded-md bg-brand px-2.5 py-1 text-[13px] font-semibold leading-none text-white shadow-lg">−{pct}%</span>
          {urgent && (
            <span className="absolute bottom-3 right-4 inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-[11px] font-medium tabular-nums text-white backdrop-blur">
              <Clock className="h-3 w-3" /> {clock(secondsLeft)}
            </span>
          )}
        </div>

        <div className="px-5 pb-5 pt-2">
          <p className="mono truncate text-ink-soft">{deal.business_name}{km != null ? ` · ${kmLabel(km)}` : ''}</p>
          <h3 className="mt-2 line-clamp-1 text-[16px] font-medium leading-snug text-ink"><span className="link-line">{deal.title}</span></h3>
          <p className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold tracking-tight">{money(price)}</span>
            <span className="text-sm text-ink-mute line-through">{money(deal.original_price)}</span>
          </p>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3.5 text-[13px] text-ink-soft">
            <span className="inline-flex min-w-0 items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              <span className="truncate">{friendlyDate(deal.starts_at)}{fewLeft && <span className="text-brand"> · {deal.seats_left} үлдсэн</span>}</span>
            </span>
            <Rating value={deal.avg_rating} count={deal.review_count} className="shrink-0 !text-[12px]" />
          </div>
        </div>
      </Link>

      {onToggleFavorite && (
        <button onClick={() => onToggleFavorite(deal.id)}
                aria-label={isFavorite ? 'Дуртайгаас хасах' : 'Дуртайд нэмэх'} aria-pressed={isFavorite}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-transform hover:scale-105 active:scale-90">
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-brand text-brand' : ''}`} />
        </button>
      )}
    </article>
  );
}
