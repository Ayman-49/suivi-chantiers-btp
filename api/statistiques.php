<?php
// GET /statistiques.php : chiffres du tableau de bord (admin, chef)

require_once __DIR__ . '/middleware/chantiers.php';

methode('GET');
$moi = exiger_role('admin', 'chef_chantier');
[$condition, $params] = filtre_chantiers($moi);

function lignes(string $sql, array $params): array
{
    $req = db()->prepare($sql);
    $req->execute($params);
    return $req->fetchAll();
}

$chantiers = lignes(
    "SELECT c.id, c.nom, c.statut,
        (c.date_fin_prevue IS NOT NULL AND c.date_fin_prevue < CURDATE() AND c.statut <> 'termine') AS en_retard,
        (SELECT COALESCE(ROUND(AVG(t.avancement)), 0) FROM taches t WHERE t.chantier_id = c.id) AS avancement
     FROM chantiers c WHERE $condition ORDER BY c.nom",
    $params
);

$parStatut = array_fill_keys(STATUTS_CHANTIER, 0);
$enRetard = 0;
$total = 0;
foreach ($chantiers as &$c) {
    $parStatut[$c['statut']]++;
    $c['id'] = (int)$c['id'];
    $c['avancement'] = (int)$c['avancement'];
    $c['en_retard'] = (bool)$c['en_retard'];
    $enRetard += (int)$c['en_retard'];
    $total += $c['avancement'];
}
unset($c);

$incidents = ['faible' => 0, 'moyenne' => 0, 'critique' => 0];
foreach (lignes(
    "SELECT i.gravite, COUNT(*) AS n FROM incidents i JOIN chantiers c ON c.id = i.chantier_id
     WHERE i.resolu = 0 AND $condition GROUP BY i.gravite",
    $params
) as $l) {
    $incidents[$l['gravite']] = (int)$l['n'];
}

$compter = fn(string $sql) => (int)lignes($sql, $params)[0]['n'];

repondre([
    'nb_chantiers' => count($chantiers),
    'par_statut' => $parStatut,
    'avancement_moyen' => $chantiers ? (int)round($total / count($chantiers)) : 0,
    'chantiers_en_retard' => $enRetard,
    'taches_en_retard' => $compter(
        "SELECT COUNT(*) AS n FROM taches t JOIN chantiers c ON c.id = t.chantier_id
         WHERE t.statut <> 'terminee' AND t.date_echeance < CURDATE() AND $condition"
    ),
    'incidents_ouverts' => $incidents,
    'alertes_stock' => $compter(
        "SELECT COUNT(*) AS n FROM materiaux m JOIN chantiers c ON c.id = m.chantier_id
         WHERE m.quantite_stock <= m.seuil_alerte AND $condition"
    ),
    'presents' => $compter(
        "SELECT COUNT(*) AS n FROM pointages p JOIN chantiers c ON c.id = p.chantier_id
         WHERE p.type = 'entree' AND DATE(p.pointe_le) = CURDATE() AND $condition
         AND NOT EXISTS (SELECT 1 FROM pointages s WHERE s.utilisateur_id = p.utilisateur_id AND s.id > p.id)"
    ),
    'chantiers' => $chantiers,
]);
