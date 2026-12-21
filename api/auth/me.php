<?php
// GET /auth/me.php : renvoie l'utilisateur du jeton (vérifie que la session est encore valide)

require_once __DIR__ . '/../middleware/auth.php';

methode('GET');
repondre(utilisateur_public(exiger_connexion()));
