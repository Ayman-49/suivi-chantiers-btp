<?php
// Fonctions communes à tous les fichiers de l'API

require_once __DIR__ . '/database.php';

// En-têtes CORS : l'application mobile peut appeler l'API
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Toute erreur non prévue renvoie un JSON propre au lieu d'une page HTML
set_exception_handler(function (Throwable $e) {
    error_log($e->getMessage());
    repondre(['erreur' => 'Erreur interne du serveur'], 500);
});

function repondre($donnees, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE);
    exit;
}

function erreur(string $message, int $code = 400): void
{
    repondre(['erreur' => $message], $code);
}

// Lit le corps JSON envoyé par l'application
function corps(): array
{
    $donnees = json_decode(file_get_contents('php://input'), true);
    return is_array($donnees) ? $donnees : [];
}

function methode(string ...$autorisees): string
{
    $m = $_SERVER['REQUEST_METHOD'];
    if (!in_array($m, $autorisees, true)) {
        erreur('Méthode non autorisée', 405);
    }
    return $m;
}

function champ(array $donnees, string $nom): string
{
    return trim((string)($donnees[$nom] ?? ''));
}

const ROLES = ['admin', 'chef_chantier', 'ouvrier'];

// Retire les champs sensibles avant d'envoyer un utilisateur
function utilisateur_public(array $u): array
{
    return [
        'id' => (int)$u['id'],
        'nom' => $u['nom'],
        'email' => $u['email'],
        'role' => $u['role'],
        'telephone' => $u['telephone'],
        'actif' => (bool)$u['actif'],
        'cree_le' => $u['cree_le'],
    ];
}
