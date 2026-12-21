<?php
// GET /index.php : vérifie que l'API et la base répondent (utile pour tester depuis le téléphone)

require_once __DIR__ . '/config/helpers.php';

db()->query('SELECT 1');
repondre(['api' => 'Suivi des chantiers BTP', 'statut' => 'ok']);
