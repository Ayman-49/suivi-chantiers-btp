<?php
// Photos des rapports, échangées en base64
// GET    /photos.php?id=1                                 : contenu (admin, chef)
// POST   /photos.php  { rapport_id, image, legende }      : envoyer (chef)
// DELETE /photos.php?id=1                                 : supprimer (chef)

require_once __DIR__ . '/middleware/chantiers.php';

const TAILLE_MAX = 5 * 1024 * 1024;
const PHOTOS_MAX = 10;

$m = methode('GET', 'POST', 'DELETE');
$moi = $m === 'GET' ? exiger_role('admin', 'chef_chantier') : exiger_role('chef_chantier');

function exiger_acces_rapport(array $moi, int $rapportId): void
{
    $req = db()->prepare('SELECT chantier_id FROM rapports WHERE id = ?');
    $req->execute([$rapportId]);
    $r = $req->fetch();
    if (!$r) erreur('Rapport introuvable', 404);
    exiger_acces_chantier($moi, (int)$r['chantier_id']);
}

if ($m === 'POST') {
    $d = corps();
    $rapportId = (int)($d['rapport_id'] ?? 0);
    exiger_acces_rapport($moi, $rapportId);

    $req = db()->prepare('SELECT COUNT(*) AS n FROM photos WHERE rapport_id = ?');
    $req->execute([$rapportId]);
    if ((int)$req->fetch()['n'] >= PHOTOS_MAX) erreur('10 photos maximum par rapport', 422);

    // On vérifie le contenu réel du fichier, pas ce que le téléphone annonce
    $binaire = base64_decode((string)($d['image'] ?? ''), true);
    if ($binaire === false || $binaire === '') erreur('Image manquante ou illisible', 422);
    if (strlen($binaire) > TAILLE_MAX) erreur('Image trop lourde (5 Mo maximum)', 413);
    $info = @getimagesizefromstring($binaire);
    $extensions = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png'];
    if (!$info || !isset($extensions[$info[2]])) erreur('Seules les images JPEG et PNG sont acceptées', 422);

    $nom = bin2hex(random_bytes(16)) . '.' . $extensions[$info[2]];
    if (file_put_contents(__DIR__ . "/uploads/$nom", $binaire) === false) {
        erreur('Impossible d\'enregistrer la photo sur le serveur', 500);
    }
    $legende = mb_substr(champ($d, 'legende'), 0, 150);
    db()->prepare('INSERT INTO photos (rapport_id, chemin, legende) VALUES (?, ?, ?)')
        ->execute([$rapportId, $nom, $legende ?: null]);
    repondre(['id' => (int)db()->lastInsertId(), 'legende' => $legende ?: null], 201);
}

$req = db()->prepare('SELECT * FROM photos WHERE id = ?');
$req->execute([id_url()]);
$photo = $req->fetch();
if (!$photo) erreur('Photo introuvable', 404);
exiger_acces_rapport($moi, (int)$photo['rapport_id']);
$fichier = __DIR__ . '/uploads/' . basename($photo['chemin']);

if ($m === 'DELETE') {
    db()->prepare('DELETE FROM photos WHERE id = ?')->execute([$photo['id']]);
    if (is_file($fichier)) unlink($fichier);
    repondre(['message' => 'Photo supprimée']);
}

if (!is_file($fichier)) erreur('Fichier introuvable', 404);
$type = str_ends_with($fichier, '.png') ? 'image/png' : 'image/jpeg';
repondre([
    'id' => (int)$photo['id'],
    'legende' => $photo['legende'],
    'image' => "data:$type;base64," . base64_encode(file_get_contents($fichier)),
]);
