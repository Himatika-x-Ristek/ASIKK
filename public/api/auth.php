<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$method = getRequestMethod();

if ($method === 'GET') {
    $admin = getAuthenticatedAdmin();
    if ($admin === null) {
        jsonResponse(['authenticated' => false, 'admin' => null]);
    }
    jsonResponse(['authenticated' => true, 'admin' => $admin]);
}

if ($method === 'POST') {
    if (strtolower((string)($_GET['action'] ?? '')) === 'logout') {
        startAdminSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        jsonResponse(['authenticated' => false]);
    }

    $body = readJsonBody();
    $email = trim((string)($body['email'] ?? ''));
    $password = trim((string)($body['password'] ?? ''));

    if ($email === '' || $password === '') {
        jsonResponse(['error' => 'Email dan Password wajib diisi.'], 400);
    }

    $stmt = getDb()->prepare('SELECT id, email, nama, password_hash FROM admins WHERE email = :email LIMIT 1');
    $stmt->execute([':email' => $email]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, (string)$admin['password_hash'])) {
        jsonResponse(['error' => 'Email atau password salah.'], 401);
    }

    startAdminSession();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = $admin['id'];

    jsonResponse([
        'authenticated' => true,
        'admin' => [
            'id' => $admin['id'],
            'email' => $admin['email'],
            'nama' => $admin['nama'],
        ],
    ]);
}

if ($method === 'DELETE') {
    startAdminSession();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    jsonResponse(['authenticated' => false]);
}

jsonResponse(['error' => 'Method not allowed.'], 405);
