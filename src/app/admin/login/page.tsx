'use client';
import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { loginAdmin } from '@/lib/api';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email || !password) {
      setErrorMsg('Email dan Password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      await loginAdmin(email.trim(), password.trim());
      router.push('/admin/aspirasi');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login gagal. Periksa kembali email dan password.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md py-8 sm:py-12">
      <div className="rounded-lg border border-line bg-white p-6 shadow-sm transition-shadow sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-center gap-4">
          <Image src="/images/logo-kampus.png" alt="Lambang kampus" width={64} height={64} sizes="64px" className="h-14 w-14 object-contain sm:h-16 sm:w-16" />
          <Image src="/images/logo-himatika.png" alt="Logo HIMATIKA" width={81} height={64} sizes="81px" className="h-14 w-auto object-contain sm:h-16" />
        </div>
        <h1 className="mb-1 text-center text-xl font-bold text-ink">Login Admin ASIKK</h1>
        <p className="mb-6 text-center text-sm text-slate-700">Portal Resmi Pengelola Aspirasi Mahasiswa</p>
        {errorMsg && (
          <div role="alert" className="mb-4 p-3 border border-rust bg-red-50 text-rust rounded text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold mb-1 text-ink">
              Email Admin
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2.5 border border-line rounded text-sm text-ink"
              placeholder="admin@kampus.ac.id"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold mb-1 text-ink">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 border border-line rounded text-sm text-ink"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-forest text-white font-bold rounded min-h-[44px] hover:bg-emerald-800 disabled:opacity-50 transition text-sm"
          >
            {loading ? 'Memproses...' : 'Masuk Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
