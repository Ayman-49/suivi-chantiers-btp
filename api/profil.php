<?php
// Profil de l'utilisateur connecté
// GET  /profil.php                          : voir son profil
// PUT  /profil.php  { nom, telephone }      : modifier son profil
// POST /profil.php  { ancien_mot_de_passe, nouveau_mot_de_passe } : changer son mot de passe

require_once __DIR__ . '/middleware/auth.php';

$m = methode('GET', 'PUT', 'POST');
$moi = exiger_connexion();

if ($m === 'GET') {
    repondre(utilisateur_public($moi));
}

$donnees = corps();

if ($m === 'PUT') {
    $nom = champ($donnees, 'nom');
    $telephone = champ($donnees, 'telephone');

    if (mb_strlen($nom) < 2) {
        erreur('Le nom doit contenir au moins 2 caractères', 422);
    }
    if ($telephone !== '' && !preg_match('/^\+?[0-9 ]{8,20}$/', $telephone)) {
        erreur('Numéro de téléphone invalide', 422);
    }

    $req = db()->prepare('UPDATE utilisateurs SET nom = ?, telephone = ? WHERE id = ?');
    $req->execute([$nom, $telephone ?: null, $moi['id']]);
} else {
    $ancien = (string)($donnees['ancien_mot_de_passe'] ?? '');
    $nouveau = (string)($donnees['nouveau_mot_de_passe'] ?? '');

    if (!password_verify($ancien, $moi['mot_de_passe'])) {
        erreur('Ancien mot de passe incorrect', 422);
    }
    if (strlen($nouveau) < 6) {
        erreur('Le nouveau mot de passe doit contenir au moins 6 caractères', 422);
    }

    $req = db()->prepare('UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?');
    $req->execute([password_hash($nouveau, PASSWORD_DEFAULT), $moi['id']]);
}

$req = db()->prepare('SELECT * FROM utilisateurs WHERE id = ?');
$req->execute([$moi['id']]);
repondre(utilisateur_public($req->fetch()));
