<?php
// POST /auth/logout.php  (en-tête Authorization obligatoire)

require_once __DIR__ . '/../middleware/auth.php';

methode('POST');
$utilisateur = exiger_connexion();

$req = db()->prepare('UPDATE utilisateurs SET jeton = NULL, jeton_expire = NULL WHERE id = ?');
$req->execute([$utilisateur['id']]);

repondre(['message' => 'Déconnecté']);
