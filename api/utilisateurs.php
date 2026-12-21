<?php
// Gestion des comptes (administrateur uniquement)
// GET    /utilisateurs.php                     : liste (filtres : ?role=...&q=...)
// GET    /utilisateurs.php?id=3                : un utilisateur
// POST   /utilisateurs.php  { nom, email, mot_de_passe, role, telephone }
// PUT    /utilisateurs.php?id=3  { nom, email, role, telephone, actif, mot_de_passe? }
// DELETE /utilisateurs.php?id=3
// GET    /utilisateurs.php?role=chef_chantier   est aussi permis au chef de chantier
//        (pour choisir un chef ou un ouvrier dans les autres modules)

require_once __DIR__ . '/middleware/auth.php';

$m = methode('GET', 'POST', 'PUT', 'DELETE');
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

$moi = $m === 'GET'
    ? exiger_role('admin', 'chef_chantier')
    : exiger_role('admin');

function trouver(int $id): array
{
    $req = db()->prepare('SELECT * FROM utilisateurs WHERE id = ?');
    $req->execute([$id]);
    $u = $req->fetch();
    if (!$u) {
        erreur('Utilisateur introuvable', 404);
    }
    return $u;
}

function valider(array $d, bool $creation): array
{
    $nom = champ($d, 'nom');
    $email = strtolower(champ($d, 'email'));
    $role = champ($d, 'role');
    $telephone = champ($d, 'telephone');
    $motDePasse = (string)($d['mot_de_passe'] ?? '');

    if (mb_strlen($nom) < 2) erreur('Le nom doit contenir au moins 2 caractères', 422);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erreur('Adresse email invalide', 422);
    if (!in_array($role, ROLES, true)) erreur('Rôle invalide', 422);
    if ($telephone !== '' && !preg_match('/^\+?[0-9 ]{8,20}$/', $telephone)) {
        erreur('Numéro de téléphone invalide', 422);
    }
    if (($creation || $motDePasse !== '') && strlen($motDePasse) < 6) {
        erreur('Le mot de passe doit contenir au moins 6 caractères', 422);
    }

    return compact('nom', 'email', 'role', 'telephone', 'motDePasse');
}

function email_pris(string $email, int $saufId = 0): bool
{
    $req = db()->prepare('SELECT id FROM utilisateurs WHERE email = ? AND id <> ?');
    $req->execute([$email, $saufId]);
    return (bool)$req->fetch();
}

switch ($m) {
    case 'GET':
        if ($id) {
            repondre(utilisateur_public(trouver($id)));
        }
        $sql = 'SELECT * FROM utilisateurs WHERE 1';
        $params = [];
        if (!empty($_GET['role']) && in_array($_GET['role'], ROLES, true)) {
            $sql .= ' AND role = ?';
            $params[] = $_GET['role'];
        } elseif ($moi['role'] !== 'admin') {
            erreur('Accès refusé pour votre rôle', 403);
        }
        if (!empty($_GET['q'])) {
            $sql .= ' AND (nom LIKE ? OR email LIKE ?)';
            $params[] = '%' . $_GET['q'] . '%';
            $params[] = '%' . $_GET['q'] . '%';
        }
        $req = db()->prepare($sql . ' ORDER BY nom');
        $req->execute($params);
        repondre(array_map('utilisateur_public', $req->fetchAll()));

    case 'POST':
        $v = valider(corps(), true);
        if (email_pris($v['email'])) erreur('Cet email est déjà utilisé', 409);
        $req = db()->prepare(
            'INSERT INTO utilisateurs (nom, email, mot_de_passe, role, telephone) VALUES (?, ?, ?, ?, ?)'
        );
        $req->execute([
            $v['nom'], $v['email'], password_hash($v['motDePasse'], PASSWORD_DEFAULT),
            $v['role'], $v['telephone'] ?: null,
        ]);
        repondre(utilisateur_public(trouver((int)db()->lastInsertId())), 201);

    case 'PUT':
        if (!$id) erreur('Identifiant manquant', 400);
        trouver($id);
        $d = corps();
        $v = valider($d, false);
        $actif = array_key_exists('actif', $d) ? (bool)$d['actif'] : true;

        if (email_pris($v['email'], $id)) erreur('Cet email est déjà utilisé', 409);
        if ($id === (int)$moi['id'] && ($v['role'] !== 'admin' || !$actif)) {
            erreur('Vous ne pouvez pas retirer vos propres droits d\'administrateur', 422);
        }

        // Désactiver un compte coupe aussi sa session en cours
        $req = db()->prepare(
            'UPDATE utilisateurs SET nom = ?, email = ?, role = ?, telephone = ?, actif = ?,
             jeton = IF(?, jeton, NULL) WHERE id = ?'
        );
        $req->execute([
            $v['nom'], $v['email'], $v['role'], $v['telephone'] ?: null, (int)$actif, (int)$actif, $id,
        ]);
        if ($v['motDePasse'] !== '') {
            $req = db()->prepare('UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?');
            $req->execute([password_hash($v['motDePasse'], PASSWORD_DEFAULT), $id]);
        }
        repondre(utilisateur_public(trouver($id)));

    case 'DELETE':
        if (!$id) erreur('Identifiant manquant', 400);
        if ($id === (int)$moi['id']) erreur('Vous ne pouvez pas supprimer votre propre compte', 422);
        trouver($id);
        db()->prepare('DELETE FROM utilisateurs WHERE id = ?')->execute([$id]);
        repondre(['message' => 'Utilisateur supprimé']);
}
