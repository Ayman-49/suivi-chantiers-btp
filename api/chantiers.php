<?php
// Chantiers
// GET    /chantiers.php                 : liste (filtres : ?statut=...&q=...)
// GET    /chantiers.php?id=1            : détail avec l'équipe
// POST   /chantiers.php                 : créer (admin, chef)
// PUT    /chantiers.php?id=1            : modifier (admin, ou chef du chantier)
// DELETE /chantiers.php?id=1            : supprimer (admin)

require_once __DIR__ . '/middleware/chantiers.php';

$m = methode('GET', 'POST', 'PUT', 'DELETE');
$id = id_url();

if ($m === 'GET') {
    $moi = exiger_connexion();
} elseif ($m === 'DELETE') {
    $moi = exiger_role('admin');
} else {
    $moi = exiger_role('admin', 'chef_chantier');
}

const SELECT_CHANTIER = 'SELECT c.*, u.nom AS chef_nom,
    (SELECT COALESCE(ROUND(AVG(t.avancement)), 0) FROM taches t WHERE t.chantier_id = c.id) AS avancement,
    (SELECT COUNT(*) FROM taches t WHERE t.chantier_id = c.id) AS nb_taches,
    (SELECT COUNT(*) FROM incidents i WHERE i.chantier_id = c.id AND i.resolu = 0) AS incidents_ouverts,
    (c.date_fin_prevue IS NOT NULL AND c.date_fin_prevue < CURDATE() AND c.statut <> \'termine\') AS en_retard
    FROM chantiers c LEFT JOIN utilisateurs u ON u.id = c.chef_id';

function chantier_public(array $c, array $moi): array
{
    $decimal = fn($v) => $v === null ? null : (float)$v;
    return [
        'id' => (int)$c['id'],
        'nom' => $c['nom'],
        'client' => $c['client'],
        'adresse' => $c['adresse'],
        'latitude' => $decimal($c['latitude']),
        'longitude' => $decimal($c['longitude']),
        'date_debut' => $c['date_debut'],
        'date_fin_prevue' => $c['date_fin_prevue'],
        // Le budget n'est pas communiqué aux ouvriers
        'budget' => $moi['role'] === 'ouvrier' ? null : $decimal($c['budget']),
        'statut' => $c['statut'],
        'chef_id' => $c['chef_id'] === null ? null : (int)$c['chef_id'],
        'chef_nom' => $c['chef_nom'],
        'avancement' => (int)$c['avancement'],
        'nb_taches' => (int)$c['nb_taches'],
        'incidents_ouverts' => (int)$c['incidents_ouverts'],
        'en_retard' => (bool)$c['en_retard'],
    ];
}

function detail(int $id, array $moi): array
{
    $req = db()->prepare(SELECT_CHANTIER . ' WHERE c.id = ?');
    $req->execute([$id]);
    $chantier = chantier_public($req->fetch(), $moi);

    $req = db()->prepare(
        'SELECT u.id, u.nom, u.telephone, a.date_affectation FROM affectations a
         JOIN utilisateurs u ON u.id = a.utilisateur_id WHERE a.chantier_id = ? ORDER BY u.nom'
    );
    $req->execute([$id]);
    $chantier['equipe'] = array_map(function ($u) {
        $u['id'] = (int)$u['id'];
        return $u;
    }, $req->fetchAll());

    return $chantier;
}

function valider(array $d, array $moi): array
{
    $nom = champ($d, 'nom');
    $client = champ($d, 'client');
    $adresse = champ($d, 'adresse');
    $debut = champ($d, 'date_debut');
    $fin = champ($d, 'date_fin_prevue');
    $statut = champ($d, 'statut');

    if (mb_strlen($nom) < 3) erreur('Le nom doit contenir au moins 3 caractères', 422);
    if (!date_valide($debut)) erreur('Date de début invalide (AAAA-MM-JJ)', 422);
    if ($fin !== '' && !date_valide($fin)) erreur('Date de fin invalide (AAAA-MM-JJ)', 422);
    if ($fin !== '' && $fin < $debut) erreur('La date de fin doit suivre la date de début', 422);
    if (!in_array($statut, STATUTS_CHANTIER, true)) erreur('Statut invalide', 422);

    $budget = champ($d, 'budget') === '' ? null : nombre_positif($d, 'budget', 'Budget', 999999999999);

    $lat = champ($d, 'latitude');
    $lon = champ($d, 'longitude');
    if ($lat === '' || $lon === '') {
        $lat = $lon = null;
    } elseif (!is_numeric($lat) || !is_numeric($lon) || abs((float)$lat) > 90 || abs((float)$lon) > 180) {
        erreur('Position GPS invalide', 422);
    }

    // Un chef de chantier est forcément le chef des chantiers qu'il crée ou modifie
    if ($moi['role'] === 'chef_chantier') {
        $chefId = (int)$moi['id'];
    } else {
        $chefId = (int)($d['chef_id'] ?? 0) ?: null;
        if ($chefId !== null) {
            $req = db()->prepare("SELECT 1 FROM utilisateurs WHERE id = ? AND role = 'chef_chantier' AND actif = 1");
            $req->execute([$chefId]);
            if (!$req->fetch()) erreur('Chef de chantier invalide', 422);
        }
    }

    return [$nom, $client ?: null, $adresse ?: null, $lat, $lon, $debut, $fin ?: null, $budget, $statut, $chefId];
}

switch ($m) {
    case 'GET':
        if ($id) {
            exiger_acces_chantier($moi, $id);
            repondre(detail($id, $moi));
        }
        [$condition, $params] = filtre_chantiers($moi);
        $sql = SELECT_CHANTIER . " WHERE $condition";
        if (!empty($_GET['statut']) && in_array($_GET['statut'], STATUTS_CHANTIER, true)) {
            $sql .= ' AND c.statut = ?';
            $params[] = $_GET['statut'];
        }
        if (!empty($_GET['q'])) {
            $sql .= ' AND (c.nom LIKE ? OR c.client LIKE ? OR c.adresse LIKE ?)';
            $motif = '%' . $_GET['q'] . '%';
            array_push($params, $motif, $motif, $motif);
        }
        $req = db()->prepare($sql . ' ORDER BY c.date_debut DESC, c.id DESC');
        $req->execute($params);
        repondre(array_map(fn($c) => chantier_public($c, $moi), $req->fetchAll()));

    case 'POST':
        $valeurs = valider(corps(), $moi);
        db()->prepare(
            'INSERT INTO chantiers (nom, client, adresse, latitude, longitude, date_debut, date_fin_prevue, budget, statut, chef_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute($valeurs);
        repondre(detail((int)db()->lastInsertId(), $moi), 201);

    case 'PUT':
        exiger_acces_chantier($moi, $id);
        $valeurs = valider(corps(), $moi);
        $valeurs[] = $id;
        db()->prepare(
            'UPDATE chantiers SET nom = ?, client = ?, adresse = ?, latitude = ?, longitude = ?,
             date_debut = ?, date_fin_prevue = ?, budget = ?, statut = ?, chef_id = ? WHERE id = ?'
        )->execute($valeurs);
        repondre(detail($id, $moi));

    case 'DELETE':
        exiger_acces_chantier($moi, $id);
        effacer_fichiers_photos('r.chantier_id', $id);
        db()->prepare('DELETE FROM chantiers WHERE id = ?')->execute([$id]);
        repondre(['message' => 'Chantier supprimé']);
}
