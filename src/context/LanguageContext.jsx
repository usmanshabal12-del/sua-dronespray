'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'sua_lang';

const LanguageContext = createContext({
  lang: 'en',
  isUrdu: false,
  dir: 'ltr',
  setLang: () => {},
  toggleLang: () => {},
});

export function getFallbackUrduSpraySummary(mission) {
  if (!mission) return '';
  const field = mission.fieldName || 'فیلڈ';
  const sorties = mission.tankMixPlan?.droneSortiesCount || 1;
  if (mission.decision === 'GO') {
    return `${field} پر موسم اسپرے کے لیے محفوظ ہے۔ ہوا کم ہے اور بارش کا خطرہ نہیں۔ ${sorties} ڈرون پروازوں میں اسپرے مکمل کریں۔`;
  }
  if (mission.decision === 'WAIT') {
    return `${field} پر ابھی ہوا یا درجہ حرارت مناسب نہیں۔ بہتر اور ٹھنڈے وقت کا انتظار کریں تاکہ دوا ضائع نہ ہو۔`;
  }
  return `${field} پر تیز ہوا یا بارش کے خطرے کے باعث ابھی اسپرے ہرگز نہ کریں۔ موسم صاف ہونے کے بعد پرواز کریں۔`;
}

export function getFallbackUrduScanAdvice(scan) {
  if (!scan) return '';
  if (scan.sprayStrategy === 'no_spray') {
    return 'فصل مجموعی طور پر بہتر حالت میں ہے اور فی الحال کیمیائی اسپرے کی ضرورت نہیں۔ باقاعدہ نگرانی جاری رکھیں۔';
  }
  if (scan.sprayStrategy === 'spot_spray') {
    return 'فصل کے متاثرہ حصوں میں دباؤ کی علامات ہیں۔ صرف متاثرہ جگہوں پر مخصوص ڈرون اسپاٹ اسپرے کریں اور ماہر زراعت سے تصدیق کریں۔';
  }
  return 'فصل پر بیماری یا کیڑوں کا دباؤ نمایاں ہے۔ لیبل کے مطابق منظور شدہ دوا کا کم ہوا میں ڈرون اسپرے کریں۔';
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ur') {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const setLang = useCallback((nextLang) => {
    const normalized = nextLang === 'ur' ? 'ur' : 'en';
    setLangState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
      document.documentElement.lang = normalized;
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'en' ? 'ur' : 'en';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
        document.documentElement.lang = next;
      } catch {
        // Ignore storage access issues
      }
      return next;
    });
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isUrdu: lang === 'ur',
        dir: lang === 'ur' ? 'rtl' : 'ltr',
        setLang,
        toggleLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
