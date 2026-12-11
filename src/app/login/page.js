'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LogIn, Loader2, PlayCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const { refreshAuth } = useAuth();
  const { isUrdu } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      await refreshAuth();
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setDemoLoading(true);
    try {
      const seedRes = await fetch('/api/seed', { method: 'POST' });
      const seedData = await seedRes.json();
      if (!seedRes.ok) {
        throw new Error(seedData.error || 'Demo seed failed');
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'evaluator@sua.pk',
          password: 'Test1234!',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Demo login failed');
      }

      await refreshAuth();
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <div className="max-w-7xl w-full mx-auto px-page-margin pt-4 flex justify-end">
        <LanguageToggle />
      </div>

      <div className="flex-1 flex items-center justify-center px-page-margin py-gutter-lg">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          {/* Header with SUA Logo */}
          <div className="flex flex-col items-center text-center gap-gutter-sm">
            <Link href="/" className="inline-flex flex-col items-center gap-2">
              <img
                src="/sua-logo.jpeg"
                alt="SUA — DroneSpray AI"
                className="h-24 w-24 rounded-xl object-contain bg-white border border-light-outline-variant p-1.5 shadow-card"
              />
              <div dir={isUrdu ? 'rtl' : 'ltr'}>
                <h1 className={isUrdu ? 'urdu-text text-2xl font-bold text-light-on-surface' : 'font-headline text-headline-md text-light-on-surface'}>
                  {isUrdu ? 'SUA میں لاگ ان کریں' : 'Sign in to SUA'}
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu ? 'ڈرون اسپرے AI کمانڈ اسٹیشن' : 'DroneSpray AI Command Station'}
                </p>
              </div>
            </Link>
          </div>

          {/* Auth Card */}
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md"
          >
            {error && (
              <div className="rounded-md bg-light-error-container text-light-on-error-container border border-light-error/40 px-4 py-3 flex items-start gap-2 text-body-md">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  {isUrdu ? 'ای میل ایڈریس' : 'Email Address'}
                </span>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pilot@yourfarm.pk"
                  className="w-full min-h-[44px] px-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green focus:ring-2 focus:ring-forest-green/20 outline-none text-body-lg"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  {isUrdu ? 'پاس ورڈ' : 'Password'}
                </span>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isUrdu ? 'اپنا پاس ورڈ درج کریں' : 'Enter your password'}
                  className="w-full min-h-[44px] px-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green focus:ring-2 focus:ring-forest-green/20 outline-none text-body-lg"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="w-5 h-5" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? isUrdu
                      ? 'لاگ ان ہو رہا ہے...'
                      : 'Signing In...'
                    : isUrdu
                    ? 'سائن ان کریں'
                    : 'Sign In'}
                </span>
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-light-outline-variant" />
              <span className="mx-3 text-label-sm text-light-outline">
                {isUrdu ? 'یا فوری ڈیمو آزمائیں' : 'OR TEST IMMEDIATELY'}
              </span>
              <div className="flex-grow border-t border-light-outline-variant" />
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="w-full min-h-[48px] rounded-md bg-slate-dark text-on-slate-dark hover:bg-slate-surface transition-colors font-label text-label-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {demoLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <PlayCircle className="w-5 h-5 text-dark-primary" aria-hidden="true" />
              )}
              <span>
                {demoLoading
                  ? isUrdu
                    ? 'ڈیمو لوڈ ہو رہا ہے...'
                    : 'Seeding & Signing In...'
                  : isUrdu
                  ? 'ون کلک ڈیمو اکاؤنٹ'
                  : 'One-Click Evaluator Demo'}
              </span>
            </button>
            <p dir="ltr" className="text-center font-mono text-mono-sm text-light-outline">
              evaluator@sua.pk / Test1234!
            </p>

            <p className="text-center font-body text-body-md text-light-on-surface-variant pt-2 border-t border-light-outline-variant">
              {isUrdu ? 'نیا اکاؤنٹ بنانا چاہتے ہیں؟ ' : 'New operator? '}
              <Link href="/register" className="font-label text-forest-green hover:underline">
                {isUrdu ? 'یہاں رجسٹر کریں' : 'Create an account'}
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-page-margin pb-6">
        <DisclaimerBanner compact />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <LoginFormInner />
    </Suspense>
  );
}
