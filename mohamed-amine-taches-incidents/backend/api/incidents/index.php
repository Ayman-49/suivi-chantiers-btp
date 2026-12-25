<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $user = $method === 'POST'
        ? authenticated_user(['chef', 'ouvrier'])
        : ($method === 'PUT'
            ? authenticated_user(['chef'])
            : authenticated_user(['administrateur', 'chef', 'ouvrier']));
    $id = isset($_GET['id']) ? positive_id($_GET['id']) : null;

    if ($method === 'GET') {
        $sql = 'SELECT id, chantier_id, titre, description, gravite, statut, signale_par, created_at, resolved_at FROM incidents';
        $params = [];
        if (!empty($_GET['chantier_id'])) {
            $chantierId = positive_id($_GET['chantier_id']);
            $sql .= ' WHERE chantier_id = :chantier_id';
            $params['chantier_id'] = $chantierId;
        }
        if (!empty($_GET['statut'])) {
            if (!in_array($_GET['statut'], ['ouvert', 'resolu'], true)) respond(400, ['message' => 'Statut invalide.']);
            $sql .= str_contains($sql, ' WHERE ') ? ' AND statut = :statut' : ' WHERE statut = :statut';
            $params['statut'] = $_GET['statut'];
        }
        if (!empty($_GET['gravite'])) {
            $allowed = ['faible', 'moyenne', 'elevee', 'critique'];
            if (!in_array($_GET['gravite'], $allowed, true)) respond(400, ['message' => 'Gravité invalide.']);
            $sql .= str_contains($sql, ' WHERE ') ? ' AND gravite = :gravite' : ' WHERE gravite = :gravite';
            $params['gravite'] = $_GET['gravite'];
        }
        if ($id !== null) {
            $sql = 'SELECT id, chantier_id, titre, description, gravite, statut, signale_par, created_at, resolved_at FROM incidents WHERE id = :id';
            $params = ['id' => $id];
        } else {
            // Les incidents ouverts et les plus graves apparaissent en premier.
            $sql .= " ORDER BY (statut = 'resolu'), FIELD(gravite, 'critique', 'elevee', 'moyenne', 'faible'), created_at DESC, id DESC";
        }
        $query = db()->prepare($sql);
        $query->execute($params);
        $rows = $query->fetchAll();
        if ($id !== null && !$rows) respond(404, ['message' => 'Incident introuvable.']);
        respond(200, $id !== null ? $rows[0] : $rows);
    }

    if ($method === 'POST') {
        $body = request_body();
        $titre = trim((string) ($body['titre'] ?? ''));
        $chantierId = positive_id($body['chantier_id'] ?? null);
        $gravite = (string) ($body['gravite'] ?? '');
        if ($titre === '') respond(422, ['message' => 'Le titre est obligatoire.']);
        if (!in_array($gravite, ['faible', 'moyenne', 'elevee', 'critique'], true)) respond(422, ['message' => 'Gravité invalide.']);
        $query = db()->prepare('INSERT INTO incidents (chantier_id, titre, description, gravite, statut, signale_par) VALUES (:chantier_id, :titre, :description, :gravite, :statut, :signale_par)');
        $query->execute([
            'chantier_id' => $chantierId,
            'titre' => $titre,
            'description' => trim((string) ($body['description'] ?? '')),
            'gravite' => $gravite,
            'statut' => 'ouvert',
            'signale_par' => $user['user_id'],
        ]);
        $newId = (int) db()->lastInsertId();
        $query = db()->prepare('SELECT id, chantier_id, titre, description, gravite, statut, signale_par, created_at, resolved_at FROM incidents WHERE id = :id');
        $query->execute(['id' => $newId]);
        respond(201, $query->fetch());
    }

    if ($method === 'PUT') {
        if ($id === null) respond(400, ['message' => 'Identifiant d’incident requis.']);
        $query = db()->prepare("UPDATE incidents SET statut = 'resolu', resolved_at = NOW() WHERE id = :id AND statut <> 'resolu'");
        $query->execute(['id' => $id]);
        $query = db()->prepare('SELECT id, chantier_id, titre, description, gravite, statut, signale_par, created_at, resolved_at FROM incidents WHERE id = :id');
        $query->execute(['id' => $id]);
        $incident = $query->fetch();
        if (!$incident) respond(404, ['message' => 'Incident introuvable.']);
        respond(200, $incident);
    }

    header('Allow: GET, POST, PUT, OPTIONS');
    respond(405, ['message' => 'Méthode non autorisée.']);
} catch (Throwable $error) {
    handle_api_error($error);
}
