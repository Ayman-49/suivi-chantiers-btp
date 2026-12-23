<?php
// Lecture des tâches, partagée par taches.php et avancement.php

require_once __DIR__ . '/chantiers.php';

const STATUTS_TACHE = ['a_faire', 'en_cours', 'terminee'];

const SELECT_TACHE = 'SELECT t.*, c.nom AS chantier_nom, u.nom AS assigne_nom,
    (t.statut <> \'terminee\' AND t.date_echeance < CURDATE()) AS en_retard
    FROM taches t JOIN chantiers c ON c.id = t.chantier_id
    LEFT JOIN utilisateurs u ON u.id = t.assigne_a';

function tache_publique(array $t, array $moi): array
{
    $assigne = $t['assigne_a'] === null ? null : (int)$t['assigne_a'];
    return [
        'id' => (int)$t['id'],
        'chantier_id' => (int)$t['chantier_id'],
        'chantier_nom' => $t['chantier_nom'],
        'titre' => $t['titre'],
        'description' => $t['description'],
        'assigne_a' => $assigne,
        'assigne_nom' => $t['assigne_nom'],
        'date_echeance' => $t['date_echeance'],
        'avancement' => (int)$t['avancement'],
        'statut' => $t['statut'],
        'en_retard' => (bool)$t['en_retard'],
        // Le chef du chantier, ou l'ouvrier à qui la tâche est assignée
        'peut_avancer' => $moi['role'] === 'chef_chantier'
            || ($moi['role'] === 'ouvrier' && $assigne === (int)$moi['id']),
    ];
}

// Renvoie la tâche si l'utilisateur a accès à son chantier, sinon 404
function trouver_tache(int $id, array $moi): array
{
    [$condition, $params] = filtre_chantiers($moi);
    $req = db()->prepare(SELECT_TACHE . " WHERE t.id = ? AND $condition");
    $req->execute(array_merge([$id], $params));
    $t = $req->fetch();
    if (!$t) erreur('Tâche introuvable', 404);
    return tache_publique($t, $moi);
}
