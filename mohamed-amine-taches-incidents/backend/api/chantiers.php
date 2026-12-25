<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        header('Allow: GET, OPTIONS');
        respond(405, ['message' => 'Méthode non autorisée.']);
    }
    authenticated_user(['administrateur', 'chef', 'ouvrier']);
    $query = db()->query('SELECT id, nom FROM chantiers ORDER BY nom, id');
    respond(200, $query->fetchAll());
} catch (Throwable $error) {
    handle_api_error($error);
}
