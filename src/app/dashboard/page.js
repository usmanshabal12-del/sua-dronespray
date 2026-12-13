'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Sprout,
  Send,
  ShieldCheck,
  ScanLine,
  Wind,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { motion } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { DashboardSkeleton } from '@/components/Skeletons';
import { EmptyState } from '@/components/EmptyState';
import { FadeIn } from '@/components/MotionVisuals';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';

function DecisionPill({ decision, isUrdu }) {
  if (decision === 'GO') {
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container border border-forest-green/40 font-label text-label-sm">
        {isUrdu ? 'GO • محفوظ' : 'GO'}
      </span>
    );
  }
  if (decision === 'WAIT') {
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container border border-warning/40 font-label text-label-sm">
        {isUrdu ? 'WAIT • انتظار' : 'WAIT'}
      </span>
    );
  }
  return (
    <span className="inline-flex px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container border border-light-error/40 font-label text-label-sm">
      {isUrdu ? 'NO-GO • بند' : 'NO-GO'}
    </span>
  );
}

function StatusPill({ status, isUrdu }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
        {isUrdu ? 'مکمل' : 'Completed'}
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
        {isUrdu ? 'منسوخ' : 'Cancelled'}
      </span>
    );
  }
  return (
    <span className="inline-flex px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm">
      {isUrdu ? 'منصوبہ بند' : 'Planned'}
    </span>
  );
}

export default function DashboardPage() {
  const { user, setAiUsage } = useAuth();
  const { isUrdu } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/stats', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load dashboard metrics');
      }
      setStats(data);
      if (data.aiUsage) setAiUsage(data.aiUsage);
    } catch (err) {
      setError(err.message || 'Could not load dashboard');
    } finally {
      setLoading(false);
    }
  }, [setAiUsage]);

  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user, loadStats]);

  const healthLabelUr = {
    'Healthy / Low Stress': 'صحت مند / کم دباؤ',
    'Moderate Stress (Spot Spray)': 'درمیانہ دباؤ (اسپاٹ اسپرے)',
    'High / Urgent Intervention': 'شدید / فوری کارروائی درکار',
  };

  const decisionLabelUr = {
    'GO (Safe)': 'GO (محفوظ)',
    'WAIT (Caution)': 'WAIT (احتیاط)',
    'NO-GO (Hold)': 'NO-GO (پرواز بند)',
  };

  return (
    <AppShell>
      {/* Page Header */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-1">
          <h1
            className={
              isUrdu
                ? 'urdu-text text-2xl sm:text-3xl font-bold text-light-on-surface'
                : 'font-headline text-headline-lg text-light-on-surface'
            }
          >
            {isUrdu ? 'آپریشنز ڈیش بورڈ' : 'Operations Dashboard'}
          </h1>
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu
              ? `${user?.farmName || 'فعال فارم'} • ڈرون اسپرے رقبہ اور فصل کی صحت کی تازہ صورتحال`
              : `${user?.farmName || 'Active Farm'} • Real-time drone spray coverage & crop health telemetry`}
          </p>
        </div>

        <FadeIn delay={0.05} y={12} className="flex flex-wrap items-center gap-gutter-sm">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={loadStats}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors font-label text-label-lg"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{isUrdu ? 'تازہ کریں' : 'Refresh'}</span>
          </motion.button>
          <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="/spray-planner"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
            >
              <Wind className="w-4 h-4" aria-hidden="true" />
              <span>{isUrdu ? 'اسپرے چیک شروع کریں' : 'Start Spray Check'}</span>
            </Link>
          </motion.div>
        </FadeIn>
      </div>

      {error && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 p-gutter-md flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="font-body text-body-md">{error}</span>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : !stats ? null : (
        <>
          {/* 4 KPI Cards */}
          <section
            dir={isUrdu ? 'rtl' : 'ltr'}
            aria-label="Key Performance Metrics"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
          >
            {/* KPI 1: Total Acres Covered */}
            <FadeIn delay={0} y={20} className="h-full">
              <motion.article
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex items-center justify-between gap-2">
                  <h2 className="font-label text-label-lg text-light-on-surface-variant">
                    {isUrdu ? 'کل اسپرے شدہ رقبہ' : 'Total Acres Covered'}
                  </h2>
                  <span className="w-10 h-10 rounded-md bg-light-primary-container text-forest-green flex items-center justify-center shrink-0">
                    <Sprout className="w-5 h-5" aria-hidden="true" />
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {stats.kpis.totalAcresCovered.toLocaleString()} {isUrdu ? 'ایکڑ' : 'ac'}
                  </p>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {isUrdu
                      ? `${stats.kpis.totalFields} رجسٹرڈ کھیتوں میں`
                      : `Across ${stats.kpis.totalFields} registered field${stats.kpis.totalFields === 1 ? '' : 's'}`}
                  </span>
                </div>
              </motion.article>
            </FadeIn>

            {/* KPI 2: Drone Sorties Logged */}
            <FadeIn delay={0.08} y={20} className="h-full">
              <motion.article
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex items-center justify-between gap-2">
                  <h2 className="font-label text-label-lg text-light-on-surface-variant">
                    {isUrdu ? 'ڈرون پروازیں (Sorties)' : 'Drone Sorties Logged'}
                  </h2>
                  <span className="w-10 h-10 rounded-md bg-light-surface-container text-slate-dark flex items-center justify-center shrink-0">
                    <Send className="w-5 h-5" aria-hidden="true" />
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {stats.kpis.droneSortiesLogged} {isUrdu ? 'پروازیں' : 'flights'}
                  </p>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {isUrdu
                      ? `${stats.kpis.totalMissions} کل اسپرے پلان`
                      : `${stats.kpis.totalMissions} total spray plan${stats.kpis.totalMissions === 1 ? '' : 's'}`}
                  </span>
                </div>
              </motion.article>
            </FadeIn>

            {/* KPI 3: Bad-Weather Sprays Avoided */}
            <FadeIn delay={0.16} y={20} className="h-full">
              <motion.article
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="h-full bg-slate-dark text-on-slate-dark rounded-lg p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex items-center justify-between gap-2">
                  <h2 className="font-label text-label-lg text-dark-on-surface-variant">
                    {isUrdu ? 'خراب موسم میں روکے گئے اسپرے' : 'Bad-Weather Sprays Avoided'}
                  </h2>
                  <span className="w-10 h-10 rounded-md bg-slate-surface text-dark-primary flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-headline text-headline-lg text-on-slate-dark tabular-nums">
                    {stats.kpis.badWeatherAvoided} {isUrdu ? 'ہولڈز' : 'holds'}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-mono text-label-sm tabular-nums">
                      ~PKR {stats.kpis.estimatedSavingsPkr.toLocaleString()}
                    </span>
                    <span className="font-body text-label-sm text-dark-on-surface-variant">
                      {isUrdu ? 'دوا اور اخراجات کی بچت' : 'drift & wash-off saved'}
                    </span>
                  </div>
                </div>
              </motion.article>
            </FadeIn>

            {/* KPI 4: Total Crop Scans */}
            <FadeIn delay={0.24} y={20} className="h-full">
              <motion.article
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <header className="flex items-center justify-between gap-2">
                  <h2 className="font-label text-label-lg text-light-on-surface-variant">
                    {isUrdu ? 'کل فصل اسکینز' : 'Total Crop Scans'}
                  </h2>
                  <span className="w-10 h-10 rounded-md bg-light-primary-container text-forest-green flex items-center justify-center shrink-0">
                    <ScanLine className="w-5 h-5" aria-hidden="true" />
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {stats.kpis.totalScans} {isUrdu ? 'اسکینز' : 'scans'}
                  </p>
                  <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                    {stats.kpis.accuracyRate !== null
                      ? isUrdu
                        ? `${stats.kpis.accuracyRate}% تصدیق شدہ درستگی`
                        : `${stats.kpis.accuracyRate}% verified pilot accuracy`
                      : 'Gemini 3.5 Flash Lite Vision'}
                  </span>
                </div>
              </motion.article>
            </FadeIn>
          </section>

          {/* Interactive Recharts Grid */}
          <FadeIn
            delay={0.18}
            y={24}
            aria-label="Spray Analytics Charts"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch"
          >
            {/* Chart 1: 7-Day Acres Sprayed vs Held */}
            <article className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header
                dir={isUrdu ? 'rtl' : 'ltr'}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <h2 className={isUrdu ? 'urdu-text text-lg font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                    {isUrdu
                      ? '7 دنوں کا اسپرے شدہ رقبہ بمقابلہ موسم کی رکاوٹ'
                      : '7-Day Acres Sprayed vs. Weather Holds'}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {isUrdu
                      ? 'محفوظ اسپرے ایکڑ بمقابلہ ہوا/بارش میں روکا گیا رقبہ'
                      : 'GO-cleared spray area vs. WAIT/NO-GO held acreage'}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-label-sm font-label">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-forest-green" />
                    {isUrdu ? 'اسپرے شدہ' : 'Sprayed (ac)'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-warning" />
                    {isUrdu ? 'روکا گیا' : 'Held (ac)'}
                  </span>
                </div>
              </header>

              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.weeklyActivity}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#334155' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#F8FAFC',
                        fontSize: '13px',
                      }}
                    />
                    <Bar
                      dataKey="sprayedAcres"
                      name={isUrdu ? 'اسپرے شدہ ایکڑ' : 'Sprayed Acres'}
                      fill="#15803D"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="heldAcres"
                      name={isUrdu ? 'روکے گئے ایکڑ' : 'Weather Hold Acres'}
                      fill="#B45309"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            {/* Chart 2: Decision Distribution + Crop Stress Index */}
            <article className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md">
              <header dir={isUrdu ? 'rtl' : 'ltr'}>
                <h2 className={isUrdu ? 'urdu-text text-lg font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'پرواز کے فیصلے اور فصل کی صحت' : 'Flight Clearance & Crop Health Index'}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu
                    ? 'پری فلائٹ AI فیصلوں اور پتوں کے اسکین کی تقسیم'
                    : 'Pre-flight AI gate distribution & leaf scan stress levels'}
                </p>
              </header>

              {stats.kpis.totalMissions > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2">
                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.decisionBreakdown.filter((d) => d.value > 0)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={36}
                          outerRadius={62}
                          paddingAngle={3}
                        >
                          {stats.decisionBreakdown
                            .filter((d) => d.value > 0)
                            .map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-col gap-2" dir={isUrdu ? 'rtl' : 'ltr'}>
                    {stats.decisionBreakdown.map((item) => (
                      <div key={item.name} className="flex items-center justify-between text-body-md">
                        <span className="inline-flex items-center gap-2 text-light-on-surface">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {isUrdu ? decisionLabelUr[item.name] || item.name : item.name}
                        </span>
                        <span className="font-mono text-mono-sm font-bold tabular-nums">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-light-surface-container p-4 text-center text-body-md text-light-on-surface-variant">
                  {isUrdu
                    ? 'اعداد و شمار دیکھنے کے لیے پہلا اسپرے پلان بنائیں۔'
                    : 'Run your first Spray Plan to populate flight gate analytics.'}
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant" dir={isUrdu ? 'rtl' : 'ltr'}>
                {stats.healthBreakdown.map((row) => (
                  <div key={row.label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-label-sm">
                      <span className="font-label text-light-on-surface">
                        {isUrdu ? healthLabelUr[row.label] || row.label : row.label}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">
                        {row.pct}% ({row.count})
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <footer
                dir={isUrdu ? 'rtl' : 'ltr'}
                className="pt-2 border-t border-light-outline-variant flex items-center justify-between"
              >
                <span className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu ? 'نیا پتا چیک کرنا ہے؟' : 'Need a fresh leaf check?'}
                </span>
                <Link
                  href="/crop-scanner"
                  className="font-label text-label-lg text-forest-green hover:underline inline-flex items-center gap-1"
                >
                  <span>{isUrdu ? 'اسکینر کھولیں' : 'Open Scanner'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </footer>
            </article>
          </FadeIn>

          {/* Recent Drone Sorties Table */}
          <FadeIn
            delay={0.22}
            y={24}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-card flex flex-col gap-gutter-md"
          >
            <div
              dir={isUrdu ? 'rtl' : 'ltr'}
              className="flex items-center justify-between gap-2"
            >
              <h2 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                {isUrdu ? 'حالیہ ڈرون اسپرے مشنز' : 'Recent Drone Spray Missions'}
              </h2>
              <Link
                href="/history"
                className="font-label text-label-lg text-forest-green hover:underline inline-flex items-center gap-1"
              >
                <span>{isUrdu ? 'مکمل ریکارڈ' : 'Full History'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {stats.recentMissions.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title={isUrdu ? 'ابھی تک کوئی اسپرے مشن درج نہیں' : 'No spray missions logged yet'}
                description={
                  isUrdu
                    ? 'اپنا کھیت شامل کریں اور پہلا 48 گھنٹے کا AI پری فلائٹ اسپرے چیک چلائیں۔'
                    : 'Register a farm field and run your first 48-hour AI pre-flight spray check to see mission telemetry here.'
                }
                actionLabel={isUrdu ? 'کھیت شامل کریں' : 'Manage Fields'}
                actionHref="/fields"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[620px]">
                  <thead>
                    <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                      <th className="py-2.5 pr-4">{isUrdu ? 'کھیت اور فصل' : 'Field & Crop'}</th>
                      <th className="py-2.5 pr-4">{isUrdu ? 'کیمیکل / دوا' : 'Chemical'}</th>
                      <th className="py-2.5 pr-4">{isUrdu ? 'رقبہ / پروازیں' : 'Area / Sorties'}</th>
                      <th className="py-2.5 pr-4">{isUrdu ? 'ہوا / بارش' : 'Wind / Rain'}</th>
                      <th className="py-2.5 pr-4">{isUrdu ? 'AI فیصلہ' : 'AI Gate'}</th>
                      <th className="py-2.5">{isUrdu ? 'اسٹیٹس' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                    {stats.recentMissions.map((m) => (
                      <tr key={m._id} className="hover:bg-light-surface-container-low">
                        <td className="py-3.5 pr-4">
                          <div className="font-label text-light-on-surface">{m.fieldName}</div>
                          <div className="text-label-sm text-light-outline">{m.cropType}</div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="text-light-on-surface max-w-[200px] truncate">
                            {m.chemicalName}
                          </div>
                          <div className="text-label-sm text-light-outline">
                            {m.activeIngredient}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-mono-sm tabular-nums">
                          {m.areaAcres} ac • {m.tankMixPlan?.droneSortiesCount || 1} sorties
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-mono-sm tabular-nums">
                          {m.weatherSnapshot?.windSpeedKmh ?? '—'} km/h •{' '}
                          {m.weatherSnapshot?.rainProbPct ?? '—'}%
                        </td>
                        <td className="py-3.5 pr-4">
                          <DecisionPill decision={m.decision} isUrdu={isUrdu} />
                        </td>
                        <td className="py-3.5">
                          <StatusPill status={m.status} isUrdu={isUrdu} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </FadeIn>
        </>
      )}
    </AppShell>
  );
}
