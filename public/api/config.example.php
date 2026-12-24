<?php
/**
 * Salin file ini menjadi `config.php` di folder `api/` pada server DomaiNesia
 * (atau biarkan GitHub Actions membuatnya otomatis dari GitHub Secrets DB_*).
 * JANGAN PERNAH commit file `config.php` yang berisi password asli ke Git.
 */

return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'nama_database_cpanel',
    'db_user' => 'nama_user_database_cpanel',
    'db_pass' => 'password_database_cpanel',
    // Opsional untuk development lokal (contoh: 'http://localhost:3000'). Kosongkan di produksi.
    'cors_origin' => '',
];
