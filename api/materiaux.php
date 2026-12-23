<?php
// Stock des matériaux (lecture : admin et chef ; écriture : chef du chantier)
// GET    /materiaux.php?chantier_id=1
// POST   /materiaux.php  { chantier_id, nom, unite, quantite_stock, seuil_alerte }
// PUT    /materiaux.php?id=1
// DELETE /materiaux.php?id=1

require_once __DIR__ . '/middleware/chantiers.php';

$m = methode('GET', 'POST', 'PUT', 'DELETE');
$moi = $m === 'GET' ? exiger_role('admin', 'chef_chantier') : exiger_role('chef_chantier');
$id = id_url();

function materiau_public(array $l): array
{
    $quantite = (float)$l['quantite_stock'];
    $seuil = (float)$l['seuil_alerte'];
    return [
        'id' => (int)$l['id'],
        'chantier_id' => (int)$l['chantier_id'],
        'nom' => $l['nom'],
        'unite' => $l['unite'],
        'quantite_stock' => $quantite,
        'seuil_alerte' => $seuil,
        'en_alerte' => $quantite <= $seuil,
    ];
}

function trouver_materiau(int $id, array $moi): array
{
    $req = db()->prepare('SELECT * FROM materiaux WHERE id = ?');
    $req->execute([$id]);
    $l = $req->fetch();
    if (!$l) erreur('Matériau introuvable', 404);
    exiger_acces_chantier($moi, (int)$l['chantier_id']);
    return materiau_public($l);
}

function valider(array $d): array
{
    $nom = champ($d, 'nom');
    $unite = champ($d, 'unite');
    if (mb_strlen($nom) < 2 || mb_strlen($nom) > 100) erreur('Nom du matériau invalide', 422);
    if ($unite === '' || mb_strlen($unite) > 20) erreur('Unité obligatoire (sac, tonne, m3…)', 422);
    return [
        $nom, $unite,
        nombre_positif($d, 'quantite_stock', 'Quantité', 99999999),
        nombre_positif($d, 'seuil_alerte', 'Seuil d\'alerte', 99999999),
    ];
}

switch ($m) {
    case 'GET':
        $chantierId = id_url('chantier_id');
        exiger_acces_chantier($moi, $chantierId);
        $req = db()->prepare(
            'SELECT * FROM materiaux WHERE chantier_id = ? ORDER BY (quantite_stock <= seuil_alerte) DESC, nom'
        );
        $req->execute([$chantierId]);
        repondre(array_map('materiau_public', $req->fetchAll()));

    case 'POST':
        $d = corps();
        $chantierId = (int)($d['chantier_id'] ?? 0);
        exiger_acces_chantier($moi, $chantierId);
        db()->prepare(
            'INSERT INTO materiaux (nom, unite, quantite_stock, seuil_alerte, chantier_id) VALUES (?, ?, ?, ?, ?)'
        )->execute(array_merge(valider($d), [$chantierId]));
        repondre(trouver_materiau((int)db()->lastInsertId(), $moi), 201);

    case 'PUT':
        trouver_materiau($id, $moi);
        db()->prepare('UPDATE materiaux SET nom = ?, unite = ?, quantite_stock = ?, seuil_alerte = ? WHERE id = ?')
            ->execute(array_merge(valider(corps()), [$id]));
        repondre(trouver_materiau($id, $moi));

    case 'DELETE':
        trouver_materiau($id, $moi);
        db()->prepare('DELETE FROM materiaux WHERE id = ?')->execute([$id]);
        repondre(['message' => 'Matériau supprimé']);
}
