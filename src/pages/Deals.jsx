import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, SearchX, LocateFixed, ArrowDownUp, Clock, Percent, TrendingDown, TrendingUp, Navigation, PiggyBank } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DISTRICTS } from '../lib/format';
import { DEAL_TYPES } from '../lib/ub';
import { distanceKm } from '../lib/geo';
import { useMyLocation } from '../lib/useMyLocation';
import { useFavorites } from '../lib/useFavorites';
import DealCard from '../components/DealCard';
import CategoryPlaces from '../components/CategoryPlaces';
import Pagination from '../components/ui/Pagination';
import { Modal } from '../components/ui/Modal';
import { CardSkeleton, EmptyState, ErrorState, Spinner } from '../components/ui/States';

const PAGE_SIZE = 12;

// Эрэмбийн сонголтууд. near нь серверт биш, хөтөч дээр зайгаар эрэмбэлнэ.
const SORTS = {
  soon:       { label: 'Удахгүй дуусах', icon: Clock,        column: 'starts_at',        ascending: true },
  discount:   { label: 'Хямдрал %',      icon: Percent,      column: 'current_discount', ascending: false },
  price_asc:  { label: 'Үнэ: бага',      icon: TrendingDown, column: 'current_price',    ascending: true },
  price_desc: { label: 'Үнэ: их',        icon: TrendingUp,   column: 'current_price',    ascending: false },
  saving:     { label: 'Хэмнэлт их',     icon: PiggyBank,    column: 'saving',           ascending: false },
  near:       { label: 'Зай: ойр',       icon: Navigation,   column: 'starts_at',        ascending: true, near: true },
};

const toDateInput = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// PostgREST-ийн or() шүүлтүүрийг эвдэх тэмдэгтүүдийг цэвэрлэнэ
const sanitize = (s) => s.replace(/[,()%*\\]/g, ' ').trim();

function Filters({ f, update, clearAll, activeCount }) {
  const today = new Date();
  const tomorrow = new Date(Date.now() + 86400000);
  return (
    <div className="space-y-6">
      <div>
        <span className="label">Хямдралын төрөл</span>
        <div className="grid gap-2">
          {Object.entries(DEAL_TYPES).map(([k, t]) => {
            const Icon = t.icon;
            const on = f.type === k;
            return (
              <button key={k} onClick={() => update({ type: on ? '' : k })} aria-pressed={on}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${on ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft hover:border-ink/30'}`}>
                <Icon className="h-4 w-4 shrink-0" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="f-date">Огноо</label>
        <div className="mb-2 grid grid-cols-2 gap-2">
          {[['Өнөөдөр', toDateInput(today)], ['Маргааш', toDateInput(tomorrow)]].map(([l, v]) => (
            <button key={l} onClick={() => update({ date: f.date === v ? '' : v })}
                    className={`rounded-[3px] border px-2 py-2 font-mono text-[11px] font-medium uppercase ${f.date === v ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft'}`}>
              {l}
            </button>
          ))}
        </div>
        <input id="f-date" type="date" value={f.date} min={toDateInput(today)} onChange={(e) => update({ date: e.target.value })} className="input" />
      </div>

      <div>
        <label className="label" htmlFor="f-district">Дүүрэг</label>
        <select id="f-district" value={f.district} onChange={(e) => update({ district: e.target.value })} className="input">
          <option value="">Бүх дүүрэг</option>
          {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      <div>
        <span className="label">Одоогийн үнэ (₮)</span>
        <div className="flex items-center gap-2">
          <input type="number" min="0" step="1000" placeholder="Доод" aria-label="Доод үнэ" defaultValue={f.minPrice}
                 key={`min-${f.minPrice}`} onBlur={(e) => update({ min: e.target.value })} className="input" />
          <span className="text-ink-mute">–</span>
          <input type="number" min="0" step="1000" placeholder="Дээд" aria-label="Дээд үнэ" defaultValue={f.maxPrice}
                 key={`max-${f.maxPrice}`} onBlur={(e) => update({ max: e.target.value })} className="input" />
        </div>
      </div>

      {(activeCount > 0 || f.q) && (
        <button onClick={clearAll} className="btn-ghost w-full whitespace-nowrap px-2 text-rose"><X className="h-4 w-4" /> Цэвэрлэх</button>
      )}
    </div>
  );
}

export default function Deals() {
  const [params, setParams] = useSearchParams();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { pos, loading: locating, request: requestLocation } = useMyLocation();
  const [categories, setCategories] = useState([]);
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [qInput, setQInput] = useState(params.get('q') ?? '');

  // URL нь шүүлтүүрийн цорын ганц эх сурвалж → холбоосыг хуваалцахад шүүлтүүр хадгалагдана
  const f = useMemo(() => ({
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    type: DEAL_TYPES[params.get('type')] ? params.get('type') : '',
    district: params.get('district') ?? '',
    minPrice: params.get('min') ?? '',
    maxPrice: params.get('max') ?? '',
    date: params.get('date') ?? '',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'soon',
    page: Math.max(1, Number(params.get('page')) || 1),
  }), [params]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)));
    if (!('page' in patch)) next.delete('page'); // шүүлтүүр өөрчлөгдвөл 1-р хуудас руу
    setParams(next);
  };

  const chooseSort = async (key) => {
    if (SORTS[key].near && !pos) {
      const p = await requestLocation();
      if (!p) return; // зөвшөөрөл өгөөгүй бол эрэмбийг өөрчлөхгүй
    }
    update({ sort: key });
  };

  useEffect(() => {
    supabase.from('categories').select('*').order('sort_order').then(({ data }) => setCategories(data ?? []));
  }, []);

  // Хайлт бичих үед хүсэлт бүрт биш, 350мс зогссоны дараа хайна (debounce)
  useEffect(() => {
    const t = setTimeout(() => { if (qInput !== f.q) update({ q: qInput.trim() }); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput]);

  const load = async () => {
    setRows(null);
    setError(null);

    let query = supabase
      .from('deal_listings')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
      .gt('starts_at', new Date().toISOString());

    if (f.q) {
      const s = sanitize(f.q);
      if (s) query = query.or(`title.ilike.%${s}%,business_name.ilike.%${s}%,description.ilike.%${s}%`);
    }
    if (f.category) query = query.eq('category_slug', f.category);
    if (f.type) query = query.eq('deal_type', f.type);
    if (f.district) query = query.eq('district', f.district);
    if (f.minPrice) query = query.gte('current_price', Number(f.minPrice));
    if (f.maxPrice) query = query.lte('current_price', Number(f.maxPrice));
    if (f.date) {
      const start = new Date(`${f.date}T00:00:00`);
      const end = new Date(start.getTime() + 86400000);
      query = query.gte('starts_at', start.toISOString()).lt('starts_at', end.toISOString());
    }

    const sort = SORTS[f.sort];
    const from = (f.page - 1) * PAGE_SIZE;

    // Зайгаар: байршил хэрэгтэй. Зайг хөтөч дээр тооцож, хуудаслана.
    if (sort.near) {
      if (!pos) { update({ sort: 'soon' }); return; }
      const { data, error: err } = await query.order('starts_at').limit(300);
      if (err) { setError(err.message); return; }
      const sorted = data.map((d) => ({ ...d, _km: distanceKm(pos, d) })).sort((a, b) => (a._km ?? 1e9) - (b._km ?? 1e9));
      setRows(sorted.slice(from, from + PAGE_SIZE));
      setTotal(sorted.length);
      return;
    }

    const { data, error: err, count } = await query
      .order(sort.column, { ascending: sort.ascending })
      .order('id')
      .range(from, from + PAGE_SIZE - 1);

    if (err) { setError(err.message); return; }
    setRows(data);
    setTotal(count ?? 0);
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [f, pos]);

  const activeCount = [f.category, f.type, f.district, f.minPrice, f.maxPrice, f.date].filter(Boolean).length;
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const clearAll = () => { setQInput(''); setParams(new URLSearchParams()); };

  const currentCat = categories.find((c) => c.slug === f.category);
  const title = currentCat?.name ?? (f.type ? DEAL_TYPES[f.type].label : 'Бүх хямдрал');
  const tab = (on) => `shrink-0 border-b-2 pb-3 font-mono text-[12px] font-medium uppercase tracking-[0.08em] transition-colors ${on ? 'border-brand text-ink' : 'border-transparent text-ink-mute hover:text-ink'}`;

  return (
    <div className="container-page py-8 sm:py-12">
      <p className="mono text-ink-mute">(Хямдрал{currentCat ? ` / ${currentCat.name}` : ''})</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-5xl leading-[0.92] sm:text-7xl">{title}<span className="text-brand">.</span></h1>
          <p className="mono mt-4 text-ink-mute">
            {rows && !error ? `${total} санал · үнэ нь эхлэх цаг ойртох тусам буурна` : 'Ачаалж байна…'}
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
          <input value={qInput} onChange={(e) => setQInput(e.target.value)} aria-label="Нэрээр хайх" type="search"
                 placeholder="Нэрээр хайх…" className="h-11 w-full border-b border-ink bg-transparent pl-7 text-base outline-none placeholder:text-ink-mute focus:border-brand" />
        </div>
      </div>

      {/* Ангилал: таб */}
      <div className="mt-10 flex gap-7 overflow-x-auto border-b border-line [scrollbar-width:none]" role="tablist" aria-label="Ангилал">
        <button role="tab" aria-selected={!f.category} onClick={() => update({ category: '' })} className={tab(!f.category)}>Бүгд</button>
        {categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={f.category === c.slug} onClick={() => update({ category: c.slug })} className={tab(f.category === c.slug)}>
            {c.name}
          </button>
        ))}
      </div>

      {/* Шүүлт ба эрэмбэ */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <button onClick={() => setShowFilters(true)} className="btn-outline h-10 py-0 font-mono text-[12px] uppercase tracking-[0.08em]">
          <SlidersHorizontal className="h-4 w-4" /> Шүүлт
          {activeCount - (f.category ? 1 : 0) > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] text-white">{activeCount - (f.category ? 1 : 0)}</span>}
        </button>
        <div className="flex items-center gap-2">
          {!pos && (
            <button onClick={requestLocation} disabled={locating} className="btn-ghost hidden h-10 py-0 font-mono text-[12px] uppercase tracking-[0.08em] sm:inline-flex">
              {locating ? <Spinner className="h-4 w-4" /> : <LocateFixed className="h-4 w-4" />} Зай харуулах
            </button>
          )}
          <label className="sr-only" htmlFor="sort">Эрэмбэлэх</label>
          <div className="relative">
            <ArrowDownUp className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <select id="sort" value={f.sort} onChange={(e) => chooseSort(e.target.value)}
                    className="h-10 appearance-none rounded-[3px] border border-ink/20 bg-transparent pl-10 pr-5 font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-ink outline-none focus:border-ink">
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <section className="mt-8" aria-live="polite">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !rows ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={SearchX} title="Тохирох хямдрал олдсонгүй"
                      text={f.q ? `"${f.q}" гэсэн хайлтад тохирох идэвхтэй хямдрал алга. Өөр үгээр хайх эсвэл шүүлтээ багасгаж үзнэ үү.` : 'Шүүлтээ өөрчилж эсвэл цэвэрлэж үзнэ үү.'}
                      action={<button onClick={clearAll} className="btn-dark">Шүүлт цэвэрлэх</button>} />
        ) : (
          <>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rows.map((d) => <DealCard key={d.id} deal={d} isFavorite={favoriteIds.has(d.id)} onToggleFavorite={toggleFavorite} />)}
            </div>
            <Pagination page={f.page} pageCount={pageCount} onChange={(p) => { update({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </>
        )}
      </section>

      {/* Ангилал сонгосон үед тухайн ангиллын бүх газар (хямдралгүй нь ч) — хямдралтай нь эхэнд */}
      {currentCat && <CategoryPlaces slug={currentCat.slug} name={currentCat.name} />}

      <Modal open={showFilters} onClose={() => setShowFilters(false)} title="Шүүлт">
        <Filters f={f} update={update} clearAll={() => { clearAll(); setShowFilters(false); }} activeCount={activeCount} />
        <button onClick={() => setShowFilters(false)} className="btn-dark mt-6 h-12 w-full">{total} илэрц харах</button>
      </Modal>
    </div>
  );
}
