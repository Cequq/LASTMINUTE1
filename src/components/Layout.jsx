import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Handshake, Shield, Ticket, Heart, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Brand';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';
import BottomNav, { useBottomNavVisible } from './BottomNav';


// Ром тоогоор дугаарласан цэс — «зааварчилгааны гарын авлага» маяг
const NAV = [
  ['/deals', 'Хямдрал', 'I'],
  ['/categories', 'Ангилал', 'II'],
  ['/map', 'Газрын зураг', 'III'],
  ['/partner/apply', 'Хамтрагч', 'IV'],
];

const navClass = ({ isActive }) =>
  `group whitespace-nowrap py-2 text-[11px] font-medium uppercase tracking-[0.22em] transition-colors ${isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'}`;

function NavItem({ to, label }) {
  return (
    <NavLink to={to} className={navClass}>
      {({ isActive }) => <span className={isActive ? 'border-b border-current pb-1' : 'link-line pb-1'}>{label}</span>}
    </NavLink>
  );
}

// Хэрэглэгчийн цэс: захиалга, дуртай, профайл, хамтрагч, админ бүгд нэг дор
function UserMenu({ onLogout }) {
  const { user, profile, isAdmin, isBusiness } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const name = profile?.full_name || user.email;
  const item = 'flex items-center gap-3 rounded-[3px] px-3 py-2 text-sm text-ink-soft hover:bg-surface-2 hover:text-ink';

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
              className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 hover:bg-surface-2">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-mono text-xs font-medium text-paper">
          {name?.[0]?.toUpperCase()}
        </span>
        <ChevronDown className="h-4 w-4 text-ink-mute" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-64 rounded-[6px] border border-line bg-surface p-1.5 shadow-lift">
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="mono mt-0.5 truncate !normal-case !tracking-normal text-ink-mute">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link to="/account/bookings" className={item}><Ticket className="h-4 w-4" /> Миний захиалга</Link>
          <Link to="/account/favorites" className={item}><Heart className="h-4 w-4" /> Дуртай</Link>
          <Link to="/account/profile" className={item}><User className="h-4 w-4" /> Профайл</Link>
          {(isBusiness || isAdmin) && (
            <>
              <div className="my-1 h-px bg-line" />
              <Link to="/partner" className={item}><Handshake className="h-4 w-4" /> Хамтрагчийн самбар</Link>
              {isAdmin && <Link to="/admin" className={item}><Shield className="h-4 w-4" /> Админ самбар</Link>}
            </>
          )}
          <div className="my-1 h-px bg-line" />
          <button onClick={onLogout} className={`${item} w-full text-left`}><LogOut className="h-4 w-4" /> Гарах</button>
        </div>
      )}
    </div>
  );
}

function Navbar() {
  const { user, isAdmin, isBusiness, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const home = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  // Нүүр хуудсанд цэс hero зураг дээр тунгалаг байж, доош гүйлгэхэд дэвсгэртэй болно
  useEffect(() => {
    if (!home) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [home]);
  const overHero = home && !scrolled && !open;

  const logout = async () => {
    await signOut();
    setOpen(false);
    toast.success('Системээс гарлаа');
    navigate('/');
  };

  return (
    <header className={`${home ? 'fixed inset-x-0' : 'sticky'} top-0 z-40 transition-[background-color,border-color] duration-300 ${
      overHero ? 'dark border-b border-transparent bg-transparent' : 'border-b border-line bg-paper/85 backdrop-blur-xl'}`}>
      <div className="container-page flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-12">
          <Logo />
          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map(([to, label]) => <NavItem key={to} to={to} label={label} />)}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user ? (
            <>
              <NotificationBell />
              <div className="ml-1 hidden lg:block"><UserMenu onLogout={logout} /></div>
            </>
          ) : (
            <div className="ml-3 hidden items-center gap-5 lg:flex">
              <Link to="/login" className="link-line pb-1 text-[11px] font-medium uppercase tracking-[0.22em] text-ink">Нэвтрэх</Link>
              <Link to="/register" className="btn-line text-ink">Бүртгүүлэх</Link>
            </div>
          )}
          <button className="btn-ghost p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Цэс" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper lg:hidden">
          <nav className="container-page flex flex-col py-2 text-lg uppercase tracking-[0.14em] [&>a]:py-2.5">
            {NAV.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            {user && <Link to="/account/bookings">Миний захиалга</Link>}
            {user && <Link to="/account/favorites">Дуртай</Link>}
            {(isBusiness || isAdmin) && <Link to="/partner">Хамтрагчийн самбар</Link>}
            {isAdmin && <Link to="/admin">Админ самбар</Link>}
            <div className="my-2 h-px bg-line" />
            {user ? (
              <button onClick={logout} className="py-3 text-left text-base text-rose">Гарах</button>
            ) : (
              <div className="grid grid-cols-2 gap-2 py-2 text-sm">
                <Link to="/login" className="btn-outline">Нэвтрэх</Link>
                <Link to="/register" className="btn-primary">Бүртгүүлэх</Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const cols = [
    ['Платформ', [['/deals', 'Хямдрал', 'I'], ['/categories', 'Ангилал', 'II'], ['/map', 'Газрын зураг', 'III']]],
    ['Хамтрагч', [['/partner/apply', 'Хамтрагч болох', 'IV'], ['/partner', 'Хамтрагчийн самбар', 'V']]],
    ['Хэрэглэгч', [['/account/bookings', 'Миний захиалга', 'VI'], ['/login', 'Нэвтрэх', 'VII']]],
  ];
  return (
    <footer className="mt-28 border-t border-line">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="mono text-ink-mute">(LM) — Улаанбаатар, 2026</p>
          <p className="mt-4 max-w-xs text-xl uppercase leading-snug tracking-[0.12em]">Нэг боломж.<br />Хоёр хожил<span className="text-brand">.</span></p>
        </div>
        {cols.map(([head, links]) => (
          <div key={head}>
            <p className="mono text-ink-mute">{head}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {links.map(([to, label, num]) => (
                <li key={to}><Link to={to} className="group inline-flex"><span className="link-line">{label}</span></Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {/* Том брэнд үг — soft maximalism */}
      <div className="container-page overflow-hidden">
        <p aria-hidden="true" className="select-none whitespace-nowrap py-4 text-center text-[clamp(2.2rem,8.6vw,7.6rem)] font-light uppercase leading-none tracking-[0.2em] text-ink">
          Last<span className="text-brand">minute</span>
        </p>
      </div>
      <div className="container-page mono flex flex-wrap justify-between gap-3 border-t border-line py-5 text-ink-mute">
        <span>© 2026 LastMinute</span>
        <span>SWE334 · Internet Programming</span>
        <span>Жишээ хямдрал · Туршилтын төлбөр</span>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const bottomNav = useBottomNavVisible();
  return (
    <div className={`flex min-h-screen flex-col ${bottomNav ? 'pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0' : ''}`}>
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <BottomNav />
    </div>
  );
}
