<?php
// Tâches (lecture : tous, sur leurs chantiers ; planification : chef du chantier)
// GET    /taches.php                      : liste (filtres : ?chantier_id=1&statut=en_cours)
// GET    /taches.php?id=1                 : détail
// POST   /taches.php  { chantier_id, titre, description, assigne_a, date_echeance }
// PUT    /taches.php?id=1
// DELETE /taches.php?id=1
// L'avancement se met à jour avec avancement.php

require_once __DIR__ . '/middleware/taches.php';

$m = methode('GET', 'POST', 'PUT', 'DELETE');
$moi = $m === 'GET' ? exiger_connexion() : exiger_role('chef_chantier');
$id = id_url();

function valider(array $d, int $chantierId, ?int $assigneActuel = null): array
{
    $titre = champ($d, 'titre');
    $echeance = champ($d, 'date_echeance');
    $assigne = (int)($d['assigne_a'] ?? 0) ?: null;

    if (mb_strlen($titre) < 3 || mb_strlen($titre) > 150) erreur('Le titre doit contenir entre 3 et 150 caractères', 422);
    if ($echeance !== '' && !date_valide($echeance)) erreur('Échéance invalide (AAAA-MM-JJ)', 422);

    // On n'assigne une tâche qu'à un ouvrier actif de l'équipe du chantier
    if ($assigne !== null && $assigne !== $assigneActuel) {
        $req = db()->prepare(
            'SELECT 1 FROM affectations a JOIN utilisateurs u ON u.id = a.utilisateur_id
             WHERE a.chantier_id = ? AND a.utilisateur_id = ? AND u.actif = 1'
        );
        $req->execute([$chantierId, $assigne]);
        if (!$req->fetch()) erreur('Cet ouvrier ne fait pas partie de l\'équipe du chantier', 422);
    }
    return [$titre, champ($d, 'description') ?: null, $assigne, $echeance ?: null];
}

switch ($m) {
    case 'GET':
        if ($id) {
            repondre(trouver_tache($id, $moi));
        }
        [$condition, $params] = filtre_chantiers($moi);
        $sql = SELECT_TACHE . " WHERE $condition";
        if ($chantierId = id_url('chantier_id')) {
            exiger_acces_chantier($moi, $chantierId);
            $sql .= ' AND t.chantier_id = ?';
            $params[] = $chantierId;
        }
        if (!empty($_GET['statut'])) {
            if (!in_array($_GET['statut'], STATUTS_TACHE, true)) erreur('Statut invalide', 422);
            $sql .= ' AND t.statut = ?';
            $params[] = $_GET['statut'];
        }
        // Tâches terminées à la fin, puis par échéance (sans échéance en dernier)
        $req = db()->prepare(
            $sql . " ORDER BY (t.statut = 'terminee'), (t.date_echeance IS NULL), t.date_echeance, t.id"
        );
        $req->execute($params);
        repondre(array_map(fn($t) => tache_publique($t, $moi), $req->fetchAll()));

    case 'POST':
        $d = corps();
        $chantierId = (int)($d['chantier_id'] ?? 0);
        exiger_acces_chantier($moi, $chantierId);
        db()->prepare(
            'INSERT INTO taches (titre, description, assigne_a, date_echeance, chantier_id) VALUES (?, ?, ?, ?, ?)'
        )->execute(array_merge(valider($d, $chantierId), [$chantierId]));
        repondre(trouver_tache((int)db()->lastInsertId(), $moi), 201);

    case 'PUT':
        $tache = trouver_tache($id, $moi);
        db()->prepare('UPDATE taches SET titre = ?, description = ?, assigne_a = ?, date_echeance = ? WHERE id = ?')
            ->execute(array_merge(valider(corps(), $tache['chantier_id'], $tache['assigne_a']), [$id]));
        repondre(trouver_tache($id, $moi));

    case 'DELETE':
        trouver_tache($id, $moi);
        db()->prepare('DELETE FROM taches WHERE id = ?')->execute([$id]);
        repondre(['message' => 'Tâche supprimée']);
}
