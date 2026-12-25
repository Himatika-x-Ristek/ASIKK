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
  X,
  Lock,
  ArrowRight,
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

export default function AdminKelolaPage() {
  const router = useRouter();
  const [data, setData] = useState<Aspiration[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Default to queue items that need action: "baru" (Menunggu)
  const [statusFilter, setStatusFilter] = useState<string>('baru');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [search, setSearch] = useState('');

  // Selected item for drawer
  const [selectedItem, setSelectedItem] = useState<Aspiration | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<Status>('baru');
  const [drawerNote, setDrawerNote] = useState('');
  const [saving, setSaving] = useState(false);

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
      const msg = err instanceof Error ? err.message : 'Gagal memuat antrean aspirasi.';
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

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
      if (counts[item.status] !== undefined) counts[item.status]++;
    });
    return counts;
  }, [data]);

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

      showToast(`Status aspirasi berhasil diubah ke "${statusLabels[targetStatus]}"`);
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
        return { bg: 'bg-amber-50 text-amber-800 border-amber-300', icon: <Clock className="w-3.5 h-3.5 text-amber-600" />, label: 'Menunggu' };
      case 'diproses':
        return { bg: 'bg-blue-50 text-blue-800 border-blue-300', icon: <RotateCcw className="w-3.5 h-3.5 text-brand" />, label: 'Diproses' };
      case 'ditindaklanjuti':
        return { bg: 'bg-emerald-50 text-emerald-800 border-emerald-300', icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />, label: 'Ditindaklanjuti' };
      case 'ditolak':
        return { bg: 'bg-red-50 text-red-800 border-red-300', icon: <XCircle className="w-3.5 h-3.5 text-red-600" />, label: 'Ditolak' };
      default:
        return { bg: 'bg-slate-100 text-slate-800 border-slate-300', icon: null, label: s };
    }
  };

  return (
    <div className="admin-shell grid min-h-screen lg:grid-cols-[260px_minmax(0,1fr)] bg-paper">
      {/* 1. UPGRADED DESKTOP SIDEBAR WITH GRADIENT */}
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
              className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all"
            >
              <LayoutDashboard className="w-4 h-4 mr-3 text-slate-400" />
              <span>Dashboard Overview</span>
            </Link>

            <Link
              href="/admin/kelola"
              className="active flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white bg-brand shadow-md ring-1 ring-white/10 transition-all"
            >
              <div className="flex items-center">
                <ClipboardList className="w-4 h-4 mr-3 text-white" />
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

      {/* 2. MAIN CONTENT */}
      <main className="min-w-0 space-y-6 p-4 md:p-6 lg:p-8 pb-24 lg:pb-8">
        {toastMsg && (
          <div role="status" aria-live="polite" className="toast">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-line rounded-xl p-6 shadow-sm no-print">
          <div>
            <span className="text-xs font-semibold text-brand tracking-wider uppercase">Antrean Aktif</span>
            <h1 className="text-2xl font-bold text-ink mt-0.5">Kelola &amp; Tanggapi Aspirasi</h1>
            <p className="text-sm text-slate-600 mt-1">
              Fokus pada verifikasi antrean masuk dan perbarui respon tindak lanjut mahasiswa.
            </p>
          </div>
          <button
            onClick={fetchAdminData}
            className="min-h-[44px] px-4 border border-line rounded-lg text-sm text-slate-700 hover:bg-slate-50 font-medium focus-ring transition flex items-center gap-2 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </header>

        {/* Toolbar */}
        <div className="bg-white border border-line rounded-xl p-5 shadow-sm space-y-4 no-print">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, pengirim, atau NPM..."
                className="input-field pl-10 focus-ring text-sm"
              />
            </div>
            <div className="w-full md:w-56">
              <select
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

          <div className="flex flex-wrap gap-2 border-t border-line pt-3 items-center">
            <span className="text-xs font-semibold text-slate-500 mr-1">Filter Status:</span>
            {['baru', 'diproses', 'ditindaklanjuti', 'ditolak', 'Semua'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] px-3.5 text-xs rounded-lg font-semibold transition-all focus-ring ${
                  statusFilter === st ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {st === 'Semua' ? `Semua (${data.length})` : `${statusLabels[st as Status] || st} (${stats[st as Status] || 0})`}
              </button>
            ))}
          </div>
        </div>

        {/* Content list / table */}
        {loading ? (
          <div className="bg-white border border-line rounded-xl p-6 space-y-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-12 skeleton w-full rounded-lg" />)}
          </div>
        ) : filteredData.length === 0 ? (
          <div className="bg-white border border-line rounded-xl p-12 text-center text-slate-600 shadow-sm">
            <FileCheck2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-base font-bold text-ink">Tidak ada aspirasi pada filter ini.</p>
            <p className="text-xs text-slate-500 mt-1">Gunakan filter status lain atau reset kata kunci pencarian.</p>
          </div>
        ) : (
          <div className="bg-white border border-line rounded-xl shadow-sm overflow-hidden">
            <div className="table-scroll">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-slate-50 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Tanggal</th>
                    <th className="py-3.5 px-4">Nama &amp; NPM (Privat)</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Judul</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredData.map((item) => {
                    const badge = getStatusBadge(item.status);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {new Date(item.created_at).toLocaleDateString('id-ID')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-ink block">{item.nama || '-'}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{item.npm || '-'}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 text-xs bg-slate-100 text-slate-700 rounded border border-slate-200">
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
                            className="min-h-[38px] px-3.5 bg-brand text-white rounded-lg text-xs font-semibold hover:bg-blue-800 transition focus-ring shadow-sm inline-flex items-center gap-1.5"
                          >
                            <span>Buka Moderasi</span>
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
        )}

        {/* SIDE DRAWER */}
        <AnimatePresence>
          {selectedItem && (
            <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-hidden no-print">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="absolute inset-0 bg-ink/50 backdrop-blur-sm will-change-opacity"
                onClick={() => setSelectedItem(null)}
              />
              <div className="absolute inset-y-0 right-0 max-w-full flex w-full sm:w-auto pl-0 sm:pl-10 pointer-events-none">
                <motion.div
                  initial={{ opacity: 0, x: 40, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.97 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="pointer-events-auto w-screen max-w-xl bg-white shadow-2xl flex flex-col border-l border-line will-change-transform will-change-opacity"
                >
                <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-slate-50/80">
                  <div>
                    <span className="text-[11px] font-bold text-brand uppercase tracking-wider block">Panel Moderasi</span>
                    <h2 className="text-lg font-bold text-ink">Kelola Respon Aspirasi</h2>
                  </div>
                  <button onClick={() => setSelectedItem(null)} className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-ink rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  <div className="bg-slate-50 border border-line rounded-xl p-4 text-xs space-y-2">
                    <p className="font-bold text-ink flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-brand" />
                      <span>Identitas Mahasiswa Pengirim (Privat)</span>
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div><span className="text-slate-500 block">Nama:</span><span className="font-bold text-ink text-sm">{selectedItem.nama || '-'}</span></div>
                      <div><span className="text-slate-500 block">NPM:</span><span className="font-bold text-ink text-sm font-mono">{selectedItem.npm || '-'}</span></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-800 rounded border border-slate-200">{selectedItem.kategori}</span>
                    </div>
                    <h3 className="text-lg font-bold text-ink">{selectedItem.judul}</h3>
                    <div className="text-sm text-slate-800 p-4 border border-line rounded-xl bg-slate-50/50 whitespace-pre-line leading-relaxed">{selectedItem.isi}</div>
                  </div>

                  <div className="border-t border-line pt-5 space-y-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-ink">Perbarui Status</label>
                      <select value={drawerStatus} onChange={(e) => setDrawerStatus(e.target.value as Status)} className="select-field focus-ring font-medium">
                        {statuses.map((st) => <option key={st} value={st}>{statusLabels[st]}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-ink">Tanggapan Resmi Kampus</label>
                      <textarea rows={4} value={drawerNote} onChange={(e) => setDrawerNote(e.target.value)} placeholder="Tuliskan respon resmi..." className="input-field focus-ring text-sm" />
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-line flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleUpdate('ditindaklanjuti')} disabled={saving} className="px-3 py-1.5 bg-emerald-600 text-white rounded-md text-xs font-semibold hover:bg-emerald-700 transition inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Setujui &amp; Publikasikan</span>
                      </button>
                      <button type="button" onClick={() => handleUpdate('ditolak')} disabled={saving} className="px-3 py-1.5 bg-red-600 text-white rounded-md text-xs font-semibold hover:bg-red-700 transition inline-flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Tolak Aspirasi</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-line bg-slate-50">
                  <button type="button" onClick={() => setSelectedItem(null)} className="min-h-[44px] py-2 px-5 border border-line rounded-lg text-sm font-medium hover:bg-slate-100 transition">Batal</button>
                  <button type="button" disabled={saving} onClick={() => handleUpdate()} className="btn-primary py-2 px-6 text-sm rounded-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-md">{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</button>
                </div>
                </motion.div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. MOBILE BOTTOM NAV */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 border-t border-slate-700 bg-ink pb-[env(safe-area-inset-bottom)] no-print">
        <Link href="/admin/aspirasi" className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-white">
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Overview</span>
        </Link>
        <Link href="/admin/kelola" className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-white font-bold bg-white/10">
          <ClipboardList className="w-4 h-4 mb-0.5 text-brand" />
          <span>Kelola</span>
        </Link>
        <Link href="/admin/kategori" className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-white">
          <Tags className="w-4 h-4 mb-0.5" />
          <span>Kategori</span>
        </Link>
      </nav>
    </div>
  );
}
