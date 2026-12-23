<?php
// Incidents de sécurité
// GET  /incidents.php                    : liste (filtres : ?chantier_id=1&gravite=critique&resolu=0)
// POST /incidents.php  { chantier_id, description, gravite }   : signaler (ouvrier, chef)
// PUT  /incidents.php?id=1  { resolu: true|false }             : résoudre ou rouvrir (chef)

require_once __DIR__ . '/middleware/chantiers.php';

const GRAVITES = ['faible', 'moyenne', 'critique'];
const SELECT_INCIDENT = 'SELECT i.*, c.nom AS chantier_nom, u.nom AS auteur_nom
    FROM incidents i JOIN chantiers c ON c.id = i.chantier_id
    LEFT JOIN utilisateurs u ON u.id = i.signale_par';

$m = methode('GET', 'POST', 'PUT');
$moi = $m === 'GET' ? exiger_connexion() : ($m === 'POST' ? exiger_role('ouvrier', 'chef_chantier') : exiger_role('chef_chantier'));

function incident_public(array $i): array
{
    return [
        'id' => (int)$i['id'],
        'chantier_id' => (int)$i['chantier_id'],
        'chantier_nom' => $i['chantier_nom'],
        'auteur_nom' => $i['auteur_nom'],
        'description' => $i['description'],
        'gravite' => $i['gravite'],
        'resolu' => (bool)$i['resolu'],
        'cree_le' => $i['cree_le'],
    ];
}

function trouver_incident(int $id, array $moi): array
{
    [$condition, $params] = filtre_chantiers($moi);
    $req = db()->prepare(SELECT_INCIDENT . " WHERE i.id = ? AND $condition");
    $req->execute(array_merge([$id], $params));
    $i = $req->fetch();
    if (!$i) erreur('Incident introuvable', 404);
    return incident_public($i);
}

switch ($m) {
    case 'GET':
        [$condition, $params] = filtre_chantiers($moi);
        $sql = SELECT_INCIDENT . " WHERE $condition";
        if ($chantierId = id_url('chantier_id')) {
            exiger_acces_chantier($moi, $chantierId);
            $sql .= ' AND i.chantier_id = ?';
            $params[] = $chantierId;
        }
        if (!empty($_GET['gravite'])) {
            if (!in_array($_GET['gravite'], GRAVITES, true)) erreur('Gravité invalide', 422);
            $sql .= ' AND i.gravite = ?';
            $params[] = $_GET['gravite'];
        }
        if (isset($_GET['resolu']) && $_GET['resolu'] !== '') {
            $sql .= ' AND i.resolu = ?';
            $params[] = (int)(bool)$_GET['resolu'];
        }
        // Incidents ouverts d'abord, du plus grave au moins grave, puis les plus récents
        $req = db()->prepare(
            $sql . " ORDER BY i.resolu, FIELD(i.gravite, 'critique', 'moyenne', 'faible'), i.cree_le DESC, i.id DESC"
        );
        $req->execute($params);
        repondre(array_map('incident_public', $req->fetchAll()));

    case 'POST':
        $d = corps();
        $chantierId = (int)($d['chantier_id'] ?? 0);
        exiger_acces_chantier($moi, $chantierId);
        $description = champ($d, 'description');
        $gravite = champ($d, 'gravite');
        if (mb_strlen($description) < 5 || mb_strlen($description) > 2000) {
            erreur('Décrivez l\'incident (entre 5 et 2000 caractères)', 422);
        }
        if (!in_array($gravite, GRAVITES, true)) erreur('Choisissez la gravité', 422);
        db()->prepare('INSERT INTO incidents (chantier_id, signale_par, description, gravite) VALUES (?, ?, ?, ?)')
            ->execute([$chantierId, $moi['id'], $description, $gravite]);
        repondre(trouver_incident((int)db()->lastInsertId(), $moi), 201);

    case 'PUT':
        $id = id_url();
        trouver_incident($id, $moi);
        $resolu = corps()['resolu'] ?? null;
        if (!is_bool($resolu)) erreur('État de l\'incident invalide', 422);
        db()->prepare('UPDATE incidents SET resolu = ? WHERE id = ?')->execute([(int)$resolu, $id]);
        repondre(trouver_incident($id, $moi));
}
