<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = getRequestMethod();

if ($method === 'GET') {
    $stmt = getDb()->query('SELECT id, nama, created_at FROM kategori ORDER BY created_at ASC');
    $rows = array_map(static function (array $row): array {
        $row['created_at'] = formatIsoTimestamp($row['created_at'] ?? null);
        return $row;
    }, $stmt->fetchAll());

    jsonResponse(['data' => $rows]);
}

if ($method === 'POST') {
    requireAdmin();
    $body = readJsonBody();
    $nama = trim((string)($body['nama'] ?? ''));

    if ($nama === '') {
        jsonResponse(['error' => 'Nama kategori tidak boleh kosong.'], 422);
    }
    if (mb_strlen($nama) < 2 || mb_strlen($nama) > 40) {
        jsonResponse(['error' => 'Panjang nama kategori harus 2 hingga 40 karakter.'], 422);
    }

    $check = getDb()->prepare('SELECT id FROM kategori WHERE LOWER(nama) = LOWER(:nama) LIMIT 1');
    $check->execute([':nama' => $nama]);
    if ($check->fetch()) {
        jsonResponse(['error' => 'Kategori "' . $nama . '" sudah terdaftar.'], 409);
    }

    $id = generateUuidV4();
    $stmt = getDb()->prepare('INSERT INTO kategori (id, nama) VALUES (:id, :nama)');
    $stmt->execute([
        ':id' => $id,
        ':nama' => $nama,
    ]);

    jsonResponse(['data' => ['id' => $id, 'nama' => $nama]], 201);
}

if ($method === 'DELETE') {
    requireAdmin();
    $body = readJsonBody();
    $id = trim((string)($_GET['id'] ?? $body['id'] ?? ''));

    if ($id === '') {
        jsonResponse(['error' => 'ID kategori wajib diisi.'], 422);
    }

    $stmt = getDb()->prepare('DELETE FROM kategori WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

jsonResponse(['error' => 'Method not allowed.'], 405);
