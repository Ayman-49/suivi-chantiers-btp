<?php
// Journal de chantier (lecture : admin et chef ; écriture : chef du chantier)
// GET    /rapports.php?chantier_id=1 : liste
// GET    /rapports.php?id=1          : détail avec la liste des photos
// POST   /rapports.php  { chantier_id, date_rapport, description, meteo, nb_ouvriers }
// PUT    /rapports.php?id=1
// DELETE /rapports.php?id=1

require_once __DIR__ . '/middleware/chantiers.php';

$m = methode('GET', 'POST', 'PUT', 'DELETE');
$moi = $m === 'GET' ? exiger_role('admin', 'chef_chantier') : exiger_role('chef_chantier');
$id = id_url();

function trouver_rapport(int $id, array $moi): array
{
    $req = db()->prepare(
        'SELECT r.*, c.nom AS chantier_nom, u.nom AS auteur_nom FROM rapports r
         JOIN chantiers c ON c.id = r.chantier_id LEFT JOIN utilisateurs u ON u.id = r.auteur_id WHERE r.id = ?'
    );
    $req->execute([$id]);
    $r = $req->fetch();
    if (!$r) erreur('Rapport introuvable', 404);
    exiger_acces_chantier($moi, (int)$r['chantier_id']);

    foreach (['id', 'chantier_id', 'nb_ouvriers'] as $cle) $r[$cle] = (int)$r[$cle];
    unset($r['auteur_id']);

    $req = db()->prepare('SELECT id, legende FROM photos WHERE rapport_id = ? ORDER BY id');
    $req->execute([$id]);
    $r['photos'] = array_map(fn($p) => ['id' => (int)$p['id'], 'legende' => $p['legende']], $req->fetchAll());
    return $r;
}

function valider(array $d): array
{
    $date = champ($d, 'date_rapport');
    $description = champ($d, 'description');
    $meteo = champ($d, 'meteo');
    if (!date_valide($date)) erreur('Date invalide (AAAA-MM-JJ)', 422);
    if ($date > date('Y-m-d', strtotime('+1 day'))) erreur('La date ne peut pas être dans le futur', 422);
    if (mb_strlen($description) < 5) erreur('Décrivez les travaux (au moins 5 caractères)', 422);
    if (mb_strlen($meteo) > 50) erreur('Météo trop longue', 422);
    $effectif = (int)nombre_positif($d, 'nb_ouvriers', 'Effectif', 5000);
    return [$date, $description, $meteo ?: null, $effectif];
}

switch ($m) {
    case 'GET':
        if ($id) repondre(trouver_rapport($id, $moi));
        $chantierId = id_url('chantier_id');
        exiger_acces_chantier($moi, $chantierId);
        $req = db()->prepare(
            'SELECT r.id, r.date_rapport, r.description, r.meteo, r.nb_ouvriers,
             (SELECT COUNT(*) FROM photos p WHERE p.rapport_id = r.id) AS nb_photos
             FROM rapports r WHERE r.chantier_id = ? ORDER BY r.date_rapport DESC, r.id DESC'
        );
        $req->execute([$chantierId]);
        repondre(array_map(function ($r) {
            foreach (['id', 'nb_ouvriers', 'nb_photos'] as $cle) $r[$cle] = (int)$r[$cle];
            return $r;
        }, $req->fetchAll()));

    case 'POST':
        $d = corps();
        $chantierId = (int)($d['chantier_id'] ?? 0);
        exiger_acces_chantier($moi, $chantierId);
        db()->prepare(
            'INSERT INTO rapports (date_rapport, description, meteo, nb_ouvriers, chantier_id, auteur_id)
             VALUES (?, ?, ?, ?, ?, ?)'
        )->execute(array_merge(valider($d), [$chantierId, $moi['id']]));
        repondre(trouver_rapport((int)db()->lastInsertId(), $moi), 201);

    case 'PUT':
        trouver_rapport($id, $moi);
        db()->prepare('UPDATE rapports SET date_rapport = ?, description = ?, meteo = ?, nb_ouvriers = ? WHERE id = ?')
            ->execute(array_merge(valider(corps()), [$id]));
        repondre(trouver_rapport($id, $moi));

    case 'DELETE':
        trouver_rapport($id, $moi);
        effacer_fichiers_photos('r.id', $id);
        db()->prepare('DELETE FROM rapports WHERE id = ?')->execute([$id]);
        repondre(['message' => 'Rapport supprimé']);
}
