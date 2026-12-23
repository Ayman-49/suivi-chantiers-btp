<?php
// Règles d'accès aux chantiers et validations partagées par les modules Chantiers, Rapports et Matériaux

require_once __DIR__ . '/auth.php';

const STATUTS_CHANTIER = ['planifie', 'en_cours', 'suspendu', 'termine'];

// Condition SQL (et paramètres) limitant les chantiers visibles par l'utilisateur
// admin : tous ; chef : ceux qu'il dirige ; ouvrier : ceux où il est affecté
function filtre_chantiers(array $u, string $alias = 'c'): array
{
    if ($u['role'] === 'admin') {
        return ['1', []];
    }
    if ($u['role'] === 'chef_chantier') {
        return ["$alias.chef_id = ?", [$u['id']]];
    }
    return ["EXISTS (SELECT 1 FROM affectations a WHERE a.chantier_id = $alias.id AND a.utilisateur_id = ?)", [$u['id']]];
}

// Renvoie le chantier si l'utilisateur a le droit de le voir, sinon 404
function exiger_acces_chantier(array $u, int $id): array
{
    [$condition, $params] = filtre_chantiers($u);
    $req = db()->prepare("SELECT c.* FROM chantiers c WHERE c.id = ? AND $condition");
    $req->execute(array_merge([$id], $params));
    $chantier = $req->fetch();
    if (!$chantier) {
        erreur('Chantier introuvable', 404);
    }
    return $chantier;
}

function id_url(string $nom = 'id'): int
{
    return isset($_GET[$nom]) ? (int)$_GET[$nom] : 0;
}

function date_valide(string $date): bool
{
    return (bool)preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $m)
        && checkdate((int)$m[2], (int)$m[3], (int)$m[1]);
}

// Nombre positif ou nul ; accepte la virgule française
function nombre_positif(array $d, string $nom, string $libelle, float $max): float
{
    $texte = str_replace(',', '.', champ($d, $nom));
    if ($texte === '' || !is_numeric($texte) || (float)$texte < 0 || (float)$texte > $max) {
        erreur("$libelle : nombre invalide", 422);
    }
    return (float)$texte;
}

// Supprime les fichiers des photos d'un ou plusieurs rapports
function effacer_fichiers_photos(string $condition, int $valeur): void
{
    $req = db()->prepare("SELECT p.chemin FROM photos p JOIN rapports r ON r.id = p.rapport_id WHERE $condition = ?");
    $req->execute([$valeur]);
    foreach ($req->fetchAll() as $p) {
        $fichier = __DIR__ . '/../uploads/' . basename($p['chemin']);
        if (is_file($fichier)) {
            unlink($fichier);
        }
    }
}
