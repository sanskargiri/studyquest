'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { useLanguage } from '@/components/layout/LanguageProvider';

export function Footer() {
  const pathname = usePathname();
  const { t } = useLanguage();

  if (pathname?.startsWith('/admin') || pathname?.startsWith('/play')) {
    return null;
  }

  return (
    <footer className="border-t bg-card mt-auto">
      <div className="container py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-primary" />
          <span className="font-semibold text-foreground">{t.brandName}</span>
          <span>— {t.tagline}</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/courses" className="hover:text-primary transition-colors">
            {t.courses}
          </Link>
          <Link href="/admin/login" className="hover:text-primary transition-colors">
            {t.admin}
          </Link>
        </div>
      </div>
    </footer>
  );
}
