'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  ClipboardList,
  Tags,
  Settings,
  ArrowLeft,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
  EyeOff,
  X,
  Lock,
  ArrowRight,
  AlertCircle,
  FileCheck2,
} from 'lucide-react';
import {
  ApiError,
  getAdminAspirations,
  getAdminSession,
  updateAspiration,
  categories,
  statuses,
  statusLabels,
  type Aspiration,
  type Status,
} from '@/lib/api';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<Aspiration[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [search, setSearch] = useState('');

  // Selected item for detail side-drawer
  const [selectedItem, setSelectedItem] = useState<Aspiration | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<Status>('baru');
  const [drawerNote, setDrawerNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Toast handler
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const admin = await getAdminSession();
      if (!admin) {
        router.push('/admin/login');
        return;
      }

      const result = await getAdminAspirations();
      setData(result);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/admin/login');
        return;
      }
      const msg = err instanceof Error ? err.message : 'Gagal memuat data aspirasi admin.';
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // Close drawer on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedItem) setSelectedItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);

  const stats = useMemo(() => {
    const counts: { Total: number } & Record<Status, number> = {
      Total: data.length,
      baru: 0,
      diproses: 0,
      ditindaklanjuti: 0,
      ditolak: 0,
      disembunyikan: 0,
    };
    data.forEach((item) => {
      if (counts[item.status] !== undefined) {
        counts[item.status]++;
      }
    });
    return counts;
  }, [data]);

  // Filtered list
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      const matchCat = categoryFilter === 'Semua' || item.kategori === categoryFilter;

      const q = search.toLowerCase();
      const matchQuery =
        !q ||
        (item.judul && item.judul.toLowerCase().includes(q)) ||
        (item.isi && item.isi.toLowerCase().includes(q)) ||
        (item.nama && item.nama.toLowerCase().includes(q)) ||
        (item.npm && item.npm.toLowerCase().includes(q));

      return matchStatus && matchCat && matchQuery;
    });
  }, [data, statusFilter, categoryFilter, search]);

  const openDrawer = (item: Aspiration) => {
    setSelectedItem(item);
    setDrawerStatus(item.status);
    setDrawerNote(item.tindak_lanjuti || '');
  };

  const handleUpdate = async (statusOverride?: Status) => {
    if (!selectedItem) return;
    setSaving(true);
    const targetStatus = statusOverride || drawerStatus;

    try {
      await updateAspiration(selectedItem.id, {
        status: targetStatus,
        tindak_lanjuti: drawerNote.trim() || null,
      });

      showToast(`Aspirasi berhasil diperbarui: status "${statusLabels[targetStatus]}"`);
      setSelectedItem(null);
      fetchAdminData();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/admin/login');
        return;
      }
      console.error('Update failed:', err);
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui status aspirasi.';
      showToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (s: Status) => {
    switch (s) {
      case 'baru':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-300',
          icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
          label: 'Menunggu',
        };
      case 'diproses':
        return {
          bg: 'bg-blue-50 text-blue-800 border-blue-300',
          icon: <RotateCcw className="w-3.5 h-3.5 text-brand" />,
          label: 'Diproses',
        };
      case 'ditindaklanjuti':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
          label: 'Ditindaklanjuti',
        };
      case 'ditolak':
        return {
          bg: 'bg-red-50 text-red-800 border-red-300',
          icon: <XCircle className="w-3.5 h-3.5 text-red-600" />,
          label: 'Ditolak',
        };
      case 'disembunyikan':
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          icon: <EyeOff className="w-3.5 h-3.5 text-slate-500" />,
          label: 'Disembunyikan',
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-800 border-slate-300',
          icon: null,
          label: s,
        };
    }
  };

  return (
    <div className="admin-shell grid min-h-screen lg:grid-cols-[260px_minmax(0,1fr)] bg-paper">
      {/* 1. UPGRADED DESKTOP SIDEBAR WITH GRADIENT & ICONS */}
      <aside className="sidebar bg-gradient-to-b from-[#0f172a] via-[#111827] to-[#1e1b4b] text-white p-5 lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between hidden lg:flex shadow-xl border-r border-slate-800">
        <div>
          <div className="mb-8">
            <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">PORTAL ADMINISTRATOR</span>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand"></span>
              <span>ASIKK Admin</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">Sistem Moderasi Aspirasi Mahasiswa UTY</p>
          </div>

          <nav className="space-y-1.5" aria-label="Navigasi admin">
            <Link
              href="/admin/aspirasi"
              className="active flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white bg-brand shadow-md ring-1 ring-white/10 transition-all"
            >
              <LayoutDashboard className="w-4 h-4 mr-3 text-white" />
              <span>Dashboard Overview</span>
            </Link>

            <Link
              href="/admin/kelola"
              className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all"
            >
              <div className="flex items-center">
                <ClipboardList className="w-4 h-4 mr-3 text-slate-400" />
                <span>Kelola Aspirasi</span>
              </div>
              {stats.baru > 0 && (
                <span className="rounded-full bg-warning px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  {stats.baru}
                </span>
              )}
            </Link>

            <Link
              href="/admin/kategori"
              className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all"
            >
              <Tags className="w-4 h-4 mr-3 text-slate-400" />
              <span>Kategori &amp; Laporan</span>
            </Link>

            <span className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed">
              <Settings className="w-4 h-4 mr-3 text-slate-600" />
              <span>Pengaturan Sistem</span>
            </span>
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke portal mahasiswa</span>
          </Link>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <main className="min-w-0 space-y-6 p-4 md:p-6 lg:p-8 pb-24 lg:pb-8">
        {/* Toast */}
        {toastMsg && (
          <div role="status" aria-live="polite" className="toast">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-line rounded-xl p-6 shadow-sm no-print">
          <div>
            <span className="text-xs font-semibold text-brand tracking-wider uppercase">Ringkasan Moderasi</span>
            <h1 className="text-2xl font-bold text-ink mt-0.5">Dashboard Overview</h1>
            <p className="text-sm text-slate-600 mt-1">
              Pantau antrean aspirasi mahasiswa dan prioritaskan verifikasi serta penanganan.
            </p>
          </div>
          <button
            onClick={fetchAdminData}
            className="min-h-[44px] px-4 border border-line rounded-lg text-sm text-slate-700 hover:bg-slate-50 font-medium focus-ring transition flex items-center gap-2 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang Data</span>
          </button>
        </header>

        {/* 4 STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-sm space-y-1 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Menunggu</span>
              </span>
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping"></span>
            </div>
            <p className="text-3xl font-extrabold text-amber-900 mt-1">{stats.baru}</p>
            <p className="text-[11px] text-amber-700">Antrean masuk perlu ditinjau</p>
          </div>

          <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm space-y-1 transition-all duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold text-brand uppercase tracking-wider flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-brand" />
              <span>Diproses</span>
            </span>
            <p className="text-3xl font-extrabold text-blue-900 mt-1">{stats.diproses}</p>
            <p className="text-[11px] text-blue-700">Dalam pembahasan unit kerja</p>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-sm space-y-1 transition-all duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ditindaklanjuti</span>
            </span>
            <p className="text-3xl font-extrabold text-emerald-900 mt-1">{stats.ditindaklanjuti}</p>
            <p className="text-[11px] text-emerald-700">Selesai & tampil di feed publik</p>
          </div>

          <div className="bg-white border border-red-200 rounded-xl p-5 shadow-sm space-y-1 transition-all duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold text-red-800 uppercase tracking-wider flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5 text-red-600" />
              <span>Ditolak</span>
            </span>
            <p className="text-3xl font-extrabold text-red-900 mt-1">{stats.ditolak}</p>
            <p className="text-[11px] text-red-700">Tidak memenuhi kriteria / duplikat</p>
          </div>
        </div>

        {/* Toolbar & Filter Tabs */}
        <div className="bg-white border border-line rounded-xl p-5 shadow-sm space-y-4 no-print">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <label htmlFor="adminSearch" className="sr-only">Cari Aspirasi atau Mahasiswa</label>
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                id="adminSearch"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kata kunci judul, isi, nama, atau NPM..."
                className="input-field pl-10 focus-ring text-sm"
              />
            </div>

            <div className="w-full md:w-56">
              <label htmlFor="adminCat" className="sr-only">Filter Kategori</label>
              <select
                id="adminCat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="select-field focus-ring text-sm"
              >
                <option value="Semua">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap gap-2 border-t border-line pt-3 items-center">
            <span className="text-xs font-semibold text-slate-500 mr-1">Status:</span>
            <button
              onClick={() => setStatusFilter('Semua')}
              className={`min-h-[36px] px-3.5 text-xs rounded-lg font-semibold transition-all focus-ring ${
                statusFilter === 'Semua' ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua ({data.length})
            </button>
            {statuses.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3.5 text-xs rounded-lg font-semibold transition-all focus-ring ${
                  statusFilter === st ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {statusLabels[st]} ({stats[st] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div role="alert" className="p-4 border border-rust bg-red-50 text-rust rounded-xl text-sm font-medium flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rust shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* MAIN DATA TABLE / CARD LIST */}
        {loading ? (
          <div className="bg-white border border-line rounded-xl p-6 space-y-4" aria-busy="true" aria-label="Memuat data aspirasi">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 skeleton w-full rounded-lg" />
            ))}
          </div>
        ) : filteredData.length === 0 ? (
          <div className="bg-white border border-line rounded-xl p-12 text-center text-slate-600 shadow-sm">
            <FileCheck2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-base font-bold text-ink mb-1">Tidak ada data aspirasi ditemukan.</p>
            <p className="text-xs text-slate-500">Sesuaikan kata kunci pencarian atau ganti filter status untuk melihat data lainnya.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block bg-white border border-line rounded-xl shadow-sm overflow-hidden">
              <div className="table-scroll">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line bg-slate-50 text-xs font-bold text-slate-700 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Tanggal</th>
                      <th className="py-3.5 px-4">Pengirim (Privat)</th>
                      <th className="py-3.5 px-4">Kategori</th>
                      <th className="py-3.5 px-4">Judul Aspirasi</th>
                      <th className="py-3.5 px-4">Status Moderasi</th>
                      <th className="py-3.5 px-4 text-right no-print">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredData.map((item) => {
                      const badge = getStatusBadge(item.status);
                      const isSelected = selectedItem?.id === item.id;

                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors hover:bg-slate-50/80 ${
                            isSelected ? 'bg-blue-50/60 ring-1 ring-inset ring-brand/30' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {new Date(item.created_at).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-ink block leading-snug">{item.nama || '-'}</span>
                            <span className="text-[11px] text-slate-500 font-mono">{item.npm || '-'}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                              {item.kategori}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 max-w-sm">
                            <span className="font-semibold text-ink line-clamp-1 block">{item.judul}</span>
                            <span className="text-xs text-slate-500 line-clamp-1 block mt-0.5">{item.isi}</span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${badge.bg}`}>
                              {badge.icon}
                              <span>{badge.label}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap no-print">
                            <button
                              onClick={() => openDrawer(item)}
                              className="min-h-[38px] px-3.5 bg-brand text-white rounded-lg text-xs font-semibold hover:bg-blue-800 transition-all focus-ring shadow-sm inline-flex items-center gap-1.5"
                            >
                              <span>Detail &amp; Moderasi</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card List View */}
            <div className="block md:hidden space-y-3 no-print">
              {filteredData.map((item) => {
                const badge = getStatusBadge(item.status);

                return (
                  <div key={item.id} className="bg-white border border-line rounded-xl p-4 shadow-sm space-y-3">
                    <div className="flex justify-between items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold border ${badge.bg}`}>
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(item.created_at).toLocaleDateString('id-ID')}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-semibold text-brand uppercase tracking-wider block">{item.kategori}</span>
                      <h2 className="font-bold text-sm text-ink mt-0.5">{item.judul}</h2>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-1">{item.isi}</p>
                    </div>

                    <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-line flex justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Pengirim</span>
                        <span className="font-medium text-ink">{item.nama || '-'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">NPM</span>
                        <span className="font-mono text-ink">{item.npm || '-'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => openDrawer(item)}
                      className="w-full min-h-[44px] bg-brand text-white rounded-lg text-xs font-bold hover:bg-blue-800 transition focus-ring"
                    >
                      Detail &amp; Moderasi
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* SIDE-DRAWER PANEL FOR DETAIL & MODERATION */}
        <AnimatePresence>
          {selectedItem && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="drawer-title"
              className="fixed inset-0 z-50 overflow-hidden no-print"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="absolute inset-0 bg-ink/50 backdrop-blur-sm will-change-opacity"
                onClick={() => setSelectedItem(null)}
                aria-hidden="true"
              />

              <div className="absolute inset-y-0 right-0 max-w-full flex w-full sm:w-auto pl-0 sm:pl-10 pointer-events-none">
                <motion.div
                  initial={{ opacity: 0, x: 40, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.97 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="pointer-events-auto w-screen max-w-xl bg-white shadow-2xl flex flex-col border-l border-line will-change-transform will-change-opacity"
                >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-slate-50/80">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold text-brand uppercase tracking-wider block">Panel Moderasi Resmi</span>
                    <h2 id="drawer-title" className="text-lg font-bold text-ink">Detail &amp; Keputusan Aspirasi</h2>
                  </div>
                  <button
                    onClick={() => setSelectedItem(null)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-ink text-xl font-bold rounded-lg hover:bg-slate-200 transition focus-ring"
                    aria-label="Tutup Panel Drawer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* PII Section */}
                  <div className="bg-slate-50 border border-line rounded-xl p-4 text-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <div className="flex items-center gap-1.5 font-bold text-ink">
                        <Lock className="w-4 h-4 text-brand" />
                        <span>Identitas Mahasiswa (Privat Admin Only)</span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-blue-100 text-brand rounded">
                        Terenkripsi RLS
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-slate-500 block text-[11px]">Nama Lengkap:</span>
                        <span className="font-bold text-ink text-sm mt-0.5 block">{selectedItem.nama || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[11px]">NPM Mahasiswa:</span>
                        <span className="font-bold text-ink text-sm font-mono mt-0.5 block">{selectedItem.npm || '-'}</span>
                      </div>
                    </div>

                    <div className="border-t border-line pt-2 text-[11px] text-slate-500 flex justify-between">
                      <span>Waktu Kirim:</span>
                      <span className="font-medium text-slate-700">
                        {new Date(selectedItem.created_at).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Content Section */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md border border-slate-200">
                        Topik: {selectedItem.kategori}
                      </span>
                      {(() => {
                        const b = getStatusBadge(selectedItem.status);
                        return (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border font-semibold ${b.bg}`}>
                            {b.icon}
                            <span>{b.label}</span>
                          </span>
                        );
                      })()}
                    </div>

                    <h3 className="text-lg font-bold text-ink leading-snug">
                      {selectedItem.judul}
                    </h3>

                    <div className="text-sm text-slate-800 p-4 border border-line rounded-xl bg-slate-50/50 leading-relaxed whitespace-pre-line font-sans">
                      {selectedItem.isi}
                    </div>
                  </div>

                  {/* Moderation Controls */}
                  <div className="border-t border-line pt-5 space-y-4">
                    <div>
                      <label htmlFor="drawerStatusSelect" className="block text-xs font-bold mb-1.5 text-ink">
                        Pilih Status Moderasi Baru <span className="text-rust">*</span>
                      </label>
                      <select
                        id="drawerStatusSelect"
                        value={drawerStatus}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (statuses.includes(val as Status)) setDrawerStatus(val as Status);
                        }}
                        className="select-field focus-ring font-medium"
                      >
                        {statuses.map((st) => (
                          <option key={st} value={st}>
                            {statusLabels[st]} {st === 'ditindaklanjuti' ? '(Publikasikan ke Feed)' : ''}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                        💡 Catatan: Memilih status <strong>Ditindaklanjuti</strong> akan otomatis mempublikasikan aspirasi ini ke Feed Publik secara 100% anonim.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="drawerNoteInput" className="block text-xs font-bold mb-1.5 text-ink">
                        Catatan Administrator / Tanggapan Resmi Kampus
                      </label>
                      <textarea
                        id="drawerNoteInput"
                        rows={4}
                        value={drawerNote}
                        onChange={(e) => setDrawerNote(e.target.value)}
                        placeholder="Tuliskan respon resmi, klarifikasi pihak kampus, atau unit yang telah menyelesaikan masalah ini..."
                        className="input-field focus-ring text-sm"
                      />
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-line space-y-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Tindakan Cepat:</span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdate('ditindaklanjuti')}
                          disabled={saving}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-md text-xs font-semibold hover:bg-emerald-700 transition focus-ring disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Setujui &amp; Tindaklanjuti</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdate('ditolak')}
                          disabled={saving}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs font-semibold hover:bg-red-700 transition focus-ring disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak Aspirasi</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-line bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="min-h-[44px] py-2 px-5 border border-line rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition focus-ring"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdate()}
                    className="btn-primary py-2 px-6 text-sm focus-ring rounded-lg flex items-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-md"
                  >
                    {saving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>Simpan Perubahan</span>
                    )}
                  </button>
                </div>
                </motion.div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. MOBILE BOTTOM NAVIGATION */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 border-t border-slate-700 bg-ink pb-[env(safe-area-inset-bottom)] no-print"
        aria-label="Navigasi admin mobile"
      >
        <Link
          href="/admin/aspirasi"
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-white font-bold bg-white/10"
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5 text-brand" />
          <span>Overview</span>
        </Link>
        <Link
          href="/admin/kelola"
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-white"
        >
          <ClipboardList className="w-4 h-4 mb-0.5" />
          <span>Kelola</span>
        </Link>
        <Link
          href="/admin/kategori"
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-white"
        >
          <Tags className="w-4 h-4 mb-0.5" />
          <span>Kategori</span>
        </Link>
      </nav>
    </div>
  );
}
