import { LogoMark } from '../../components/Brand';

// Нэвтрэх, бүртгүүлэх хуудсуудын хүрээ: зүүн талд том гарчиг, баруун талд маягт
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] gap-12 py-14 lg:grid-cols-2 lg:items-center">
      <div className="hidden lg:block">
        <p className="mono text-ink-mute">(LM) — Нэг боломж. Хоёр хожил.</p>
        <p className="mt-6 text-[clamp(3rem,6vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
          Сул цаг<span className="text-brand">.</span><br /><span className="text-ink-mute">Хямд үнэ</span><span className="text-brand">.</span>
        </p>
        <LogoMark className="mt-10 h-16 w-16" />
      </div>
      <div className="w-full max-w-sm justify-self-center lg:justify-self-start">
        <h1 className="text-4xl">{title}<span className="text-brand">.</span></h1>
        {subtitle && <p className="mt-3 text-sm text-ink-soft">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-sm text-ink-soft">{footer}</div>}
      </div>
    </div>
  );
}
