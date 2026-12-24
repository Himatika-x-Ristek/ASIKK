'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Plus, CheckCircle2, RotateCcw, AlertCircle, Sparkles } from 'lucide-react';
import {
  getCategories,
  getPublicAspirations,
  categories as defaultCategories,
  type Aspiration,
  type Kategori,
} from '@/lib/api';

const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardRevealVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
};

export default function PublicAspirationsPage() {
  const [data, setData] = useState<Omit<Aspiration, 'nama' | 'npm' | 'updated_at'>[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([...defaultCategories]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');

  const fetchCategories = async () => {
    try {
      const katData = await getCategories();
      if (katData.length > 0) {
        const names = (katData as Kategori[]).map((c) => c.nama).filter(Boolean);
        if (names.length > 0) setCategoryOptions(names);
      }
    } catch (err) {
      console.error('Public feed categories fetch error:', err);
    }
  };

  const fetchPublicData = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      // EXPLICIT NON-PII endpoint per security contract
      const result = await getPublicAspirations();
      setData(result);
    } catch (err: unknown) {
      console.error('Public feed fetch error:', err);
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err && typeof (err as { message: unknown }).message === 'string'
            ? (err as { message: string }).message
            : 'Gagal memuat daftar aspirasi publik.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchPublicData();
  }, []);

  const filteredData = data.filter((item) => {
    const matchCat = categoryFilter === 'Semua' || item.kategori === categoryFilter;
    const q = search.toLowerCase();
    const matchQuery = !q || item.judul.toLowerCase().includes(q) || item.isi.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="bg-white border border-line rounded-2xl p-6 sm:p-8 md:p-10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 will-change-transform will-change-opacity"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Transparansi Kampus Resmi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Feed Publik Aspirasi Mahasiswa
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Menampilkan seluruh aspirasi yang telah ditindaklanjuti secara resmi oleh pihak kampus Universitas Teknologi Yogyakarta. Ditampilkan <strong>100% anonim</strong> tanpa informasi pengenal pribadi demi menjamin privasi mahasiswa.
          </p>
        </div>

        <Link
          href="/"
          className="btn-primary self-start md:self-auto px-5 py-2.5 text-sm shrink-0 flex items-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-md shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Sampaikan Aspirasi</span>
        </Link>
      </motion.div>

      {/* Toolbar: Search & Category Filter */}
      <div className="bg-white border border-line rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
          <input
            id="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan judul atau uraian aspirasi..."
            className="input-field pl-10 text-xs sm:text-sm focus-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setCategoryFilter('Semua')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all focus-ring ${
              categoryFilter === 'Semua' ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua ({data.length})
          </button>
          {categoryOptions.map((c) => {
            const count = data.filter((item) => item.kategori === c).length;
            return (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all focus-ring ${
                  categoryFilter === c ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 border border-rust bg-red-50 text-rust rounded-xl text-sm font-medium flex justify-between items-center">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rust shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={fetchPublicData}
            className="px-3 py-1.5 bg-rust text-white rounded-lg text-xs font-semibold hover:bg-red-800 transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Grid of Aspirations (grid-cols-1 md:grid-cols-2) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true" aria-label="Memuat aspirasi publik">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-line rounded-xl p-6 space-y-3">
              <div className="h-4 skeleton w-1/4 rounded" />
              <div className="h-6 skeleton w-3/4 rounded" />
              <div className="h-16 skeleton w-full rounded" />
            </div>
          ))}
        </div>
      ) : filteredData.length === 0 ? (
        <div className="bg-white border border-line rounded-xl p-12 text-center text-slate-600 shadow-sm">
          <Sparkles className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-base font-bold text-ink mb-1">Belum Ada Aspirasi yang Ditemukan</p>
          <p className="text-xs text-slate-500">
            Tidak ada aspirasi yang sesuai dengan kriteria pencarian atau kategori yang dipilih.
          </p>
        </div>
      ) : (
        <motion.div
          key={categoryFilter}
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          {filteredData.map((item) => (
            <motion.div
              key={item.id}
              variants={cardRevealVariants}
              className="will-change-transform will-change-opacity"
            >
              <article
                className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/40 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded bg-blue-50 text-brand text-xs font-semibold border border-blue-100">
                        {item.kategori}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Ditindaklanjuti</span>
                      </span>
                    </div>
                    <time className="text-[11px] text-slate-500 font-medium">
                      {new Date(item.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </time>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-ink leading-snug">
                    {item.judul}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                    {item.isi}
                  </p>
                </div>

                {item.tindak_lanjuti && (
                  <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-4 space-y-1 mt-2">
                    <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Tanggapan Resmi Kampus UTY:</span>
                    </span>
                    <p className="text-xs text-emerald-900 leading-relaxed whitespace-pre-line pt-0.5">
                      {item.tindak_lanjuti}
                    </p>
                  </div>
                )}
              </article>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
