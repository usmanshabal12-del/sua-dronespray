'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Camera,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  Wind,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from '@/components/AppShell';
import { ScanOverlay } from '@/components/MotionPrimitives';
import { FadeIn } from '@/components/MotionVisuals';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage, getFallbackUrduScanAdvice } from '@/context/LanguageContext';
import { CROP_TYPES } from '@/lib/constants';

/**
 * Compresses an uploaded image file via HTML5 Canvas:
 * - Scales longest dimension to max 1280px (preserves aspect ratio for portrait & landscape photos)
 * - Encodes as JPEG starting at quality 0.82 (steps down if > 450KB for fast mobile uploads)
 */
async function compressImageToCanvas(file) {
  const MAX_DIMENSION = 1280;
  const TARGET_MAX_BYTES = 450 * 1024;

  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file. Please select a valid photo.'));
      el.src = imgUrl;
    });

    const longestSide = Math.max(img.width, img.height);
    const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas unavailable for image compression.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let blob = null;

    while (quality >= 0.45) {
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      );
      if (blob && blob.size <= TARGET_MAX_BYTES) break;
      quality = Number((quality - 0.1).toFixed(2));
    }

    if (!blob) {
      throw new Error('Failed to compress image.');
    }

    const compressedFile = new File(
      [blob],
      (file.name || 'crop-leaf').replace(/\.[^.]+$/, '') + '.jpg',
      { type: 'image/jpeg' }
    );

    return {
      file: compressedFile,
      previewUrl: URL.createObjectURL(blob),
      originalKb: Math.round(file.size / 1024),
      compressedKb: Math.round(blob.size / 1024),
      dimensions: `${width}×${height}`,
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

function StrategyBadge({ strategy, isUrdu }) {
  if (strategy === 'spot_spray') {
    return (
      <span className="inline-flex px-3 py-1 rounded-full bg-warning-container text-on-warning-container border border-warning/40 font-label text-label-sm">
        {isUrdu ? 'حکمت عملی: اسپاٹ اسپرے' : 'Strategy: Spot Spray'}
      </span>
    );
  }
  if (strategy === 'full_field') {
    return (
      <span className="inline-flex px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container border border-light-error/40 font-label text-label-sm">
        {isUrdu ? 'حکمت عملی: پورے کھیت پر اسپرے' : 'Strategy: Full-Field Spray'}
      </span>
    );
  }
  return (
    <span className="inline-flex px-3 py-1 rounded-full bg-success-container text-on-success-container border border-forest-green/40 font-label text-label-sm">
      {isUrdu ? 'حکمت عملی: اسپرے کی ضرورت نہیں' : 'Strategy: No Spray Needed'}
    </span>
  );
}

export default function CropScannerPage() {
  const { user, setAiUsage } = useAuth();
  const { isUrdu } = useLanguage();
  const fileInputRef = useRef(null);

  const [fields, setFields] = useState([]);
  const [selectedFieldId, setSelectedFieldId] = useState('');
  const [cropType, setCropType] = useState('Wheat');

  const [compressed, setCompressed] = useState(null);
  const [compressing, setCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [feedbackSaving, setFeedbackSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (compressed?.previewUrl) {
        URL.revokeObjectURL(compressed.previewUrl);
      }
    };
  }, [compressed?.previewUrl]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/fields', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { fields: [] }))
      .then((data) => {
        const list = data.fields || [];
        setFields(list);
        if (list.length > 0) {
          setSelectedFieldId(list[0]._id);
          setCropType(list[0].cropType || 'Wheat');
        }
      })
      .catch(() => {});
  }, [user]);

  async function processSelectedFile(rawFile) {
    if (!rawFile) return;

    setError('');
    setScanResult(null);
    setCompressing(true);

    try {
      const hasImageMime = rawFile.type && rawFile.type.startsWith('image/');
      const hasImageExt = /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(rawFile.name || '');
      if (!hasImageMime && !hasImageExt) {
        throw new Error('Please choose a valid leaf or crop image (JPG, PNG, WEBP).');
      }
      const processed = await compressImageToCanvas(rawFile);
      setCompressed((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return processed;
      });
    } catch (err) {
      setError(err.message || 'Image compression failed');
    } finally {
      setCompressing(false);
    }
  }

  async function handleFileSelect(e) {
    const rawFile = e.target.files?.[0];
    // Reset input value so re-selecting the same photo always triggers onChange
    e.target.value = '';
    await processSelectedFile(rawFile);
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  async function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    await processSelectedFile(droppedFile);
  }

  async function handleAnalyze() {
    if (!compressed?.file) {
      setError(
        isUrdu
          ? 'براہ کرم پہلے پتے کی تصویر اپ لوڈ کریں۔'
          : 'Please upload or capture a crop leaf photo first.'
      );
      return;
    }

    setError('');
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('image', compressed.file);
      if (selectedFieldId) formData.append('fieldId', selectedFieldId);
      formData.append('cropType', cropType);

      const res = await fetch('/api/scan', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.aiUsage) setAiUsage(data.aiUsage);
        throw new Error(data.error || 'Vision analysis failed');
      }
      setScanResult(data.scan);
      if (data.aiUsage) setAiUsage(data.aiUsage);
    } catch (err) {
      setError(err.message || 'Could not analyze image');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleFeedback(wasAccurate) {
    if (!scanResult?._id) return;
    setFeedbackSaving(true);
    try {
      const res = await fetch(`/api/scan/${scanResult._id}/feedback`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wasAccurate }),
      });
      const data = await res.json();
      if (res.ok && data.scan) {
        setScanResult(data.scan);
      }
    } finally {
      setFeedbackSaving(false);
    }
  }

  function resetPhoto() {
    setCompressed(null);
    setScanResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const isLowConfidence = scanResult && Number(scanResult.confidence) < 0.6;
  const resolvedUrduAdvice = scanResult
    ? scanResult.urduAdvice?.trim() || getFallbackUrduScanAdvice(scanResult)
    : '';

  return (
    <AppShell>
      {/* Header */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
      >
        <div className="flex flex-col gap-1">
          <h1
            className={
              isUrdu
                ? 'urdu-text text-2xl sm:text-3xl font-bold text-light-on-surface'
                : 'font-headline text-headline-lg text-light-on-surface'
            }
          >
            {isUrdu ? 'فصل بیماری وژن اسکینر' : 'Crop Stress Vision Scanner'}
          </h1>
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu
              ? 'پتے کی تصویر اپ لوڈ کریں اور جیمنی 3.5 فلیش لائٹ AI سے بیماری کی تشخیص، اسپرے حکمت عملی اور اردو مشورہ حاصل کریں۔'
              : 'Capture or upload a leaf photo for Gemini 3.5 Flash Lite disease detection, spray strategy, and Urdu guidance.'}
          </p>
        </div>

        <span className="inline-flex self-start items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm border border-light-outline-variant">
          <Sparkles className="w-4 h-4 text-forest-green" aria-hidden="true" />
          <span>Gemini 3.5 Flash Lite Vision</span>
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 p-gutter-md flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="font-body text-body-md">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Upload, Compression & Context */}
        <section
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md"
        >
          <h2 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
            {isUrdu ? 'پتے کا نمونہ اپ لوڈ کریں' : 'Leaf Sample Upload'}
          </h2>

          {/* Field & Crop Context */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {isUrdu ? 'کھیت (اختیاری)' : 'Field (Optional)'}
              </span>
              <select
                value={selectedFieldId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedFieldId(id);
                  const found = fields.find((f) => f._id === id);
                  if (found) setCropType(found.cropType);
                }}
                className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
              >
                <option value="">{isUrdu ? 'عمومی نمونہ' : 'General Sample'}</option>
                {fields.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {isUrdu ? 'فصل کی قسم' : 'Crop Type'}
              </span>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none text-body-md"
              >
                {CROP_TYPES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Preview or Upload Box */}
          {compressed?.previewUrl ? (
            <div className="flex flex-col gap-2">
              <div className="relative rounded-lg overflow-hidden border border-light-outline-variant bg-slate-dark">
                <img
                  src={compressed.previewUrl}
                  alt="Compressed crop leaf sample preview"
                  className="w-full h-60 object-cover"
                />
                <AnimatePresence>
                  {analyzing && (
                    <ScanOverlay
                      active={analyzing}
                      label={isUrdu ? 'جیمنی AI اسکیننگ...' : 'GEMINI AI SCANNING...'}
                    />
                  )}
                </AnimatePresence>
                <div
                  dir="ltr"
                  className="absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-dark/90 text-white font-mono text-label-sm tabular-nums"
                >
                  <span className="w-2 h-2 rounded-full bg-dark-primary" />
                  <span>
                    {compressed.dimensions} • {compressed.compressedKb} KB
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-label-sm text-light-outline font-mono tabular-nums">
                <span dir="ltr">
                  {compressed.originalKb} KB → {compressed.compressedKb} KB (max 1280px)
                </span>
                <button
                  type="button"
                  onClick={resetPhoto}
                  className="text-light-error hover:underline font-label inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isUrdu ? 'دوبارہ تصویر لیں' : 'Retake'}
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="leaf-photo-input"
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-lg p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm cursor-pointer transition-colors min-h-[220px] select-none ${
                isDragging
                  ? 'border-forest-green bg-success-container/30'
                  : 'border-light-outline-variant hover:border-forest-green bg-light-surface-container-low'
              }`}
            >
              <input
                id="leaf-photo-input"
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="sr-only"
              />
              <div className="w-14 h-14 rounded-full bg-light-primary-container text-forest-green flex items-center justify-center">
                {compressing ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <Camera className="w-7 h-7" aria-hidden="true" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-lg text-light-on-surface">
                  {compressing
                    ? isUrdu
                      ? 'تصویر کمپریس ہو رہی ہے...'
                      : 'Compressing via HTML5 Canvas...'
                    : isDragging
                    ? isUrdu
                      ? 'تصویر یہاں چھوڑیں'
                      : 'Drop Leaf Photo Here'
                    : isUrdu
                    ? 'گیلری، کیمرہ یا فائل سے پتے کی تصویر منتخب کریں'
                    : 'Upload or Capture Leaf Photo'}
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant">
                  {isUrdu
                    ? 'گیلری سے منتخب کریں یا نئی تصویر کھینچیں • خودکار کمپریشن (max 1280px)'
                    : 'Tap for Gallery, Camera, or Files • Drag & drop on desktop • Auto-compressed (max 1280px JPEG)'}
                </span>
              </div>
            </label>
          )}

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAnalyze}
            disabled={!compressed?.file || analyzing || compressing}
            className="w-full min-h-[48px] rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {analyzing ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            )}
            <span>
              {analyzing
                ? isUrdu
                  ? 'تصویر کا AI تجزیہ ہو رہا ہے...'
                  : 'Uploading & Diagnosing Leaf...'
                : isUrdu
                ? 'AI فصل اسکین چلائیں'
                : 'Run AI Crop Stress Scan'}
            </span>
          </motion.button>
        </section>

        {/* Right Column: AI Diagnosis, Low-Confidence Gate & Treatment Steps */}
        <section dir={isUrdu ? 'rtl' : 'ltr'} className="lg:col-span-7 flex flex-col gap-gutter-md">
          {!scanResult ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl shadow-card flex flex-col items-center justify-center text-center gap-gutter-md min-h-[360px]">
              <div className="w-16 h-16 rounded-full bg-light-surface-container text-forest-green flex items-center justify-center">
                <Sparkles className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="max-w-md flex flex-col gap-1">
                <h2 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'AI فصل تشخیص کے لیے تیار' : 'Ready for AI Vision Diagnosis'}
                </h2>
                <p className={isUrdu ? 'urdu-text text-sm text-light-on-surface-variant' : 'font-body text-body-md text-light-on-surface-variant'}>
                  {isUrdu
                    ? 'قدرتی روشنی میں متاثرہ پتے کی واضح تصویر اپ لوڈ کریں۔ SUA فوری طور پر بیماری کی شناخت، اعتماد کی شرح، ڈرون اسپرے کی حکمت عملی اور اردو مشورہ فراہم کرے گا۔'
                    : 'Upload a close-up photo of a symptomatic leaf in natural daylight. SUA will identify the stress, score confidence, recommend spot vs. full-field drone spraying, and generate Urdu instructions.'}
                </p>
              </div>
            </div>
          ) : (
            <FadeIn
              key={scanResult._id || 'scan-result'}
              delay={0.05}
              y={24}
              className="flex flex-col gap-gutter-md"
            >
              {/* Low Confidence Prompt (< 0.60) */}
              {isLowConfidence && (
                <div className="rounded-xl bg-warning-container text-on-warning-container border-2 border-warning p-gutter-md flex items-start gap-3">
                  <ShieldAlert className="w-6 h-6 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <span className="font-headline text-title-md font-bold">
                      {isUrdu
                        ? 'اعتماد کم ہے — براہ کرم قریب سے اور بہتر روشنی میں دوبارہ تصویر لیں'
                        : 'Low confidence — please retake a closer, well-lit photo'}
                    </span>
                    <p className={isUrdu ? 'urdu-text text-sm' : 'font-body text-body-md'}>
                      {isUrdu
                        ? `AI اعتماد ${(scanResult.confidence * 100).toFixed(0)}% ہے (60% سے کم)۔ کسی بھی اسپرے سے پہلے متاثرہ پتے کے 15–25 سینٹی میٹر قریب سے صاف تصویر لیں۔`
                        : `AI confidence is ${(scanResult.confidence * 100).toFixed(0)}% (below 60% threshold). Hold the camera 15–25 cm from a single affected leaf in steady daylight before acting on any spray plan.`}
                    </p>
                  </div>
                </div>
              )}

              {/* Diagnosis & Confidence Badge Card */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-label text-label-sm tabular-nums ${
                      isLowConfidence
                        ? 'bg-warning-container text-on-warning-container border-warning'
                        : 'bg-success-container text-on-success-container border-forest-green'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {(scanResult.confidence * 100).toFixed(1)}%{' '}
                      {isUrdu ? 'AI اعتماد' : 'AI CONFIDENCE'}
                    </span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant font-label text-label-sm capitalize">
                      {isUrdu ? 'شدت:' : 'Severity:'} {scanResult.severity}
                    </span>
                    <StrategyBadge strategy={scanResult.sprayStrategy} isUrdu={isUrdu} />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    {scanResult.issueName}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {isUrdu ? 'کھیت:' : 'Field:'} {scanResult.fieldName} •{' '}
                    {isUrdu ? 'فصل:' : 'Crop:'} {scanResult.cropType}
                  </p>
                </div>

                {/* Prominent Urdu Advice Box (highlighted extra prominently in Urdu mode) */}
                <div
                  dir="rtl"
                  className={`rounded-lg p-gutter-md border ${
                    isUrdu
                      ? 'bg-success-container/70 border-forest-green text-on-success-container'
                      : 'bg-light-surface-container border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  <span className="block font-label text-label-sm text-forest-green mb-1">
                    زرعی مشورہ (اردو)
                  </span>
                  <p className={`urdu-text ${isUrdu ? 'text-lg font-medium' : 'text-base'}`}>
                    {resolvedUrduAdvice}
                  </p>
                </div>
              </article>

              {/* Treatment Steps Card */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col gap-gutter-md">
                <h3 className={isUrdu ? 'urdu-text text-xl font-bold text-light-on-surface' : 'font-headline text-headline-sm text-light-on-surface'}>
                  {isUrdu ? 'تجویز کردہ ڈرون علاج کے مراحل' : 'Recommended Drone Treatment Steps'}
                </h3>

                <ol dir="ltr" className="flex flex-col gap-3">
                  {(scanResult.treatmentSteps || []).map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant"
                    >
                      <span className="w-8 h-8 rounded-full bg-forest-green text-on-forest-green font-mono text-mono-sm flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <p className="font-body text-body-md text-light-on-surface pt-1">{step}</p>
                    </li>
                  ))}
                </ol>

                {/* Accuracy Feedback + Load Into Spray Planner */}
                <div className="pt-3 border-t border-light-outline-variant flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {isUrdu ? 'کیا یہ تشخیص درست تھی؟' : 'Was this diagnosis accurate?'}
                    </span>
                    <button
                      type="button"
                      disabled={feedbackSaving}
                      onClick={() => handleFeedback(true)}
                      className={`min-h-[40px] px-3.5 rounded-md border font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${
                        scanResult.wasAccurate === true
                          ? 'bg-forest-green text-white border-forest-green'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-forest-green'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>{isUrdu ? 'جی ہاں' : 'Yes'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={feedbackSaving}
                      onClick={() => handleFeedback(false)}
                      className={`min-h-[40px] px-3.5 rounded-md border font-label text-label-sm inline-flex items-center gap-1.5 transition-colors ${
                        scanResult.wasAccurate === false
                          ? 'bg-light-error text-white border-light-error'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-error'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                      <span>{isUrdu ? 'نہیں' : 'No'}</span>
                    </button>
                  </div>

                  <Link
                    href={`/spray-planner?fieldId=${encodeURIComponent(
                      selectedFieldId || ''
                    )}&issue=${encodeURIComponent(scanResult.issueName || '')}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
                  >
                    <Wind className="w-4 h-4" aria-hidden="true" />
                    <span>{isUrdu ? 'اسپرے پلانر میں لوڈ کریں' : 'Load Into Spray Planner'}</span>
                  </Link>
                </div>
              </article>
            </FadeIn>
          )}
        </section>
      </div>
    </AppShell>
  );
}
