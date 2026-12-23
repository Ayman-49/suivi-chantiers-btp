<?php
// Pointage GPS
// GET  /pointages.php?chantier_id=1 : historique (l'ouvrier ne voit que les siens)
// POST /pointages.php  { chantier_id, type: "entree"|"sortie", latitude, longitude }  (ouvrier)

require_once __DIR__ . '/middleware/chantiers.php';

$m = methode('GET', 'POST');
$moi = $m === 'POST' ? exiger_role('ouvrier') : exiger_connexion();
$d = $m === 'POST' ? corps() : $_GET;
$chantierId = (int)($d['chantier_id'] ?? 0);
$chantier = exiger_acces_chantier($moi, $chantierId);

// Distance en mètres entre deux points GPS (formule de haversine)
function distance_m(float $lat1, float $lon1, float $lat2, float $lon2): int
{
    $a = sin(deg2rad($lat2 - $lat1) / 2) ** 2
        + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin(deg2rad($lon2 - $lon1) / 2) ** 2;
    return (int)round(6371000 * 2 * asin(min(1, sqrt($a))));
}

// Dernier pointage de la journée, tous chantiers confondus
function dernier_du_jour(int $utilisateurId): ?array
{
    $req = db()->prepare(
        'SELECT * FROM pointages WHERE utilisateur_id = ? AND DATE(pointe_le) = CURDATE() ORDER BY id DESC LIMIT 1'
    );
    $req->execute([$utilisateurId]);
    return $req->fetch() ?: null;
}

if ($m === 'POST') {
    $type = champ($d, 'type');
    $lat = $d['latitude'] ?? null;
    $lon = $d['longitude'] ?? null;
    if (!in_array($type, ['entree', 'sortie'], true)) erreur('Type de pointage invalide', 422);
    if (!is_numeric($lat) || !is_numeric($lon) || abs((float)$lat) > 90 || abs((float)$lon) > 180) {
        erreur('Position GPS invalide', 422);
    }

    $dernier = dernier_du_jour((int)$moi['id']);
    $present = $dernier && $dernier['type'] === 'entree';
    if ($type === 'entree' && $present) erreur('Vous avez déjà pointé votre entrée : pointez d\'abord la sortie', 409);
    if ($type === 'sortie' && (!$present || (int)$dernier['chantier_id'] !== $chantierId)) {
        erreur('Aucune entrée en cours sur ce chantier', 409);
    }

    db()->prepare('INSERT INTO pointages (chantier_id, utilisateur_id, type, latitude, longitude) VALUES (?, ?, ?, ?, ?)')
        ->execute([$chantierId, $moi['id'], $type, $lat, $lon]);
}

$sql = 'SELECT p.*, u.nom FROM pointages p JOIN utilisateurs u ON u.id = p.utilisateur_id WHERE p.chantier_id = ?';
$params = [$chantierId];
if ($moi['role'] === 'ouvrier') {
    $sql .= ' AND p.utilisateur_id = ?';
    $params[] = $moi['id'];
}
$req = db()->prepare($sql . ' ORDER BY p.id DESC LIMIT 50');
$req->execute($params);

$historique = array_map(fn($p) => [
    'id' => (int)$p['id'],
    'nom' => $p['nom'],
    'type' => $p['type'],
    'pointe_le' => $p['pointe_le'],
    'distance_m' => $chantier['latitude'] === null ? null : distance_m(
        (float)$chantier['latitude'], (float)$chantier['longitude'], (float)$p['latitude'], (float)$p['longitude']
    ),
], $req->fetchAll());

$dernier = dernier_du_jour((int)$moi['id']);
repondre([
    'present_ici' => $dernier !== null && $dernier['type'] === 'entree' && (int)$dernier['chantier_id'] === $chantierId,
    'present_ailleurs' => $dernier !== null && $dernier['type'] === 'entree' && (int)$dernier['chantier_id'] !== $chantierId,
    'historique' => $historique,
], $m === 'POST' ? 201 : 200);
