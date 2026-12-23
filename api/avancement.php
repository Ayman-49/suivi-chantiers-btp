<?php
// Avancement d'une tâche (chef du chantier, ou ouvrier à qui elle est assignée)
// PUT /avancement.php?id=1  { avancement: 0 à 100 }
// Le statut suit l'avancement : 0 = à faire, 100 = terminée, sinon en cours

require_once __DIR__ . '/middleware/taches.php';

methode('PUT');
$moi = exiger_role('chef_chantier', 'ouvrier');
$id = id_url();

$tache = trouver_tache($id, $moi);
if (!$tache['peut_avancer']) erreur('Cette tâche ne vous est pas assignée', 403);

$avancement = filter_var(corps()['avancement'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 100]]);
if ($avancement === false) erreur('L\'avancement doit être compris entre 0 et 100', 422);

$statut = $avancement === 0 ? 'a_faire' : ($avancement === 100 ? 'terminee' : 'en_cours');
db()->prepare('UPDATE taches SET avancement = ?, statut = ? WHERE id = ?')->execute([$avancement, $statut, $id]);
repondre(trouver_tache($id, $moi));
