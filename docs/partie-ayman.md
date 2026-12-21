# Partie de Nakhili Ayman — Authentification, utilisateurs, base de données

## Tâches réalisées

| Tâche du cahier des charges | Fichiers |
| --- | --- |
| Structure du projet et dépôt GitHub | `README.md`, `.gitignore`, arborescence |
| Base de données | `database/suivi_chantiers.sql` |
| API : authentification par jeton, rôles, comptes | `api/auth/*`, `api/middleware/auth.php`, `api/utilisateurs.php`, `api/profil.php` |
| Écrans : connexion, profil, gestion des utilisateurs | `mobile/src/screens/LoginScreen.js`, `ProfileScreen.js`, `UsersListScreen.js`, `UserFormScreen.js` |
| React Navigation | `mobile/src/navigation/AppNavigator.js` |
| Stockage local de la session | `mobile/src/storage/session.js`, `mobile/src/context/AuthContext.js` |

## Comment ça marche (à savoir expliquer à la soutenance)

### 1. Connexion

1. L'écran de connexion vérifie le format de l'email et la présence du mot de passe.
2. `authService.connexion()` envoie un `POST /auth/login.php`.
3. L'API cherche l'utilisateur et compare le mot de passe avec `password_verify()` : en base, les mots de passe sont hachés (bcrypt), jamais en clair.
4. Si c'est correct, l'API crée un **jeton aléatoire** de 64 caractères (`random_bytes`). Elle garde en base seulement son **empreinte SHA-256** et une date d'expiration (7 jours), puis renvoie le jeton au téléphone.
5. Le téléphone garde le jeton dans **SecureStore** (stockage chiffré) et le profil dans **AsyncStorage**.

Pourquoi stocker l'empreinte et pas le jeton ? Si quelqu'un lit la base, il ne peut pas réutiliser les jetons.

### 2. Requêtes suivantes

`src/api/request.js` ajoute l'en-tête `Authorization: Bearer <jeton>` à chaque appel. Côté PHP, `exiger_connexion()` retrouve l'utilisateur à partir de l'empreinte du jeton, et `exiger_role('admin')` refuse l'accès (403) si le rôle ne convient pas. La sécurité est donc vérifiée **sur le serveur**, pas seulement en cachant des boutons.

Si l'API répond 401 (jeton expiré ou compte désactivé), l'application efface la session et revient à l'écran de connexion.

### 3. Démarrage de l'application

`AuthContext` relit la session sauvegardée. Si un jeton existe, l'utilisateur arrive directement dans l'application ; en arrière-plan, `GET /auth/me.php` vérifie que le jeton est encore valide et rafraîchit le profil. Le dernier email utilisé est pré-rempli (préférence locale).

### 4. Navigation

- Pas connecté : pile avec l'écran **Connexion**.
- Connecté : **onglets du bas** (Chantiers, Tâches, Rapports, Utilisateurs, Profil) + l'écran **Formulaire utilisateur** dans la pile.
- L'onglet **Utilisateurs** n'apparaît que pour l'administrateur.

### 5. Gestion des erreurs

| Cas | Ce que voit l'utilisateur |
| --- | --- |
| Champ vide ou mal rempli | Message rouge sous le champ |
| Mauvais mot de passe | « Email ou mot de passe incorrect » |
| XAMPP arrêté ou mauvais Wi-Fi | « Serveur injoignable… » (délai de 10 s) |
| Email déjà utilisé | « Cet email est déjà utilisé » (409) |
| Action interdite | « Accès refusé pour votre rôle » (403) |
| Erreur PHP imprévue | « Erreur interne du serveur » (500), détail dans le journal d'Apache |

Règles de protection : un administrateur ne peut ni se supprimer, ni retirer son propre rôle d'administrateur, ni se désactiver. Désactiver un compte coupe aussi sa session.

## Tests à mettre dans le rapport de tests

| N° | Test | Résultat attendu |
| --- | --- | --- |
| A1 | Connexion avec admin@btp.test / test123 | Accès aux 5 onglets |
| A2 | Connexion avec un mauvais mot de passe | Message d'erreur, pas d'accès |
| A3 | Connexion avec ouvrier@btp.test | Pas d'onglet Utilisateurs |
| A4 | Fermer puis rouvrir l'application | Toujours connecté |
| A5 | Se déconnecter puis rouvrir | Écran de connexion, email pré-rempli |
| A6 | Créer un compte avec un email existant | « Cet email est déjà utilisé » |
| A7 | Désactiver un compte puis s'y connecter | « Ce compte est désactivé » |
| A8 | Modifier son nom dans le profil | Nom mis à jour partout |
| A9 | Changer le mot de passe avec un ancien faux | « Ancien mot de passe incorrect » |
| A10 | Arrêter Apache puis se connecter | « Serveur injoignable » |
