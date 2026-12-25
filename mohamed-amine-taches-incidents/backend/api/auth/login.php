<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        header('Allow: POST, OPTIONS');
        respond(405, ['message' => 'Méthode non autorisée.']);
    }

    $body = request_body();
    $nom = trim((string) ($body['nom'] ?? ''));
    $password = (string) ($body['mot_de_passe'] ?? '');
    if ($nom === '' || $password === '') respond(422, ['message' => 'Nom et mot de passe obligatoires.']);

    $query = db()->prepare('SELECT id, nom, role, password_hash FROM utilisateurs WHERE nom = :nom LIMIT 1');
    $query->execute(['nom' => $nom]);
    $user = $query->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        respond(401, ['message' => 'Nom ou mot de passe incorrect.']);
    }

    $token = bin2hex(random_bytes(32));
    $insert = db()->prepare('INSERT INTO api_tokens (user_id, token_hash, expires_at) VALUES (:user_id, :token_hash, DATE_ADD(NOW(), INTERVAL 30 DAY))');
    $insert->execute(['user_id' => $user['id'], 'token_hash' => hash('sha256', $token)]);
    respond(200, [
        'token' => $token,
        'utilisateur' => ['id' => (int) $user['id'], 'nom' => $user['nom'], 'role' => $user['role']],
    ]);
} catch (Throwable $error) {
    handle_api_error($error);
}
