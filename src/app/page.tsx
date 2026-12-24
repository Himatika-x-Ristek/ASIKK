'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  User,
  Hash,
  Tag,
  Type,
  MessageSquare,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  getCategories,
  getPublicAspirations,
  submitAspiration,
  categories as defaultCategories,
  type Aspiration,
  type Kategori,
} from '@/lib/api';

const heroColumnVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay, ease: 'easeOut' as const },
  }),
};

const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.09 },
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

export default function FormAspirasiPage() {
  const [categoryOptions, setCategoryOptions] = useState<string[]>([...defaultCategories]);
  const [nama, setNama] = useState('');
  const [npm, setNpm] = useState('');
  const [kategori, setKategori] = useState<string>(defaultCategories[0]);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const honeypotRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Public feed preview
  const [publicAspirations, setPublicAspirations] = useState<Omit<Aspiration, 'nama' | 'npm' | 'updated_at'>[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicSearch, setPublicSearch] = useState('');
  const [publicCategory, setPublicCategory] = useState('Semua');

  const mountTime = useRef<number>(Date.now());

  useEffect(() => {
    mountTime.current = Date.now();
    fetchCategories();
    fetchPublicAspirations();
    if (window.location.hash === '#transparansi') {
      requestAnimationFrame(() => {
        document.getElementById('transparansi')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await getCategories();
      if (data.length > 0) {
        const names = (data as Kategori[]).map((c) => c.nama).filter(Boolean);
        if (names.length > 0) {
          setCategoryOptions(names);
          setKategori((prev) => (names.includes(prev) ? prev : names[0]));
        }
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchPublicAspirations = async () => {
    setPublicLoading(true);
    try {
      const data = await getPublicAspirations();
      setPublicAspirations(data);
    } catch (err) {
      console.error('Error fetching public aspirations:', err);
    } finally {
      setPublicLoading(false);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!nama.trim()) errs.nama = 'Nama lengkap wajib diisi.';
    else if (nama.length > 100) errs.nama = 'Nama maksimal 100 karakter.';

    const npmRegex = /^[0-9]{8,10}$/;
    if (!npm.trim()) errs.npm = 'NPM wajib diisi.';
    else if (!npmRegex.test(npm.trim())) errs.npm = 'NPM harus berupa 8-10 digit angka mahasiswa UTY.';

    if (!judul.trim()) errs.judul = 'Judul aspirasi wajib diisi.';
    else if (judul.trim().length < 10 || judul.trim().length > 150) {
      errs.judul = 'Judul minimal 10 dan maksimal 150 karakter.';
    }

    if (!isi.trim()) errs.isi = 'Uraian aspirasi wajib diisi.';
    else if (isi.trim().length < 30 || isi.trim().length > 2000) {
      errs.isi = 'Uraian aspirasi minimal 30 dan maksimal 2000 karakter.';
    }

    if (!consent) errs.consent = 'Persetujuan kebenaran data wajib dicentang.';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Bot Checks
    if (honeypotRef.current?.value !== '') {
      setErrorMsg('Pengiriman ditolak oleh sistem keamanan bot.');
      return;
    }
    if (Date.now() - mountTime.current < 3000) {
      setErrorMsg('Pengiriman terlalu cepat. Harap baca formulir terlebih dahulu (minimal 3 detik).');
      return;
    }

    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        nama: nama.trim(),
        npm: npm.trim(),
        kategori,
        judul: judul.trim(),
        isi: isi.trim(),
      };

      await submitAspiration(payload);

      setSuccess(true);
      setNama('');
      setNpm('');
      setJudul('');
      setIsi('');
      setConsent(false);
      setErrors({});
      fetchPublicAspirations();
    } catch (err: unknown) {
      console.error('Submit error:', err);
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err && typeof (err as { message: unknown }).message === 'string'
            ? (err as { message: string }).message
            : 'Gagal mengirimkan aspirasi. Silakan periksa kembali isian Anda.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const filteredPublic = publicAspirations.filter((item) => {
    const matchCat = publicCategory === 'Semua' || item.kategori === publicCategory;
    const q = publicSearch.toLowerCase();
    const matchQuery = !q || item.judul.toLowerCase().includes(q) || item.isi.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="space-y-0 pb-16">
      {/* 1. HERO SECTION (SPLIT-SCREEN) */}
      <section className="bg-white border border-line rounded-2xl p-6 sm:p-8 md:p-10 lg:p-12 shadow-sm mb-16 md:mb-24">
        <div className="grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-14 items-start">
          {/* Left Column */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={0}
            variants={heroColumnVariants}
            className="space-y-6 will-change-transform will-change-opacity"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-campus text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-brand" />
              <span>PORTAL ASPIRASI RESMI MAHASISWA UTY</span>
            </div>

            {/* Clickable Logos per Task 8 */}
            <div className="flex items-center gap-4">
              <a
                href="https://uty.ac.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-xl hover:bg-slate-50 transition-all hover:scale-105"
                title="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
                aria-label="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
              >
                <Image
                  src="/images/logo-kampus-extracted.png"
                  alt="Lambang Universitas Teknologi Yogyakarta"
                  width={56}
                  height={56}
                  className="h-12 w-auto object-contain sm:h-14"
                  priority
                />
              </a>
              <a
                href="https://recruit.himatikauty.or.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 rounded-xl hover:bg-slate-50 transition-all hover:scale-105"
                title="Kunjungi Website Resmi HIMATIKA UTY"
                aria-label="Kunjungi Website Resmi HIMATIKA UTY"
              >
                <Image
                  src="/images/logo-himatika.png"
                  alt="Logo HIMATIKA UTY"
                  width={81}
                  height={64}
                  className="h-12 w-auto object-contain sm:h-14"
                  priority
                />
              </a>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-ink leading-tight">
                Sampaikan Aspirasi, Wujudkan Kampus Lebih Baik.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                Salurkan pandangan, masukan, kritik membangun, dan usulan solutif Anda secara aman. Dikelola resmi oleh HIMATIKA dan pihak kampus Universitas Teknologi Yogyakarta untuk perbaikan berkelanjutan.
              </p>
            </div>

            {/* Privacy Guarantee Card */}
            <div className="bg-slate-50 border border-line rounded-xl p-5 space-y-3 shadow-sm hover:border-slate-300 transition-colors">
              <div className="flex items-center gap-2.5 text-campus font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-brand shrink-0" />
                <span>Jaminan Privasi &amp; Kerahasiaan Mahasiswa</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Nama dan NPM Anda hanya dapat diakses oleh Administrator resmi internal untuk verifikasi mahasiswa aktif. Setiap aspirasi yang dipublikasikan setelah ditindaklanjuti ditampilkan <strong>100% anonim</strong> tanpa informasi identitas pribadi.
              </p>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-emerald-700 pt-1 border-t border-line/60">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>RLS Database Security</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Validasi Mahasiswa Aktif</span>
                </span>
              </div>
            </div>

            {/* Principles Checklist */}
            <div className="space-y-2 pt-1">
              <h2 className="text-xs font-bold text-ink uppercase tracking-wider">Prinsip Penyampaian Konstruktif:</h2>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="text-brand font-bold mt-0.5">&bull;</span>
                  <span><strong>Faktual &amp; Jelas:</strong> Sebutkan lokasi fasilitas, mata kuliah, atau unit kerja yang bersangkutan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand font-bold mt-0.5">&bull;</span>
                  <span><strong>Solutif:</strong> Sertakan usulan atau alternatif perbaikan konkret yang diharapkan.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brand font-bold mt-0.5">&bull;</span>
                  <span><strong>Etis &amp; Bertanggung Jawab:</strong> Hindari ujaran kebencian, pencemaran nama baik, atau bahasa ofensif.</span>
                </li>
              </ul>
            </div>

            <div className="pt-2">
              <Link
                href="/aspirasi"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-blue-800 hover:underline transition-colors"
              >
                <span>Lihat Aspirasi yang Telah Ditindaklanjuti</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Form Card with Lucide Icons */}
          <motion.div
            id="form-aspirasi"
            initial="hidden"
            animate="visible"
            custom={0.12}
            variants={heroColumnVariants}
            className="bg-white border border-line rounded-2xl p-6 sm:p-8 shadow-sm will-change-transform will-change-opacity"
          >
            <div className="mb-6 border-b border-line pb-4">
              <h2 className="text-xl font-bold text-ink">Formulir Aspirasi Mahasiswa</h2>
              <p className="text-xs text-slate-500 mt-1">
                Sampaikan masukan Anda secara terstruktur. Kolom bertanda (<span className="text-rust font-bold">*</span>) wajib diisi.
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-6 p-4 border border-rust bg-red-50 text-rust rounded-xl text-sm font-medium flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 text-rust mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Modal */}
            {success && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="success-modal-title"
                className="fixed inset-0 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
              >
                <div className="bg-white border border-line p-6 sm:p-8 rounded-2xl max-w-md w-full shadow-2xl space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
                    ✓
                  </div>
                  <div className="text-center space-y-2">
                    <h3 id="success-modal-title" className="text-xl font-bold text-campus">
                      Aspirasi Berhasil Dikirim!
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Terima kasih atas kontribusi Anda. Aspirasi Anda telah diterima oleh sistem dan akan ditinjau oleh pihak administrator kampus UTY.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      onClick={() => {
                        setSuccess(false);
                        mountTime.current = Date.now();
                      }}
                      className="w-full py-2.5 px-4 bg-brand text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition focus-ring"
                    >
                      Kirim Aspirasi Baru
                    </button>
                    <Link
                      href="/aspirasi"
                      className="w-full py-2.5 px-4 text-center border border-line text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50 transition focus-ring"
                    >
                      Buka Feed Publik
                    </Link>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Bot protection honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_hp">Jangan isi ini</label>
                <input
                  ref={honeypotRef}
                  type="text"
                  id="website_hp"
                  tabIndex={-1}
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  autoComplete="off"
                />
              </div>

              {/* Nama & NPM with Icons */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="nama" className="block text-xs font-bold text-ink mb-1.5">
                    Nama Lengkap <span className="text-rust">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    <input
                      id="nama"
                      type="text"
                      value={nama}
                      maxLength={100}
                      onChange={(e) => setNama(e.target.value)}
                      aria-invalid={!!errors.nama}
                      aria-describedby={errors.nama ? 'nama-err' : undefined}
                      className={`input-field pl-10 ${errors.nama ? 'border-rust bg-red-50/50' : ''}`}
                      placeholder="Nama Mahasiswa"
                    />
                  </div>
                  <span className="block text-[11px] text-slate-500 mt-1">Dirahasiakan dari publik (internal only)</span>
                  {errors.nama && <p id="nama-err" className="text-xs text-rust mt-1 font-semibold">{errors.nama}</p>}
                </div>

                <div>
                  <label htmlFor="npm" className="block text-xs font-bold text-ink mb-1.5">
                    NPM Mahasiswa <span className="text-rust">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    <input
                      id="npm"
                      type="text"
                      inputMode="numeric"
                      value={npm}
                      maxLength={12}
                      onChange={(e) => setNpm(e.target.value)}
                      aria-invalid={!!errors.npm}
                      aria-describedby={errors.npm ? 'npm-err' : undefined}
                      className={`input-field pl-10 font-mono ${errors.npm ? 'border-rust bg-red-50/50' : ''}`}
                      placeholder="Contoh: 5210411..."
                    />
                  </div>
                  <span className="block text-[11px] text-slate-500 mt-1">Wajib mahasiswa aktif UTY</span>
                  {errors.npm && <p id="npm-err" className="text-xs text-rust mt-1 font-semibold">{errors.npm}</p>}
                </div>
              </div>

              {/* Kategori & Judul with Icons */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="kategori" className="block text-xs font-bold text-ink mb-1.5">
                    Kategori Topik <span className="text-rust">*</span>
                  </label>
                  <div className="relative">
                    <Tag className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    <select
                      id="kategori"
                      value={kategori}
                      onChange={(e) => setKategori(e.target.value)}
                      className="select-field pl-10 font-medium"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="judul" className="block text-xs font-bold text-ink mb-1.5">
                    Judul Aspirasi <span className="text-rust">*</span>
                  </label>
                  <div className="relative">
                    <Type className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    <input
                      id="judul"
                      type="text"
                      maxLength={150}
                      value={judul}
                      onChange={(e) => setJudul(e.target.value)}
                      aria-invalid={!!errors.judul}
                      aria-describedby={errors.judul ? 'judul-err' : undefined}
                      className={`input-field pl-10 ${errors.judul ? 'border-rust bg-red-50/50' : ''}`}
                      placeholder="Ringkasan inti aspirasi"
                    />
                  </div>
                  <div className="flex justify-between items-center mt-1 text-[11px]">
                    {errors.judul ? (
                      <p id="judul-err" className="text-rust font-semibold">{errors.judul}</p>
                    ) : (
                      <span className="text-slate-400">Min. 10 karakter</span>
                    )}
                    <span className="text-slate-400 font-mono">{judul.length}/150</span>
                  </div>
                </div>
              </div>

              {/* Isi Aspirasi with Icon */}
              <div>
                <label htmlFor="isi" className="block text-xs font-bold text-ink mb-1.5">
                  Uraian Lengkap Aspirasi <span className="text-rust">*</span>
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 absolute left-3 top-3 pointer-events-none text-slate-400" />
                  <textarea
                    id="isi"
                    rows={4}
                    maxLength={2000}
                    value={isi}
                    onChange={(e) => setIsi(e.target.value)}
                    aria-invalid={!!errors.isi}
                    aria-describedby={errors.isi ? 'isi-err' : undefined}
                    className={`input-field pl-10 leading-relaxed ${errors.isi ? 'border-rust bg-red-50/50' : ''}`}
                    placeholder="Jelaskan secara rinci permasalahan, fakta lapangan, unit kerja terkait, serta usulan solusi yang Anda harapkan..."
                  />
                </div>
                <div className="flex justify-between items-center mt-1 text-[11px]">
                  {errors.isi ? (
                    <p id="isi-err" className="text-rust font-semibold">{errors.isi}</p>
                  ) : (
                    <span className="text-slate-500">Minimal 30 karakter agar dapat ditindaklanjuti secara efektif.</span>
                  )}
                  <span className="text-slate-400 font-mono">{isi.length} / 2000</span>
                </div>
              </div>

              {/* Consent */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    id="consent"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    aria-invalid={!!errors.consent}
                    className="mt-1 h-4 w-4 rounded border-line text-brand focus:ring-brand"
                  />
                  <span className="text-xs text-ink leading-relaxed">
                    Saya menyatakan bahwa aspirasi ini disampaikan dengan itikad baik dan menyetujui penggunaan data untuk validasi internal kampus UTY. <span className="text-rust">*</span>
                  </span>
                </label>
                {errors.consent && <p className="text-xs text-rust mt-1 font-semibold">{errors.consent}</p>}
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full sm:w-auto px-6 py-3 text-sm flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-md shadow-sm"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Mengirimkan Aspirasi...</span>
                    </>
                  ) : (
                    <>
                      <span>Kirim Aspirasi Sekarang</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
                <span className="text-xs text-slate-500 text-center sm:text-right flex items-center gap-1.5 justify-center">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Peninjauan berkala 2-5 hari kerja</span>
                </span>
              </div>
            </form>
          </motion.div>
        </div>
      </section>

      {/* 2. SECTION: TRANSPARANSI PROSES */}
      <section id="transparansi" className="scroll-mt-24 space-y-6 mb-16 md:mb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="will-change-transform will-change-opacity"
        >
          <span className="text-xs font-bold tracking-wider text-brand uppercase">Transparansi Alur</span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-ink mt-1">Bagaimana Aspirasi Anda Diproses?</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Setiap masukan mahasiswa melewati alur verifikasi resmi dan penanganan terstruktur oleh pihak kampus dan pengurus himpunan.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          <motion.div variants={cardRevealVariants} className="will-change-transform will-change-opacity">
            <div className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-3 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/40">
              <span className="text-3xl font-extrabold text-brand/20 block font-mono">01</span>
              <h3 className="text-base font-bold text-ink">Pengiriman &amp; Verifikasi</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aspirasi masuk ke sistem secara aman. Administrator memvalidasi status keaktifan mahasiswa secara internal.
              </p>
            </div>
          </motion.div>

          <motion.div variants={cardRevealVariants} className="will-change-transform will-change-opacity">
            <div className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-3 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/40">
              <span className="text-3xl font-extrabold text-brand/20 block font-mono">02</span>
              <h3 className="text-base font-bold text-ink">Disposisi ke Unit Terkait</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukan diklasifikasikan dan diteruskan ke program studi, fakultas, sarana prasarana, atau biro akademik terkait.
              </p>
            </div>
          </motion.div>

          <motion.div variants={cardRevealVariants} className="will-change-transform will-change-opacity">
            <div className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-3 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/40">
              <span className="text-3xl font-extrabold text-brand/20 block font-mono">03</span>
              <h3 className="text-base font-bold text-ink">Pembahasan &amp; Tindakan</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pihak kampus meninjau kelayakan teknis, anggaran, dan mengambil tindakan perbaikan nyata di lapangan.
              </p>
            </div>
          </motion.div>

          <motion.div variants={cardRevealVariants} className="will-change-transform will-change-opacity">
            <div className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-3 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/40">
              <span className="text-3xl font-extrabold text-brand/20 block font-mono">04</span>
              <h3 className="text-base font-bold text-ink">Publikasi Transparan</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tanggapan resmi dan bukti penanganan dipublikasikan di feed umum 100% anonim tanpa menampilkan nama atau NPM.
              </p>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* 3. SECTION: FEED PUBLIK PREVIEW */}
      <section className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 will-change-transform will-change-opacity"
        >
          <div>
            <span className="text-xs font-bold tracking-wider text-brand uppercase">Feed Publik Mahasiswa</span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-ink mt-1">Aspirasi yang Telah Ditindaklanjuti Kampus</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Bukti keterbukaan dan respon nyata dari pihak kampus UTY. Ditampilkan secara terbuka dan 100% anonim.
            </p>
          </div>
          <Link
            href="/aspirasi"
            className="inline-flex items-center justify-center py-2.5 px-4 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-blue-800 transition-all duration-300 hover:scale-[1.02] hover:shadow-md focus-ring shrink-0 shadow-sm"
          >
            Buka Semua Feed Publik &rarr;
          </Link>
        </motion.div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-line rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
            <input
              type="text"
              value={publicSearch}
              onChange={(e) => setPublicSearch(e.target.value)}
              placeholder="Cari kata kunci judul atau topik..."
              className="input-field pl-10 text-xs focus-ring"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setPublicCategory('Semua')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                publicCategory === 'Semua' ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua ({publicAspirations.length})
            </button>
            {categoryOptions.map((cat) => {
              const count = publicAspirations.filter((i) => i.kategori === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setPublicCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    publicCategory === cat ? 'bg-campus text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Public Feed Grid (2 Columns) */}
        {publicLoading ? (
          <div className="grid md:grid-cols-2 gap-4" aria-busy="true" aria-label="Memuat aspirasi publik">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white border border-line rounded-xl p-6 space-y-3">
                <div className="h-4 skeleton w-1/4 rounded" />
                <div className="h-6 skeleton w-3/4 rounded" />
                <div className="h-16 skeleton w-full rounded" />
              </div>
            ))}
          </div>
        ) : filteredPublic.length === 0 ? (
          <div className="bg-white border border-line rounded-xl p-8 text-center text-slate-600 shadow-sm">
            <p className="font-bold text-ink mb-1">Belum Ada Aspirasi Publik yang Sesuai</p>
            <p className="text-xs text-slate-500">Tidak ditemukan data pada filter yang dipilih. Silakan ubah filter kategori atau kata kunci.</p>
          </div>
        ) : (
          <motion.div
            key={publicCategory}
            variants={staggerContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid md:grid-cols-2 gap-5"
          >
            {filteredPublic.slice(0, 4).map((item) => (
              <motion.div
                key={item.id}
                variants={cardRevealVariants}
                className="will-change-transform will-change-opacity"
              >
                <article
                  className="h-full bg-white border border-line rounded-xl p-6 shadow-sm space-y-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-md hover:border-brand/50 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded bg-blue-50 text-brand text-xs font-semibold border border-blue-100">
                          {item.kategori}
                        </span>
                        <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100">
                          ✓ Ditindaklanjuti
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {new Date(item.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-ink leading-snug">{item.judul}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line line-clamp-3">{item.isi}</p>
                  </div>

                  {item.tindak_lanjuti && (
                    <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3.5 space-y-1 mt-2">
                      <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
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
      </section>
      {/* Note: Spesifikasi Visual State section has been permanently removed per Task 3 */}
    </div>
  );
}
