'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Activity,
  MapPin,
  Wind,
  ScanLine,
  History,
  LogOut,
  Sparkles,
  ShieldAlert,
  Download,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import { usePwa } from '@/components/PwaProvider';
import { LanguageToggle } from '@/components/LanguageToggle';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

const BASE_NAV_ITEMS = [
  { href: '/dashboard', labelEn: 'Dashboard', labelUr: 'ڈیش بورڈ', shortEn: 'Dashboard', shortUr: 'ڈیش بورڈ', icon: Activity },
  { href: '/fields', labelEn: 'Fields', labelUr: 'کھیت', shortEn: 'Fields', shortUr: 'کھیت', icon: MapPin },
  { href: '/spray-planner', labelEn: 'Spray Planner', labelUr: 'اسپرے پلانر', shortEn: 'Planner', shortUr: 'پلانر', icon: Wind },
  { href: '/crop-scanner', labelEn: 'Vision Scanner', labelUr: 'فصل اسکینر', shortEn: 'Scanner', shortUr: 'اسکینر', icon: ScanLine },
  { href: '/history', labelEn: 'History', labelUr: 'ریکارڈ', shortEn: 'History', shortUr: 'ریکارڈ', icon: History },
];

export function AppShell({ children, requireAuth = true }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, aiUsage, loading, logout } = useAuth();
  const { isUrdu } = useLanguage();
  const { canInstall, promptInstall } = usePwa();

  const isAdmin =
    user?.role === 'admin' ||
    String(user?.email || '').toLowerCase() === 'usmanshabal12@gmail.com';

  const navItems = isAdmin
    ? [
      ...BASE_NAV_ITEMS,
      {
        href: '/admin',
        labelEn: 'Admin',
        labelUr: 'ایڈمن',
        shortEn: 'Admin',
        shortUr: 'ایڈمن',
        icon: ShieldAlert,
      },
    ]
    : BASE_NAV_ITEMS;

  useEffect(() => {
    if (requireAuth && !loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || '/dashboard')}`);
    }
  }, [requireAuth, loading, user, router, pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface pb-20 lg:pb-0">
      {/* Shared App Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-lg h-16 flex items-center justify-between gap-2 sm:gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-gutter-sm shrink-0">
              <img
                src="/sua-logo.jpeg"
                alt="SUA DroneSpray AI"
                className="h-10 w-10 rounded-md object-contain bg-white border border-light-outline-variant p-0.5"
              />
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-light-on-surface leading-none font-bold">
                  SUA
                </span>
                <span className="font-label text-label-sm text-forest-green leading-tight">
                  DroneSpray AI
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1 ml-2" aria-label="App Navigation">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-md font-label text-label-lg transition-colors min-h-[40px] inline-flex items-center gap-1.5 ${active
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                      }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className={isUrdu ? 'font-urdu text-sm' : ''}>
                      {isUrdu ? item.labelUr : item.labelEn}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canInstall && (
              <button
                type="button"
                onClick={promptInstall}
                title={isUrdu ? 'SUA ایپ انسٹال کریں' : 'Install SUA DroneSpray App'}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-md bg-forest-green text-white hover:bg-slate-dark transition-colors font-label text-label-sm"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {isUrdu ? 'ایپ انسٹال کریں' : 'Install App'}
                </span>
              </button>
            )}

            <LanguageToggle />

            {aiUsage && (
              <span
                title={isUrdu ? 'روزانہ AI کوٹہ' : 'Daily AI Quota (Spray Plans + Crop Scans)'}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-on-success-container border border-forest-green/40 font-mono text-label-sm tabular-nums"
              >
                <Sparkles className="w-3.5 h-3.5 text-forest-green" aria-hidden="true" />
                <span>
                  AI {aiUsage.remaining}/{aiUsage.limit}
                </span>
              </span>
            )}

            {user && (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex flex-col text-right leading-tight">
                  <span className="font-label text-label-sm text-light-on-surface max-w-[140px] truncate">
                    {user.name} {isAdmin ? '(Admin)' : ''}
                  </span>
                  <span className="font-body text-[11px] text-light-outline max-w-[140px] truncate">
                    {user.farmName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  aria-label={isUrdu ? 'لاگ آؤٹ' : 'Sign out'}
                  title={isUrdu ? 'لاگ آؤٹ' : 'Sign out'}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors font-label text-label-sm"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{isUrdu ? 'لاگ آؤٹ' : 'Logout'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {requireAuth && loading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg animate-pulse"
              >
                <div className="h-4 w-24 bg-light-surface-dim rounded mb-4" />
                <div className="h-8 w-28 bg-light-surface-dim rounded" />
              </div>
            ))}
          </div>
        ) : requireAuth && !user ? null : (
          children
        )}
      </main>

      <DisclaimerBanner />

      {/* Mobile Bottom Navigation */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'
          } h-16`}
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${active ? 'text-forest-green font-semibold' : 'text-light-on-surface-variant'
                }`}
            >
              <item.icon className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-[11px] leading-none">
                {isUrdu ? item.shortUr : item.shortEn}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}