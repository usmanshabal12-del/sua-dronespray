'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Wind,
  ScanLine,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Loader2,
  LogIn,
  UserPlus,
  PlayCircle,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

export default function LandingPage() {
  const router = useRouter();
  const { user, refreshAuth } = useAuth();
  const { isUrdu } = useLanguage();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  async function handleStartDemo() {
    setDemoError('');
    setDemoLoading(true);
    try {
      const seedRes = await fetch('/api/seed', { method: 'POST' });
      const seedData = await seedRes.json();
      if (!seedRes.ok) {
        throw new Error(seedData.error || 'Could not seed demo account');
      }

      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'evaluator@sua.pk',
          password: 'Test1234!',
        }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok) {
        throw new Error(loginData.error || 'Demo login failed');
      }

      await refreshAuth();
      router.push('/dashboard');
    } catch (err) {
      setDemoError(err.message || 'Demo setup failed. Check .env.local MongoDB & JWT credentials.');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-lg h-16 flex items-center justify-between gap-2 sm:gap-gutter-md">
          <Link href="/" className="flex items-center gap-gutter-sm shrink-0">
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

          <nav className="hidden lg:flex items-center gap-gutter-lg" aria-label="Primary">
            <a
              href="#modules"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-forest-green transition-colors"
            >
              {isUrdu ? 'خصوصیات' : 'Capabilities'}
            </a>
            <Link
              href="/dashboard"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-forest-green transition-colors"
            >
              {isUrdu ? 'ڈیش بورڈ' : 'Dashboard'}
            </Link>
            <Link
              href="/spray-planner"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-forest-green transition-colors"
            >
              {isUrdu ? 'اسپرے پلانر' : 'Spray Planner'}
            </Link>
            <Link
              href="/crop-scanner"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-forest-green transition-colors"
            >
              {isUrdu ? 'فصل اسکینر' : 'Vision Scanner'}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageToggle />

            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-sm sm:text-label-lg"
              >
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>{isUrdu ? 'ڈیش بورڈ' : 'Dashboard'}</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{isUrdu ? 'لاگ ان' : 'Login'}</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-sm sm:text-label-lg"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{isUrdu ? 'اکاؤنٹ بنائیں' : 'Register'}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Banner Section */}
        <section className="bg-slate-dark text-on-slate-dark">
          <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-lg py-gutter-xl lg:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div
              dir={isUrdu ? 'rtl' : 'ltr'}
              className="lg:col-span-7 flex flex-col gap-gutter-lg"
            >
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-slate-surface border border-dark-outline-variant">
                <span className="inline-block w-2 h-2 rounded-full bg-dark-primary" />
                <span className="font-label text-label-sm text-dark-primary tracking-wide">
                  {isUrdu
                    ? 'جدید زرعی ڈرون اسپرے ٹیکنالوجی • پاکستان'
                    : 'FIELD-READY PRECISION AGROTECH • PAKISTAN'}
                </span>
              </div>

              <h1
                className={
                  isUrdu
                    ? 'urdu-text text-3xl sm:text-5xl font-bold text-on-slate-dark'
                    : 'font-display text-display-lg-mobile sm:text-display-lg text-on-slate-dark'
                }
              >
                {isUrdu
                  ? 'ہوشیار ڈرون اسپرے، دوا کے ضیاع سے بچاؤ، بہتر فصل۔'
                  : 'Spray smarter, zero drift waste, healthier yields.'}
              </h1>

              <p
                className={
                  isUrdu
                    ? 'urdu-text text-lg text-dark-on-surface-variant max-w-2xl'
                    : 'font-body text-body-lg text-dark-on-surface-variant max-w-2xl'
                }
              >
                {isUrdu
                  ? 'SUA — DroneSpray AI اگلے 48 گھنٹوں کے مقامی موسم، ہوا اور بارش کا جائزہ، کیڑے مار دوا کی مزاحمت کی جانچ، خودکار ٹینک مکس کیلکولیٹر اور AI پتوں کی تشخیص کو ایک پلیٹ فارم میں یکجا کرتا ہے۔'
                  : 'SUA — DroneSpray AI combines 48-hour hyper-local wind & rain telemetry, pesticide resistance checks, automated drone tank-mix math, and Gemini AI crop leaf vision in one sun-readable field command platform.'}
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-md">
                <button
                  type="button"
                  onClick={handleStartDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-md bg-forest-green text-on-forest-green hover:bg-light-secondary transition-colors font-label text-label-lg disabled:opacity-70"
                >
                  {demoLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <PlayCircle className="w-5 h-5" aria-hidden="true" />
                  )}
                  <span>
                    {demoLoading
                      ? isUrdu
                        ? 'ڈیمو فارم تیار ہو رہا ہے...'
                        : 'Preparing Demo Farm...'
                      : isUrdu
                      ? 'فوری ڈیمو آزمائیں'
                      : 'Launch Instant Demo'}
                  </span>
                </button>

                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-md bg-white text-slate-dark hover:bg-light-surface-container transition-colors font-label text-label-lg"
                >
                  <UserPlus className="w-5 h-5 text-forest-green" aria-hidden="true" />
                  <span>{isUrdu ? 'مفت فارم اکاؤنٹ بنائیں' : 'Create Free Farm Account'}</span>
                </Link>

                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md bg-slate-surface text-on-slate-surface border border-dark-outline-variant hover:bg-dark-surface-container-high transition-colors font-label text-label-lg"
                >
                  <span>{isUrdu ? 'سائن ان کریں' : 'Sign In'}</span>
                </Link>
              </div>

              {demoError && (
                <div className="rounded-md bg-light-error-container text-light-on-error-container border border-light-error px-4 py-3 text-body-md">
                  {demoError}
                </div>
              )}

              {/* Quick Field Metrics Strip */}
              <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-dark-outline-variant">
                <div className="flex flex-col">
                  <span className="font-headline text-headline-md text-on-slate-dark tabular-nums">
                    48h Live
                  </span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {isUrdu ? 'ہوا اور بارش کی جانچ' : 'Wind & Rain Gate'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-headline text-headline-md text-dark-primary tabular-nums">
                    Gemini AI
                  </span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {isUrdu ? 'پتوں کی AI تشخیص' : 'Leaf Stress Vision'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-headline text-headline-md text-on-slate-dark">
                    EN / اردو
                  </span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {isUrdu ? 'دو لسانی سہولت' : 'Bilingual Field UI'}
                  </span>
                </div>
              </div>
            </div>

            {/* Hero Visual Brand & Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-dark-outline-variant bg-slate-surface shadow-lg">
                <div className="bg-white p-6 flex flex-col items-center justify-center border-b border-light-outline-variant">
                  <img
                    src="/sua-logo.jpeg"
                    alt="SUA — DroneSpray AI Official Brand Emblem"
                    className="w-full max-w-[280px] h-52 object-contain"
                  />
                </div>

                <div className="p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="bg-light-surface-container-lowest text-light-on-surface rounded-lg p-gutter-md border border-light-outline-variant flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <CheckCircle2 className="w-6 h-6 text-forest-green shrink-0" aria-hidden="true" />
                      <div className="flex flex-col">
                        <span className="font-label text-label-lg text-light-on-surface">
                          {isUrdu ? 'سیکٹر B-4 گندم • ملتان' : 'Sector B-4 Wheat • Multan'}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          Wind 7.4 km/h • 5% Rain • 6 Sorties
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-success-container text-on-success-container border border-forest-green font-label text-label-sm shrink-0">
                      GO
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-sm text-dark-on-surface">
                    <div className="rounded-lg bg-slate-dark/80 border border-dark-outline-variant p-3">
                      <div className="flex items-center gap-1.5 text-dark-primary text-label-sm font-label">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{isUrdu ? 'مزاحمتی تحفظ' : 'Resistance Guard'}</span>
                      </div>
                      <p className="text-label-sm text-dark-on-surface-variant mt-1">
                        {isUrdu
                          ? 'پچھلے 3 اسپرے خودکار چیک کرتا ہے'
                          : 'Checks last 3 field missions automatically'}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-dark/80 border border-dark-outline-variant p-3">
                      <div className="flex items-center gap-1.5 text-dark-primary text-label-sm font-label">
                        <Sparkles className="w-4 h-4" />
                        <span>{isUrdu ? 'ڈیمو اکاؤنٹ' : 'Demo Credentials'}</span>
                      </div>
                      <p className="font-mono text-[12px] text-dark-on-surface-variant mt-1">
                        evaluator@sua.pk
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules Section */}
        <section
          id="modules"
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="max-w-7xl mx-auto px-page-margin sm:px-gutter-lg py-gutter-xl lg:py-section flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h2
              className={
                isUrdu
                  ? 'urdu-text text-2xl sm:text-3xl font-bold text-light-on-surface'
                  : 'font-headline text-headline-lg text-light-on-surface'
              }
            >
              {isUrdu ? 'کھیت میں عملی استعمال کے لیے تیار' : 'Built for Outdoor Field Operations'}
            </h2>
            <p
              className={
                isUrdu
                  ? 'urdu-text text-base text-light-on-surface-variant max-w-2xl'
                  : 'font-body text-body-lg text-light-on-surface-variant max-w-2xl'
              }
            >
              {isUrdu
                ? 'تیز دھوپ میں موبائل اور ڈیسک ٹاپ دونوں پر صاف نظر آنے والا ڈیزائن اور فوری AI رہنمائی۔'
                : 'High-contrast cards, 44px touch targets, and instant AI telemetry built for bright sunlight on 360px mobile screens and desktop command stations.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {/* Card 1: Dashboard */}
            <Link
              href="/dashboard"
              className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-forest-green shadow-card transition-colors h-full"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-12 h-12 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <Activity className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className={isUrdu ? 'urdu-text text-xl font-bold' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'آپریشنز ڈیش بورڈ' : 'Operations Dashboard'}
                </h3>
                <p className={isUrdu ? 'urdu-text text-sm text-light-on-surface-variant' : 'font-body text-body-md text-light-on-surface-variant'}>
                  {isUrdu
                    ? 'کل اسپرے شدہ ایکڑ، ڈرون پروازیں، خراب موسم میں بچائے گئے اسپرے اور گرافس دیکھیں۔'
                    : 'Track total acres covered, drone sorties logged, bad-weather sprays avoided, and interactive Recharts analytics across all your Punjab & Sindh blocks.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-forest-green font-label text-label-lg pt-gutter-sm border-t border-light-outline-variant">
                <span>{isUrdu ? 'تفصیلات دیکھیں' : 'View Analytics'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>

            {/* Card 2: Pre-Flight Spray Planner */}
            <Link
              href="/spray-planner"
              className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-forest-green shadow-card transition-colors h-full"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-12 h-12 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <Wind className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className={isUrdu ? 'urdu-text text-xl font-bold' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'پری فلائٹ اسپرے پلانر' : 'Pre-Flight Spray Planner'}
                </h3>
                <p className={isUrdu ? 'urdu-text text-sm text-light-on-surface-variant' : 'font-body text-body-md text-light-on-surface-variant'}>
                  {isUrdu
                    ? '48 گھنٹوں کا تازہ موسم، GO / WAIT / NO-GO فیصلہ، مزاحمتی انتباہ، ٹینک مکس حساب اور اردو خلاصہ۔'
                    : 'Live 48-hour OpenWeatherMap telemetry, AI GO / WAIT / NO-GO gate, resistance rotation alerts, exact tank-mix sorties, and instant English / اردو toggle.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-forest-green font-label text-label-lg pt-gutter-sm border-t border-light-outline-variant">
                <span>{isUrdu ? 'اسپرے چیک کریں' : 'Run Spray Check'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>

            {/* Card 3: Crop Stress Vision Scanner */}
            <Link
              href="/crop-scanner"
              className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-forest-green shadow-card transition-colors h-full"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="w-12 h-12 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                  <ScanLine className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className={isUrdu ? 'urdu-text text-xl font-bold' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'فصل بیماری وژن اسکینر' : 'Crop Stress Vision Scanner'}
                </h3>
                <p className={isUrdu ? 'urdu-text text-sm text-light-on-surface-variant' : 'font-body text-body-md text-light-on-surface-variant'}>
                  {isUrdu
                    ? 'پتے کی تصویر اپ لوڈ کریں اور فوری AI بیماری کی تشخیص، اسپرے حکمت عملی اور اردو مشورہ حاصل کریں۔'
                    : 'Client-compressed leaf photos analyzed by Gemini 3.5 Flash Lite vision for disease diagnosis, confidence gates, spot/full-field spray strategy, and Urdu guidance.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-forest-green font-label text-label-lg pt-gutter-sm border-t border-light-outline-variant">
                <span>{isUrdu ? 'پتا اسکین کریں' : 'Scan Crop Leaf'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </Link>
          </div>
        </section>
      </main>

      <DisclaimerBanner />
    </div>
  );
}
