<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        header('Allow: GET, OPTIONS');
        respond(405, ['message' => 'Méthode non autorisée.']);
    }
    authenticated_user(['administrateur', 'chef', 'ouvrier']);
    $role = trim((string) ($_GET['role'] ?? ''));
    if ($role !== '' && !in_array($role, ['administrateur', 'chef', 'ouvrier'], true)) {
        respond(422, ['message' => 'Rôle invalide.']);
    }
    if ($role === '') {
        $query = db()->query('SELECT id, nom, role FROM utilisateurs ORDER BY nom, id');
    } else {
        $query = db()->prepare('SELECT id, nom, role FROM utilisateurs WHERE role = :role ORDER BY nom, id');
        $query->execute(['role' => $role]);
    }
    respond(200, $query->fetchAll());
} catch (Throwable $error) {
    handle_api_error($error);
}
