import './globals.css';
import type { Metadata } from 'next';
import { LayoutShell } from '@/components/LayoutShell';

export const metadata: Metadata = {
  title: 'ASIKK - Platform Aspirasi Mahasiswa UTY',
  description: 'Platform resmi penyampaian aspirasi, kritik, dan saran mahasiswa Universitas Teknologi Yogyakarta.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-paper text-ink font-sans antialiased">
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
