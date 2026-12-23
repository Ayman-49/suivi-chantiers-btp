<?php
// Connexion à MySQL (XAMPP : utilisateur root, sans mot de passe par défaut)
const DB_HOST = '127.0.0.1';
const DB_NAME = 'suivi_chantiers';
const DB_USER = 'root';
const DB_PASS = '';

// Réglage propre à un PC (ex. MySQL sur un autre port) : config/local.php, non versionné
if (is_file(__DIR__ . '/local.php')) {
    require __DIR__ . '/local.php';
}
defined('DB_PORT') || define('DB_PORT', 3306);

// Durée de validité d'un jeton de connexion
const JETON_DUREE_JOURS = 7;

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    }
    return $pdo;
}
