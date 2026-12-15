import { Link } from 'react-router-dom';
import { iconFor } from '../lib/icons';
import Reveal from './Reveal';
import SmartImage from './SmartImage';

// Ангиллын хавтан: бүтэн өнгөт гэрэл зураг, бөөрөнхий булан, доор нь icon + нэр + тоо.
// (Админ лого/icon оруулбал SmartImage түүнийг хар дэвсгэр дээр цагаанаар голлуулна.)
export default function CategoryTile({ c, i, count, names, places }) {
  const Icon = iconFor(c.icon);
  const placeCount = places ?? names?.length ?? 0;
  return (
    <Reveal delay={i * 60}>
      <Link to={`/deals?category=${c.slug}`}
            className="dark group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(120%_90%_at_50%_30%,#1f1f1f_0%,#0d0d0d_70%)] shadow-[0_20px_40px_-24px_rgba(0,0,0,.8)] transition-[border-color,transform] duration-500 hover:-translate-y-1 hover:border-white/25">
        {c.image_url ? (
          <SmartImage src={c.image_url} alt={c.name} color logoClass="h-[34%] w-[40%] -translate-y-[18%] group-hover:-translate-y-[18%]" />
        ) : (
          <div className="absolute inset-0 bg-[url(/hero-city.jpg)] bg-cover bg-center opacity-60 transition-transform duration-700 group-hover:scale-105" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-5 text-white sm:p-6">
          <Icon className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" strokeWidth={1.3} aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-lg font-semibold leading-tight sm:text-xl">{c.name}</h3>
            <p className="mt-1 text-sm text-white/60">{placeCount} байгууллага{count ? ` · ${count} санал` : ''}</p>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}
