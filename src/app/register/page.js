'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuth } = useAuth();
  const { isUrdu } = useLanguage();

  const [name, setName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, farmName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      await refreshAuth();
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err.message || 'Unable to register');
    } finally {
      setSubmitting(false);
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
                  {isUrdu ? 'نیا آپریٹر اکاؤنٹ بنائیں' : 'Create Operator Account'}
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu
                    ? 'چند منٹوں میں محفوظ ڈرون اسپرے پلاننگ شروع کریں'
                    : 'Start planning safe drone spray missions in minutes'}
                </p>
              </div>
            </Link>
          </div>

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

            <a
              href="/api/auth/google"
              className="w-full min-h-[48px] px-4 rounded-md bg-white text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors font-label text-label-lg inline-flex items-center justify-center gap-3 shadow-sm"
            >
              <GoogleIcon />
              <span>{isUrdu ? 'گوگل کے ساتھ جاری رکھیں' : 'Continue with Google'}</span>
            </a>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-light-outline-variant" />
              <span className="mx-3 font-label text-label-sm text-light-outline">
                {isUrdu ? 'یا نیا فارم اکاؤنٹ بنائیں' : 'or register with email'}
              </span>
              <div className="flex-grow border-t border-light-outline-variant" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  {isUrdu ? 'پورا نام' : 'Full Name'}
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Bilal Ahmed"
                  className="w-full min-h-[44px] px-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green focus:ring-2 focus:ring-forest-green/20 outline-none text-body-lg"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  {isUrdu ? 'فارم / ڈرون یونٹ کا نام' : 'Farm / Drone Unit Name'}
                </span>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Chenab Agro Drone Services"
                  className="w-full min-h-[44px] px-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green focus:ring-2 focus:ring-forest-green/20 outline-none text-body-lg"
                />
              </label>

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
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isUrdu ? 'کم از کم 8 حروف' : 'Minimum 8 characters'}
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
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? isUrdu
                      ? 'اکاؤنٹ بن رہا ہے...'
                      : 'Creating Account...'
                    : isUrdu
                    ? 'اکاؤنٹ بنائیں'
                    : 'Create Account'}
                </span>
              </button>
            </form>

            <p className="text-center font-body text-body-md text-light-on-surface-variant pt-2 border-t border-light-outline-variant">
              {isUrdu ? 'پہلے سے اکاؤنٹ موجود ہے؟ ' : 'Already registered? '}
              <Link href="/login" className="font-label text-forest-green hover:underline">
                {isUrdu ? 'یہاں لاگ ان کریں' : 'Sign in here'}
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
