# Module Rapports journaliers et matériaux (attribué à Kinana Souhail)

## Fichiers
| Rôle | Fichiers |
| --- | --- |
| API | `api/rapports.php`, `api/photos.php`, `api/materiaux.php`, dossier `api/uploads/` |
| Écrans | `RapportsScreen`, `RapportDetailScreen`, `RapportFormScreen`, `MateriauFormScreen` |
| Services | `api/rapportService.js`, `api/materiauService.js`, `utils/pdf.js` |

## À savoir expliquer
- **Droits** : le chef du chantier écrit, l'admin consulte et exporte, l'ouvrier n'a pas l'onglet.
- **Photos** : prises avec `expo-image-picker`, envoyées une par une en base64. PHP vérifie que c'est une vraie image JPEG ou PNG (5 Mo max, 10 par rapport) et lui donne un nom aléatoire.
- **Sécurité des photos** : `api/uploads` est interdit d'accès direct, les images passent par `photos.php` qui exige le jeton.
- **Alerte de stock** : quantité inférieure ou égale au seuil.
- **PDF** : une page HTML est convertie avec `expo-print`, puis partagée avec `expo-sharing`. Le texte saisi est échappé avant d'entrer dans le HTML.

## Tests
| N° | Test | Résultat attendu |
| --- | --- | --- |
| D1 | Chef crée un rapport avec 2 photos | Rapport et photos visibles |
| D2 | Rapport daté dans le futur | Message d'erreur |
| D3 | Exporter en PDF | Fenêtre de partage avec le PDF |
| D4 | Ouvrir les matériaux de la Résidence | « Ciment » en alerte |
| D5 | Ajouter du stock au-dessus du seuil | L'alerte disparaît |
| D6 | Ouvrir `api/uploads/` dans le navigateur | Accès refusé |
