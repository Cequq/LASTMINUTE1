import { NavLink, useLocation } from 'react-router-dom';
import { Home, Search, LayoutGrid, Ticket, User, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Гар утасны доод навигаци. Хямдралын дэлгэрэнгүй, төлбөрийн хуудсанд өөрийн доод самбартай тул нуугдана.
export const HIDE_BOTTOM_NAV = [/^\/deals\/[^/]+$/, /^\/checkout\//];

export function useBottomNavVisible() {
  const { pathname } = useLocation();
  return !HIDE_BOTTOM_NAV.some((re) => re.test(pathname));
}

export default function BottomNav() {
  const { user } = useAuth();
  const visible = useBottomNavVisible();
  if (!visible) return null;

  const items = [
    ['/', 'Нүүр', Home, true],
    ['/deals', 'Хямдрал', Search],
    ['/categories', 'Ангилал', LayoutGrid],
    ['/account/bookings', 'Захиалга', Ticket],
    user ? ['/account/profile', 'Профайл', User] : ['/login', 'Нэвтрэх', LogIn],
  ];

  return (
    <nav aria-label="Үндсэн цэс"
         className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(([to, label, Icon, end]) => (
          <li key={to}>
            <NavLink to={to} end={end}
                     className={({ isActive }) => `flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.06em] transition-colors ${isActive ? 'text-ink' : 'text-ink-mute hover:text-ink'}`}>
              {({ isActive }) => (
                <>
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
