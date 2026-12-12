'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Wind,
  ScanLine,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ThumbsUp,
  ThumbsDown,
  AlertCircle,
  History as HistoryIcon,
  Phone,
  Clock,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CardListSkeleton } from '@/components/Skeletons';
import { EmptyState } from '@/components/EmptyState';
import MissionSlipButton from '@/components/MissionSlipButton';
import { useAuth } from '@/components/AuthProvider';
import {
  useLanguage,
  getFallbackUrduSpraySummary,
  getFallbackUrduScanAdvice,
} from '@/context/LanguageContext';

const BOOKING_STATUS_BADGE = {
  pending: 'bg-warning-container text-on-warning-container border-warning/40',
  confirmed: 'bg-blue-50 text-blue-800 border-blue-300',
  completed: 'bg-success-container text-on-success-container border-forest-green/40',
  cancelled: 'bg-light-error-container text-light-on-error-container border-light-error/40',
};

function HistoryInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab');
  const { user } = useAuth();
  const { isUrdu } = useLanguage();
  const [tab, setTab] = useState(
    initialTab === 'bookings' || initialTab === 'scans' ? initialTab : 'missions'
  );

  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [missions, setMissions] = useState([]);
  const [scans, setScans] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cardLangOverrides, setCardLangOverrides] = useState({});
  const [cancellingBookingId, setCancellingBookingId] = useState('');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '6',
      });
      if (search.trim()) params.set('search', search.trim());

      if (tab === 'missions') {
        if (decisionFilter) params.set('decision', decisionFilter);
        if (statusFilter) params.set('status', statusFilter);

        const res = await fetch(`/api/spray?${params.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load spray missions');
        setMissions(data.missions || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } else if (tab === 'scans') {
        if (severityFilter) params.set('severity', severityFilter);

        const res = await fetch(`/api/scan?${params.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load crop scans');
        setScans(data.scans || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } else {
        const bParams = new URLSearchParams();
        if (search.trim()) bParams.set('search', search.trim());
        if (bookingStatusFilter) bParams.set('status', bookingStatusFilter);

        const res = await fetch(`/api/bookings?${bParams.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load drone spray bookings');
        const list = data.bookings || [];
        setBookings(list);
        setPagination({ page: 1, totalPages: 1, total: list.length });
      }
    } catch (err) {
      setError(err.message || 'Could not load history');
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, decisionFilter, statusFilter, severityFilter, bookingStatusFilter]);

  useEffect(() => {
    if (user) fetchHistory();
  }, [user, fetchHistory]);

  // Clear per-card overrides whenever the global language switches so every card updates immediately
  useEffect(() => {
    setCardLangOverrides({});
  }, [isUrdu]);

  async function updateMissionStatus(id, status) {
    try {
      const res = await fetch(`/api/spray/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed');
      setMissions((prev) => prev.map((m) => (m._id === id ? data.mission : m)));
    } catch (err) {
      setError(err.message || 'Could not update status');
    }
  }

  async function submitScanFeedback(id, wasAccurate) {
    try {
      const res = await fetch(`/api/scan/${id}/feedback`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wasAccurate }),
      });
      const data = await res.json();
      if (res.ok && data.scan) {
        setScans((prev) => prev.map((s) => (s._id === id ? data.scan : s)));
      }
    } catch (err) {
      setError(err.message || 'Could not save feedback');
    }
  }

  async function cancelBooking(id) {
    setCancellingBookingId(id);
    setError('');
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not cancel booking');
      setBookings((prev) => prev.map((b) => (b._id === id ? data.booking : b)));
    } catch (err) {
      setError(err.message || 'Could not cancel booking');
    } finally {
      setCancellingBookingId('');
    }
  }

  function toggleCardSummaryLang(id, currentlyUrdu) {
    setCardLangOverrides((prev) => ({ ...prev, [id]: !currentlyUrdu }));
  }

  const statusLabel = (st) => {
    if (!isUrdu) return st;
    if (st === 'completed') return 'مکمل';
    if (st === 'cancelled') return 'منسوخ';
    return 'منصوبہ بند';
  };

  const bookingStatusLabel = (st) => {
    if (!isUrdu) {
      if (st === 'pending') return 'Pending';
      if (st === 'confirmed') return 'Confirmed';
      if (st === 'completed') return 'Completed';
      if (st === 'cancelled') return 'Cancelled';
      return st;
    }
    if (st === 'pending') return 'زیر التواء';
    if (st === 'confirmed') return 'تصدیق شدہ';
    if (st === 'completed') return 'مکمل';
    if (st === 'cancelled') return 'منسوخ';
    return st;
  };

  return (
    <AppShell>
      {/* Header */}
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
            {isUrdu ? 'مشن، اسکین اور بکنگ ریکارڈ' : 'Mission, Scan & Booking History'}
          </h1>
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu
              ? 'اپنے تمام ڈرون اسپرے مشنز، پتوں کے اسکین اور ڈرون بکنگز تلاش کریں اور ان کا اسٹیٹس دیکھیں۔'
              : 'Search, filter, and track spray missions, leaf vision scans, and drone spray service bookings.'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex flex-wrap self-start rounded-md border border-light-outline-variant bg-light-surface-container p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setTab('missions');
              setPage(1);
            }}
            className={`min-h-[40px] px-3.5 rounded-sm font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${tab === 'missions'
              ? 'bg-forest-green text-on-forest-green'
              : 'text-light-on-surface hover:bg-white'
              }`}
          >
            <Wind className="w-4 h-4" />
            <span>{isUrdu ? 'اسپرے مشنز' : 'Spray Missions'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('scans');
              setPage(1);
            }}
            className={`min-h-[40px] px-3.5 rounded-sm font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${tab === 'scans'
              ? 'bg-forest-green text-on-forest-green'
              : 'text-light-on-surface hover:bg-white'
              }`}
          >
            <ScanLine className="w-4 h-4" />
            <span>{isUrdu ? 'فصل اسکینز' : 'Crop Scans'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('bookings');
              setPage(1);
            }}
            className={`min-h-[40px] px-3.5 rounded-sm font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${tab === 'bookings'
              ? 'bg-forest-green text-on-forest-green'
              : 'text-light-on-surface hover:bg-white'
              }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{isUrdu ? 'ڈرون اسپرے بکنگز' : 'Drone Spray Bookings'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-md shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <label className="relative flex items-center sm:col-span-2">
          <Search
            className={`w-4 h-4 text-light-outline absolute ${isUrdu ? 'right-3.5' : 'left-3.5'}`}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={
              tab === 'missions'
                ? isUrdu
                  ? 'کھیت، فصل یا کیمیکل تلاش کریں...'
                  : 'Search field, crop, chemical, active ingredient...'
                : tab === 'scans'
                  ? isUrdu
                    ? 'کھیت، فصل یا تشخیص شدہ بیماری تلاش کریں...'
                    : 'Search field, crop, diagnosed issue...'
                  : isUrdu
                    ? 'کھیت، فصل، فون نمبر یا تاریخ تلاش کریں...'
                    : 'Search field, crop, phone number, or date...'
            }
            className={`w-full min-h-[44px] ${isUrdu ? 'pr-10 pl-3' : 'pl-10 pr-3'
              } rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md`}
          />
        </label>

        {tab === 'missions' ? (
          <>
            <select
              value={decisionFilter}
              onChange={(e) => {
                setDecisionFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by decision"
              className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
            >
              <option value="">{isUrdu ? 'تمام AI فیصلے' : 'All AI Decisions'}</option>
              <option value="GO">{isUrdu ? 'GO — محفوظ' : 'GO — Safe'}</option>
              <option value="WAIT">{isUrdu ? 'WAIT — احتیاط' : 'WAIT — Caution'}</option>
              <option value="NO_GO">{isUrdu ? 'NO-GO — پرواز بند' : 'NO-GO — Hold'}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by mission status"
              className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
            >
              <option value="">{isUrdu ? 'تمام اسٹیٹس' : 'All Statuses'}</option>
              <option value="planned">{isUrdu ? 'منصوبہ بند' : 'Planned'}</option>
              <option value="completed">{isUrdu ? 'مکمل' : 'Completed'}</option>
              <option value="cancelled">{isUrdu ? 'منسوخ' : 'Cancelled'}</option>
            </select>
          </>
        ) : tab === 'scans' ? (
          <select
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by severity"
            className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md lg:col-span-2"
          >
            <option value="">{isUrdu ? 'تمام شدت کی سطحیں' : 'All Severities'}</option>
            <option value="none">{isUrdu ? 'صحت مند / کوئی نہیں' : 'None / Healthy'}</option>
            <option value="low">{isUrdu ? 'کم' : 'Low'}</option>
            <option value="moderate">{isUrdu ? 'درمیانہ' : 'Moderate'}</option>
            <option value="high">{isUrdu ? 'زیادہ' : 'High'}</option>
            <option value="critical">{isUrdu ? 'شدید' : 'Critical'}</option>
          </select>
        ) : (
          <select
            value={bookingStatusFilter}
            onChange={(e) => {
              setBookingStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by booking status"
            className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md lg:col-span-2"
          >
            <option value="">{isUrdu ? 'تمام بکنگ اسٹیٹس' : 'All Booking Statuses'}</option>
            <option value="pending">{isUrdu ? 'زیر التواء (Pending)' : 'Pending'}</option>
            <option value="confirmed">{isUrdu ? 'تصدیق شدہ (Confirmed)' : 'Confirmed'}</option>
            <option value="completed">{isUrdu ? 'مکمل (Completed)' : 'Completed'}</option>
            <option value="cancelled">{isUrdu ? 'منسوخ (Cancelled)' : 'Cancelled'}</option>
          </select>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 p-gutter-md flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : tab === 'missions' ? (
        missions.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title={isUrdu ? 'کوئی اسپرے مشن نہیں ملا' : 'No matching spray missions'}
            description={
              isUrdu
                ? 'فلٹر تبدیل کریں یا اسپرے پلانر میں نیا پری فلائٹ چیک چلائیں۔'
                : 'Adjust your search filters or create a new pre-flight spray plan in the Spray Planner.'
            }
            actionLabel={isUrdu ? 'اسپرے پلانر کھولیں' : 'Open Spray Planner'}
            actionHref="/spray-planner"
          />
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {missions.map((m) => {
              const showUrdu =
                cardLangOverrides[m._id] !== undefined ? cardLangOverrides[m._id] : isUrdu;
              const summaryText = showUrdu
                ? m.urduSummary?.trim() || getFallbackUrduSpraySummary(m)
                : m.englishSummary;

              return (
                <article
                  key={m._id}
                  dir={isUrdu ? 'rtl' : 'ltr'}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-headline text-headline-sm text-light-on-surface">
                          {m.fieldName}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border ${m.decision === 'GO'
                            ? 'bg-success-container text-on-success-container border-forest-green/40'
                            : m.decision === 'WAIT'
                              ? 'bg-warning-container text-on-warning-container border-warning/40'
                              : 'bg-light-error-container text-light-on-error-container border-light-error/40'
                            }`}
                        >
                          {m.decision.replace('_', '-')}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm capitalize">
                          {statusLabel(m.status)}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                        {m.cropType} • {m.chemicalName} ({m.activeIngredient}) •{' '}
                        {new Date(m.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCardSummaryLang(m._id, showUrdu)}
                      className="min-h-[38px] px-3 rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-label-sm"
                    >
                      {showUrdu ? 'English' : 'اردو خلاصہ'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-mono-sm tabular-nums">
                    <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'رقبہ' : 'Area'}
                      </span>
                      <span dir="ltr">{m.areaAcres} acres</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'پروازیں' : 'Sorties'}
                      </span>
                      <span dir="ltr">{m.tankMixPlan?.droneSortiesCount || 1} flights</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'ٹینک مکس' : 'Tank Mix'}
                      </span>
                      <span dir="ltr">
                        {m.tankMixPlan?.chemicalMlPerTank || 0} mL /{' '}
                        {m.tankMixPlan?.waterLitersPerTank || 0} L
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'موسم' : 'Weather'}
                      </span>
                      <span dir="ltr">
                        {m.weatherSnapshot?.windSpeedKmh ?? '—'} km/h •{' '}
                        {m.weatherSnapshot?.rainProbPct ?? '—'}%
                      </span>
                    </div>
                  </div>

                  <div
                    dir={showUrdu ? 'rtl' : 'ltr'}
                    className={`p-3.5 rounded-lg border ${showUrdu
                      ? 'bg-success-container/40 border-forest-green/30 text-light-on-surface urdu-text text-base'
                      : 'bg-light-surface-container border-transparent text-light-on-surface font-body text-body-md'
                      }`}
                  >
                    {summaryText}
                  </div>

                  {m.rotationWarning && (
                    <div className="text-label-sm bg-warning-container text-on-warning-container px-3 py-2 rounded-md border border-warning/40">
                      {m.rotationWarning}
                    </div>
                  )}

                  <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={m.status === 'completed'}
                      onClick={() => updateMissionStatus(m._id, 'completed')}
                      className="min-h-[40px] px-4 rounded-md bg-forest-green text-white hover:bg-slate-dark transition-colors font-label text-label-sm inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isUrdu ? 'مکمل نشان زد کریں' : 'Mark Completed'}</span>
                    </button><MissionSlipButton mission={m} />
                    <button
                      type="button"
                      disabled={m.status === 'cancelled'}
                      onClick={() => updateMissionStatus(m._id, 'cancelled')}
                      className="min-h-[40px] px-4 rounded-md border border-light-error text-light-error hover:bg-light-error-container transition-colors font-label text-label-sm inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isUrdu ? 'منسوخ کریں' : 'Mark Cancelled'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : tab === 'scans' ? (
        scans.length === 0 ? (
          <EmptyState
            icon={ScanLine}
            title={isUrdu ? 'کوئی فصل اسکین نہیں ملا' : 'No matching crop scans'}
            description={
              isUrdu
                ? 'فصل کی بیماری کی تشخیص کے لیے وژن اسکینر میں پتے کی تصویر اپ لوڈ کریں۔'
                : 'Upload a leaf photo in the Vision Scanner to diagnose diseases and build your farm health log.'
            }
            actionLabel={isUrdu ? 'وژن اسکینر کھولیں' : 'Open Vision Scanner'}
            actionHref="/crop-scanner"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {scans.map((s) => {
              const urduAdvice = s.urduAdvice?.trim() || getFallbackUrduScanAdvice(s);
              return (
                <article
                  key={s._id}
                  dir={isUrdu ? 'rtl' : 'ltr'}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-card flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 bg-slate-dark">
                      <img
                        src={s.imageUrl}
                        alt={s.issueName}
                        className="w-full h-full object-cover"
                      />
                      <span
                        dir="ltr"
                        className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-dark/90 text-white font-mono text-label-sm tabular-nums"
                      >
                        {(Number(s.confidence || 0) * 100).toFixed(0)}%{' '}
                        {isUrdu ? 'اعتماد' : 'confidence'}
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white text-slate-dark font-label text-label-sm capitalize">
                        {s.severity}
                      </span>
                    </div>

                    <div className="p-gutter-md flex flex-col gap-2">
                      <h2 className="font-headline text-title-md font-bold text-light-on-surface">
                        {s.issueName}
                      </h2>
                      <p className="font-body text-label-sm text-light-outline">
                        {s.fieldName} • {s.cropType} • {isUrdu ? 'حکمت عملی:' : 'Strategy:'}{' '}
                        {s.sprayStrategy?.replace('_', ' ')} •{' '}
                        {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                      <p
                        dir="rtl"
                        className={`urdu-text p-3 rounded-md border ${isUrdu
                          ? 'text-base bg-success-container/50 border-forest-green/40 text-light-on-surface'
                          : 'text-sm bg-light-surface-container border-transparent text-light-on-surface-variant'
                          }`}
                      >
                        {urduAdvice}
                      </p>
                    </div>
                  </div>

                  <div className="px-gutter-md py-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {isUrdu ? 'کیا تشخیص درست تھی؟' : 'Accurate?'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => submitScanFeedback(s._id, true)}
                        className={`min-h-[36px] px-3 rounded-md border text-label-sm font-label inline-flex items-center gap-1 ${s.wasAccurate === true
                          ? 'bg-forest-green text-white border-forest-green'
                          : 'bg-light-surface-container-low border-light-outline-variant'
                          }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        {isUrdu ? 'جی ہاں' : 'Yes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => submitScanFeedback(s._id, false)}
                        className={`min-h-[36px] px-3 rounded-md border text-label-sm font-label inline-flex items-center gap-1 ${s.wasAccurate === false
                          ? 'bg-light-error text-white border-light-error'
                          : 'bg-light-surface-container-low border-light-outline-variant'
                          }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        {isUrdu ? 'نہیں' : 'No'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={isUrdu ? 'کوئی ڈرون اسپرے بکنگ نہیں ملی' : 'No drone spray bookings yet'}
          description={
            isUrdu
              ? 'اسپرے پلانر میں جا کر اپنے کھیت کے لیے SUA ڈرون اسپرے سروس بک کریں۔'
              : 'Request a certified SUA drone spraying team for your field directly from the Spray Planner.'
          }
          actionLabel={isUrdu ? 'ڈرون سروس بک کریں' : 'Book in Spray Planner'}
          actionHref="/spray-planner"
        />
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {bookings.map((b) => {
            const badgeStyle =
              BOOKING_STATUS_BADGE[b.status] ||
              'bg-light-surface-container text-light-on-surface border-light-outline-variant';
            return (
              <article
                key={b._id}
                dir={isUrdu ? 'rtl' : 'ltr'}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-headline text-headline-sm text-light-on-surface">
                        {b.fieldName}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border ${badgeStyle}`}
                      >
                        {bookingStatusLabel(b.status)}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                      {b.cropType} • {b.acres} {isUrdu ? 'ایکڑ' : 'acres'} •{' '}
                      {new Date(b.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block font-label text-[11px] text-light-outline">
                      {isUrdu ? 'تخمینہ لاگت' : 'Estimated Cost'}
                    </span>
                    <span dir="ltr" className="font-mono text-title-md font-bold text-forest-green tabular-nums">
                      PKR {Number(b.estimatedCost || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-mono-sm tabular-nums">
                  <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-forest-green shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'مطلوبہ تاریخ' : 'Preferred Date'}
                      </span>
                      <span dir="ltr">{b.preferredDate}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2">
                    <Clock className="w-4 h-4 text-forest-green shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'وقت کا سلاٹ' : 'Time Slot'}
                      </span>
                      <span dir="ltr">{b.timeSlot}</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center gap-2">
                    <Phone className="w-4 h-4 text-forest-green shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block font-label text-[11px] text-light-outline">
                        {isUrdu ? 'رابطہ فون' : 'Contact Phone'}
                      </span>
                      <span dir="ltr">{b.contactPhone}</span>
                    </div>
                  </div>
                </div>

                {b.notes && (
                  <p className="font-body text-body-md text-light-on-surface-variant bg-light-surface-container p-3 rounded-lg">
                    {b.notes}
                  </p>
                )}

                {b.status === 'pending' && (
                  <div className="pt-2 border-t border-light-outline-variant flex items-center justify-end">
                    <button
                      type="button"
                      disabled={cancellingBookingId === b._id}
                      onClick={() => cancelBooking(b._id)}
                      className="min-h-[40px] px-4 rounded-md border border-light-error text-light-error hover:bg-light-error-container transition-colors font-label text-label-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>
                        {cancellingBookingId === b._id
                          ? isUrdu
                            ? 'منسوخ ہو رہا ہے...'
                            : 'Cancelling...'
                          : isUrdu
                            ? 'بکنگ منسوخ کریں'
                            : 'Cancel Booking'}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Controls (Missions & Scans) */}
      {!loading && tab !== 'bookings' && pagination.total > 0 && (
        <div className="flex items-center justify-between pt-2">
          <span className="font-mono text-mono-sm text-light-outline tabular-nums">
            {isUrdu
              ? `صفحہ ${pagination.page} از ${pagination.totalPages} (کل ${pagination.total})`
              : `Page ${pagination.page} of ${pagination.totalPages} (${pagination.total} total)`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[44px] px-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest disabled:opacity-40 inline-flex items-center gap-1 font-label text-label-sm"
            >
              <ChevronLeft className="w-4 h-4" />
              {isUrdu ? 'پچھلا' : 'Prev'}
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[44px] px-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest disabled:opacity-40 inline-flex items-center gap-1 font-label text-label-sm"
            >
              {isUrdu ? 'اگلا' : 'Next'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <HistoryInner />
    </Suspense>
  );
}
