<?php
declare(strict_types=1);

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$configPath = __DIR__ . '/config.php';
if (!file_exists($configPath)) {
    http_response_code(503);
    echo json_encode([
        'error' => 'Database belum dikonfigurasi. Lengkapi api/config.php atau GitHub Secrets DB_*.',
    ]);
    exit;
}

$config = require $configPath;

// Optional CORS for local development (same-origin on DomaiNesia doesn't need this)
$corsOrigin = trim((string)($config['cors_origin'] ?? ''));
if ($corsOrigin !== '' && ($_SERVER['HTTP_ORIGIN'] ?? '') === $corsOrigin) {
    header('Access-Control-Allow-Origin: ' . $corsOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-HTTP-Method-Override');
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function isHttpsRequest(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') {
        return true;
    }
    return ((int)($_SERVER['SERVER_PORT'] ?? 80)) === 443;
}

function startAdminSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    session_name('ASIK_ADMIN_SID');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 8, // 8 jam
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function getDb(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    global $config;
    $host = (string)($config['db_host'] ?? 'localhost');
    $port = (int)($config['db_port'] ?? 3306);
    $name = (string)($config['db_name'] ?? '');
    $user = (string)($config['db_user'] ?? '');
    $pass = (string)($config['db_pass'] ?? '');

    try {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec("SET time_zone = '+00:00'");
        return $pdo;
    } catch (Throwable $e) {
        error_log('ASIK DB connection failed: ' . $e->getMessage());
        jsonResponse(['error' => 'Gagal terhubung ke database server.'], 500);
    }
}

function jsonResponse(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function getRequestMethod(): string
{
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if ($method === 'POST') {
        $override = strtoupper((string)($_SERVER['HTTP_X_HTTP_METHOD_Override'] ?? $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'] ?? ''));
        if (in_array($override, ['PATCH', 'PUT', 'DELETE'], true)) {
            return $override;
        }
        $action = strtolower((string)($_GET['action'] ?? ''));
        if ($action === 'update') {
            return 'PATCH';
        }
        if ($action === 'delete') {
            return 'DELETE';
        }
    }
    return $method;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['error' => 'Format payload JSON tidak valid.'], 400);
    }
    return $decoded;
}

function generateUuidV4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

function formatIsoTimestamp(?string $ts): ?string
{
    if ($ts === null || $ts === '') {
        return null;
    }
    try {
        $dt = new DateTimeImmutable($ts, new DateTimeZone('UTC'));
        return $dt->format('Y-m-d\TH:i:s\Z');
    } catch (Throwable) {
        return $ts;
    }
}

function getAuthenticatedAdmin(): ?array
{
    startAdminSession();
    $adminId = $_SESSION['admin_id'] ?? null;
    if (!is_string($adminId) || $adminId === '') {
        return null;
    }

    $stmt = getDb()->prepare('SELECT id, email, nama FROM admins WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $adminId]);
    $admin = $stmt->fetch();

    if (!$admin) {
        $_SESSION = [];
        session_destroy();
        return null;
    }

    return $admin;
}

function requireAdmin(): array
{
    $admin = getAuthenticatedAdmin();
    if ($admin === null) {
        jsonResponse(['error' => 'Sesi administrator tidak valid atau telah berakhir. Silakan login kembali.'], 401);
    }
    return $admin;
}
