<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = getRequestMethod();
$allowedStatuses = ['baru', 'diproses', 'ditindaklanjuti', 'ditolak', 'disembunyikan'];

if ($method === 'GET') {
    $scope = strtolower((string)($_GET['scope'] ?? 'public'));

    if ($scope === 'admin') {
        requireAdmin();
        $stmt = getDb()->query(
            'SELECT id, nama, npm, kategori, judul, isi, status, tindak_lanjuti, created_at, updated_at
             FROM aspirasi
             ORDER BY created_at DESC'
        );
        $rows = array_map(static function (array $row): array {
            $row['created_at'] = formatIsoTimestamp($row['created_at'] ?? null);
            $row['updated_at'] = formatIsoTimestamp($row['updated_at'] ?? null);
            return $row;
        }, $stmt->fetchAll());

        jsonResponse(['data' => $rows]);
    }

    // EXPLICIT NON-PII SELECT: nama & npm tidak pernah dikirim ke endpoint publik
    $stmt = getDb()->query(
        "SELECT id, kategori, judul, isi, status, tindak_lanjuti, created_at
         FROM aspirasi
         WHERE status = 'ditindaklanjuti'
         ORDER BY created_at DESC"
    );
    $rows = array_map(static function (array $row): array {
        $row['created_at'] = formatIsoTimestamp($row['created_at'] ?? null);
        return $row;
    }, $stmt->fetchAll());

    jsonResponse(['data' => $rows]);
}

if ($method === 'POST') {
    $body = readJsonBody();

    $nama = trim((string)($body['nama'] ?? ''));
    $npm = trim((string)($body['npm'] ?? ''));
    $kategori = trim((string)($body['kategori'] ?? ''));
    $judul = trim((string)($body['judul'] ?? ''));
    $isi = trim((string)($body['isi'] ?? ''));

    if ($nama === '' || mb_strlen($nama) > 100) {
        jsonResponse(['error' => 'Nama lengkap wajib diisi (maksimal 100 karakter).'], 422);
    }
    if (!preg_match('/^[0-9]{8,10}$/', $npm)) {
        jsonResponse(['error' => 'NPM harus berupa 8-10 digit angka mahasiswa UTY.'], 422);
    }
    if ($kategori === '' || mb_strlen($kategori) > 60) {
        jsonResponse(['error' => 'Kategori aspirasi wajib dipilih.'], 422);
    }
    if (mb_strlen($judul) < 10 || mb_strlen($judul) > 150) {
        jsonResponse(['error' => 'Judul minimal 10 dan maksimal 150 karakter.'], 422);
    }
    if (mb_strlen($isi) < 30 || mb_strlen($isi) > 2000) {
        jsonResponse(['error' => 'Uraian aspirasi minimal 30 dan maksimal 2000 karakter.'], 422);
    }

    $id = generateUuidV4();
    $stmt = getDb()->prepare(
        "INSERT INTO aspirasi (id, nama, npm, kategori, judul, isi, status, tindak_lanjuti)
         VALUES (:id, :nama, :npm, :kategori, :judul, :isi, 'baru', NULL)"
    );
    $stmt->execute([
        ':id' => $id,
        ':nama' => $nama,
        ':npm' => $npm,
        ':kategori' => $kategori,
        ':judul' => $judul,
        ':isi' => $isi,
    ]);

    jsonResponse(['data' => ['id' => $id]], 201);
}

if ($method === 'PATCH' || $method === 'PUT') {
    requireAdmin();
    $body = readJsonBody();

    $id = trim((string)($body['id'] ?? $_GET['id'] ?? ''));
    $status = trim((string)($body['status'] ?? ''));
    $tindakLanjuti = isset($body['tindak_lanjuti']) ? trim((string)$body['tindak_lanjuti']) : null;
    if ($tindakLanjuti === '') {
        $tindakLanjuti = null;
    }

    if ($id === '') {
        jsonResponse(['error' => 'ID aspirasi wajib diisi.'], 422);
    }
    if (!in_array($status, $allowedStatuses, true)) {
        jsonResponse(['error' => 'Status aspirasi tidak valid.'], 422);
    }

    $stmt = getDb()->prepare(
        'UPDATE aspirasi
         SET status = :status, tindak_lanjuti = :tindak_lanjuti
         WHERE id = :id'
    );
    $stmt->execute([
        ':status' => $status,
        ':tindak_lanjuti' => $tindakLanjuti,
        ':id' => $id,
    ]);

    if ($stmt->rowCount() === 0) {
        // Cek apakah record memang ada (rowCount bisa 0 jika nilainya sama persis)
        $check = getDb()->prepare('SELECT id FROM aspirasi WHERE id = :id LIMIT 1');
        $check->execute([':id' => $id]);
        if (!$check->fetch()) {
            jsonResponse(['error' => 'Data aspirasi tidak ditemukan.'], 404);
        }
    }

    jsonResponse(['ok' => true]);
}

if ($method === 'DELETE') {
    requireAdmin();
    $body = readJsonBody();
    $id = trim((string)($_GET['id'] ?? $body['id'] ?? ''));

    if ($id === '') {
        jsonResponse(['error' => 'ID aspirasi wajib diisi.'], 422);
    }

    $stmt = getDb()->prepare('DELETE FROM aspirasi WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

jsonResponse(['error' => 'Method not allowed.'], 405);
