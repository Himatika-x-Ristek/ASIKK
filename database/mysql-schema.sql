-- ASIK Database Schema untuk MySQL / MariaDB (DomaiNesia Shared Hosting cPanel)
-- Import file ini lewat phpMyAdmin di cPanel DomaiNesia.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS `kategori` (
  `id` CHAR(36) NOT NULL,
  `nama` VARCHAR(60) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `kategori_nama_unique` (`nama`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `aspirasi` (
  `id` CHAR(36) NOT NULL,
  `nama` VARCHAR(100) DEFAULT NULL,
  `npm` VARCHAR(15) DEFAULT NULL,
  `kategori` VARCHAR(60) NOT NULL,
  `judul` VARCHAR(150) NOT NULL,
  `isi` TEXT NOT NULL,
  `status` ENUM('baru', 'diproses', 'ditindaklanjuti', 'ditolak', 'disembunyikan') NOT NULL DEFAULT 'baru',
  `tindak_lanjuti` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `aspirasi_created_at_idx` (`created_at`),
  KEY `aspirasi_status_created_at_idx` (`status`, `created_at`),
  KEY `aspirasi_kategori_idx` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `nama` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admins_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Kategori default awal
INSERT IGNORE INTO `kategori` (`id`, `nama`) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Akademik'),
  ('11111111-1111-4111-8111-111111111102', 'Fasilitas'),
  ('11111111-1111-4111-8111-111111111103', 'Kemahasiswaan'),
  ('11111111-1111-4111-8111-111111111104', 'Lainnya');

-- ============================================================================
-- MEMBUAT AKUN ADMIN PERTAMA
-- ============================================================================
-- 1. Generate bcrypt hash untuk password admin (jalankan di terminal lokal / PHP):
--      php -r "echo password_hash('GantiPasswordKuat123!', PASSWORD_BCRYPT) . PHP_EOL;"
--    atau lewat https://bcrypt-generator.com/ (cost 10)
-- 2. Jalankan SQL berikut di phpMyAdmin dengan hash yang dihasilkan:
--
-- INSERT INTO `admins` (`id`, `email`, `password_hash`, `nama`)
-- VALUES (UUID(), 'admin@himatikauty.or.id', '$2y$10$GANTI_DENGAN_BCRYPT_HASH', 'Admin HIMATIKA');
