'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
  LayoutDashboard,
  ClipboardList,
  Tags,
  Settings,
  ArrowLeft,
  RefreshCw,
  Plus,
  Trash2,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  ApiError,
  createCategory,
  deleteCategory,
  getAdminAspirations,
  getAdminSession,
  getCategories,
  statusLabels,
  type Aspiration,
  type Kategori,
} from '@/lib/api';

export default function AdminKategoriPage() {
  const router = useRouter();

  // Category state backed by MySQL `kategori` table
  const [categoriesList, setCategoriesList] = useState<Kategori[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [addingCat, setAddingCat] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Aspiration stats
  const [aspirations, setAspirations] = useState<Aspiration[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [exporting, setExporting] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch categories and aspirations data from PHP/MySQL API
  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const admin = await getAdminSession();
      if (!admin) {
        router.push('/admin/login');
        return;
      }

      const [katData, aspData] = await Promise.all([getCategories(), getAdminAspirations()]);

      setCategoriesList(katData);
      setAspirations(aspData);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/admin/login');
        return;
      }
      const msg = err instanceof Error ? err.message : 'Gagal memuat data kategori & laporan.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Category counts
  const categoryStats = useMemo(() => {
    const stats: Record<string, { total: number; resolved: number; pending: number }> = {};
    categoriesList.forEach((cat) => {
      stats[cat.nama] = { total: 0, resolved: 0, pending: 0 };
    });

    aspirations.forEach((item) => {
      if (!stats[item.kategori]) {
        stats[item.kategori] = { total: 0, resolved: 0, pending: 0 };
      }
      stats[item.kategori].total++;
      if (item.status === 'ditindaklanjuti') {
        stats[item.kategori].resolved++;
      } else if (item.status === 'baru' || item.status === 'diproses') {
        stats[item.kategori].pending++;
      }
    });

    return stats;
  }, [categoriesList, aspirations]);

  // Overall report stats
  const reportSummary = useMemo(() => {
    return {
      total: aspirations.length,
      resolved: aspirations.filter((a) => a.status === 'ditindaklanjuti').length,
      pending: aspirations.filter((a) => a.status === 'baru').length,
      inProgress: aspirations.filter((a) => a.status === 'diproses').length,
      rejected: aspirations.filter((a) => a.status === 'ditolak').length,
    };
  }, [aspirations]);

  // Handle Add Category (Insert into MySQL `kategori`)
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();

    if (!trimmed) {
      showToast('Nama kategori tidak boleh kosong.', 'error');
      return;
    }

    if (trimmed.length < 2 || trimmed.length > 40) {
      showToast('Panjang nama kategori harus 2 hingga 40 karakter.', 'error');
      return;
    }

    const exists = categoriesList.some((c) => c.nama.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      showToast(`Kategori "${trimmed}" sudah terdaftar.`, 'error');
      return;
    }

    setAddingCat(true);
    try {
      await createCategory(trimmed);

      setNewCatName('');
      showToast(`Kategori "${trimmed}" berhasil ditambahkan ke database.`, 'success');
      await fetchData();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/admin/login');
        return;
      }
      console.error('Insert category error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan kategori baru ke database.';
      showToast(msg, 'error');
    } finally {
      setAddingCat(false);
    }
  };

  // Handle Remove Category from database
  const handleRemoveCategory = async (cat: Kategori) => {
    setDeletingId(cat.id);
    try {
      await deleteCategory(cat.id);

      showToast(`Kategori "${cat.nama}" berhasil dihapus.`, 'success');
      await fetchData();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/admin/login');
        return;
      }
      console.error('Delete category error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal menghapus kategori dari database.';
      showToast(msg, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  // Real Excel (.xlsx) Export per Task 6 using xlsx library
  const handleExportExcel = () => {
    if (aspirations.length === 0) {
      showToast('Belum ada data aspirasi untuk diekspor.');
      return;
    }

    setExporting(true);
    try {
      const excelRows = aspirations.map((item, index) => ({
        'No': index + 1,
        'Tanggal Masuk': new Date(item.created_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        'Nama Mahasiswa (Privat)': item.nama || '-',
        'NPM (Privat)': item.npm || '-',
        'Kategori Topik': item.kategori,
        'Judul Aspirasi': item.judul,
        'Isi Aspirasi': item.isi,
        'Status Moderasi': statusLabels[item.status] || item.status,
        'Tindak Lanjut / Respon Resmi': item.tindak_lanjuti || '-',
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelRows);

      // Auto-fit column widths
      worksheet['!cols'] = [
        { wch: 5 },   // No
        { wch: 22 },  // Tanggal
        { wch: 25 },  // Nama
        { wch: 15 },  // NPM
        { wch: 18 },  // Kategori
        { wch: 35 },  // Judul
        { wch: 50 },  // Isi
        { wch: 18 },  // Status
        { wch: 45 },  // Tindak Lanjut
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekapitulasi Aspirasi');

      const dateStr = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `rekapitulasi-aspirasi-asikk-${dateStr}.xlsx`);

      showToast('File Excel (.xlsx) berhasil diunduh dengan rapi.');
    } catch (err) {
      console.error('Excel export error:', err);
      showToast('Gagal memproses ekspor Excel.');
    } finally {
      setExporting(false);
    }
  };

  // Clean Print to PDF per Task 6
  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="admin-shell grid min-h-screen lg:grid-cols-[260px_minmax(0,1fr)] bg-paper">
      {/* 1. UPGRADED DESKTOP SIDEBAR WITH GRADIENT & ICONS */}
      <aside className="sidebar bg-gradient-to-b from-[#0f172a] via-[#111827] to-[#1e1b4b] text-white p-5 lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between hidden lg:flex shadow-xl border-r border-slate-800 no-print">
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
              className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-all"
            >
              <div className="flex items-center">
                <ClipboardList className="w-4 h-4 mr-3 text-slate-400" />
                <span>Kelola Aspirasi</span>
              </div>
              {reportSummary.pending > 0 && (
                <span className="rounded-full bg-warning px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  {reportSummary.pending}
                </span>
              )}
            </Link>

            <Link
              href="/admin/kategori"
              className="active flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white bg-brand shadow-md ring-1 ring-white/10 transition-all"
            >
              <Tags className="w-4 h-4 mr-3 text-white" />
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
        {toast && (
          <div role="status" aria-live="polite" className="toast no-print">
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* PRINT ONLY HEADER */}
        <div className="hidden print:block mb-6 border-b-2 border-black pb-4 text-center">
          <h1 className="text-xl font-bold uppercase tracking-wider text-black">UNIVERSITAS TEKNOLOGI YOGYAKARTA</h1>
          <h2 className="text-lg font-semibold text-black">ASIKK — LAPORAN RESMI REKAPITULASI ASPIRASI MAHASISWA</h2>
          <p className="text-xs text-gray-700 mt-1">Dicetak pada: {new Date().toLocaleString('id-ID')}</p>
        </div>

        {/* Page Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-line rounded-xl p-6 shadow-sm no-print">
          <div>
            <span className="text-xs font-semibold text-brand tracking-wider uppercase">Konfigurasi & Rekapitulasi</span>
            <h2 className="text-2xl font-bold text-ink mt-0.5">Kategori &amp; Laporan</h2>
            <p className="text-sm text-slate-600 mt-1">
              Kelola kategori topik aspirasi mahasiswa dan unduh rekapitulasi penanganan berkala.
            </p>
          </div>
          <button
            onClick={fetchData}
            className="min-h-[44px] px-4 border border-line rounded-lg text-sm text-slate-700 hover:bg-slate-50 font-medium focus-ring transition flex items-center gap-2 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </header>

        {errorMsg && (
          <div role="alert" className="p-4 border border-rust bg-red-50 text-rust rounded-xl text-sm font-medium flex items-center gap-2 no-print">
            <AlertCircle className="w-5 h-5 text-rust shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid gap-6 xl:grid-cols-2">
          {/* SECTION 1: MANAJEMEN KATEGORI */}
          <section className="bg-white border border-line rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Daftar Kategori Aspirasi</h3>
                <p className="text-xs text-slate-500 mt-0.5">Topik klasifikasi dari tabel database yang tampil di formulir mahasiswa.</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-brand rounded-full border border-blue-200">
                {categoriesList.length} Kategori Aktif
              </span>
            </div>

            {/* Category List */}
            {loading ? (
              <div className="space-y-3" aria-busy="true" aria-label="Memuat kategori">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 skeleton rounded-lg w-full" />
                ))}
              </div>
            ) : categoriesList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-slate-50/70 p-6 text-center text-xs text-slate-600 space-y-1">
                <p className="font-bold text-ink text-sm">Belum ada kategori di database</p>
                <p>Tambahkan kategori pertama melalui formulir di bawah agar tersedia pada formulir aspirasi mahasiswa.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {categoriesList.map((cat) => {
                  const stats = categoryStats[cat.nama] || { total: 0, resolved: 0, pending: 0 };
                  const isDeleting = deletingId === cat.id;

                  return (
                    <li key={cat.id} className="py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 px-2 rounded-lg transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink">{cat.nama}</span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200">
                            Database
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span>Total: <strong>{stats.total}</strong></span>
                          <span>&bull;</span>
                          <span className="text-emerald-700">Selesai: {stats.resolved}</span>
                          <span>&bull;</span>
                          <span className="text-warning">Antrean: {stats.pending}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleRemoveCategory(cat)}
                        className="text-xs text-rust hover:text-red-800 p-2 rounded-lg hover:bg-red-50 transition focus-ring font-medium flex items-center gap-1 no-print disabled:opacity-50"
                        title={`Hapus kategori ${cat.nama}`}
                        aria-label={`Hapus kategori ${cat.nama}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isDeleting ? 'Menghapus...' : 'Hapus'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* FORM TAMBAH KATEGORI */}
            <form onSubmit={handleAddCategory} className="border-t border-line pt-5 space-y-3 no-print">
              <div>
                <label htmlFor="new-category" className="block text-sm font-bold text-ink">
                  Tambah Kategori Baru
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambahkan topik spesifik ke database agar langsung muncul pada formulir aspirasi mahasiswa.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="new-category"
                  type="text"
                  value={newCatName}
                  disabled={addingCat}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Contoh: Akademik, Fasilitas, Beasiswa..."
                  maxLength={40}
                  className="input-field flex-1 text-sm focus-ring disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={addingCat || !newCatName.trim()}
                  className="btn-primary px-5 py-2.5 text-sm shrink-0 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{addingCat ? 'Menyimpan...' : 'Tambah Kategori'}</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-line">
                💡 <strong>Sinkronisasi Database:</strong> Kategori yang ditambahkan di sini tersimpan langsung pada tabel <code className="font-mono text-ink">kategori</code> database server dan otomatis diperbarui di halaman beranda.
              </p>
            </form>
          </section>

          {/* SECTION 2: LAPORAN & REKAPITULASI */}
          <section className="bg-white border border-line rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Laporan &amp; Rekapitulasi</h3>
                <p className="text-xs text-slate-500 mt-0.5">Ringkasan performa penyelesaian dan ekspor dokumen resmi.</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
                Data Realtime
              </span>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-line rounded-xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Aspirasi</span>
                <span className="text-2xl font-bold text-ink">{reportSummary.total}</span>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Ditindaklanjuti</span>
                <span className="text-2xl font-bold text-emerald-800">{reportSummary.resolved}</span>
              </div>
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">Menunggu Moderasi</span>
                <span className="text-2xl font-bold text-amber-800">{reportSummary.pending}</span>
              </div>
              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-brand uppercase tracking-wider block">Sedang Diproses</span>
                <span className="text-2xl font-bold text-brand">{reportSummary.inProgress}</span>
              </div>
            </div>

            {/* Export Actions with XLSX & Print PDF */}
            <div className="border border-line rounded-xl p-5 bg-slate-50/60 space-y-4 no-print">
              <div>
                <h4 className="text-sm font-bold text-ink">Unduh Dokumen Rekapitulasi</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Ekspor riwayat aspirasi mahasiswa beserta catatan tindak lanjut administrator untuk arsip pelaporan resmi UTY.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                {/* Real Excel .xlsx Export */}
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={exporting || aspirations.length === 0}
                  className="min-h-[44px] px-4 py-2.5 bg-white border border-line rounded-lg text-sm font-semibold text-ink hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-2 shadow-sm focus-ring disabled:opacity-50 hover:scale-[1.01]"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>{exporting ? 'Memproses...' : 'Unduh Excel (.xlsx)'}</span>
                </button>

                {/* Print PDF with Clean Print CSS */}
                <button
                  type="button"
                  onClick={handlePrintPDF}
                  disabled={aspirations.length === 0}
                  className="min-h-[44px] px-4 py-2.5 bg-white border border-line rounded-lg text-sm font-semibold text-ink hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-2 shadow-sm focus-ring disabled:opacity-50 hover:scale-[1.01]"
                >
                  <Printer className="w-4 h-4 text-brand" />
                  <span>Cetak / Simpan PDF</span>
                </button>
              </div>
            </div>

            {/* Print Data Table (appears on print) */}
            <div className="hidden print:block pt-4">
              <h4 className="font-bold text-sm mb-2 text-black">Tabel Rekapitulasi Aspirasi ({aspirations.length} Data)</h4>
              <table className="w-full text-xs border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 border border-gray-300">Tanggal</th>
                    <th className="p-2 border border-gray-300">Kategori</th>
                    <th className="p-2 border border-gray-300">Judul</th>
                    <th className="p-2 border border-gray-300">Status</th>
                    <th className="p-2 border border-gray-300">Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  {aspirations.slice(0, 50).map((item) => (
                    <tr key={item.id}>
                      <td className="p-2 border border-gray-300">{new Date(item.created_at).toLocaleDateString('id-ID')}</td>
                      <td className="p-2 border border-gray-300">{item.kategori}</td>
                      <td className="p-2 border border-gray-300 font-semibold">{item.judul}</td>
                      <td className="p-2 border border-gray-300">{statusLabels[item.status]}</td>
                      <td className="p-2 border border-gray-300">{item.tindak_lanjuti || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-xs text-slate-700 space-y-1.5 no-print">
              <span className="font-bold text-campus block flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-campus" />
                <span>Pedoman Kerahasiaan Rekapitulasi:</span>
              </span>
              <p className="leading-relaxed">
                Dokumen Excel yang diekspor memuat identitas nama dan NPM untuk keperluan audit internal resmi UTY. Harap simpan dokumen secara aman dan jangan disebarluaskan ke pihak luar.
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* 3. MOBILE BOTTOM NAVIGATION */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 border-t border-slate-700 bg-ink pb-[env(safe-area-inset-bottom)] no-print"
        aria-label="Navigasi admin mobile"
      >
        <Link
          href="/admin/aspirasi"
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-white"
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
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
          className="min-h-[52px] flex flex-col items-center justify-center text-[11px] text-white font-bold bg-white/10"
        >
          <Tags className="w-4 h-4 mb-0.5 text-brand" />
          <span>Kategori</span>
        </Link>
      </nav>
    </div>
  );
}
