'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  MapPin,
  Wind,
  ScanLine,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Check,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';

const STATUS_BADGE = {
  pending: 'bg-warning-container text-on-warning-container border-warning/40',
  confirmed: 'bg-blue-50 text-blue-800 border-blue-300',
  completed: 'bg-success-container text-on-success-container border-forest-green/40',
  cancelled: 'bg-light-error-container text-light-on-error-container border-light-error/40',
};

export default function AdminPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    if (!loading && user) {
      const isAdmin =
        user.role === 'admin' ||
        String(user.email || '').toLowerCase() === 'usmanshabal12@gmail.com';
      if (!isAdmin) {
        router.replace('/dashboard');
        return;
      }

      fetch('/api/admin/overview', { cache: 'no-store' })
        .then(async (res) => {
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || 'Access denied');
          setData(json);
        })
        .catch((err) => setError(err.message));
    }
  }, [user, loading, router]);

  async function handleBookingStatus(bookingId, status) {
    setUpdatingId(bookingId);
    setError('');
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update booking');

      setData((prev) => {
        if (!prev) return prev;
        const updatedBookings = (prev.bookings || []).map((b) =>
          b.id === bookingId ? { ...b, status } : b
        );
        const pendingBookings = updatedBookings.filter((b) => b.status === 'pending').length;
        return {
          ...prev,
          stats: {
            ...prev.stats,
            pendingBookings,
          },
          bookings: updatedBookings,
        };
      });
    } catch (err) {
      setError(err.message || 'Could not update booking status');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between border-b border-light-outline-variant pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-forest-green font-label text-label-sm">
            <ShieldAlert className="w-4 h-4" />
            <span>SYSTEM ADMINISTRATOR</span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface mt-1">
            SUA Platform Admin Console
          </h1>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-light-error-container text-light-on-error-container p-4 border border-light-error">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Global Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4">
              <div className="flex items-center gap-2 text-light-on-surface-variant text-label-sm">
                <Users className="w-4 h-4 text-forest-green" />
                <span>Registered Users</span>
              </div>
              <div className="font-headline text-headline-md mt-2">{data.stats.totalUsers}</div>
            </div>
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4">
              <div className="flex items-center gap-2 text-light-on-surface-variant text-label-sm">
                <MapPin className="w-4 h-4 text-forest-green" />
                <span>Total Fields</span>
              </div>
              <div className="font-headline text-headline-md mt-2">{data.stats.totalFields}</div>
            </div>
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4">
              <div className="flex items-center gap-2 text-light-on-surface-variant text-label-sm">
                <Wind className="w-4 h-4 text-forest-green" />
                <span>Total Spray Missions</span>
              </div>
              <div className="font-headline text-headline-md mt-2">{data.stats.totalMissions}</div>
            </div>
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4">
              <div className="flex items-center gap-2 text-light-on-surface-variant text-label-sm">
                <ScanLine className="w-4 h-4 text-forest-green" />
                <span>Total Vision Scans</span>
              </div>
              <div className="font-headline text-headline-md mt-2">{data.stats.totalScans}</div>
            </div>
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 text-light-on-surface-variant text-label-sm">
                <CalendarCheck className="w-4 h-4 text-forest-green" />
                <span>Drone Bookings</span>
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="font-headline text-headline-md">
                  {data.stats.totalBookings || 0}
                </span>
                {data.stats.pendingBookings > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-label bg-warning-container text-on-warning-container border border-warning/40">
                    {data.stats.pendingBookings} pending
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Drone Spray Bookings Management Table */}
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-headline text-title-md">
                <CalendarCheck className="w-5 h-5 text-forest-green" />
                <span>Drone Spray Bookings</span>
              </div>
              <span className="font-mono text-xs text-light-outline">
                {(data.bookings || []).length} total requests
              </span>
            </div>

            {!data.bookings || data.bookings.length === 0 ? (
              <div className="p-6 text-center text-sm text-light-on-surface-variant">
                No drone spray service bookings have been submitted yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container text-light-on-surface-variant">
                    <th className="p-3">Farmer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Field / Crop</th>
                    <th className="p-3">Acres</th>
                    <th className="p-3">Date &amp; Slot</th>
                    <th className="p-3">Est. Cost</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.map((b) => {
                    const badgeCls =
                      STATUS_BADGE[b.status] ||
                      'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant';
                    const busy = updatingId === b.id;
                    return (
                      <tr key={b.id} className="border-b border-light-outline-variant align-top">
                        <td className="p-3">
                          <div className="font-medium text-light-on-surface">{b.farmerName}</div>
                          <div className="font-mono text-xs text-light-outline">{b.farmerEmail}</div>
                        </td>
                        <td className="p-3 font-mono text-xs whitespace-nowrap">{b.contactPhone}</td>
                        <td className="p-3">
                          <div className="font-medium">{b.fieldName}</div>
                          <div className="text-xs text-light-outline">{b.cropType}</div>
                          {b.notes && (
                            <div className="text-xs text-light-on-surface-variant mt-1 max-w-[200px] truncate" title={b.notes}>
                              {b.notes}
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono whitespace-nowrap">{b.acres} ac</td>
                        <td className="p-3 whitespace-nowrap">
                          <div className="font-mono text-xs font-medium">{b.preferredDate}</div>
                          <div className="text-xs text-light-outline">{b.timeSlot}</div>
                        </td>
                        <td className="p-3 font-mono font-semibold text-forest-green whitespace-nowrap">
                          PKR {Number(b.estimatedCost || 0).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${badgeCls}`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={busy || b.status === 'confirmed' || b.status === 'completed'}
                              onClick={() => handleBookingStatus(b.id, 'confirmed')}
                              className="px-2.5 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 text-xs font-label inline-flex items-center gap-1 disabled:opacity-40"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy || b.status === 'completed'}
                              onClick={() => handleBookingStatus(b.id, 'completed')}
                              className="px-2.5 py-1.5 rounded-md bg-forest-green text-white hover:bg-slate-dark text-xs font-label inline-flex items-center gap-1 disabled:opacity-40"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Complete</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy || b.status === 'cancelled'}
                              onClick={() => handleBookingStatus(b.id, 'cancelled')}
                              className="px-2.5 py-1.5 rounded-md border border-light-error text-light-error hover:bg-light-error-container text-xs font-label inline-flex items-center gap-1 disabled:opacity-40"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Registered Users Table */}
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
            <div className="p-4 border-b border-light-outline-variant font-headline text-title-md">
              Registered Farmers &amp; Operators
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container text-light-on-surface-variant">
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Farm Name</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className="border-b border-light-outline-variant">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3 font-mono text-xs">{u.email}</td>
                    <td className="p-3">{u.farmName}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${u.role === 'admin'
                          ? 'bg-success-container text-on-success-container border border-forest-green'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                          }`}
                      >
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-xs text-light-outline">
                      {new Date(u.createdAt).toLocaleDateString('en-PK')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AppShell>
  );
}
