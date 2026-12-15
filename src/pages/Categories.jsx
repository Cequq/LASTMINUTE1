import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CategoryTile from '../components/CategoryTile';
import { supabase } from '../lib/supabase';
import { ErrorState } from '../components/ui/States';

// Ангилал бүр тусдаа хэсэг: хэдэн санал, хэдэн газар байгааг харуулна
export default function Categories() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  const load = async () => {
    setError(null);
    const [cats, deals, places] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('deal_listings').select('category_slug').eq('is_active', true).gt('starts_at', new Date().toISOString()),
      supabase.from('business_listings').select('name, category_slug').eq('is_active', true),
    ]);
    const err = cats.error || deals.error || places.error;
    if (err) { setError(err.message); return; }
    setRows(cats.data.map((c) => ({
      ...c,
      deals: deals.data.filter((d) => d.category_slug === c.slug).length,
      places: places.data.filter((p) => p.category_slug === c.slug).map((p) => p.name),
    })));
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="container-page py-10 sm:py-14">
      <p className="mono text-ink-mute">(Ангилал / 0{rows?.length ?? 6})</p>
      <h1 className="mt-4 text-5xl leading-[0.92] sm:text-7xl">Ангилал<span className="text-brand">.</span></h1>
      <p className="mt-5 max-w-lg text-ink-soft">Сонирхсон төрлөө сонгоод тухайн ангиллын бүх хямдралыг үзээрэй.</p>

      {error ? <div className="mt-8"><ErrorState message={error} onRetry={load} /></div> : (
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {(rows ?? Array.from({ length: 6 }, (_, i) => ({ id: i }))).map((c, i) => (c.slug
            ? <CategoryTile key={c.id} c={c} i={i} count={c.deals} names={c.places} places={c.places.length} />
            : <div key={c.id} className="aspect-[4/5] animate-pulse bg-surface-2 sm:aspect-[3/4]" />))}
        </div>
      )}
    </div>
  );
}
