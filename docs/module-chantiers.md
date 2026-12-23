# Module Chantiers et tableau de bord (attribué à Amouchal Housam)

## Fichiers
| Rôle | Fichiers |
| --- | --- |
| API | `api/chantiers.php`, `api/affectations.php`, `api/statistiques.php`, `api/pointages.php`, `api/middleware/chantiers.php` |
| Écrans | `ChantiersScreen`, `ChantierDetailScreen`, `ChantierFormScreen`, `TableauBordScreen`, `PointageScreen` |
| État global | `mobile/src/context/ChantiersContext.js` |
| Services et composants | `api/chantierService.js`, `components/chantier.js`, `utils/format.js` |

## À savoir expliquer
- **Droits (vérifiés par le serveur)** : l'admin voit tout, le chef voit ses chantiers, l'ouvrier ceux où il est affecté. Le budget n'est pas envoyé à l'ouvrier. Seul l'admin supprime un chantier.
- **Avancement** : moyenne de l'avancement des tâches du chantier.
- **Retard** : date de fin prévue dépassée et statut différent de « terminé ».
- **Context API** : `ChantiersProvider` partage la liste et le chantier sélectionné entre les écrans, et les oublie au changement de compte.
- **Pointage GPS** : réservé à l'ouvrier affecté, une entrée puis une sortie. La distance au chantier est calculée en PHP (formule de haversine) et affichée, sans bloquer le pointage.
- **Carte** : `react-native-maps` fonctionne dans Expo Go. Pour générer un APK Android, il faudra une clé Google Maps.

## Tests
| N° | Test | Résultat attendu |
| --- | --- | --- |
| B1 | Admin crée un chantier et choisit un chef | Le chantier apparaît dans la liste |
| B2 | Date de fin avant la date de début | Message d'erreur |
| B3 | Chef ajoute un ouvrier à l'équipe | L'ouvrier voit le chantier |
| B4 | Ouvrier ouvre un chantier non affecté (API) | « Chantier introuvable » |
| B5 | Ouvrier pointe son entrée deux fois | La 2e est refusée |
| B6 | Ouvrir le tableau de bord | Retards, incidents, stocks et présents |
