'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export function Navigation() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;

  const [open, setOpen] = useState(false);

  const navs = [
    { href: '/', label: 'Beranda' },
    { href: '/aspirasi', label: 'Feed Publik' },
  ];

  return (
    <header className="border-b border-line bg-white/95 backdrop-blur-md sticky top-0 z-40 transition-all">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-4">
        {/* Brand & Logos */}
        <div className="flex items-center gap-3">
          {/* Clickable Logos per Task 8 */}
          <div className="flex items-center gap-2">
            <a
              href="https://uty.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center p-1 rounded-lg hover:bg-slate-100 transition-transform hover:scale-105 focus-ring"
              title="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
              aria-label="Kunjungi Website Resmi Universitas Teknologi Yogyakarta"
            >
              <Image
                src="/images/logo-kampus-extracted.png"
                alt="Logo UTY"
                width={38}
                height={38}
                className="h-9 w-auto object-contain"
                priority
              />
            </a>
            <a
              href="https://recruit.himatikauty.or.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center p-1 rounded-lg hover:bg-slate-100 transition-transform hover:scale-105 focus-ring"
              title="Kunjungi Website Resmi HIMATIKA UTY"
              aria-label="Kunjungi Website Resmi HIMATIKA UTY"
            >
              <Image
                src="/images/logo-himatika.png"
                alt="Logo HIMATIKA UTY"
                width={65}
                height={52}
                className="h-9 w-auto object-contain"
                priority
              />
            </a>
          </div>

          <Link
            href="/"
            className="border-l border-line pl-3 flex flex-col justify-center group"
            aria-label="ASIKK - Beranda"
          >
            <span className="text-base sm:text-lg font-extrabold leading-tight tracking-tight text-campus group-hover:text-brand transition-colors">
              ASIKK
            </span>
            <span className="text-[11px] font-medium text-slate-500 leading-tight">
              Aspirasi Mahasiswa UTY
            </span>
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Toggle Menu"
          className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-line px-3 text-ink transition-colors hover:bg-slate-100 focus-ring"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Desktop Nav */}
        <nav
          className={`${
            open ? 'flex' : 'hidden'
          } flex-col absolute left-0 right-0 top-full border-b border-line bg-white p-4 shadow-lg md:shadow-none md:static md:flex md:flex-row md:items-center md:gap-2 md:border-0 md:p-0 md:bg-transparent`}
        >
          <div className="flex flex-col md:flex-row md:items-center gap-1">
            {navs.map((n) => {
              const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
              const active = normalizedPath === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-[42px] items-center rounded-lg px-3.5 py-2 text-sm font-medium transition-all focus-ring ${
                    active
                      ? 'bg-blue-50 text-brand font-semibold'
                      : 'text-slate-600 hover:text-ink hover:bg-slate-50'
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </div>
          {/* Note: Admin Login link removed completely per Task 4 */}
        </nav>
      </div>
    </header>
  );
}
