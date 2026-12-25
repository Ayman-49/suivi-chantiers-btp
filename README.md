# Suivi des chantiers BTP

Application mobile qui centralise le suivi des chantiers : équipes, tâches, rapports journaliers, stocks, incidents et pointage GPS.
Projet de développement mobile, 4e année Ingénierie Informatique et Réseaux, **EMSI**.

| Connexion | Chantiers | Détail | Tâches | Tableau de bord |
| --- | --- | --- | --- | --- |
| ![Connexion](docs/captures/connexion.png) | ![Chantiers](docs/captures/chantiers.png) | ![Détail d'un chantier](docs/captures/detail-chantier.png) | ![Tâches](docs/captures/taches.png) | ![Tableau de bord](docs/captures/tableau-de-bord.png) |

## Équipe et répartition des tâches

| Membre | Module | Documentation |
| --- | --- | --- |
| **Nakhili Ayman** (responsable du groupe) | Authentification, utilisateurs et base de données | [partie-ayman.md](docs/partie-ayman.md) |
| **Amouchal Housam** | Chantiers et tableau de bord | [module-chantiers.md](docs/module-chantiers.md) |
| **Mouh Mohamed Amine** | Tâches et incidents | [module-taches-incidents.md](docs/module-taches-incidents.md) |
| **Kinana Souhail** | Rapports journaliers et matériaux | [module-rapports-materiaux.md](docs/module-rapports-materiaux.md) |

### Nakhili Ayman
- Dépôt GitHub, structure du projet et base de données MySQL
- Écrans : connexion, profil, gestion des utilisateurs
- API : authentification par jeton, rôles, comptes
- React Navigation et stockage local de la session
- Coordination de l'équipe et intégration

### Amouchal Housam
- Écrans : liste, détail et formulaire des chantiers, tableau de bord
- API : chantiers, affectations, statistiques
- État global avec Context API
- Localisation du chantier sur une carte
- Pointage GPS des ouvriers (écran, API, table)

### Mouh Mohamed Amine
- Écrans : liste et détail des tâches, liste et signalement des incidents
- API : tâches, avancement, incidents
- Client API commun et gestion des erreurs
- Filtres par statut et par gravité

### Kinana Souhail
- Écrans : journal de chantier, nouveau rapport, stock des matériaux
- API : rapports, envoi des photos, matériaux
- Appareil photo et galerie
- Alertes de stock
- Export du rapport journalier en PDF

## Fonctionnalités par rôle

| Fonctionnalité | Administrateur | Chef de chantier | Ouvrier |
| --- | :---: | :---: | :---: |
| Gérer les comptes | ✅ | | |
| Créer et modifier un chantier, gérer l'équipe | ✅ | ✅ (ses chantiers) | |
| Supprimer un chantier | ✅ | | |
| Tableau de bord | ✅ | ✅ | |
| Planifier et assigner les tâches | | ✅ | |
| Mettre à jour l'avancement | | ✅ | ✅ (ses tâches) |
| Signaler un incident | | ✅ | ✅ |
| Résoudre un incident | | ✅ | |
| Rédiger un rapport, gérer le stock | | ✅ | |
| Consulter et exporter un rapport en PDF | ✅ | ✅ | |
| Pointer son entrée et sa sortie (GPS) | | | ✅ |

L'application propose aussi un mode clair et un mode sombre, et une vue 3D des chantiers selon leur avancement.

## Version autonome de Mohamed Amine

Le projet principal est conserve a la racine. La version autonome de son module taches et incidents est disponible dans [`mohamed-amine-taches-incidents/`](mohamed-amine-taches-incidents/), avec son application Expo, son API PHP et ses instructions de lancement.

## Technologies

- **Mobile** : React Native 0.88, Expo SDK 58, React Navigation 7, Context API, AsyncStorage et SecureStore
- **API** : PHP 8 (REST, JSON), PDO avec requêtes préparées, jeton Bearer
- **Base de données** : MySQL / MariaDB (XAMPP)

```
api/        API PHP (auth, chantiers, tâches, incidents, rapports, matériaux…)
database/   Script SQL : tables et données de test
docs/       Documentation et tests de chaque module
mobile/     Application React Native (screens, components, context, api, utils)
```

## Installation

1. Cloner le dépôt dans le dossier `htdocs` de XAMPP :
   ```
   git clone https://github.com/Ayman-49/suivi-chantiers-btp.git
   ```
2. Démarrer **Apache** et **MySQL**, puis importer `database/suivi_chantiers.sql` dans phpMyAdmin.
   Attention : ce script recrée la base et efface les données existantes.
3. Si MySQL n'utilise pas le port 3306, créer `api/config/local.php` :
   ```php
   <?php
   define('DB_PORT', 3307);
   ```
4. Vérifier l'API : `http://localhost/suivi-chantiers-btp/api/index.php` doit afficher `"statut":"ok"`.
5. Lancer l'application :
   ```
   cd mobile
   npm install
   npx expo start
   ```
6. Scanner le QR code avec **Expo Go** (SDK 58), le téléphone et le PC étant sur le même Wi-Fi. Sous Windows, `telephone.bat` fait les étapes 5 et 6 avec la bonne adresse IP.

## Comptes de test

Mot de passe de tous les comptes : `test123` (données de démonstration, en local uniquement).

| Rôle | Email |
| --- | --- |
| Administrateur | `admin@btp.test` |
| Chef de chantier | `chef@btp.test` |
| Ouvrier | `ouvrier@btp.test` |
