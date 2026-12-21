<?php
// POST /auth/login.php  { "email": "...", "mot_de_passe": "..." }
// Réponse : { "jeton": "...", "utilisateur": { ... } }

require_once __DIR__ . '/../config/helpers.php';

methode('POST');
$donnees = corps();
$email = strtolower(champ($donnees, 'email'));
$motDePasse = (string)($donnees['mot_de_passe'] ?? '');

if ($email === '' || $motDePasse === '') {
    erreur('Email et mot de passe obligatoires', 422);
}

$req = db()->prepare('SELECT * FROM utilisateurs WHERE email = ?');
$req->execute([$email]);
$utilisateur = $req->fetch();

// Même message dans les deux cas pour ne pas révéler si l'email existe
if (!$utilisateur || !password_verify($motDePasse, $utilisateur['mot_de_passe'])) {
    erreur('Email ou mot de passe incorrect', 401);
}
if (!$utilisateur['actif']) {
    erreur('Ce compte est désactivé', 403);
}

// Nouveau jeton aléatoire : le téléphone garde le jeton, la base garde son empreinte
$jeton = bin2hex(random_bytes(32));
$req = db()->prepare(
    'UPDATE utilisateurs SET jeton = ?, jeton_expire = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE id = ?'
);
$req->execute([hash('sha256', $jeton), JETON_DUREE_JOURS, $utilisateur['id']]);

repondre([
    'jeton' => $jeton,
    'utilisateur' => utilisateur_public($utilisateur),
]);
