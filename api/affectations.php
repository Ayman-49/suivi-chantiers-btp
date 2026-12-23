<?php
// Équipe d'un chantier (admin, ou chef du chantier)
// POST   /affectations.php  { chantier_id, utilisateur_id }
// DELETE /affectations.php?chantier_id=1&utilisateur_id=3

require_once __DIR__ . '/middleware/chantiers.php';

$m = methode('POST', 'DELETE');
$moi = exiger_role('admin', 'chef_chantier');

$d = $m === 'POST' ? corps() : $_GET;
$chantierId = (int)($d['chantier_id'] ?? 0);
$utilisateurId = (int)($d['utilisateur_id'] ?? 0);
exiger_acces_chantier($moi, $chantierId);

if ($m === 'DELETE') {
    db()->prepare('DELETE FROM affectations WHERE chantier_id = ? AND utilisateur_id = ?')
        ->execute([$chantierId, $utilisateurId]);
    repondre(['message' => 'Ouvrier retiré de l\'équipe']);
}

$req = db()->prepare("SELECT 1 FROM utilisateurs WHERE id = ? AND role = 'ouvrier' AND actif = 1");
$req->execute([$utilisateurId]);
if (!$req->fetch()) erreur('Choisissez un ouvrier actif', 422);

$req = db()->prepare('SELECT 1 FROM affectations WHERE chantier_id = ? AND utilisateur_id = ?');
$req->execute([$chantierId, $utilisateurId]);
if ($req->fetch()) erreur('Cet ouvrier est déjà dans l\'équipe', 409);

db()->prepare('INSERT INTO affectations (chantier_id, utilisateur_id, date_affectation) VALUES (?, ?, CURDATE())')
    ->execute([$chantierId, $utilisateurId]);
repondre(['message' => 'Ouvrier ajouté à l\'équipe'], 201);
