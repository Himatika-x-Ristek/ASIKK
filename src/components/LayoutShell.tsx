'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Navigation } from './Navigation';

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  if (isAdmin) {
    return <div className="min-h-screen bg-paper text-ink">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navigation />
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6 lg:p-8">{children}</main>
      <footer className="border-t border-line py-8 px-4 bg-white text-center text-xs text-slate-600 print:hidden">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {/* Clickable Logos per Task 8 */}
            <a
              href="https://uty.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center p-1 rounded hover:bg-slate-100 transition-transform hover:scale-105"
              title="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
              aria-label="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
            >
              <Image
                src="/images/logo-kampus-extracted.png"
                alt="Logo Universitas Teknologi Yogyakarta"
                width={32}
                height={32}
                className="h-7 w-auto object-contain"
              />
            </a>
            <a
              href="https://recruit.himatikauty.or.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center p-1 rounded hover:bg-slate-100 transition-transform hover:scale-105"
              title="Kunjungi Website Resmi HIMATIKA UTY"
              aria-label="Kunjungi Website Resmi HIMATIKA UTY"
            >
              <Image
                src="/images/logo-himatika.png"
                alt="Logo HIMATIKA UTY"
                width={50}
                height={40}
                className="h-7 w-auto object-contain"
              />
            </a>
            <span className="text-slate-500">
              ASIKK &copy; 2026 Universitas Teknologi Yogyakarta &middot; Kerahasiaan Mahasiswa Terjamin.
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-700">
            <Link
              href="/aspirasi"
              className="font-medium text-slate-600 hover:text-brand transition-colors"
            >
              Feed Publik
            </Link>
            <span className="text-slate-300">&bull;</span>
            <Link
              href="/#transparansi"
              className="font-medium text-slate-600 hover:text-brand transition-colors"
            >
              Transparansi Alur
            </Link>
            {/* Note: Admin link permanently removed per Task 4 */}
          </div>
        </div>
      </footer>
    </div>
  );
}
