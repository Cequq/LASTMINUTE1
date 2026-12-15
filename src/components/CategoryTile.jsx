import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { iconFor } from '../lib/icons';
import Reveal from './Reveal';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// Ангиллын том хавтан: админы оруулсан зураг (хар-цагаан → хулганаар заахад өнгөтэй)
export default function CategoryTile({ c, i, count, names, places }) {
  const Icon = iconFor(c.icon);
  return (
    <Reveal delay={i * 60}>
      <Link to={`/deals?category=${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden bg-surface-2">
        {c.image_url ? (
          <img src={c.image_url} alt={c.name} loading="lazy"
               className="absolute inset-x-0 top-0 h-[68%] w-full bg-white object-contain p-6 grayscale transition-[filter,transform] duration-700 group-hover:scale-105 group-hover:grayscale-0" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[url(/hero-city.jpg)] bg-cover bg-center">
            <div className="absolute inset-0 bg-black/55" />
            <Icon className="relative h-16 w-16 text-white/80 transition-transform duration-700 group-hover:scale-110" strokeWidth={0.8} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 top-0 flex justify-between p-5 text-white">
          <span className="mono">{ROMAN[i]}</span>
          <ArrowUpRight className="h-5 w-5 opacity-70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <h3 className="text-xl leading-tight sm:text-2xl">{c.name}</h3>
          <p className="mt-2 line-clamp-1 text-xs text-white/70">{names.slice(0, 3).join(', ') || '—'}</p>
          <p className="mono mt-4 border-t border-white/25 pt-3 text-white/80">{count} санал{places != null ? ` · ${places} газар` : ''}</p>
        </div>
      </Link>
    </Reveal>
  );
}

