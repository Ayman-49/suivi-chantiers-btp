<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';

try {
    $user = authenticated_user(['administrateur', 'chef', 'ouvrier']);
    $method = $_SERVER['REQUEST_METHOD'];
    $id = isset($_GET['id']) ? positive_id($_GET['id']) : null;

    if ($method === 'GET') {
        if ($id !== null) {
            $sql = 'SELECT id, chantier_id, titre, description, statut, avancement, assigne_a, date_debut, date_fin FROM taches WHERE id = :id';
            if ($user['role'] === 'ouvrier') $sql .= ' AND assigne_a = :user_id';
            $query = db()->prepare($sql);
            $params = ['id' => $id];
            if ($user['role'] === 'ouvrier') $params['user_id'] = $user['user_id'];
            $query->execute($params);
            $task = $query->fetch();
            if (!$task) respond(404, ['message' => 'Tâche introuvable.']);
            respond(200, $task);
        }
        $sql = 'SELECT id, chantier_id, titre, description, statut, avancement, assigne_a, date_debut, date_fin FROM taches';
        $params = [];
        if ($user['role'] === 'ouvrier') {
            $sql .= ' WHERE assigne_a = :user_id';
            $params['user_id'] = $user['user_id'];
        }
        if (!empty($_GET['chantier_id'])) {
            $chantierId = positive_id($_GET['chantier_id']);
            $sql .= str_contains($sql, ' WHERE ') ? ' AND chantier_id = :chantier_id' : ' WHERE chantier_id = :chantier_id';
            $params['chantier_id'] = $chantierId;
        }
        if (!empty($_GET['statut'])) {
            $allowed = ['a_faire', 'en_cours', 'terminee'];
            if (!in_array($_GET['statut'], $allowed, true)) respond(400, ['message' => 'Statut invalide.']);
            $sql .= str_contains($sql, ' WHERE ') ? ' AND statut = :statut' : ' WHERE statut = :statut';
            $params['statut'] = $_GET['statut'];
        }
        $sql .= " ORDER BY (statut = 'terminee'), date_fin IS NULL, date_fin ASC, id DESC";
        $query = db()->prepare($sql);
        $query->execute($params);
        respond(200, $query->fetchAll());
    }

    if ($method === 'POST') {
        if ($user['role'] !== 'chef') respond(403, ['message' => 'Seul un chef de chantier peut planifier une tâche.']);
        $body = request_body();
        $titre = trim((string) ($body['titre'] ?? ''));
        $chantierId = positive_id($body['chantier_id'] ?? null);
        if ($titre === '') respond(422, ['message' => 'Le titre est obligatoire.']);
        $query = db()->prepare('INSERT INTO taches (chantier_id, titre, description, statut, avancement, assigne_a, date_debut, date_fin) VALUES (:chantier_id, :titre, :description, :statut, 0, :assigne_a, :date_debut, :date_fin)');
        $query->execute([
            'chantier_id' => $chantierId,
            'titre' => $titre,
            'description' => trim((string) ($body['description'] ?? '')),
            'statut' => 'a_faire',
            'assigne_a' => $body['assigne_a'] ?? null,
            'date_debut' => $body['date_debut'] ?? null,
            'date_fin' => $body['date_fin'] ?? null,
        ]);
        $newId = (int) db()->lastInsertId();
        $query = db()->prepare('SELECT id, chantier_id, titre, description, statut, avancement, assigne_a, date_debut, date_fin FROM taches WHERE id = :id');
        $query->execute(['id' => $newId]);
        respond(201, $query->fetch());
    }

    if ($method === 'PUT') {
        if ($id === null) respond(400, ['message' => 'Identifiant de tâche requis.']);
        $existing = db()->prepare('SELECT assigne_a FROM taches WHERE id = :id');
        $existing->execute(['id' => $id]);
        $task = $existing->fetch();
        if (!$task) respond(404, ['message' => 'Tâche introuvable.']);
        if ($user['role'] === 'ouvrier' && (int) $task['assigne_a'] !== (int) $user['user_id']) {
            respond(403, ['message' => 'Vous ne pouvez modifier que vos tâches assignées.']);
        }
        $body = request_body();
        $progress = filter_var($body['avancement'] ?? null, FILTER_VALIDATE_INT);
        if ($progress === false || $progress < 0 || $progress > 100) respond(422, ['message' => 'Avancement attendu entre 0 et 100.']);
        $status = $progress === 100 ? 'terminee' : ($progress === 0 ? 'a_faire' : 'en_cours');
        $query = db()->prepare('UPDATE taches SET avancement = :avancement, statut = :statut WHERE id = :id');
        $query->execute(['avancement' => $progress, 'statut' => $status, 'id' => $id]);
        if ($query->rowCount() === 0) {
            $exists = db()->prepare('SELECT id FROM taches WHERE id = :id');
            $exists->execute(['id' => $id]);
            if (!$exists->fetch()) respond(404, ['message' => 'Tâche introuvable.']);
        }
        $query = db()->prepare('SELECT id, chantier_id, titre, description, statut, avancement, assigne_a, date_debut, date_fin FROM taches WHERE id = :id');
        $query->execute(['id' => $id]);
        respond(200, $query->fetch());
    }

    header('Allow: GET, POST, PUT, OPTIONS');
    respond(405, ['message' => 'Méthode non autorisée.']);
} catch (Throwable $error) {
    handle_api_error($error);
}
