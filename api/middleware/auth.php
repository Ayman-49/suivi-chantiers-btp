<?php
// Vérifie le jeton envoyé dans l'en-tête "Authorization: Bearer <jeton>"

require_once __DIR__ . '/../config/helpers.php';

function lire_jeton(): ?string
{
    $entete = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    // Certaines installations d'Apache masquent cet en-tête à PHP
    if ($entete === '' && function_exists('apache_request_headers')) {
        foreach (apache_request_headers() as $nom => $valeur) {
            if (strtolower($nom) === 'authorization') {
                $entete = $valeur;
            }
        }
    }

    if (preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($entete), $m)) {
        return $m[1];
    }
    return null;
}

// Renvoie l'utilisateur connecté, ou répond 401
function exiger_connexion(): array
{
    $jeton = lire_jeton();
    if ($jeton === null) {
        erreur('Connexion requise', 401);
    }

    // On stocke seulement l'empreinte SHA-256 du jeton en base
    $req = db()->prepare(
        'SELECT * FROM utilisateurs WHERE jeton = ? AND jeton_expire > NOW() AND actif = 1'
    );
    $req->execute([hash('sha256', $jeton)]);
    $utilisateur = $req->fetch();

    if (!$utilisateur) {
        erreur('Session expirée, veuillez vous reconnecter', 401);
    }
    return $utilisateur;
}

// Renvoie l'utilisateur connecté s'il a l'un des rôles demandés, sinon 403
function exiger_role(string ...$roles): array
{
    $utilisateur = exiger_connexion();
    if (!in_array($utilisateur['role'], $roles, true)) {
        erreur('Accès refusé pour votre rôle', 403);
    }
    return $utilisateur;
}
