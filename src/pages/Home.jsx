import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useNow } from '../lib/useNow';
import { useFavorites } from '../lib/useFavorites';
import { activeWindow, DEAL_TYPES } from '../lib/ub';
import DealCard from '../components/DealCard';
import CategoryTile from '../components/CategoryTile';
import Reveal from '../components/Reveal';
import { CardSkeleton, ErrorState } from '../components/ui/States';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const SHOW_DEMO_NOTICE = import.meta.env.VITE_DEMO_NOTICE !== 'false';

// Улаанбаатарын одоогийн цаг (цагны зүүнд)
function ubClock(ms) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false })
    .formatToParts(new Date(ms)).reduce((o, p) => ({ ...o, [p.type]: +p.value }), {});
  return { h: parts.hour % 12, m: parts.minute, s: parts.second };
}

// Hero-ийн голын цаг: 12 хуваарь, цагаан цаг/минутын зүү, 60 секундэд эргэх улаан секундын зүү.
// Улаанбаатарын бодит цагийг заана.
function HeroClock() {
  const now = useNow(); // минут тутам шинэчлэгдэнэ
  const [start] = useState(() => ubClock(Date.now()));
  const { h, m } = ubClock(now);
  const hourDeg = (h + m / 60) * 30;
  const minDeg = m * 6;
  return (
    <svg viewBox="0 0 600 600" className="pointer-events-none absolute left-1/2 top-1/2 h-[min(86vw,74vh)] w-[min(86vw,74vh)] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => {
        const major = i % 3 === 0;
        return <line key={i} x1="300" y1={major ? 22 : 34} x2="300" y2={major ? 72 : 66} stroke="white" strokeOpacity="0.85" strokeWidth={major ? 2 : 1.6} transform={`rotate(${i * 30} 300 300)`} />;
      })}
      <line x1="300" y1="300" x2="300" y2="150" stroke="white" strokeWidth="2" strokeLinecap="round" transform={`rotate(${hourDeg} 300 300)`} />
      <line x1="300" y1="340" x2="300" y2="95" stroke="white" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${minDeg} 300 300)`} />
      <g className="lm-second" style={{ transformOrigin: '300px 300px', transformBox: 'view-box', animationDelay: `-${start.s}s` }}>
        <line x1="300" y1="345" x2="300" y2="40" stroke="#E3343B" strokeWidth="1.4" />
      </g>
      <circle cx="300" cy="300" r="4" fill="#0a0a0a" stroke="white" strokeWidth="1.4" />
    </svg>
  );
}

// Хамгийн ойрын хямдрал эхлэх хүртэлх тоолуур: цаг · мин · сек хайрцгууд
function Countdown({ seconds }) {
  const s = Math.max(0, Math.floor(seconds));
  const parts = [[Math.floor(s / 3600), 'цаг'], [Math.floor((s % 3600) / 60), 'мин'], [s % 60, 'сек']];
  return (
    <div className="flex gap-2.5" aria-label="Хамгийн ойрын хямдрал эхлэх хүртэл">
      {parts.map(([v, l]) => (
        <div key={l} className="grid w-[72px] place-items-center rounded-xl border border-line bg-surface py-3 sm:w-20">
          <span className="text-2xl font-semibold tabular-nums sm:text-3xl">{String(v).padStart(2, '0')}</span>
          <span className="mt-0.5 text-xs text-ink-mute">{l}</span>
        </div>
      ))}
    </div>
  );
}

// Хэсгийн толгой: «01 / 04» дугаар, ТОМ гарчиг, баруун талд холбоос
function SectionHead({ n, title, sub, to, link = 'Бүгдийг үзэх', aside }) {
  return (
    <Reveal className="flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="mono text-ink-mute">{String(n).padStart(2, '0')} / 04</p>
        <h2 className="mt-4 text-3xl leading-[1.05] sm:text-5xl">{title}</h2>
        {sub && <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft">{sub}</p>}
      </div>
      {aside}
      {to && !aside && (
        <Link to={to} className="group mono inline-flex shrink-0 items-center gap-3 text-ink">
          <span className="border-b border-current pb-1">{link}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const now = useNow();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [q, setQ] = useState('');
  const [categories, setCategories] = useState([]);
  const [deals, setDeals] = useState(null);
  const [places, setPlaces] = useState([]);
  const [windows, setWindows] = useState([]);
  const [error, setError] = useState(null);
  const [demoHidden, setDemoHidden] = useState(() => { try { return sessionStorage.getItem('lm.demo') === '1'; } catch { return false; } });

  const load = async () => {
    setError(null);
    const [cats, d, p, w] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('deal_listings').select('*').eq('is_active', true)
        .gt('starts_at', new Date().toISOString()).gt('seats_left', 0).order('starts_at').limit(80),
      supabase.from('business_listings').select('id, name, category_slug').eq('is_active', true),
      supabase.from('quiet_hours').select('business_id, weekday, start_time, end_time, discount, kind'),
    ]);
    const err = cats.error || d.error || p.error || w.error;
    if (err) { setError(err.message); return; }
    setCategories(cats.data);
    setDeals(d.data);
    setPlaces(p.data);
    setWindows(w.data);
  };

  useEffect(() => { load(); }, []);

  const minuteKey = Math.floor(now / 60000);
  const activeCount = useMemo(() => {
    const at = new Date(minuteKey * 60000);
    return places.filter((p) => activeWindow(windows.filter((w) => w.business_id === p.id), at)).length;
  }, [places, windows, minuteKey]);
  const byCategory = useMemo(() => {
    const m = {};
    for (const d of deals ?? []) (m[d.category_slug] ??= []).push(d);
    return m;
  }, [deals]);
  const maxDiscount = useMemo(() => Math.max(0, ...(deals ?? []).map((d) => d.max_discount)), [deals]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/deals${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };
  const hideDemo = () => { setDemoHidden(true); try { sessionStorage.setItem('lm.demo', '1'); } catch { /* хадгалах боломжгүй */ } };

  const stats = [
    [places.length || '—', 'Бодит газар'],
    [categories.length || '—', 'Ангилал'],
    [deals ? deals.length : '—', 'Идэвхтэй санал'],
    [maxDiscount ? `−${maxDiscount}%` : '—', 'Хүртэл хямдрал'],
  ];

  return (
    <div>
      {/* ---------------- HERO: хар-цагаан хот + цаг ---------------- */}
      <section className="relative flex h-[100svh] min-h-[640px] items-center justify-center overflow-hidden bg-black text-white">
        <img src="/hero-city.jpg" alt="" className="lm-drift absolute inset-0 h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.35),rgb(0_0_0/0.8))]" />
        <HeroClock />

        <div className="relative z-10 px-4 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.35em] text-white/90 sm:text-[13px]">Улаанбаатарын хямдрал</p>
          <h1 className="mt-6 text-[clamp(2.9rem,9vw,6.6rem)] font-normal leading-[1.02] tracking-[0.12em]">
            Last<br />Minute
          </h1>
          <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.35em] text-white/90 sm:text-[13px]">Нэг боломж. Хоёр хожил.</p>
        </div>

        {/* Доод хэсэг: хайлт, одоогийн төлөв */}
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="container-page flex flex-col items-center gap-5 pb-8 sm:flex-row sm:items-end sm:justify-between">
            <form onSubmit={submit} className="flex w-full max-w-sm border-b border-white/60 focus-within:border-white sm:w-80">
              <label htmlFor="hero-search" className="sr-only">Хайх</label>
              <input id="hero-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Пицца, кино, массаж…"
                     className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-white/55" />
              <button className="text-[11px] font-medium uppercase tracking-[0.25em] text-white" aria-label="Хайх">Хайх</button>
            </form>
            <a href="#deals" className="hidden flex-col items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-white/70 hover:text-white sm:flex">
              Доош <ChevronDown className="h-4 w-4 animate-bounce" />
            </a>
            <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white/85">
              <span className="live-dot relative h-1.5 w-1.5 rounded-full bg-brand text-brand" />
              {activeCount} газар яг одоо хямдарч байна
            </p>
          </div>
          {SHOW_DEMO_NOTICE && !demoHidden && (
            <div className="border-t border-white/15 bg-black/40 backdrop-blur-sm">
              <div className="container-page flex items-center gap-3 py-2 text-[11px] text-white/70">
                <span className="flex-1">Туршилтын хувилбар: газрууд бодит, хямдрал, үнэ нь жишээ. Тэд LastMinute-тэй хамтран ажиллаагүй.</span>
                <button onClick={hideDemo} className="uppercase tracking-[0.2em] hover:text-white">Хаах</button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ---------------- СТАТИСТИК ---------------- */}
      <section className="container-page">
        <div className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {stats.map(([v, label], i) => (
            <Reveal key={label} delay={i * 70} className={`border-line px-2 py-10 text-center ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'md:border-l' : ''} ${i >= 2 ? 'max-md:border-t' : ''}`}>
              <p className="text-4xl font-light tracking-[0.06em] tabular-nums sm:text-5xl">{v}</p>
              <p className="mono mt-3 text-ink-mute">{label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {error ? (
        <div className="container-page mt-16"><ErrorState message={error} onRetry={load} /></div>
      ) : (
        <>
          {/* ---------------- 01 УДАХГҮЙ ДУУСАХ ---------------- */}
          <section id="deals" className="container-page scroll-mt-20 pt-24">
            <SectionHead n={1} title="Удахгүй дуусах" sub="Эхлэх цаг нь ойрхон тул үнэ нь хамгийн хурдан буурч байгаа саналууд." to="/deals"
                         aside={deals?.[0] ? <Countdown seconds={(new Date(deals[0].starts_at).getTime() - now) / 1000} /> : null} />
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {deals
                ? deals.slice(0, 3).map((d, i) => <Reveal key={d.id} delay={i * 80}><DealCard deal={d} isFavorite={favoriteIds.has(d.id)} onToggleFavorite={toggleFavorite} /></Reveal>)
                : Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)}
            </div>
          </section>

          {/* ---------------- 02 АНГИЛАЛ ---------------- */}
          <section className="container-page pt-28">
            <SectionHead n={2} title="Ангилал" sub="Төрөл бүр тусдаа хуудастай. Зургийг админ самбараас сольж болно." to="/categories" link="Бүх ангилал" />
            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {categories.map((c, i) => (
                <CategoryTile key={c.id} c={c} i={i} count={byCategory[c.slug]?.length ?? 0}
                              names={[...new Set(places.filter((p) => p.category_slug === c.slug).map((p) => p.name))]} />
              ))}
            </div>
          </section>
        </>
      )}

      {/* ---------------- 03 ХЭРХЭН АЖИЛЛАДАГ ---------------- */}
      <section className="container-page pt-28">
        <SectionHead n={3} title="Хэрхэн ажилладаг" sub="Гурван төрлийн хямдрал. Эхлэх цаг ойртох тусам үнэ шат шатаар буурна." />
        <div className="mt-12 grid border-t border-line md:grid-cols-3">
          {Object.entries(DEAL_TYPES).map(([k, t], i) => (
            <Reveal key={k} delay={i * 80} className={`${i ? 'md:border-l' : ''} border-b border-line md:border-b-0`}>
              <Link to={`/deals?type=${k}`} className="group block px-2 py-10 text-center md:px-8">
                <p className="mono text-ink-mute">0{i + 1}</p>
                <p className="mt-5 text-2xl uppercase tracking-[0.1em]">{t.label}</p>
                <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">{t.text}.</p>
                <span className="mono mt-6 inline-flex items-center gap-2 border-b border-current pb-1 text-ink group-hover:text-brand">Үзэх <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- 04 ХАМТРАГЧ ---------------- */}
      <section className="pt-28">
        <Reveal className="relative overflow-hidden bg-black text-white">
          <img src="/hero-city.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-black/55" />
          <div className="container-page relative py-24 text-center sm:py-32">
            <p className="mono text-white/70">04 / 04 · Хамтрагч болох</p>
            <p className="mx-auto mt-6 max-w-3xl text-3xl uppercase leading-[1.15] tracking-[0.08em] sm:text-5xl">
              Танай байгууллагад эрэлт багатай үе бий юу?
            </p>
            <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-white/75">Сул суудал, ширээ, цагаа орлого болго. Бүртгэл үнэгүй, хуваарь, хямдралаа өөрөө тохируулна.</p>
            <Link to="/partner/apply" className="btn mt-10 border border-white text-white hover:bg-white hover:text-black">Хүсэлт илгээх</Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
