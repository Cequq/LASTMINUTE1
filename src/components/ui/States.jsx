import { Loader2, Inbox, AlertTriangle, RefreshCw } from 'lucide-react';

export function Spinner({ className = '' }) {
  return <Loader2 className={`h-5 w-5 animate-spin ${className}`} aria-hidden="true" />;
}

// «А Ч А А Л Ж  Б А Й Н А» — зайтай mono бичиг, анивчдаг курсортой
export function PageLoader({ label = 'Ачаалж байна' }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label={label}>
      <span className="font-mono text-xs font-medium uppercase tracking-[0.6em] text-ink-mute" aria-hidden="true">
        {label}<span className="animate-blink text-brand">_</span>
      </span>
    </div>
  );
}

// Карт ачаалах үеийн skeleton
export function CardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[16/10] rounded-[6px] bg-surface-2 sm:aspect-[4/5]" />
      <div className="mt-3 space-y-2">
        <div className="h-3 w-1/2 rounded bg-surface-2" />
        <div className="h-4 w-4/5 rounded bg-surface-2" />
        <div className="h-4 w-1/3 rounded bg-surface-2" />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-line text-ink-soft">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="panel flex flex-col items-center border-rose/30 px-6 py-12 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-rose/30 text-rose">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold">Мэдээлэл ачаалж чадсангүй</h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-soft">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline mt-5">
          <RefreshCw className="h-4 w-4" /> Дахин оролдох
        </button>
      )}
    </div>
  );
}

const TONES = {
  amber: 'bg-amber-tint text-amber-ink',
  mint: 'bg-mint-tint text-mint',
  rose: 'bg-rose-tint text-rose',
  brand: 'bg-brand-tint text-brand',
  mute: 'bg-ink/5 text-ink-mute',
};

export function Badge({ tone = 'mute', children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
