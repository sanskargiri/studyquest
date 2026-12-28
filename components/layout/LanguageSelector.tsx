'use client';

import { Globe } from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';
import { cn } from '@/lib/utils';

export function LanguageSelector({ className }: { className?: string }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border bg-muted/60 p-0.5 text-xs font-semibold',
        className
      )}
      role="group"
      aria-label="Language selector"
    >
      <span className="px-2 text-muted-foreground hidden sm:inline-flex items-center">
        <Globe className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={cn(
          'rounded-md px-2.5 py-1 transition-all',
          language === 'en'
            ? 'bg-card text-primary shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ne')}
        className={cn(
          'rounded-md px-2.5 py-1 transition-all',
          language === 'ne'
            ? 'bg-card text-primary shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        नेपाली
      </button>
    </div>
  );
}
