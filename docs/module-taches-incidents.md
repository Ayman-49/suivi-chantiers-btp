# Module Tâches et incidents (attribué à Mouh Mohamed Amine)

## Fichiers
| Rôle | Fichiers |
| --- | --- |
| API | `api/taches.php`, `api/avancement.php`, `api/incidents.php`, `api/middleware/taches.php` |
| Écrans | `TachesScreen` (tâches et incidents), `TacheDetailScreen`, `TacheFormScreen`, `IncidentFormScreen` |
| Client API commun | `mobile/src/api/client.js` (utilisé par tous les services) |
| Services | `api/tacheService.js`, `api/incidentService.js` |

## À savoir expliquer
- **Droits (vérifiés par le serveur)** : le chef planifie, assigne et supprime les tâches de ses chantiers. L'ouvrier change seulement l'avancement des tâches qui lui sont assignées. L'ouvrier et le chef signalent un incident, le chef le résout. L'admin consulte.
- **Statut d'une tâche** : il suit l'avancement. 0 % = à faire, 100 % = terminée, sinon en cours.
- **Assignation** : une tâche ne va qu'à un ouvrier actif de l'équipe du chantier.
- **Filtres** : chantier, statut (tâches) et gravité (incidents). Ils sont envoyés à l'API, qui filtre en SQL avec des requêtes préparées.
- **Tri des incidents** : ouverts d'abord, du plus grave au moins grave.
- **Client API et erreurs** : `client.js` ajoute le jeton, limite l'attente à 10 secondes et transforme chaque erreur (réseau, délai, réponse invalide, refus du serveur) en `ErreurApi` avec un message en français. Une réponse 401 déconnecte l'utilisateur.

## Tests
| N° | Test | Résultat attendu |
| --- | --- | --- |
| C1 | Chef crée une tâche et l'assigne | L'ouvrier la voit dans son onglet |
| C2 | Ouvrier passe sa tâche à 100 % | Statut « Terminée », avancement du chantier mis à jour |
| C3 | Ouvrier ouvre une tâche non assignée | Avancement non modifiable |
| C4 | Ouvrier signale un incident critique | Il apparaît en tête de liste |
| C5 | Chef marque l'incident comme résolu | Il passe en bas, le compteur du chantier baisse |
| C6 | Filtrer par statut puis par gravité | Seuls les éléments choisis restent |
| C7 | Arrêter Apache puis actualiser | Message « Serveur injoignable » |
