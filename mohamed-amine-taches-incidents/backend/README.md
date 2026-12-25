# API des tâches et des incidents

Cette API PHP fournit les routes consommées par l’application mobile. Elle utilise PDO avec MySQL et des requêtes préparées. Le contrat de données est défini dans `schema.sql`.

## Installation locale

1. Importer `schema.sql` dans MySQL via phpMyAdmin.
2. Copier le dossier `backend/api` dans le répertoire public de XAMPP, par exemple `htdocs/btp/api`.
3. Définir `BTP_DB_HOST`, `BTP_DB_NAME`, `BTP_DB_USER` et `BTP_DB_PASSWORD` dans l’environnement PHP. Les valeurs par défaut conviennent à un XAMPP local avec MySQL `btp_suivi`, utilisateur `root` et mot de passe vide.
4. Configurer `EXPO_PUBLIC_API_URL` dans `.env.local` avec l’adresse de base, par exemple `http://192.168.1.10/btp/api`. Sur un téléphone, utiliser l’adresse IP du PC sur le réseau local, pas `localhost`.
5. Créer l’utilisateur dans `utilisateurs`, puis générer un jeton aléatoire et ne conserver que son empreinte SHA-256 dans `api_tokens`. Le rôle autorisé est lu depuis `utilisateurs` à chaque requête.

Exemple de génération et d’insertion à exécuter côté serveur après avoir remplacé l’identifiant utilisateur. Conserver la valeur affichée comme jeton de session dans SecureStore.

```php
$token = bin2hex(random_bytes(32));
$hash = hash('sha256', $token);
// INSERT INTO api_tokens (user_id, token_hash) VALUES (?, ?)
echo $token;
```

Le présent dépôt ne contient pas de route de connexion. Le jeton doit être créé par le module d’authentification du groupe puis enregistré sous la clé SecureStore `token`.

## Routes

Toutes les routes demandent `Authorization: Bearer <jeton>`.

| Méthode | Route | Rôle | Description |
| --- | --- | --- | --- |
| GET | `/taches/index.php` | tous | Liste, filtre facultatif `?statut=a_faire` |
| GET | `/taches/index.php?id=1` | tous | Détail d’une tâche |
| POST | `/taches/index.php` | administrateur, chef | Crée une tâche |
| PUT | `/taches/index.php?id=1` | tous | Met à jour `avancement` entre 0 et 100 et calcule le statut |
| GET | `/incidents/index.php` | tous | Liste, filtre facultatif `?gravite=critique` |
| GET | `/incidents/index.php?id=1` | tous | Détail d’un incident |
| POST | `/incidents/index.php` | tous | Signale un incident |
| PUT | `/incidents/index.php?id=1` | administrateur, chef, ouvrier | Marque l’incident comme résolu |

Les réponses sont en JSON. Les erreurs utilisent un objet `{ "message": "..." }` et les codes HTTP 400, 401, 403, 404, 405, 422 ou 500.

## Vérifications manuelles

Après installation et création de données de test, vérifier dans l’application et dans l’API :

- Le filtre de gravité affiche uniquement les incidents de la gravité sélectionnée.
- Un ouvrier ou un chef peut signaler puis résoudre un incident.
- L’incident apparaît ensuite comme résolu.
- Un chef crée une tâche avec chantier, dates et affectation.
- Les filtres de tâches renvoient les statuts correspondants.
- L’avancement reste entre 0 et 100 et met le statut à `a_faire`, `en_cours` ou `terminee`.
- Un jeton invalide reçoit 401 et un identifiant inexistant reçoit 404.

Les vérifications manuelles nécessitent une base MySQL XAMPP et un jeton valide. Elles ne sont pas considérées comme exécutées par la seule présence de cette liste.
