import { Link } from 'react-router-dom';

// LastMinute лого: цагны нүүр. Цагаан зүү 12-ыг, улаан секундын зүү «сүүлчийн минут»-ыг заана.
// Хүрээ ба цагийн зүү currentColor тул цайвар/бараан горимд аль алинд нь харагдана.
export function LogoMark({ className = 'h-7 w-7', live = false }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="2.5" />
      {[0, 90, 180, 270].map((a) => (
        <line key={a} x1="32" y1="9" x2="32" y2="15" stroke="currentColor" strokeWidth="2.5" transform={`rotate(${a} 32 32)`} />
      ))}
      <line x1="32" y1="32" x2="32" y2="17" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <g className={live ? 'lm-second' : undefined} style={live ? { transformOrigin: '32px 32px', transformBox: 'view-box' } : undefined}>
        <line x1="32" y1="38" x2="44" y2="13" stroke="#D3262E" strokeWidth="2" strokeLinecap="round" transform={live ? undefined : 'rotate(-20 32 32)'} />
      </g>
      <circle cx="32" cy="32" r="2.6" fill="currentColor" />
    </svg>
  );
}

export function Logo({ light = false, to = '/' }) {
  return (
    <Link to={to} className={`group flex items-center gap-2.5 ${light ? 'text-white' : 'text-ink'}`} aria-label="LastMinute нүүр хуудас">
      <LogoMark className="h-7 w-7 transition-transform duration-700 group-hover:rotate-[30deg]" />
      <span className="text-[15px] font-medium uppercase leading-none tracking-[0.32em]">Lastminute</span>
    </Link>
  );
}
