import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, MapPin, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { iconFor } from '../lib/icons';
import { hhmm } from '../lib/ub';
import Reveal from './Reveal';

// Ангиллын бүх байгууллага (хямдралгүй нь ч гэсэн) — товч мэдээлэлтэй.
// Эрэмбэ: идэвхтэй хямдралтай нь эхэнд (олон санал → эхэнд), дараа нь яг одоо
// эрэлт багатай цагтаа байгаа нь, эцэст нь бусад нь нэрээр.
export function sortPlaces(rows) {
  return [...rows].sort((a, b) =>
    (b.active_deals > 0) - (a.active_deals > 0)
    || (b.active_deals ?? 0) - (a.active_deals ?? 0)
    || (b.quiet_discount_now ?? 0) - (a.quiet_discount_now ?? 0)
    || a.name.localeCompare(b.name, 'mn'));
}

function PlaceRow({ p, i }) {
  const Icon = iconFor(p.category_icon);
  const hasDeals = p.active_deals > 0;
  return (
    <Reveal as="li" delay={Math.min(i, 8) * 40}>
      <Link to={`/places/${p.id}`} className="group grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 border-b border-line py-4 transition-colors hover:bg-surface sm:grid-cols-[4.5rem_1.4fr_1fr_auto] sm:gap-6">
        <span className="relative block aspect-square overflow-hidden bg-surface-2">
          {p.cover_url
            ? <img src={p.cover_url} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition duration-500 group-hover:grayscale-0" />
            : <span className="grid h-full place-items-center"><Icon className="h-6 w-6 text-ink-soft" strokeWidth={1.2} /></span>}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-base font-medium sm:text-lg">{p.name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-mute">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {p.district}</span>
            <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {hhmm(p.opens_at)}–{hhmm(p.closes_at)}</span>
            {p.review_count > 0 && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current" /> {p.avg_rating} ({p.review_count})</span>}
          </span>
        </span>
        <span className="hidden truncate text-sm text-ink-soft sm:block">{p.description || p.address || '—'}</span>
        <span className="flex items-center gap-3">
          {hasDeals ? (
            <span className="mono whitespace-nowrap bg-brand px-2.5 py-1 text-white">{p.active_deals} хямдрал</span>
          ) : p.quiet_discount_now ? (
            <span className="mono whitespace-nowrap border border-brand px-2.5 py-1 text-brand">Одоо −{p.quiet_discount_now}%</span>
          ) : (
            <span className="mono hidden whitespace-nowrap text-ink-mute sm:inline">Хямдралгүй</span>
          )}
          <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
        </span>
      </Link>
    </Reveal>
  );
}

export default function CategoryPlaces({ slug, name }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setRows(null);
    supabase.from('business_listings').select('*').eq('is_active', true).eq('category_slug', slug)
      .then(({ data, error: err }) => {
        if (!alive) return;
        if (err) setError(err.message); else setRows(sortPlaces(data));
      });
    return () => { alive = false; };
  }, [slug]);

  if (error) return null;
  const withDeals = rows?.filter((p) => p.active_deals > 0).length ?? 0;

  return (
    <section className="mt-24" aria-labelledby="places-title">
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-8">
        <div>
          <p className="mono text-ink-mute">Газрууд</p>
          <h2 id="places-title" className="mt-3 text-2xl sm:text-4xl">{name}: бүх газар</h2>
          <p className="mt-3 text-sm text-ink-soft">
            {rows ? `${rows.length} газар, үүнээс ${withDeals} нь одоо хямдралтай. Хямдралтай нь эхэнд.` : 'Ачаалж байна…'}
          </p>
        </div>
      </div>
      <ul className="mt-6 border-t border-line">
        {rows
          ? rows.map((p, i) => <PlaceRow key={p.id} p={p} i={i} />)
          : Array.from({ length: 4 }, (_, i) => <li key={i} className="h-20 animate-pulse border-b border-line bg-surface-2/40" />)}
      </ul>
    </section>
  );
}
