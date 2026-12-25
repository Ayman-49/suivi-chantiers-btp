<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Authorization, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $host = getenv('BTP_DB_HOST') ?: '127.0.0.1';
    $name = getenv('BTP_DB_NAME') ?: 'btp_suivi';
    $user = getenv('BTP_DB_USER') ?: 'root';
    $password = getenv('BTP_DB_PASSWORD') ?: '';
    $pdo = new PDO("mysql:host={$host};dbname={$name};charset=utf8mb4", $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function request_body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) respond(400, ['message' => 'Corps JSON invalide.']);
    return $data;
}

function bearer_token(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? $_SERVER['Authorization']
        ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $header = $value;
                break;
            }
        }
    }
    if (preg_match('/^Bearer\s+(.+)$/i', $header, $matches) !== 1) {
        respond(401, ['message' => 'Jeton Bearer manquant.']);
    }
    return trim($matches[1]);
}

function authenticated_user(array $allowedRoles): array
{
    $tokenHash = hash('sha256', bearer_token());
    $query = db()->prepare(
        'SELECT u.id AS user_id, u.role FROM api_tokens t INNER JOIN utilisateurs u ON u.id = t.user_id WHERE t.token_hash = :token_hash AND t.active = 1 AND (t.expires_at IS NULL OR t.expires_at > NOW()) LIMIT 1'
    );
    $query->execute(['token_hash' => $tokenHash]);
    $user = $query->fetch();
    if (!$user) respond(401, ['message' => 'Jeton invalide ou expiré.']);
    if (!in_array($user['role'], $allowedRoles, true)) respond(403, ['message' => 'Rôle insuffisant.']);
    return $user;
}

function positive_id(mixed $value): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false) respond(400, ['message' => 'Identifiant invalide.']);
    return $id;
}

function handle_api_error(Throwable $error): never
{
    error_log($error->__toString());
    respond(500, ['message' => 'Erreur interne du serveur.']);
}
