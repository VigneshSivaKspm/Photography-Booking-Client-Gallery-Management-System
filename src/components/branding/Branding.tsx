import { useState } from 'react';
import { BRANDING } from '@/domain/constants';
import { cn } from '@/lib/utils';

export function BrandLogo({
  size = 36,
  className,
  showBackground = false,
}: {
  size?: number;
  className?: string;
  showBackground?: boolean;
}) {
  const [src, setSrc] = useState<string>(BRANDING.logoLocal);

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg',
        showBackground && 'bg-white p-1 shadow-sm',
        className
      )}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt="Legendary One Official Logo"
        onError={() => {
          if (src !== BRANDING.logoFallback) setSrc(BRANDING.logoFallback);
        }}
        className="h-full w-full object-contain"
        draggable={false}
      />
    </div>
  );
}

export function PoweredByLegendaryOne({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <p className={cn('text-[11px] leading-snug text-ink-muted', compact && 'text-center text-[10px]', className)}>
      Powered by{' '}
      <a
        href={BRANDING.companyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-bronze hover:underline focus:outline-none focus:ring-2 focus:ring-accent"
      >
        {BRANDING.companyName}
      </a>
    </p>
  );
}

export function DemoEnvironmentNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'no-print flex items-center justify-between gap-2 border-b border-line bg-surface-2/80 px-4 py-1.5 text-[11px] text-ink-2',
        className
      )}
    >
      <span className="flex items-center gap-2 truncate">
        <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-bronze" />
        <span className="truncate">{BRANDING.demoNotice}</span>
      </span>
      <span className="hidden shrink-0 font-medium text-ink-muted sm:inline">Local IndexedDB · v{BRANDING.version}</span>
    </div>
  );
}
