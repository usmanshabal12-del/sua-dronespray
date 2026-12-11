'use client';

import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export function DisclaimerBanner({ compact = false }) {
  const { isUrdu } = useLanguage();

  if (compact) {
    return (
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="rounded-lg bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-sm flex items-start gap-gutter-sm text-light-on-surface-variant"
      >
        <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-1" aria-hidden="true" />
        <p className={isUrdu ? 'urdu-text text-sm' : 'font-body text-label-sm leading-relaxed'}>
          {isUrdu ? (
            <>
              <strong className="text-light-on-surface">زرعی مشورہ جاتی انتباہ:</strong> SUA —
              DroneSpray AI صرف معلوماتی معاونت کے لیے AI پر مبنی موسم، ٹینک مکس اور فصل کی تشخیص
              فراہم کرتا ہے۔ اسپرے سے پہلے دوا کا لیبل، موقع پر ہوا کی رفتار اور ماہر زراعت کا
              مشورہ ضرور چیک کریں۔
            </>
          ) : (
            <>
              <strong className="text-light-on-surface">Agricultural Advisory Disclaimer:</strong>{' '}
              SUA — DroneSpray AI provides AI-assisted weather, tank-mix, and crop stress guidance
              for informational support only. Always verify pesticide labels, local civil aviation /
              drone regulations, wind conditions on-site, and consult a certified agronomist before
              spraying.
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant mt-auto">
      <div className="max-w-7xl mx-auto px-page-margin sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md">
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-md flex items-start gap-gutter-sm"
        >
          <ShieldAlert className="w-5 h-5 text-warning shrink-0 mt-1" aria-hidden="true" />
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu ? (
              <>
                <strong className="text-light-on-surface">زرعی مشورہ جاتی انتباہ:</strong> AI اسپرے
                اوقات، دوا کی مقدار، مزاحمتی انتباہ اور پتوں کی تشخیص صرف معاونت کے لیے ہیں اور
                مستند ماہرِ زراعت یا رجسٹرڈ کیمیکل لیبل کا نعم البدل نہیں۔ ڈرون اڑانے سے پہلے کھیت
                میں تازہ ہوا، حفاظتی لباس (PPE) اور مقامی ایوی ایشن قوانین کی تصدیق لازمی کریں۔
              </>
            ) : (
              <>
                <strong className="text-light-on-surface">Agricultural Advisory Disclaimer:</strong>{' '}
                AI spray windows, chemical dilution calculations, resistance alerts, and crop vision
                diagnoses are advisory tools only and do not replace certified agronomic inspection
                or registered chemical product labels. Always confirm live on-field wind gusts,
                buffer zones, PPE requirements, and Pakistan Civil Aviation Authority (PCAA) / local
                drone rules prior to flight.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-label-sm text-light-outline">
          <div className="flex items-center gap-gutter-sm">
            <img
              src="/sua-logo.jpeg"
              alt="SUA DroneSpray AI Logo"
              className="h-8 w-8 rounded-sm object-contain bg-white border border-light-outline-variant p-0.5"
            />
            <span className="font-label text-light-on-surface">SUA — DroneSpray AI</span>
            <span className="hidden sm:inline">
              {isUrdu ? '• جدید زرعی ڈرون اسپرے پلیٹ فارم' : '• Precision Agricultural Drone Operations'}
            </span>
          </div>
          <span>© {new Date().getFullYear()} SUA AgroTech</span>
        </div>
      </div>
    </footer>
  );
}
