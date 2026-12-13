'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Wind,
  Droplets,
  Thermometer,
  Gauge,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Calculator,
  Sparkles,
  Loader2,
  MapPin,
  ShieldAlert,
  CloudSun,
  CalendarCheck,
  Phone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { EmptyState } from '@/components/EmptyState';
import { LanguageToggle } from '@/components/LanguageToggle';
import { FadeIn } from '@/components/MotionVisuals';
import { useAuth } from '@/components/AuthProvider';
import {
  useLanguage,
  getFallbackUrduSpraySummary,
} from '@/context/LanguageContext';
import { COMMON_CHEMICALS } from '@/lib/constants';

function SprayPlannerInner() {
  const searchParams = useSearchParams();
  const initialFieldId = searchParams.get('fieldId') || '';
  const initialIssue = searchParams.get('issue') || '';

  const { user, setAiUsage } = useAuth();
  const { isUrdu } = useLanguage();
  const [fields, setFields] = useState([]);
  const [loadingFields, setLoadingFields] = useState(true);

  const [selectedFieldId, setSelectedFieldId] = useState(initialFieldId);
  const [chemicalName, setChemicalName] = useState(COMMON_CHEMICALS[0].name);
  const [activeIngredient, setActiveIngredient] = useState(COMMON_CHEMICALS[0].activeIngredient);
  const [waterRatePerAcre, setWaterRatePerAcre] = useState('5');
  const [dosageMlPerAcre, setDosageMlPerAcre] = useState(String(COMMON_CHEMICALS[0].defaultDosageMl));
  const [targetIssue, setTargetIssue] = useState(
    initialIssue || 'Preventive fungal & pest canopy protection'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Drone Spray Service Booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingFieldName, setBookingFieldName] = useState('');
  const [bookingCropType, setBookingCropType] = useState('');
  const [bookingAcres, setBookingAcres] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTimeSlot, setBookingTimeSlot] = useState('Morning (6 AM - 10 AM)');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  function openBookingModal() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowIso = tomorrow.toISOString().split('T')[0];

    setBookingFieldName(selectedField?.name || '');
    setBookingCropType(selectedField?.cropType || '');
    setBookingAcres(selectedField?.areaAcres ? String(selectedField.areaAcres) : '10');
    setBookingDate((prev) => prev || tomorrowIso);
    setBookingTimeSlot('Morning (6 AM - 10 AM)');
    setBookingError('');
    setBookingOpen(true);
  }

  const liveBookingCost = useMemo(() => {
    const acresVal = Math.max(0, Number(bookingAcres || 0));
    return Math.round(acresVal * 2000);
  }, [bookingAcres]);

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setBookingError('');
    setBookingSubmitting(true);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldId: selectedField?._id || undefined,
          fieldName: bookingFieldName,
          cropType: bookingCropType,
          acres: Number(bookingAcres),
          preferredDate: bookingDate,
          timeSlot: bookingTimeSlot,
          contactPhone: bookingPhone,
          ratePerAcre: 2000,
          notes: bookingNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit booking request');
      }
      setBookingSuccess(data.booking);
      setBookingOpen(false);
      setBookingNotes('');
    } catch (err) {
      setBookingError(err.message || 'Booking submission failed');
    } finally {
      setBookingSubmitting(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoadingFields(true);
      try {
        const res = await fetch('/api/fields', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load fields');
        if (active) {
          const list = data.fields || [];
          setFields(list);
          if (list.length > 0) {
            const matched = list.find((f) => f._id === initialFieldId);
            setSelectedFieldId(matched ? matched._id : list[0]._id);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load fields');
      } finally {
        if (active) setLoadingFields(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, initialFieldId]);

  const selectedField = useMemo(
    () => fields.find((f) => f._id === selectedFieldId) || null,
    [fields, selectedFieldId]
  );

  // Instant live tank-mix calculation preview
  const liveMix = useMemo(() => {
    const acres = Number(selectedField?.areaAcres || 0);
    const tank = Math.max(1, Number(selectedField?.droneTankLiters || 16));
    const waterRate = Math.max(0, Number(waterRatePerAcre || 0));
    const dose = Math.max(0, Number(dosageMlPerAcre || 0));

    const totalWater = Number((acres * waterRate).toFixed(1));
    const totalChemMl = Math.round(acres * dose);
    const totalVolume = Number((totalWater + totalChemMl / 1000).toFixed(1));
    const sorties = acres > 0 ? Math.max(1, Math.ceil(totalVolume / tank)) : 0;
    const chemPerTank = sorties > 0 ? Math.round(totalChemMl / sorties) : 0;
    const waterPerTank = sorties > 0 ? Number((totalWater / sorties).toFixed(2)) : 0;

    return {
      totalWater,
      totalChemMl,
      totalVolume,
      sorties,
      chemPerTank,
      waterPerTank,
    };
  }, [selectedField, waterRatePerAcre, dosageMlPerAcre]);

  function handlePresetChange(presetName) {
    const found = COMMON_CHEMICALS.find((c) => c.name === presetName);
    if (found) {
      setChemicalName(found.name);
      setActiveIngredient(found.activeIngredient);
      setDosageMlPerAcre(String(found.defaultDosageMl));
    }
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!selectedFieldId) return;
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/spray', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldId: selectedFieldId,
          chemicalName,
          activeIngredient,
          waterRatePerAcre: Number(waterRatePerAcre),
          dosageMlPerAcre: Number(dosageMlPerAcre),
          targetIssue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.aiUsage) setAiUsage(data.aiUsage);
        throw new Error(data.error || 'Pre-flight AI decision failed');
      }
      setResult(data);
      if (data.aiUsage) setAiUsage(data.aiUsage);
    } catch (err) {
      setError(err.message || 'Unable to generate spray decision');
    } finally {
      setSubmitting(false);
    }
  }

  const mission = result?.mission || null;
  const weather = mission?.weatherSnapshot || null;

  const decisionConfig = useMemo(() => {
    if (!mission) return null;
    if (mission.decision === 'GO') {
      return {
        bg: 'bg-forest-green text-on-forest-green',
        pulseRing: 'border-2 border-emerald-300/80 ring-4 ring-emerald-400/25',
        pulseDot: 'bg-emerald-300',
        Icon: CheckCircle2,
        eyebrow: isUrdu ? 'موسم کی منظوری' : 'FLIGHT WEATHER CLEARANCE',
        headline: isUrdu ? 'GO — اسپرے کے لیے محفوظ' : 'GO — SAFE TO SPRAY',
      };
    }
    if (mission.decision === 'WAIT') {
      return {
        bg: 'bg-warning text-on-warning',
        pulseRing: 'border-2 border-amber-200/80 ring-4 ring-amber-300/25',
        pulseDot: 'bg-amber-200',
        Icon: Clock,
        eyebrow: isUrdu ? 'احتیاط — ہوا / موسم کا انتباہ' : 'CAUTION — MARGINAL WINDOW',
        headline: isUrdu ? 'WAIT — بہتر وقت کا انتظار کریں' : 'WAIT — HOLD FOR SAFER WINDOW',
      };
    }
    return {
      bg: 'bg-light-error text-light-on-error',
      pulseRing: 'border-2 border-rose-200/80 ring-4 ring-rose-300/25',
      pulseDot: 'bg-rose-200',
      Icon: XCircle,
      eyebrow: isUrdu ? 'پرواز روک دی گئی ہے' : 'FLIGHT HOLD ACTIVE',
      headline: isUrdu ? 'NO-GO — بارش یا تیز ہوا کا خطرہ' : 'NO-GO — DO NOT SPRAY',
    };
  }, [mission, isUrdu]);

  const displayedSummary = mission
    ? isUrdu
      ? mission.urduSummary?.trim() || getFallbackUrduSpraySummary(mission)
      : mission.englishSummary
    : '';

  return (
    <AppShell>
      {/* Page Title & Language Toggle */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div>
          <h1
            className={
              isUrdu
                ? 'urdu-text text-2xl sm:text-3xl font-bold text-light-on-surface'
                : 'font-headline text-headline-lg text-light-on-surface'
            }
          >
            {isUrdu ? 'پری فلائٹ اسپرے پلانر' : 'Pre-Flight Spray Decision Maker'}
          </h1>
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu
              ? '48 گھنٹوں کا مقامی موسم، کیڑے مار دوا کی مزاحمت کی جانچ اور جیمنی AI پرواز کا فیصلہ'
              : '48-hour cached OpenWeatherMap telemetry, pesticide resistance checks & Gemini AI flight gate'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={openBookingModal}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-md bg-slate-dark text-white hover:bg-forest-green transition-colors font-label text-label-sm shadow-sm"
          >
            <CalendarCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isUrdu ? 'ڈرون اسپرے سروس بک کریں' : 'Book Drone Spray Service'}</span>
          </motion.button>
          <LanguageToggle />
        </div>
      </div>

      {bookingSuccess && (
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="rounded-xl bg-success-container text-on-success-container border border-forest-green/40 p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-forest-green shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg font-bold">
                {isUrdu
                  ? 'ڈرون اسپرے بکنگ کی درخواست موصول ہو گئی!'
                  : 'Drone Spray Booking Request Submitted!'}
              </span>
              <span className="font-body text-body-md">
                {isUrdu
                  ? `${bookingSuccess.fieldName} (${bookingSuccess.acres} ایکڑ) — ${bookingSuccess.preferredDate} • تخمینہ لاگت: PKR ${Number(bookingSuccess.estimatedCost || 0).toLocaleString()}`
                  : `${bookingSuccess.fieldName} (${bookingSuccess.acres} acres) on ${bookingSuccess.preferredDate} • Est. PKR ${Number(bookingSuccess.estimatedCost || 0).toLocaleString()}`}
              </span>
            </div>
          </div>
          <Link
            href="/history?tab=bookings"
            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-md bg-forest-green text-white hover:bg-slate-dark transition-colors font-label text-label-sm shrink-0"
          >
            {isUrdu ? 'میری بکنگز دیکھیں' : 'View My Bookings'}
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 p-gutter-md flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="font-body text-body-md">{error}</span>
        </div>
      )}

      {loadingFields ? (
        <div className="h-64 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant animate-pulse" />
      ) : fields.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={isUrdu ? 'اسپرے چیک سے پہلے کھیت شامل کریں' : 'Add a field before running a Spray Check'}
          description={
            isUrdu
              ? 'SUA آپ کے کھیت کی GPS لوکیشن، رقبے اور ڈرون ٹینک کی گنجائش سے 48 گھنٹے کا موسم اور پروازوں کی تعداد نکالتا ہے۔'
              : "SUA uses your field's GPS coordinates, crop stage, acreage, and drone tank capacity to fetch 48-hour forecasts and compute exact sorties."
          }
          actionLabel={isUrdu ? 'پہلا کھیت شامل کریں' : 'Register Your First Field'}
          actionHref="/fields"
        />
      ) : (
        <>
          {/* Mission Configuration & Tank-Mix Calculator Form */}
          <form
            onSubmit={handleAnalyze}
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  className={
                    isUrdu
                      ? 'urdu-text text-xl font-bold text-light-on-surface'
                      : 'font-headline text-headline-sm text-light-on-surface'
                  }
                >
                  {isUrdu
                    ? 'مشن کی تفصیل اور ڈرون ٹینک مکس کیلکولیٹر'
                    : 'Mission Parameters & Drone Tank-Mix Calculator'}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu
                    ? '48 گھنٹوں کے موسم اور مزاحمتی جانچ کے لیے کھیت اور دوا منتخب کریں۔'
                    : 'Select a field and chemical to run 48h weather clearance and resistance rotation checks.'}
                </p>
              </div>
              <Calculator className="w-6 h-6 text-forest-green shrink-0" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'کھیت منتخب کریں' : 'Select Field'}
                </span>
                <select
                  value={selectedFieldId}
                  onChange={(e) => setSelectedFieldId(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                >
                  {fields.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} — {f.cropType} ({f.areaAcres} ac • {f.droneTankLiters}L tank)
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'تیار شدہ کیمیکل فہرست' : 'Quick Chemical Preset'}
                </span>
                <select
                  value={
                    COMMON_CHEMICALS.some((c) => c.name === chemicalName) ? chemicalName : ''
                  }
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                >
                  <option value="">{isUrdu ? 'اپنی مرضی کی دوا...' : 'Custom Chemical...'}</option>
                  {COMMON_CHEMICALS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'دوا / پراڈکٹ کا نام' : 'Chemical / Product Name'}
                </span>
                <input
                  type="text"
                  required
                  value={chemicalName}
                  onChange={(e) => setChemicalName(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'فعال جزو (مزاحمتی چیک)' : 'Active Ingredient (Resistance Check)'}
                </span>
                <input
                  type="text"
                  required
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                  placeholder="e.g. Triazole + Strobilurin"
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'پانی کی مقدار (لیٹر / ایکڑ)' : 'Water Rate (L / Acre)'}
                </span>
                <input
                  type="number"
                  dir="ltr"
                  required
                  min="1"
                  max="100"
                  step="0.5"
                  value={waterRatePerAcre}
                  onChange={(e) => setWaterRatePerAcre(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'دوا کی مقدار (ملی لیٹر / ایکڑ)' : 'Chemical Dosage (mL / Acre)'}
                </span>
                <input
                  type="number"
                  dir="ltr"
                  required
                  min="1"
                  max="5000"
                  value={dosageMlPerAcre}
                  onChange={(e) => setDosageMlPerAcre(e.target.value)}
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
                <span className="font-label text-label-lg">
                  {isUrdu ? 'ہدف (بیماری / کیڑا / مقصد)' : 'Target Pest / Disease / Objective'}
                </span>
                <input
                  type="text"
                  value={targetIssue}
                  onChange={(e) => setTargetIssue(e.target.value)}
                  placeholder="e.g. Early wheat leaf rust pustules on upper canopy"
                  className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                />
              </label>
            </div>

            {/* Live Computed Tank-Mix Preview Strip */}
            <div className="bg-slate-dark text-on-slate-dark rounded-lg p-gutter-md grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  {isUrdu ? 'کل محلول کا حجم' : 'Total Spray Volume'}
                </span>
                <span dir="ltr" className="font-mono text-mono-lg text-on-slate-dark tabular-nums">
                  {liveMix.totalVolume} L
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  {isUrdu
                    ? `درکار ڈرون پروازیں (${selectedField?.droneTankLiters || 16}L ٹینک)`
                    : `Drone Sorties (${selectedField?.droneTankLiters || 16}L tank)`}
                </span>
                <span dir="ltr" className="font-mono text-mono-lg text-dark-primary tabular-nums">
                  {liveMix.sorties} {isUrdu ? 'پروازیں' : 'sorties'}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  {isUrdu ? 'فی ٹینک دوا' : 'Chemical / Tank'}
                </span>
                <span dir="ltr" className="font-mono text-mono-lg text-on-slate-dark tabular-nums">
                  {liveMix.chemPerTank.toLocaleString()} mL
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  {isUrdu ? 'فی ٹینک پانی' : 'Water / Tank'}
                </span>
                <span dir="ltr" className="font-mono text-mono-lg text-on-slate-dark tabular-nums">
                  {liveMix.waterPerTank} L
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-sm">
              <span className="font-body text-label-sm text-light-outline">
                {isUrdu
                  ? '1 روزانہ AI کریڈٹ استعمال ہوگا • موسم 60 منٹ تک محفوظ رہتا ہے'
                  : 'Uses 1 daily AI credit • Forecast cached 60 mins on field document'}
              </span>
              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? isUrdu
                      ? '48 گھنٹے کا موسم اور مزاحمت چیک ہو رہی ہے...'
                      : 'Analyzing 48h Weather & Resistance...'
                    : isUrdu
                    ? 'AI پری فلائٹ اسپرے چیک چلائیں'
                    : 'Run AI Pre-Flight Spray Check'}
                </span>
              </motion.button>
            </div>
          </form>

          {/* AI Result Card */}
          {mission && decisionConfig && (
            <FadeIn
              key={mission._id || 'spray-result'}
              delay={0.05}
              y={24}
              className="flex flex-col gap-gutter-lg"
              dir={isUrdu ? 'rtl' : 'ltr'}
            >
              {/* Prominent GO / WAIT / NO-GO Banner with subtle pulsing status border & badge */}
              <section
                className={`relative overflow-hidden ${decisionConfig.bg} ${decisionConfig.pulseRing} rounded-xl p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md shadow-card`}
              >
                <motion.div
                  aria-hidden="true"
                  animate={{ opacity: [0.25, 0.75, 0.25] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ willChange: 'opacity' }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-white/60"
                />
                <div className="relative flex items-center gap-gutter-md">
                  <div className="w-14 h-14 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                    <decisionConfig.Icon className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex items-center gap-2 font-label text-label-sm opacity-95">
                      <span className="relative flex h-2.5 w-2.5">
                        <span
                          className={`animate-ping absolute inline-flex h-full w-full rounded-full ${decisionConfig.pulseDot} opacity-75`}
                        />
                        <span
                          className={`relative inline-flex rounded-full h-2.5 w-2.5 ${decisionConfig.pulseDot}`}
                        />
                      </span>
                      <span>{decisionConfig.eyebrow}</span>
                    </span>
                    <h2 className="font-headline text-headline-md sm:text-headline-lg">
                      {decisionConfig.headline}
                    </h2>
                    <p
                      dir={isUrdu ? 'rtl' : 'ltr'}
                      className={`opacity-95 max-w-2xl ${
                        isUrdu ? 'urdu-text text-lg' : 'font-body text-body-md'
                      }`}
                    >
                      {displayedSummary}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-dark text-on-slate-dark rounded-lg px-gutter-md py-gutter-sm flex flex-col items-start sm:items-end shrink-0">
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {isUrdu ? 'بہترین اسپرے وقت' : 'Best Spray Window'}
                  </span>
                  <span dir="ltr" className="font-mono text-mono-sm sm:text-title-md tabular-nums mt-0.5">
                    {mission.bestWindows?.[0] || 'Next calm dawn slot'}
                  </span>
                </div>
              </section>

              {/* Pesticide Resistance / Active Ingredient Rotation Warning */}
              {mission.rotationWarning && (
                <div className="rounded-xl bg-warning-container text-on-warning-container border-2 border-warning p-gutter-md flex items-start gap-3">
                  <ShieldAlert className="w-6 h-6 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <span className="font-headline text-title-md font-bold">
                      {isUrdu
                        ? 'کیڑے مار دوا کی مزاحمت کا انتباہ'
                        : 'Pesticide Resistance / Rotation Warning'}
                    </span>
                    <p className="font-body text-body-md">{mission.rotationWarning}</p>
                  </div>
                </div>
              )}

              {/* Wind & Rain Telemetry Grid */}
              {weather && (
                <section className="flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                      {isUrdu
                        ? `48 گھنٹوں کی تازہ موسمی صورتحال (${result?.forecast?.locationLabel || mission.fieldName})`
                        : `Live 48h Weather Telemetry (${result?.forecast?.locationLabel || mission.fieldName})`}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                      <CloudSun className="w-4 h-4 text-forest-green" />
                      {weather.cached
                        ? isUrdu
                          ? '60 منٹ کیشڈ ڈیٹا'
                          : '60-min MongoDB Cache'
                        : isUrdu
                        ? 'تازہ OpenWeatherMap ڈیٹا'
                        : 'Fresh OpenWeatherMap Fetch'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-1 shadow-card">
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span className="font-label text-label-sm">
                          {isUrdu ? 'ہوا کی رفتار' : 'Wind Speed'}
                        </span>
                        <Wind className="w-4 h-4 text-forest-green" />
                      </div>
                      <p dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                        {weather.windSpeedKmh} km/h
                      </p>
                      <span className="text-label-sm text-light-outline">
                        {weather.windSpeedKmh <= 12
                          ? isUrdu
                            ? 'محفوظ حد میں'
                            : 'Safe laminar range'
                          : isUrdu
                          ? 'ہوا کا خطرہ زیادہ'
                          : 'Elevated drift risk'}
                      </span>
                    </article>

                    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-1 shadow-card">
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span className="font-label text-label-sm">
                          {isUrdu ? 'بارش کا امکان' : 'Rain Probability'}
                        </span>
                        <Droplets className="w-4 h-4 text-forest-green" />
                      </div>
                      <p dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                        {weather.rainProbPct}%
                      </p>
                      <span className="text-label-sm text-light-outline capitalize">
                        {weather.description || 'Clear'}
                      </span>
                    </article>

                    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-1 shadow-card">
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span className="font-label text-label-sm">
                          {isUrdu ? 'درجہ حرارت / نمی' : 'Temp / Humidity'}
                        </span>
                        <Thermometer className="w-4 h-4 text-light-on-surface-variant" />
                      </div>
                      <p dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                        {weather.tempC}°C / {weather.humidity}%
                      </p>
                      <span className="text-label-sm text-light-outline">
                        {weather.tempC > 34
                          ? isUrdu
                            ? 'زیادہ بخارات'
                            : 'High evaporation'
                          : isUrdu
                          ? 'بہتر جذب'
                          : 'Good absorption'}
                      </span>
                    </article>

                    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col gap-1 shadow-card">
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span className="font-label text-label-sm">
                          {isUrdu ? 'تیز جھونکے' : 'Gust Peak'}
                        </span>
                        <Gauge className="w-4 h-4 text-light-on-surface-variant" />
                      </div>
                      <p dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                        {weather.windGustKmh} km/h
                      </p>
                      <span className="text-label-sm text-light-outline">
                        {isUrdu ? 'زیادہ سے زیادہ جھونکا' : 'Max 3h wind gust'}
                      </span>
                    </article>
                  </div>
                </section>
              )}

              {/* Risk Breakdown & Saved Tank-Mix Plan */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md">
                  <h3 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                    {isUrdu ? 'ہوا، بارش اور بہترین اوقات' : 'Drift, Wash-Off & Optimal Windows'}
                  </h3>
                  <div className="flex flex-col gap-3">
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="font-label text-label-sm text-light-outline block">
                        {isUrdu ? 'ہوا سے دوا بہنے کا خطرہ (Drift Risk)' : 'Drift Risk Assessment'}
                      </span>
                      <p dir="ltr" className="font-body text-body-md text-light-on-surface mt-0.5">
                        {mission.driftRisk}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="font-label text-label-sm text-light-outline block">
                        {isUrdu ? 'بارش سے دوا دھلنے کا خطرہ (Wash-Off)' : 'Wash-Off Risk Assessment'}
                      </span>
                      <p dir="ltr" className="font-body text-body-md text-light-on-surface mt-0.5">
                        {mission.washOffRisk}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="font-label text-label-sm text-light-outline block">
                        {isUrdu ? 'اگلے 48 گھنٹوں کے بہترین اوقات' : 'Recommended 48h Spray Windows'}
                      </span>
                      <ul dir="ltr" className="mt-1 space-y-1">
                        {(mission.bestWindows || []).map((w, idx) => (
                          <li key={idx} className="font-mono text-mono-sm text-forest-green font-semibold">
                            • {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>

                <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-md">
                    <h3 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                      {isUrdu ? 'تصدیق شدہ ڈرون ٹینک مکس پلان' : 'Verified Drone Tank-Mix Plan'}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-slate-dark text-white">
                        <span className="text-label-sm text-dark-on-surface-variant block">
                          {isUrdu ? 'کل اسپرے محلول' : 'Total Spray Volume'}
                        </span>
                        <span dir="ltr" className="font-mono text-mono-lg tabular-nums">
                          {mission.tankMixPlan.totalSprayVolumeLiters} L
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-dark text-white">
                        <span className="text-label-sm text-dark-on-surface-variant block">
                          {isUrdu ? 'ڈرون پروازیں' : 'Drone Sorties'}
                        </span>
                        <span dir="ltr" className="font-mono text-mono-lg text-dark-primary tabular-nums">
                          {mission.tankMixPlan.droneSortiesCount} flights
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                        <span className="text-label-sm text-light-outline block">
                          {isUrdu ? 'فی ٹینک دوا' : 'Chemical per Tank'}
                        </span>
                        <span dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                          {mission.tankMixPlan.chemicalMlPerTank.toLocaleString()} mL
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                        <span className="text-label-sm text-light-outline block">
                          {isUrdu ? 'فی ٹینک پانی' : 'Water per Tank'}
                        </span>
                        <span dir="ltr" className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                          {mission.tankMixPlan.waterLitersPerTank} L
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-forest-green">
                      {isUrdu ? 'ریکارڈ میں محفوظ ہو گیا' : 'Saved to Mission History'}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={openBookingModal}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-md bg-forest-green text-white hover:bg-slate-dark transition-colors font-label text-label-sm"
                      >
                        <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                        <span>{isUrdu ? 'ڈرون بک کریں' : 'Book Drone Service'}</span>
                      </button>
                      <Link
                        href="/history"
                        className="font-label text-label-lg text-forest-green hover:underline"
                      >
                        {isUrdu ? 'ریکارڈ دیکھیں ←' : 'Manage in History →'}
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            </FadeIn>
          )}
        </>
      )}

      {/* Drone Spray Service Booking Modal */}
      <AnimatePresence>
        {bookingOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-slate-dark/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              dir={isUrdu ? 'rtl' : 'ltr'}
              className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl overflow-hidden my-auto"
            >
            <div className="bg-slate-dark text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarCheck className="w-5 h-5 text-dark-primary shrink-0" aria-hidden="true" />
                <div>
                  <h2
                    id="booking-modal-title"
                    className={isUrdu ? 'urdu-text text-lg font-bold' : 'font-headline text-title-md font-bold'}
                  >
                    {isUrdu ? 'ڈرون اسپرے سروس بک کریں' : 'Book Drone Spray Service'}
                  </h2>
                  <p className="text-xs text-dark-on-surface-variant">
                    {isUrdu
                      ? 'پیشہ ور SUA ڈرون پائلٹ ٹیم • PKR 2,000 فی ایکڑ'
                      : 'Certified SUA Drone Pilot Team • PKR 2,000 / acre'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                aria-label={isUrdu ? 'بند کریں' : 'Close'}
                className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookingSubmit} className="p-5 flex flex-col gap-4">
              {bookingError && (
                <div className="rounded-md bg-light-error-container text-light-on-error-container border border-light-error/40 px-3.5 py-2.5 text-body-md flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{bookingError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'کھیت کا نام' : 'Field Name'}
                  </span>
                  <input
                    type="text"
                    required
                    value={bookingFieldName}
                    onChange={(e) => setBookingFieldName(e.target.value)}
                    placeholder="Sector B-4 Wheat"
                    className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'فصل کی قسم' : 'Crop Type'}
                  </span>
                  <input
                    type="text"
                    required
                    value={bookingCropType}
                    onChange={(e) => setBookingCropType(e.target.value)}
                    placeholder="Wheat / Cotton / Rice"
                    className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'رقبہ (ایکڑ)' : 'Area (Acres)'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    min="0.5"
                    step="0.5"
                    value={bookingAcres}
                    onChange={(e) => setBookingAcres(e.target.value)}
                    className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'مطلوبہ تاریخ' : 'Preferred Date'}
                  </span>
                  <input
                    type="date"
                    dir="ltr"
                    required
                    min={todayIso}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'اسپرے کا وقت' : 'Time Slot'}
                  </span>
                  <select
                    value={bookingTimeSlot}
                    onChange={(e) => setBookingTimeSlot(e.target.value)}
                    className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
                  >
                    <option value="Morning (6 AM - 10 AM)">
                      {isUrdu ? 'صبح (6 AM - 10 AM)' : 'Morning (6 AM - 10 AM)'}
                    </option>
                    <option value="Evening (4 PM - 7 PM)">
                      {isUrdu ? 'شام (4 PM - 7 PM)' : 'Evening (4 PM - 7 PM)'}
                    </option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">
                    {isUrdu ? 'رابطہ موبائل نمبر' : 'Contact Phone'}
                  </span>
                  <div className="relative flex items-center">
                    <Phone className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none" aria-hidden="true" />
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      minLength={7}
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full min-h-[42px] pl-9 pr-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono"
                    />
                  </div>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">
                  {isUrdu ? 'اضافی ہدایات (اختیاری)' : 'Additional Notes (Optional)'}
                </span>
                <textarea
                  rows={2}
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder={
                    isUrdu
                      ? 'قریبی نشانی، کیمیکل کی تفصیل یا کھیت کا راستہ...'
                      : 'Nearest landmark, chemical details, or gate access instructions...'
                  }
                  className="p-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md resize-none"
                />
              </label>

              {/* Live PKR Cost Preview */}
              <div className="rounded-lg bg-success-container/60 border border-forest-green/40 px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <span className="font-label text-label-sm text-on-success-container block">
                    {isUrdu ? 'تخمینہ سروس چارجز' : 'Estimated Service Cost'}
                  </span>
                  <span className="text-xs text-light-on-surface-variant">
                    {isUrdu
                      ? `${bookingAcres || 0} ایکڑ × PKR 2,000 فی ایکڑ`
                      : `${bookingAcres || 0} acres × PKR 2,000 / acre`}
                  </span>
                </div>
                <span dir="ltr" className="font-mono text-xl font-bold text-forest-green tabular-nums">
                  PKR {liveBookingCost.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setBookingOpen(false)}
                  className="min-h-[42px] px-4 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm"
                >
                  {isUrdu ? 'منسوخ' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="min-h-[42px] px-5 rounded-md bg-forest-green text-white hover:bg-slate-dark transition-colors font-label text-label-sm inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {bookingSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {bookingSubmitting
                      ? isUrdu
                        ? 'بکنگ جمع ہو رہی ہے...'
                        : 'Submitting...'
                      : isUrdu
                      ? 'بکنگ کی تصدیق کریں'
                      : 'Confirm Booking Request'}
                  </span>
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}

export default function SprayPlannerPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <SprayPlannerInner />
    </Suspense>
  );
}
