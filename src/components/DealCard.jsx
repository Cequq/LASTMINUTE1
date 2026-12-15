import { Link } from 'react-router-dom';
import { Heart, Star, Clock } from 'lucide-react';
import { useNow } from '../lib/useNow';
import { priceAt, discountAt } from '../lib/pricing';
import { clock, money, friendlyDate } from '../lib/format';
import { iconFor } from '../lib/icons';
import { DEAL_TYPES } from '../lib/ub';
import { distanceKm, kmLabel } from '../lib/geo';
import { useMyLocation } from '../lib/useMyLocation';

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

export function DealCover({ deal, className = 'aspect-[16/10] sm:aspect-[4/3]' }) {
  const Icon = iconFor(deal.category_icon);
  const img = deal.image_url || deal.business_cover;
  return (
    <div className={`${className} relative w-full overflow-hidden rounded-[6px]`} style={img ? undefined : GRID}>
      {img ? (
        <img src={img} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition-[filter,transform] duration-700 group-hover:scale-[1.04] group-hover:grayscale-0" />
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
    <article className="group relative">
      <Link to={`/deals/${deal.id}`} className="block focus-visible:outline-none" aria-label={`${deal.business_name}: ${deal.title}`}>
        <div className="relative">
          <DealCover deal={deal} />
          <span className="absolute left-3 top-3 bg-brand px-2 py-1 font-mono text-[13px] font-semibold leading-none text-white">−{pct}%</span>
          <span className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-1 font-mono text-[11px] font-medium tabular-nums ${
            urgent ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>
            <Clock className="h-3 w-3" /> {clock(secondsLeft)}
          </span>
        </div>

        <div className="mt-3.5">
          <p className="mono truncate text-ink-mute">{deal.business_name}{km != null ? ` · ${kmLabel(km)}` : ''}</p>
          <h3 className="mt-1.5 line-clamp-1 text-[16px] font-medium leading-snug tracking-[-0.01em] text-ink"><span className="link-line">{deal.title}</span></h3>
          <p className="mono mt-1 text-ink-mute">{friendlyDate(deal.starts_at)}{fewLeft && <span className="text-brand"> · {deal.seats_left} үлдсэн</span>}</p>
          <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-line pt-2.5">
            <p className="flex items-baseline gap-2">
              <span className="text-lg font-semibold tracking-tight">{money(price)}</span>
              <span className="text-[13px] text-ink-mute line-through">{money(deal.original_price)}</span>
            </p>
            <Rating value={deal.avg_rating} count={deal.review_count} className="shrink-0 !font-mono !text-[11px] !font-medium" />
          </div>
        </div>
      </Link>

      {onToggleFavorite && (
        <button onClick={() => onToggleFavorite(deal.id)}
                aria-label={isFavorite ? 'Дуртайгаас хасах' : 'Дуртайд нэмэх'} aria-pressed={isFavorite}
                className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-paper text-ink transition-transform hover:scale-105 active:scale-90">
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-brand text-brand' : ''}`} />
        </button>
      )}
    </article>
  );
}
