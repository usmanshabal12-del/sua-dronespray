'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Users, MapPin, Wind, ScanLine } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';

export default function AdminPage() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!loading && user) {
            const isAdmin =
                user.role === 'admin' ||
                String(user.email || '').toLowerCase() === 'usmanshabal12@gmail.com';
            if (!isAdmin) {
                router.replace('/dashboard');
                return;
            }

            fetch('/api/admin/overview')
                .then(async (res) => {
                    const json = await res.json();
                    if (!res.ok) throw new Error(json.error || 'Access denied');
                    setData(json);
                })
                .catch((err) => setError(err.message));
        }
    }, [user, loading, router]);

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
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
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
                    </div>

                    {/* Registered Users Table */}
                    <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
                        <div className="p-4 border-b border-light-outline-variant font-headline text-title-md">
                            Registered Farmers & Operators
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