'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Wind,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sprout,
  Droplets,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CardListSkeleton } from '@/components/Skeletons';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/components/AuthProvider';
import { useLanguage } from '@/context/LanguageContext';
import {
  PAKISTAN_CITY_PRESETS,
  CROP_TYPES,
  GROWTH_STAGES,
} from '@/lib/constants';

const INITIAL_FORM = {
  name: '',
  cropType: 'Wheat',
  growthStage: 'Stem Elongation / Booting',
  areaAcres: '20',
  locationName: 'Multan, Punjab',
  lat: '30.1575',
  lon: '71.5249',
  droneTankLiters: '30',
  droneModel: 'DJI Agras T40',
};

export default function FieldsPage() {
  const { user } = useAuth();
  const { isUrdu } = useLanguage();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadFields = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/fields', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load fields');
      setFields(data.fields || []);
    } catch (err) {
      setError(err.message || 'Could not load fields');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadFields();
  }, [user, loadFields]);

  function openCreate() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setShowModal(true);
  }

  function openEdit(field) {
    setEditingId(field._id);
    setForm({
      name: field.name || '',
      cropType: field.cropType || 'Wheat',
      growthStage: field.growthStage || GROWTH_STAGES[0],
      areaAcres: String(field.areaAcres ?? 20),
      locationName: field.locationName || '',
      lat: String(field.coordinates?.lat ?? 30.1575),
      lon: String(field.coordinates?.lon ?? 71.5249),
      droneTankLiters: String(field.droneTankLiters ?? 30),
      droneModel: field.droneModel || 'DJI Agras T40',
    });
    setShowModal(true);
  }

  function applyCityPreset(preset) {
    setForm((prev) => ({
      ...prev,
      locationName: preset.name,
      lat: String(preset.lat),
      lon: String(preset.lon),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setBanner('');

    const payload = {
      name: form.name,
      cropType: form.cropType,
      growthStage: form.growthStage,
      areaAcres: Number(form.areaAcres),
      locationName: form.locationName,
      coordinates: {
        lat: Number(form.lat),
        lon: Number(form.lon),
      },
      droneTankLiters: Number(form.droneTankLiters),
      droneModel: form.droneModel,
    };

    try {
      const url = editingId ? `/api/fields/${editingId}` : '/api/fields';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save field');

      setShowModal(false);
      setBanner(
        editingId
          ? isUrdu
            ? 'کھیت کی معلومات محفوظ کر دی گئیں۔'
            : 'Field updated successfully.'
          : isUrdu
          ? 'نیا کھیت آپ کے فارم میں شامل ہو گیا۔'
          : 'New field added to your farm.'
      );
      await loadFields();
    } catch (err) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(fieldId, fieldName) {
    const confirmMsg = isUrdu
      ? `کیا آپ "${fieldName}" کو حذف کرنا چاہتے ہیں؟`
      : `Delete "${fieldName}"? This removes the field from your farm list.`;
    if (!window.confirm(confirmMsg)) {
      return;
    }
    setDeletingId(fieldId);
    setError('');
    setBanner('');
    try {
      const res = await fetch(`/api/fields/${fieldId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setBanner(isUrdu ? `"${fieldName}" حذف کر دیا گیا۔` : `Removed "${fieldName}".`);
      setFields((prev) => prev.filter((f) => f._id !== fieldId));
    } catch (err) {
      setError(err.message || 'Could not delete field');
    } finally {
      setDeletingId(null);
    }
  }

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
            {isUrdu ? 'کھیت اور ڈرون فلیٹ' : 'Fields & Drone Fleet'}
          </h1>
          <p
            className={
              isUrdu
                ? 'urdu-text text-sm text-light-on-surface-variant'
                : 'font-body text-body-md text-light-on-surface-variant'
            }
          >
            {isUrdu
              ? 'اپنے کھیتوں، GPS لوکیشن، فصل کے مرحلے اور ڈرون ٹینک کی گنجائش کا انتظام کریں۔'
              : 'Manage farm blocks, GPS coordinates, crop growth stages, and drone tank capacities.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>{isUrdu ? 'نیا کھیت شامل کریں' : 'Add Farm Field'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-light-error-container text-light-on-error-container border border-light-error/40 p-gutter-md flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-body-md">{error}</span>
        </div>
      )}

      {banner && (
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="rounded-lg bg-success-container text-on-success-container border border-forest-green/40 p-gutter-md flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-body-md font-label">{banner}</span>
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : fields.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={isUrdu ? 'ابھی تک کوئی کھیت شامل نہیں کیا گیا' : 'No farm fields registered yet'}
          description={
            isUrdu
              ? 'پاکستانی شہروں کے فوری GPS آپشنز کے ساتھ اپنا پہلا کھیت شامل کریں اور AI اسپرے پلاننگ شروع کریں۔'
              : 'Add your first field with Pakistan city presets and drone tank size to unlock live weather spray clearance and tank-mix calculations.'
          }
          actionLabel={isUrdu ? 'پہلا کھیت شامل کریں' : 'Add Your First Field'}
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
          {fields.map((field) => (
            <article
              key={field._id}
              dir={isUrdu ? 'rtl' : 'ltr'}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      {field.name}
                    </h2>
                    <div className="flex items-center gap-1 text-body-md text-light-on-surface-variant mt-0.5">
                      <MapPin className="w-4 h-4 text-forest-green shrink-0" aria-hidden="true" />
                      <span>{field.locationName}</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm shrink-0">
                    {field.cropType}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-3">
                    <span className="block font-label text-label-sm text-light-outline">
                      {isUrdu ? 'رقبہ' : 'Field Area'}
                    </span>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {field.areaAcres} {isUrdu ? 'ایکڑ' : 'ac'}
                    </span>
                  </div>
                  <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-3">
                    <span className="block font-label text-label-sm text-light-outline">
                      {isUrdu ? 'ڈرون ٹینک' : 'Drone Tank'}
                    </span>
                    <span className="font-mono text-mono-lg text-forest-green tabular-nums">
                      {field.droneTankLiters} L
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1 text-body-md text-light-on-surface-variant">
                  <div className="flex items-center gap-1.5">
                    <Sprout className="w-4 h-4 text-forest-green shrink-0" aria-hidden="true" />
                    <span>
                      {isUrdu ? 'مرحلہ:' : 'Stage:'} {field.growthStage}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Droplets className="w-4 h-4 text-light-outline shrink-0" aria-hidden="true" />
                    <span>
                      {isUrdu ? 'ڈرون:' : 'Drone:'} {field.droneModel || 'Agricultural Drone'}
                    </span>
                  </div>
                  <div dir="ltr" className="font-mono text-mono-sm text-light-outline tabular-nums">
                    GPS: {Number(field.coordinates?.lat || 0).toFixed(4)},{' '}
                    {Number(field.coordinates?.lon || 0).toFixed(4)}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                <Link
                  href={`/spray-planner?fieldId=${field._id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg"
                >
                  <Wind className="w-4 h-4" aria-hidden="true" />
                  <span>{isUrdu ? 'اسپرے پلان بنائیں' : 'Plan Spray'}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => openEdit(field)}
                  aria-label={`Edit ${field.name}`}
                  className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface transition-colors"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(field._id, field.name)}
                  disabled={deletingId === field._id}
                  aria-label={`Delete ${field.name}`}
                  className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-light-outline-variant bg-light-surface-container-low hover:bg-light-error-container hover:text-light-error text-light-on-surface-variant transition-colors disabled:opacity-50"
                >
                  {deletingId === field._id ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Field Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-dark/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Field' : 'Add Farm Field'}
        >
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="w-full max-w-2xl bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-xl my-auto"
          >
            <div className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                {editingId
                  ? isUrdu
                    ? 'کھیت اور ڈرون کی تفصیل ترمیم کریں'
                    : 'Edit Field & Drone Specs'
                  : isUrdu
                  ? 'نیا کھیت رجسٹر کریں'
                  : 'Register New Farm Field'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="w-10 h-10 rounded-md inline-flex items-center justify-center hover:bg-light-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-gutter-lg flex flex-col gap-gutter-md">
              {/* Quick Pakistan City Presets */}
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {isUrdu ? 'پاکستانی شہروں کے فوری GPS آپشنز' : 'Quick Pakistan City GPS Presets'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PAKISTAN_CITY_PRESETS.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => applyCityPreset(city)}
                      className={`px-2.5 py-1.5 rounded-full text-label-sm font-label border transition-colors ${
                        form.locationName === city.name
                          ? 'bg-forest-green text-white border-forest-green'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-forest-green'
                      }`}
                    >
                      {city.name.split(',')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'کھیت کا نام' : 'Field Name'}
                  </span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Sector B-4 Wheat Block"
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'فصل کی قسم' : 'Crop Type'}
                  </span>
                  <select
                    value={form.cropType}
                    onChange={(e) => setForm({ ...form, cropType: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                  >
                    {CROP_TYPES.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'نمو کا مرحلہ' : 'Growth Stage'}
                  </span>
                  <select
                    value={form.growthStage}
                    onChange={(e) => setForm({ ...form, growthStage: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                  >
                    {GROWTH_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'رقبہ (ایکڑ)' : 'Area (Acres)'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    step="0.5"
                    min="0.5"
                    value={form.areaAcres}
                    onChange={(e) => setForm({ ...form, areaAcres: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'علاقہ / شہر' : 'Location Label'}
                  </span>
                  <input
                    type="text"
                    required
                    value={form.locationName}
                    onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                    placeholder="Multan, Punjab"
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'عرض بلد (Latitude)' : 'Latitude'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    step="0.0001"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'طول بلد (Longitude)' : 'Longitude'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    step="0.0001"
                    value={form.lon}
                    onChange={(e) => setForm({ ...form, lon: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'ڈرون ٹینک گنجائش (لیٹر)' : 'Drone Tank Capacity (Liters)'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    min="5"
                    max="200"
                    value={form.droneTankLiters}
                    onChange={(e) => setForm({ ...form, droneTankLiters: e.target.value })}
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none font-mono tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-lg">
                    {isUrdu ? 'ڈرون ماڈل' : 'Drone Model'}
                  </span>
                  <input
                    type="text"
                    value={form.droneModel}
                    onChange={(e) => setForm({ ...form, droneModel: e.target.value })}
                    placeholder="DJI Agras T40"
                    className="min-h-[44px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant focus:border-forest-green outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-gutter-sm pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] px-5 rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
                >
                  {isUrdu ? 'منسوخ کریں' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-6 rounded-md bg-forest-green text-on-forest-green hover:bg-slate-dark transition-colors font-label text-label-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {editingId
                      ? isUrdu
                        ? 'تبدیلیاں محفوظ کریں'
                        : 'Save Changes'
                      : isUrdu
                      ? 'کھیت محفوظ کریں'
                      : 'Create Field'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
