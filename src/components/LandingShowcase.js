'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import {
  Activity,
  Wind,
  ScanLine,
  ShieldCheck,
  CalendarCheck,
  Sprout,
  Droplets,
  CheckCircle2,
  ArrowRight,
  LogIn,
  UserPlus,
  Gauge,
  Compass,
  Layers,
  Cpu,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';
import {
  FadeIn,
  Magnet,
  AnimatedText,
  ActionPillButton,
  OutlinePillButton,
} from '@/components/MotionVisuals';

/* =========================================================================
   DATA: MARQUEE TELEMETRY TILES, CAPABILITIES & STICKY MODULE CARDS
   ========================================================================= */

const MARQUEE_ROW_1 = [
  {
    tag: 'LIVE WIND GATE',
    tagUr: 'براہ راست ہوا کی جانچ',
    metric: '7.4 km/h',
    title: 'Multan • Sector B-4 Wheat',
    titleUr: 'ملتان • سیکٹر B-4 گندم',
    badge: 'GO',
    accent: 'from-[#1B5E20]/50 via-[#0F172A] to-[#0F172A]',
    icon: Wind,
  },
  {
    tag: 'GEMINI 3.5 VISION',
    tagUr: 'جیمنی وژن تشخیص',
    metric: '94.2%',
    title: 'Leaf Rust Early Detection',
    titleUr: 'پتے کی کنگی کی ابتدائی شناخت',
    badge: 'SPOT SPRAY',
    accent: 'from-emerald-700/45 via-[#0F172A] to-[#0F172A]',
    icon: ScanLine,
  },
  {
    tag: 'TANK-MIX ENGINE',
    tagUr: 'ٹینک مکس کیلکولیٹر',
    metric: '6 Sorties',
    title: '16L Drone • 18 Acres Plan',
    titleUr: '16 لیٹر ڈرون • 18 ایکڑ پلان',
    badge: 'EXACT MIX',
    accent: 'from-teal-700/40 via-[#0F172A] to-[#0F172A]',
    icon: Droplets,
  },
  {
    tag: 'RESISTANCE GUARD',
    tagUr: 'مزاحمتی تحفظ',
    metric: '3-Mission Audit',
    title: 'Active Ingredient Rotation',
    titleUr: 'فعال اجزاء کی خودکار جانچ',
    badge: 'PROTECTED',
    accent: 'from-[#1B5E20]/55 via-[#0F172A] to-[#0F172A]',
    icon: ShieldCheck,
  },
  {
    tag: '48H FORECAST CACHE',
    tagUr: '48 گھنٹے کا موسم',
    metric: '5% Rain',
    title: 'Faisalabad • Cotton Block A',
    titleUr: 'فیصل آباد • کپاس بلاک A',
    badge: 'CLEAR',
    accent: 'from-emerald-800/50 via-[#0F172A] to-[#0F172A]',
    icon: Gauge,
  },
  {
    tag: 'ON-DEMAND FLEET',
    tagUr: 'ڈرون سروس بکنگ',
    metric: 'PKR 2,000/ac',
    title: 'Certified SUA Drone Pilots',
    titleUr: 'مستند SUA ڈرون پائلٹ ٹیم',
    badge: 'BOOK NOW',
    accent: 'from-green-800/50 via-[#0F172A] to-[#0F172A]',
    icon: CalendarCheck,
  },
];

const MARQUEE_ROW_2 = [
  {
    tag: 'BILINGUAL FIELD UI',
    tagUr: 'دو لسانی فیلڈ انٹرفیس',
    metric: 'EN / اردو',
    title: 'Instant RTL Urdu Summaries',
    titleUr: 'فوری اردو مشورہ اور خلاصہ',
    badge: 'SUN-READABLE',
    accent: 'from-[#1B5E20]/45 via-[#0F172A] to-[#0F172A]',
    icon: Compass,
  },
  {
    tag: 'DRIFT PREVENTION',
    tagUr: 'دوا کے ضیاع سے بچاؤ',
    metric: 'Zero Waste',
    title: 'Gust Hold Auto-Protection',
    titleUr: 'تیز ہوا میں خودکار انتباہ',
    badge: 'WAIT / HOLD',
    accent: 'from-amber-700/35 via-[#0F172A] to-[#0F172A]',
    icon: Activity,
  },
  {
    tag: 'GPS FIELD VAULT',
    tagUr: 'GPS کھیت ریکارڈ',
    metric: 'Punjab Presets',
    title: 'Lahore • Bahawalpur • Sahiwal',
    titleUr: 'لاہور • بہاولپور • ساہیوال',
    badge: 'ISOLATED',
    accent: 'from-emerald-900/60 via-[#0F172A] to-[#0F172A]',
    icon: Sprout,
  },
  {
    tag: 'PWA INSTALLABLE',
    tagUr: 'موبائل ایپ سہولت',
    metric: 'Offline Ready',
    title: 'Install Direct To Home Screen',
    titleUr: 'فون پر براہ راست انسٹال کریں',
    badge: 'MOBILE',
    accent: 'from-slate-700/60 via-[#0F172A] to-[#0F172A]',
    icon: Cpu,
  },
  {
    tag: 'MISSION SLIPS',
    tagUr: 'مشن سلپ ریکارڈ',
    metric: '1-Click Log',
    title: 'Auditable Pilot Operations',
    titleUr: 'مکمل ڈرون پرواز ریکارڈ',
    badge: 'VERIFIED',
    accent: 'from-[#1B5E20]/50 via-[#0F172A] to-[#0F172A]',
    icon: Layers,
  },
];

const CAPABILITIES = [
  {
    num: '01',
    titleEn: '48-Hour Weather Flight Gate',
    titleUr: '48 گھنٹوں کا موسمی فلائٹ گیٹ',
    descEn:
      'Live OpenWeatherMap wind, gust, humidity, and rain probability telemetry cached on every field to issue clear GO, WAIT, or NO-GO clearance before takeoff.',
    descUr:
      'ہر کھیت کے لیے 48 گھنٹوں کی ہوا، جھونکے، نمی اور بارش کا تازہ ڈیٹا جو اڑان سے پہلے واضح GO، WAIT یا NO-GO فیصلہ دیتا ہے۔',
  },
  {
    num: '02',
    titleEn: 'Automated Drone Tank-Mix Math',
    titleUr: 'خودکار ڈرون ٹینک مکس کیلکولیٹر',
    descEn:
      'Calculates exact total spray volume, required drone sorties for your tank capacity, chemical milliliters per tank, and water liters per load with zero guesswork.',
    descUr:
      'آپ کے ڈرون ٹینک کے مطابق کل محلول، درکار پروازوں کی تعداد، فی ٹینک دوا (ملی لیٹر) اور پانی کی درست مقدار خودکار نکالتا ہے۔',
  },
  {
    num: '03',
    titleEn: 'Pesticide Resistance Guard',
    titleUr: 'کیڑے مار دوا کی مزاحمت سے تحفظ',
    descEn:
      'Automatically audits the last three missions on each field and alerts pilots before repeating the same active ingredient family.',
    descUr:
      'ہر کھیت کے پچھلے تین اسپرے خودکار چیک کرتا ہے اور ایک ہی فعال جزو دہرانے سے پہلے پائلٹ کو خبردار کرتا ہے۔',
  },
  {
    num: '04',
    titleEn: 'Gemini AI Crop Stress Vision',
    titleUr: 'جیمنی AI فصل بیماری وژن اسکینر',
    descEn:
      'Client-compressed leaf photography analyzed by Gemini vision with confidence gates, spot vs. full-field drone spray strategy, and actionable Urdu guidance.',
    descUr:
      'پتے کی تصویر سے بیماری کی فوری تشخیص، اعتماد کی جانچ، اسپاٹ یا پورے کھیت پر اسپرے کی حکمت عملی اور سادہ اردو مشورہ۔',
  },
  {
    num: '05',
    titleEn: 'On-Demand Drone Spray Booking',
    titleUr: 'آن ڈیمانڈ ڈرون اسپرے سروس بکنگ',
    descEn:
      'Schedule certified SUA drone spray teams right from your field plan with instant PKR cost estimation, morning/evening slots, and live booking status tracking.',
    descUr:
      'اپنے کھیت کے لیے مستند SUA ڈرون ٹیم بک کریں، فوری PKR لاگت دیکھیں اور صبح یا شام کے سلاٹ کا اسٹیٹس ٹریک کریں۔',
  },
];

const PLATFORM_MODULES = [
  {
    num: '01',
    categoryEn: 'Telemetry & Analytics',
    categoryUr: 'ٹیلی میٹری اور تجزیات',
    nameEn: 'Operations Dashboard',
    nameUr: 'آپریشنز ڈیش بورڈ',
    href: '/dashboard',
    summaryEn: 'Acres sprayed, drone sorties, bad-weather savings & interactive Recharts trends.',
    summaryUr: 'کل اسپرے شدہ ایکڑ، ڈرون پروازیں، موسمی بچت اور انٹرایکٹو گرافس۔',
    statTop: { labelEn: 'Acres Protected', labelUr: 'محفوظ رقبہ', value: '142 ac' },
    statBottom: { labelEn: 'Drift Savings', labelUr: 'اخراجات کی بچت', value: 'PKR 48,000' },
    visualTitleEn: '7-Day Spray vs. Weather Hold Telemetry',
    visualTitleUr: '7 دنوں کا اسپرے بمقابلہ موسمی رکاوٹ',
    bars: [68, 42, 85, 30, 92, 64, 78],
    icon: Activity,
  },
  {
    num: '02',
    categoryEn: 'AI Pre-Flight Gate',
    categoryUr: 'AI پری فلائٹ گیٹ',
    nameEn: 'Pre-Flight Spray Planner',
    nameUr: 'پری فلائٹ اسپرے پلانر',
    href: '/spray-planner',
    summaryEn: '48h wind & rain clearance, active-ingredient rotation checks & 1-click booking.',
    summaryUr: '48 گھنٹے موسم کی جانچ، مزاحمتی انتباہ اور فوری ڈرون سروس بکنگ۔',
    statTop: { labelEn: 'Flight Clearance', labelUr: 'فلائٹ منظوری', value: 'GO • 7.4 km/h' },
    statBottom: { labelEn: 'Drone Sorties', labelUr: 'ڈرون پروازیں', value: '6 Flights / 16L' },
    visualTitleEn: 'Optimal 48h Calm Dawn Spray Window',
    visualTitleUr: 'اگلے 48 گھنٹوں کا بہترین اسپرے وقت',
    bars: [35, 90, 82, 48, 25, 88, 74],
    icon: Wind,
  },
  {
    num: '03',
    categoryEn: 'Gemini Leaf Vision',
    categoryUr: 'جیمنی پتوں کی تشخیص',
    nameEn: 'Crop Stress Vision Scanner',
    nameUr: 'فصل بیماری وژن اسکینر',
    href: '/crop-scanner',
    summaryEn: 'Mobile gallery/camera upload, 1280px compression, laser scan & Urdu treatment.',
    summaryUr: 'موبائل گیلری/کیمرہ اپ لوڈ، AI لیزر اسکین اور اردو علاج کے مراحل۔',
    statTop: { labelEn: 'AI Confidence', labelUr: 'AI اعتماد', value: '94.2% Verified' },
    statBottom: { labelEn: 'Spray Strategy', labelUr: 'اسپرے حکمت عملی', value: 'Spot Spray' },
    visualTitleEn: 'Canopy Disease Confidence & Severity Matrix',
    visualTitleUr: 'بیماری کی شدت اور تشخیصی اعتماد',
    bars: [94, 72, 58, 86, 40, 62, 91],
    icon: ScanLine,
  },
];

/* =========================================================================
   SECTION 2: SCROLL-DRIVEN TWO-ROW MARQUEE
   ========================================================================= */

function MarqueeTile({ item, isUrdu }) {
  const Icon = item.icon;
  return (
    <div
      className={`w-[155px] sm:w-[230px] md:w-[270px] lg:w-[320px] min-h-[105px] sm:min-h-[145px] md:min-h-[175px] shrink-0 rounded-xl sm:rounded-2xl border border-emerald-400/20 bg-gradient-to-br ${item.accent} p-3 sm:p-5 flex flex-col justify-between gap-2 relative overflow-hidden shadow-lg`}
    >
      {/* Subtle radar grid accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-8 sm:-right-10 sm:-bottom-10 w-24 h-24 sm:w-40 sm:h-40 rounded-full border border-emerald-400/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -bottom-2 w-14 h-14 sm:w-24 sm:h-24 rounded-full border border-emerald-400/20"
      />

      <div dir={isUrdu ? 'rtl' : 'ltr'} className="flex items-center justify-between gap-1 sm:gap-2 relative z-10 min-w-0">
        <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[11px] font-mono uppercase tracking-wider text-emerald-300 min-w-0">
          <Icon className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{isUrdu ? item.tagUr : item.tag}</span>
        </span>
        <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[11px] font-mono font-semibold bg-[#1B5E20]/80 text-emerald-100 border border-emerald-400/40 shrink-0 leading-tight">
          {item.badge}
        </span>
      </div>

      <div dir={isUrdu ? 'rtl' : 'ltr'} className="relative z-10 flex flex-col gap-0.5 sm:gap-1">
        <p dir="ltr" className="font-headline text-base sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight tabular-nums leading-tight truncate">
          {item.metric}
        </p>
        <p
          className={
            isUrdu
              ? 'urdu-text text-xs sm:text-sm text-[#D7E2EA] leading-snug'
              : 'font-body text-[11px] sm:text-xs md:text-sm text-[#D7E2EA]/85 leading-snug line-clamp-2'
          }
        >
          {isUrdu ? item.titleUr : item.title}
        </p>
      </div>
    </div>
  );
}

function MarqueeSection({ isUrdu }) {
  const sectionRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    let rafId = null;

    function update() {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const sectionTop = window.scrollY + rect.top;
      const next = (window.scrollY - sectionTop + window.innerHeight) * 0.28;
      setOffset(next);
    }

    function onScroll() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  const row1Items = [...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1];
  const row2Items = [...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2];

  return (
    <section
      ref={sectionRef}
      dir="ltr"
      aria-label="Live Precision Telemetry Showcase"
      className="w-full max-w-full bg-[#0F172A] pt-12 sm:pt-20 md:pt-24 pb-8 sm:pb-10 overflow-x-clip-safe"
    >
      <div className="flex flex-col gap-2.5 sm:gap-4">
        {/* Row 1: moves RIGHT on scroll */}
        <div
          style={{
            transform: prefersReduced ? 'none' : `translate3d(${offset - 340}px, 0, 0)`,
            willChange: 'transform',
          }}
          className="flex items-stretch gap-2.5 sm:gap-4 -ml-[200px] sm:-ml-[260px]"
        >
          {row1Items.map((item, idx) => (
            <MarqueeTile key={`r1-${idx}`} item={item} isUrdu={isUrdu} />
          ))}
        </div>

        {/* Row 2: moves LEFT on scroll */}
        <div
          style={{
            transform: prefersReduced ? 'none' : `translate3d(${-(offset - 200)}px, 0, 0)`,
            willChange: 'transform',
          }}
          className="flex items-stretch gap-2.5 sm:gap-4 -ml-[80px] sm:-ml-[120px]"
        >
          {row2Items.map((item, idx) => (
            <MarqueeTile key={`r2-${idx}`} item={item} isUrdu={isUrdu} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 5: STICKY-STACKING SCALING MODULE CARD
   ========================================================================= */

function StickyModuleCard({ mod, index, total, progress, isUrdu, isSignedIn }) {
  const prefersReduced = useReducedMotion();
  const targetScale = 1 - (total - 1 - index) * 0.03;
  const rangeStart = index / total;
  const scale = useTransform(progress, [rangeStart, 1], [1, targetScale]);
  const Icon = mod.icon;
  const targetHref = isSignedIn ? mod.href : `/login?next=${encodeURIComponent(mod.href)}`;

  return (
    <div className="min-h-[72svh] sm:h-[85vh] flex items-center justify-center sticky top-14 sm:top-24 md:top-28">
      <motion.article
        style={{
          scale: prefersReduced ? 1 : scale,
          top: `${index * 20}px`,
          willChange: 'transform',
        }}
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="relative w-full max-w-6xl rounded-[28px] sm:rounded-[44px] md:rounded-[56px] border-2 border-[#D7E2EA]/35 bg-[#0F172A] p-4 sm:p-7 md:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.55)] flex flex-col gap-5 sm:gap-6"
      >
        {/* Top Row: Number, Category, Title & Outline Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4 sm:gap-6">
            <span
              dir="ltr"
              className="font-headline font-black leading-none text-emerald-400/90 tabular-nums"
              style={{ fontSize: 'clamp(2.4rem, 7vw, 6.2rem)' }}
            >
              {mod.num}
            </span>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-xs sm:text-sm uppercase tracking-widest text-emerald-300">
                {isUrdu ? mod.categoryUr : mod.categoryEn}
              </span>
              <h3
                className={
                  isUrdu
                    ? 'urdu-text text-xl sm:text-3xl font-bold text-white'
                    : 'font-headline text-2xl sm:text-3xl md:text-4xl font-bold text-white uppercase tracking-tight'
                }
              >
                {isUrdu ? mod.nameUr : mod.nameEn}
              </h3>
              <p
                className={
                  isUrdu
                    ? 'urdu-text text-sm text-[#D7E2EA]/80 max-w-xl'
                    : 'font-body text-sm sm:text-base text-[#D7E2EA]/75 max-w-xl'
                }
              >
                {isUrdu ? mod.summaryUr : mod.summaryEn}
              </p>
            </div>
          </div>

          <OutlinePillButton href={targetHref} className="self-start md:self-center shrink-0">
            <span>{isUrdu ? 'ماڈیول کھولیں' : 'Live Module'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </OutlinePillButton>
        </div>

        {/* Bottom Row: Two-Column Showcase Grid (40% stacked / 60% hero panel) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Left Column (40% -> 5 cols): 2 stacked telemetry cards */}
          <div className="md:col-span-5 flex flex-col gap-4 sm:gap-5">
            <div
              className="rounded-[24px] sm:rounded-[34px] bg-gradient-to-br from-[#1B5E20]/55 to-slate-900 border border-emerald-400/25 p-5 sm:p-6 flex flex-col justify-between"
              style={{ minHeight: 'clamp(120px, 14vw, 185px)' }}
            >
              <div className="flex items-center justify-between text-emerald-300">
                <span className="font-label text-xs uppercase tracking-wider">
                  {isUrdu ? mod.statTop.labelUr : mod.statTop.labelEn}
                </span>
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <p dir="ltr" className="font-headline text-2xl sm:text-3xl font-black text-white tabular-nums mt-3">
                {mod.statTop.value}
              </p>
            </div>

            <div
              className="rounded-[24px] sm:rounded-[34px] bg-slate-900/90 border border-white/15 p-5 sm:p-6 flex flex-col justify-between flex-1"
              style={{ minHeight: 'clamp(140px, 17vw, 220px)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-xs uppercase tracking-wider text-[#D7E2EA]/75">
                  {isUrdu ? mod.statBottom.labelUr : mod.statBottom.labelEn}
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <p dir="ltr" className="font-headline text-2xl sm:text-3xl font-extrabold text-emerald-300 tabular-nums">
                {mod.statBottom.value}
              </p>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mt-3">
                <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#1B5E20] to-emerald-400" />
              </div>
            </div>
          </div>

          {/* Right Column (60% -> 7 cols): Tall Telemetry Visual Showcase */}
          <div className="md:col-span-7 rounded-[24px] sm:rounded-[36px] bg-gradient-to-br from-slate-900 via-[#0F172A] to-[#1B5E20]/35 border border-emerald-400/25 p-5 sm:p-7 flex flex-col justify-between min-h-[240px] sm:min-h-[340px] relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 relative z-10">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-emerald-300">
                  SUA LIVE ENGINE
                </span>
                <h4
                  className={
                    isUrdu
                      ? 'urdu-text text-lg font-bold text-white mt-1'
                      : 'font-headline text-lg sm:text-xl font-bold text-white mt-1'
                  }
                >
                  {isUrdu ? mod.visualTitleUr : mod.visualTitleEn}
                </h4>
              </div>
              <img
                src="/sua-logo.jpeg"
                alt="SUA Emblem"
                className="w-11 h-11 rounded-lg object-contain bg-white p-1 border border-white/20 shrink-0"
              />
            </div>

            {/* Interactive-looking telemetry bar visualization */}
            <div dir="ltr" className="grid grid-cols-7 items-end gap-2 sm:gap-3 h-36 sm:h-48 pt-6 relative z-10">
              {mod.bars.map((pct, i) => (
                <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full flex-1 flex items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-xl transition-all ${
                        pct >= 75
                          ? 'bg-gradient-to-t from-[#1B5E20] to-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                          : 'bg-slate-700/80 border border-white/10'
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[10px] sm:text-xs text-[#D7E2EA]/60">
                    D{i + 1}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs font-mono text-emerald-300 relative z-10">
              <span>#1B5E20 • PRECISION FIELD MODE</span>
              <span>EN / اردو READY</span>
            </div>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

/* =========================================================================
   MAIN 5-SECTION LANDING SHOWCASE
   ========================================================================= */

export function LandingShowcase() {
  const { user } = useAuth();
  const { isUrdu } = useLanguage();
  const projectsRef = useRef(null);

  const { scrollYProgress: projectsScroll } = useScroll({
    target: projectsRef,
    offset: ['start start', 'end end'],
  });

  const aboutTextEn =
    'Built for Pakistani agriculture, SUA DroneSpray AI combines 48-hour hyper-local wind and rain telemetry, automated drone tank-mix math, pesticide resistance checks, and Gemini vision diagnostics so every sortie sprays accurately with zero drift waste.';

  const aboutTextUr =
    'پاکستانی زراعت کے لیے تیار کردہ SUA ڈرون اسپرے AI اگلے 48 گھنٹوں کے مقامی موسم، خودکار ٹینک مکس حساب، کیڑے مار دوا کی مزاحمت کی جانچ اور جیمنی AI پتوں کی تشخیص کو یکجا کرتا ہے تاکہ ہر ڈرون پرواز محفوظ اور کم لاگت ہو۔';

  return (
    <div className="overflow-x-clip-safe min-h-screen flex flex-col bg-[#0F172A] text-[#D7E2EA]">
      {/* ===============================================================
          1. HERO SECTION
          =============================================================== */}
      <section className="min-h-[100svh] flex flex-col justify-between relative bg-[#0F172A] overflow-x-clip-safe">
        {/* Top Navigation Bar */}
        <FadeIn
          as="header"
          delay={0}
          y={-20}
          className="relative z-30 w-full max-w-7xl mx-auto px-5 sm:px-8 md:px-10 pt-5 md:pt-7 flex items-center justify-between gap-3"
        >
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/sua-logo.jpeg"
              alt="SUA — DroneSpray AI"
              className="h-10 w-10 rounded-lg object-contain bg-white border border-white/20 p-0.5"
            />
            <div className="flex flex-col leading-none">
              <span className="font-headline text-base sm:text-lg font-extrabold text-white tracking-tight">
                SUA
              </span>
              <span className="font-mono text-[11px] text-emerald-400 tracking-wide">
                DroneSpray AI
              </span>
            </div>
          </Link>

          <nav
            dir={isUrdu ? 'rtl' : 'ltr'}
            aria-label="Primary"
            className="hidden lg:flex items-center justify-between gap-8 text-[#D7E2EA] font-medium uppercase tracking-wider text-sm"
          >
            <a href="#about" className="hover:opacity-70 transition-opacity duration-200">
              {isUrdu ? 'تعارف' : 'About'}
            </a>
            <a href="#capabilities" className="hover:opacity-70 transition-opacity duration-200">
              {isUrdu ? 'خصوصیات' : 'Capabilities'}
            </a>
            <a href="#modules" className="hover:opacity-70 transition-opacity duration-200">
              {isUrdu ? 'ماڈیولز' : 'Modules'}
            </a>
            <Link
              href={user ? '/spray-planner' : '/login'}
              className="hover:opacity-70 transition-opacity duration-200"
            >
              {isUrdu ? 'بکنگ' : 'Book Drone'}
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 rounded-md bg-[#1B5E20] text-white hover:bg-emerald-700 transition-colors font-label text-xs sm:text-sm"
              >
                <Activity className="w-4 h-4" aria-hidden="true" />
                <span>{isUrdu ? 'ڈیش بورڈ' : 'Dashboard'}</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-md border border-[#D7E2EA]/30 text-[#D7E2EA] hover:bg-white/10 transition-colors font-label text-sm"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{isUrdu ? 'لاگ ان' : 'Login'}</span>
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 rounded-md bg-[#1B5E20] text-white hover:bg-emerald-700 transition-colors font-label text-xs sm:text-sm"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{isUrdu ? 'اکاؤنٹ بنائیں' : 'Register'}</span>
                </Link>
              </>
            )}
          </div>
        </FadeIn>

        {/* Massive Fluid Gradient Heading + Magnetic Centerpiece */}
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-8 sm:py-10 gap-6 sm:gap-8">
          <div className="overflow-hidden w-full text-center">
            <FadeIn delay={0.15} y={40}>
              <h1
                dir={isUrdu ? 'rtl' : 'ltr'}
                className={
                  isUrdu
                    ? 'sua-hero-gradient urdu-text font-black text-center px-2 py-2'
                    : 'sua-hero-gradient font-headline font-black uppercase tracking-tight leading-none whitespace-nowrap text-center'
                }
                style={{
                  fontSize: isUrdu
                    ? 'clamp(2.4rem, 7.5vw, 5.8rem)'
                    : 'clamp(2.5rem, 10.5vw, 9.6rem)',
                }}
              >
                {isUrdu ? 'ایس یو اے ڈرون اسپرے' : 'SUA DRONESPRAY'}
              </h1>
            </FadeIn>
          </div>

          {/* Magnetic Hero Drone / SUA Emblem Card */}
          <FadeIn delay={0.45} y={30} className="relative z-10 w-full max-w-[340px] sm:max-w-[420px] md:max-w-[470px]">
            <Magnet padding={150} strength={3}>
              <div className="rounded-3xl overflow-hidden border border-emerald-400/35 bg-slate-900/90 shadow-[0_24px_70px_rgba(27,94,32,0.35)]">
                <div className="bg-white p-5 sm:p-6 flex items-center justify-center border-b border-slate-200">
                  <img
                    src="/sua-logo.jpeg"
                    alt="SUA — DroneSpray AI Official Brand Emblem"
                    className="w-full max-w-[240px] h-40 sm:h-48 object-contain"
                  />
                </div>
                <div
                  dir={isUrdu ? 'rtl' : 'ltr'}
                  className="p-4 sm:p-5 flex items-center justify-between gap-3 bg-[#0F172A]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-label text-sm font-semibold text-white truncate">
                        {isUrdu ? 'سیکٹر B-4 گندم • ملتان' : 'Sector B-4 Wheat • Multan'}
                      </p>
                      <p dir="ltr" className="font-mono text-xs text-emerald-300/90 tabular-nums">
                        Wind 7.4 km/h • 5% Rain • 6 Sorties
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#1B5E20] text-emerald-100 border border-emerald-400/60 font-mono text-xs font-bold shrink-0">
                    GO
                  </span>
                </div>
              </div>
            </Magnet>
          </FadeIn>
        </div>

        {/* Hero Bottom Bar */}
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="relative z-20 w-full max-w-7xl mx-auto px-5 sm:px-8 md:px-10 pb-7 sm:pb-9 md:pb-10 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6"
        >
          <FadeIn delay={0.35} y={20} className="max-w-sm">
            <p
              className={
                isUrdu
                  ? 'urdu-text text-base sm:text-lg text-[#D7E2EA]'
                  : 'text-[#D7E2EA] font-light uppercase tracking-wide leading-snug'
              }
              style={isUrdu ? undefined : { fontSize: 'clamp(0.8rem, 1.35vw, 1.25rem)' }}
            >
              {isUrdu
                ? 'ہوشیار زرعی ڈرون اسپرے — 48 گھنٹے موسم، ٹینک مکس اور AI پتوں کی تشخیص۔'
                : 'Precision agricultural drone spraying driven by 48h telemetry & Gemini AI'}
            </p>
          </FadeIn>

          <FadeIn delay={0.5} y={20} className="flex flex-wrap items-center gap-3">
            <ActionPillButton href={user ? '/dashboard' : '/register'}>
              <span>
                {user
                  ? isUrdu
                    ? 'ڈیش بورڈ کھولیں'
                    : 'Open Dashboard'
                  : isUrdu
                  ? 'مفت اکاؤنٹ بنائیں'
                  : 'Start Free Mission'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ActionPillButton>
            {!user && (
              <OutlinePillButton href="/login">
                <span>{isUrdu ? 'سائن ان' : 'Sign In'}</span>
              </OutlinePillButton>
            )}
          </FadeIn>
        </div>
      </section>

      {/* ===============================================================
          2. SCROLL-DRIVEN MARQUEE SECTION
          =============================================================== */}
      <MarqueeSection isUrdu={isUrdu} />

      {/* ===============================================================
          3. ABOUT / MISSION SECTION WITH SCROLL-REVEAL TEXT
          =============================================================== */}
      <section
        id="about"
        className="relative min-h-[90vh] sm:min-h-screen bg-[#0F172A] px-5 sm:px-8 md:px-10 py-20 sm:py-28 flex flex-col items-center justify-center overflow-hidden"
      >
        {/* Four Corner Decorative Agri-Tech Badges */}
        <FadeIn
          delay={0.1}
          x={-80}
          y={0}
          duration={0.9}
          className="hidden md:flex absolute top-[7%] left-[4%] w-24 lg:w-32 h-24 lg:h-32 rounded-3xl bg-gradient-to-br from-[#1B5E20]/50 to-slate-900 border border-emerald-400/30 items-center justify-center shadow-2xl -rotate-6"
        >
          <Wind className="w-10 lg:w-12 h-10 lg:h-12 text-emerald-300" aria-hidden="true" />
        </FadeIn>

        <FadeIn
          delay={0.25}
          x={-80}
          y={0}
          duration={0.9}
          className="hidden md:flex absolute bottom-[9%] left-[7%] w-20 lg:w-28 h-20 lg:h-28 rounded-3xl bg-gradient-to-br from-slate-800 to-[#1B5E20]/40 border border-emerald-400/25 items-center justify-center shadow-2xl rotate-6"
        >
          <Sprout className="w-9 lg:w-11 h-9 lg:h-11 text-emerald-400" aria-hidden="true" />
        </FadeIn>

        <FadeIn
          delay={0.15}
          x={80}
          y={0}
          duration={0.9}
          className="hidden md:flex absolute top-[7%] right-[4%] w-24 lg:w-32 h-24 lg:h-32 rounded-3xl bg-gradient-to-br from-emerald-800/45 to-slate-900 border border-emerald-400/30 items-center justify-center shadow-2xl rotate-6"
        >
          <ScanLine className="w-10 lg:w-12 h-10 lg:h-12 text-emerald-300" aria-hidden="true" />
        </FadeIn>

        <FadeIn
          delay={0.3}
          x={80}
          y={0}
          duration={0.9}
          className="hidden md:flex absolute bottom-[9%] right-[7%] w-24 lg:w-32 h-24 lg:h-32 rounded-3xl bg-gradient-to-br from-[#1B5E20]/45 to-slate-900 border border-emerald-400/25 items-center justify-center shadow-2xl -rotate-6"
        >
          <ShieldCheck className="w-10 lg:w-12 h-10 lg:h-12 text-emerald-300" aria-hidden="true" />
        </FadeIn>

        <div className="relative z-10 flex flex-col items-center text-center gap-10 sm:gap-14 md:gap-16 max-w-4xl mx-auto">
          <FadeIn delay={0} y={40}>
            <h2
              dir={isUrdu ? 'rtl' : 'ltr'}
              className={
                isUrdu
                  ? 'sua-hero-gradient urdu-text font-black px-2 py-1'
                  : 'sua-hero-gradient font-headline font-black uppercase leading-none tracking-tight'
              }
              style={{ fontSize: isUrdu ? 'clamp(2.5rem, 8vw, 5.5rem)' : 'clamp(3rem, 11vw, 9rem)' }}
            >
              {isUrdu ? 'ہمارا مشن' : 'About SUA'}
            </h2>
          </FadeIn>

          <AnimatedText
            isUrdu={isUrdu}
            text={isUrdu ? aboutTextUr : aboutTextEn}
            className={
              isUrdu
                ? 'urdu-text text-xl sm:text-2xl md:text-3xl text-[#D7E2EA] max-w-2xl text-center'
                : 'text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[620px]'
            }
          />

          <FadeIn delay={0.15} y={24} className="pt-2">
            <ActionPillButton href={user ? '/spray-planner' : '/register'}>
              <span>{isUrdu ? 'اسپرے پلانر شروع کریں' : 'Launch Spray Planner'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ActionPillButton>
          </FadeIn>
        </div>
      </section>

      {/* ===============================================================
          4. CAPABILITIES / SERVICES SECTION (CRISP WHITE ROUNDED SHEET)
          =============================================================== */}
      <section
        id="capabilities"
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="bg-white text-[#0F172A] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32"
      >
        <div className="max-w-5xl mx-auto">
          <FadeIn delay={0} y={35} className="text-center mb-14 sm:mb-20 md:mb-24">
            <h2
              className={
                isUrdu
                  ? 'urdu-text font-black text-[#0F172A]'
                  : 'font-headline font-black uppercase text-[#0F172A] leading-none tracking-tight'
              }
              style={{ fontSize: isUrdu ? 'clamp(2.5rem, 8vw, 5.5rem)' : 'clamp(2.8rem, 10vw, 8.5rem)' }}
            >
              {isUrdu ? 'اہم خصوصیات' : 'Capabilities'}
            </h2>
          </FadeIn>

          <div className="flex flex-col">
            {CAPABILITIES.map((item, idx) => (
              <FadeIn
                key={item.num}
                delay={idx * 0.08}
                y={24}
                className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 py-8 sm:py-10 md:py-12 border-t border-[#0F172A]/15 last:border-b"
              >
                <span
                  dir="ltr"
                  className="font-headline font-black text-[#1B5E20] leading-none shrink-0 tabular-nums"
                  style={{ fontSize: 'clamp(2.75rem, 8.5vw, 7.2rem)' }}
                >
                  {item.num}
                </span>
                <div className="flex flex-col gap-2">
                  <h3
                    className={
                      isUrdu
                        ? 'urdu-text text-xl sm:text-2xl font-bold text-[#0F172A]'
                        : 'font-headline font-semibold uppercase tracking-tight text-[#0F172A]'
                    }
                    style={isUrdu ? undefined : { fontSize: 'clamp(1.15rem, 2.2vw, 2rem)' }}
                  >
                    {isUrdu ? item.titleUr : item.titleEn}
                  </h3>
                  <p
                    className={
                      isUrdu
                        ? 'urdu-text text-base text-[#0F172A]/70 max-w-2xl'
                        : 'font-body font-light leading-relaxed max-w-2xl text-[#0F172A]/65'
                    }
                    style={isUrdu ? undefined : { fontSize: 'clamp(0.9rem, 1.5vw, 1.15rem)' }}
                  >
                    {isUrdu ? item.descUr : item.descEn}
                  </p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ===============================================================
          5. STICKY-STACKING MODULES SECTION (DARK SLATE ROUNDED SHEET)
          =============================================================== */}
      <section
        id="modules"
        ref={projectsRef}
        className="relative z-10 bg-[#0F172A] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] -mt-10 sm:-mt-12 md:-mt-14 px-5 sm:px-8 md:px-10 pt-20 sm:pt-24 md:pt-28 pb-24"
      >
        <div className="max-w-6xl mx-auto">
          <FadeIn delay={0} y={35} className="text-center mb-10 sm:mb-14">
            <h2
              dir={isUrdu ? 'rtl' : 'ltr'}
              className={
                isUrdu
                  ? 'sua-hero-gradient urdu-text font-black px-2 py-1'
                  : 'sua-hero-gradient font-headline font-black uppercase leading-none tracking-tight'
              }
              style={{ fontSize: isUrdu ? 'clamp(2.5rem, 8vw, 5.5rem)' : 'clamp(3rem, 11vw, 9rem)' }}
            >
              {isUrdu ? 'پلیٹ فارم ماڈیولز' : 'Modules'}
            </h2>
          </FadeIn>

          <div className="flex flex-col gap-6 sm:gap-0">
            {PLATFORM_MODULES.map((mod, idx) => (
              <StickyModuleCard
                key={mod.num}
                mod={mod}
                index={idx}
                total={PLATFORM_MODULES.length}
                progress={projectsScroll}
                isUrdu={isUrdu}
                isSignedIn={Boolean(user)}
              />
            ))}
          </div>
        </div>
      </section>

      <DisclaimerBanner />
    </div>
  );
}
